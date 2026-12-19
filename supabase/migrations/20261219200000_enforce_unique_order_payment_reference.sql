-- Persist normalized OPay transfer references on orders so the unique index blocks reuse.
-- PostgreSQL unique-violation handling is mapped to HTTP 409 by the Edge API.

CREATE OR REPLACE FUNCTION public.edge_order_action(p_order_id text, p_actor_id text, p_action text, p_payload jsonb DEFAULT '{}'::jsonb)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_actor "User"%rowtype;
  v_order "Order"%rowtype;
  v_payment jsonb;
  v_payment_reference text;
  v_now timestamptz := now();
  v_date text := to_char(now() at time zone 'Africa/Lagos','DD Mon YYYY, HH12:MI AM');
  v_decision text;
  v_status text;
  v_reason text;
  v_item record;
  v_label text;
  v_next text[];
  v_sort integer;
begin
  select * into v_actor from public."User" where id=p_actor_id and status='ACTIVE';
  if not found then raise exception 'Authentication required' using errcode='42501'; end if;
  select * into v_order from public."Order" where id=p_order_id for update;
  if not found then raise exception 'Order not found' using errcode='P0002'; end if;
  v_payment := coalesce(v_order."paymentConfirmation",'{}'::jsonb);
  v_decision := p_payload->>'decision';
  v_status := p_payload->>'status';
  v_reason := p_payload->>'notes';

  if p_action='submit_payment' then
    if v_actor.role<>'BUYER' or v_order."buyerId"<>v_actor.id then raise exception 'Order not found' using errcode='42501'; end if;
    if v_order."paymentMethod"<>'opay' or v_order.status not in ('pending_payment','pending_verification','rejected') then
      raise exception 'Payment confirmation is not available for this order' using errcode='P0001';
    end if;
    if length(trim(coalesce(p_payload->>'senderName','')))<2 or length(trim(coalesce(p_payload->>'transactionReference','')))<3 then
      raise exception 'Sender name and transaction reference are required' using errcode='22023';
    end if;
    v_payment_reference := upper(trim(p_payload->>'transactionReference'));
    v_payment := v_payment || jsonb_build_object('senderName',trim(p_payload->>'senderName'),'transactionReference',v_payment_reference,
      'confirmedByBuyer',true,'confirmedAt',v_now,'verifiedByAdmin',false,'verifiedAt',null,'adminNotes',null);
    update public."Order" set status='pending_verification',"paymentConfirmation"=v_payment,"paymentReference"=v_payment_reference,"updatedAt"=v_now where id=v_order.id;
    update public."OrderTrackingStep" set title='Payment Pending Verification',"dateLabel"=v_date,completed=false,description='Transfer details submitted for Super Admin verification.'
      where "orderId"=v_order.id and "sortOrder"=1;

  elsif p_action='receipt_uploaded' then
    if v_actor.role<>'BUYER' or v_order."buyerId"<>v_actor.id then raise exception 'Order not found' using errcode='42501'; end if;
    if v_order."paymentMethod"<>'opay' or v_order.status not in ('pending_payment','pending_verification','rejected') then raise exception 'Receipt upload is not available for this order' using errcode='P0001'; end if;
    if length(trim(coalesce(v_payment->>'senderName','')))<2 or length(trim(coalesce(v_payment->>'transactionReference','')))<3 then
      raise exception 'Submit sender name and transaction reference before uploading receipt' using errcode='P0001';
    end if;
    if coalesce(p_payload->>'receiptPath','') not like v_order.id || '/%' then raise exception 'Invalid receipt path' using errcode='22023'; end if;
    v_payment := v_payment || jsonb_build_object('receiptPath',p_payload->>'receiptPath','receiptMimeType',p_payload->>'receiptMimeType',
      'receiptUploadedAt',v_now,'confirmedByBuyer',true,'verifiedByAdmin',false,'verifiedAt',null,'adminNotes',null);
    update public."Order" set status='pending_verification',"paymentConfirmation"=v_payment,"updatedAt"=v_now where id=v_order.id;
    update public."OrderTrackingStep" set title='Receipt Submitted',"dateLabel"=v_date,completed=false,description='Payment receipt submitted for Admin verification.'
      where "orderId"=v_order.id and "sortOrder"=1;

  elsif p_action='cod_approval' then
    if v_actor.role<>'SUPER_ADMIN' then raise exception 'Admin permission required' using errcode='42501'; end if;
    if v_order."paymentMethod"<>'cod' or v_order.status<>'pending_order' then raise exception 'COD order is not awaiting Admin approval' using errcode='P0001'; end if;
    if v_decision not in ('approve','reject') then raise exception 'Invalid decision' using errcode='22023'; end if;
    if v_decision='reject' and length(trim(coalesce(p_payload->>'adminNotes','')))<2 then raise exception 'A rejection reason is required' using errcode='22023'; end if;
    v_payment := v_payment || jsonb_build_object('adminApproved',v_decision='approve','adminApprovedAt',v_now,'adminNotes',p_payload->>'adminNotes');
    update public."Order" set status=case when v_decision='approve' then 'pending_order'::"OrderStatus" else 'rejected'::"OrderStatus" end,
      "paymentConfirmation"=v_payment,"adminRejectionReason"=case when v_decision='reject' then p_payload->>'adminNotes' else null end,"updatedAt"=v_now where id=v_order.id;
    if v_decision='reject' then
      for v_item in select * from public."OrderItem" where "orderId"=v_order.id loop
        update public."Product" set "stockQuantity"="stockQuantity"+v_item.quantity,"updatedAt"=v_now where id=v_item."productId";
      end loop;
    end if;
    update public."OrderTrackingStep" set title=case when v_decision='approve' then 'COD Order Approved' else 'COD Order Rejected' end,
      "dateLabel"=v_date,completed=(v_decision='approve'),description=coalesce(p_payload->>'adminNotes','Cash on Delivery order approved by Admin.')
      where "orderId"=v_order.id and "sortOrder"=1;

  elsif p_action='seller_status' then
    if v_actor.role<>'SELLER' or v_order."sellerId"<>v_actor.id then raise exception 'Order not found' using errcode='42501'; end if;
    if v_status not in ('processing','rejected') then raise exception 'Invalid order status' using errcode='22023'; end if;
    if v_status='rejected' and length(trim(coalesce(v_reason,'')))=0 then raise exception 'A reason is required to reject an order' using errcode='22023'; end if;
    if v_status='processing' then
      if v_order."paymentMethod"='cod' and v_payment->>'adminApproved'<>'true' then raise exception 'COD order must be approved by Admin before fulfillment' using errcode='P0001'; end if;
      if v_order."paymentMethod"='opay' and (v_order.status<>'payment_confirmed' or v_payment->>'verifiedByAdmin'<>'true') then raise exception 'OPay payment must be verified by Super Admin before fulfillment' using errcode='P0001'; end if;
      if v_order.status not in ('pending_order','payment_confirmed') then raise exception 'Order cannot be moved to processing from its current status' using errcode='P0001'; end if;
      update public."Order" set status='processing',"updatedAt"=v_now where id=v_order.id;
      update public."OrderTrackingStep" set title='Processing',"dateLabel"=v_date,completed=true,description='Seller is preparing your order.'
        where "orderId"=v_order.id and "sortOrder"=2;
    else
      if v_order.status not in ('pending_order','pending_payment','pending_verification','payment_confirmed') then raise exception 'Order cannot be rejected from its current status' using errcode='P0001'; end if;
      update public."Order" set status='rejected',"sellerRejectionReason"=v_reason,"updatedAt"=v_now where id=v_order.id;
      for v_item in select * from public."OrderItem" where "orderId"=v_order.id loop
        update public."Product" set "stockQuantity"="stockQuantity"+v_item.quantity,"updatedAt"=v_now where id=v_item."productId";
      end loop;
      update public."OrderTrackingStep" set title='Order Rejected',"dateLabel"=v_date,completed=false,description=v_reason
        where "orderId"=v_order.id and "sortOrder"=1;
    end if;

  elsif p_action='logistics_handoff' then
    if v_actor.role<>'SELLER' or v_order."sellerId"<>v_actor.id then raise exception 'Order not found' using errcode='42501'; end if;
    if v_order.status<>'processing' then raise exception 'Seller must mark the order as processing before logistics hand-off' using errcode='P0001'; end if;
    if v_order."trackingNumber" is not null then raise exception 'A logistics tracking number has already been assigned' using errcode='P0001'; end if;
    if (v_order."paymentMethod"='cod' and v_payment->>'adminApproved'<>'true') or
       (v_order."paymentMethod"='opay' and (v_order.status<>'processing' or v_payment->>'verifiedByAdmin'<>'true')) then
      raise exception 'Admin must approve the order before logistics hand-off' using errcode='P0001';
    end if;
    if length(trim(coalesce(p_payload->>'logisticsCompanyName','')))<2 or length(trim(coalesce(p_payload->>'trackingNumber','')))<3 then raise exception 'Logistics company and tracking number are required' using errcode='22023'; end if;
    update public."Order" set status='dispatched',"logisticsCompanyName"=trim(p_payload->>'logisticsCompanyName'),
      "trackingNumber"=trim(p_payload->>'trackingNumber'),"logisticsStatus"='handed_to_logistics',"dispatchedAt"=v_now,"updatedAt"=v_now where id=v_order.id;
    insert into public."OrderTrackingStep"(id,"orderId",title,"dateLabel",completed,description,"sortOrder","createdAt")
      values(gen_random_uuid()::text,v_order.id,'Handed to Logistics',v_date,true,coalesce(nullif(p_payload->>'notes',''),
      'Seller handed the parcel to '||trim(p_payload->>'logisticsCompanyName')||'. Tracking: '||trim(p_payload->>'trackingNumber')),5,v_now);

  elsif p_action='logistics_update' then
    if v_actor.role<>'SUPER_ADMIN' then raise exception 'Admin permission required' using errcode='42501'; end if;
    if v_order."trackingNumber" is null or v_order."logisticsCompanyName" is null or v_order."logisticsStatus" is null then raise exception 'Seller must record the logistics hand-off before tracking updates' using errcode='P0001'; end if;
    if v_order.status in ('delivered','cancelled','rejected') then raise exception 'This order is already closed' using errcode='P0001'; end if;
    v_next:=case v_order."logisticsStatus"
      when 'handed_to_logistics' then array['picked_up','in_transit','failed']
      when 'picked_up' then array['in_transit','failed']
      when 'in_transit' then array['out_for_delivery','failed']
      when 'out_for_delivery' then array['delivered','failed']
      when 'failed' then array['in_transit','out_for_delivery']
      else array[]::text[] end;
    if not (v_status=any(v_next)) then raise exception 'Invalid logistics status transition' using errcode='P0001'; end if;
    v_label:=case v_status when 'picked_up' then 'Picked Up by Logistics' when 'in_transit' then 'In Transit'
      when 'out_for_delivery' then 'Out for Delivery' when 'delivered' then 'Delivered' else 'Delivery Attempt Failed' end;
    select coalesce(max("sortOrder"),5)+1 into v_sort from public."OrderTrackingStep" where "orderId"=v_order.id;
    update public."Order" set "logisticsStatus"=v_status,
      status=case when v_status='delivered' then 'delivered'::"OrderStatus" else status end,
      "deliveredAt"=case when v_status='delivered' then v_now else "deliveredAt" end,"updatedAt"=v_now where id=v_order.id;
    insert into public."OrderTrackingStep"(id,"orderId",title,"dateLabel",completed,description,"sortOrder","createdAt")
      values(gen_random_uuid()::text,v_order.id,v_label,v_date,v_status<>'failed',v_reason,v_sort,v_now);

  elsif p_action='cancel' then
    if v_actor.role<>'BUYER' or v_order."buyerId"<>v_actor.id then raise exception 'Order not found' using errcode='42501'; end if;
    if v_order.status not in ('pending_order','pending_payment','pending_verification') then raise exception 'This order can no longer be cancelled' using errcode='P0001'; end if;
    update public."Order" set status='cancelled',"updatedAt"=v_now where id=v_order.id;
    for v_item in select * from public."OrderItem" where "orderId"=v_order.id loop
      update public."Product" set "stockQuantity"="stockQuantity"+v_item.quantity,"updatedAt"=v_now where id=v_item."productId";
    end loop;
    insert into public."OrderTrackingStep"(id,"orderId",title,"dateLabel",completed,description,"sortOrder","createdAt")
      values(gen_random_uuid()::text,v_order.id,'Order Cancelled',v_date,true,'Order cancelled by buyer before fulfillment.',10,v_now);

  elsif p_action='payment_verification' then
    if v_actor.role<>'SUPER_ADMIN' then raise exception 'Admin permission required' using errcode='42501'; end if;
    if v_order."paymentMethod"<>'opay' or v_order.status<>'pending_verification' or v_payment->>'confirmedByBuyer'<>'true' or coalesce(v_payment->>'receiptPath','')='' then
      raise exception 'Order is not awaiting OPay payment verification' using errcode='P0001';
    end if;
    if v_decision not in ('approve','reject') then raise exception 'Invalid decision' using errcode='22023'; end if;
    if v_decision='reject' and length(trim(coalesce(p_payload->>'adminNotes','')))<2 then raise exception 'A reason is required to reject payment' using errcode='22023'; end if;
    v_payment:=v_payment||jsonb_build_object('verifiedByAdmin',v_decision='approve','verifiedAt',v_now,'adminNotes',p_payload->>'adminNotes');
    update public."Order" set status=case when v_decision='approve' then 'payment_confirmed'::"OrderStatus" else 'rejected'::"OrderStatus" end,
      "paymentConfirmation"=v_payment,"adminRejectionReason"=case when v_decision='reject' then p_payload->>'adminNotes' else null end,"updatedAt"=v_now where id=v_order.id;
    if v_decision='reject' then
      for v_item in select * from public."OrderItem" where "orderId"=v_order.id loop
        update public."Product" set "stockQuantity"="stockQuantity"+v_item.quantity,"updatedAt"=v_now where id=v_item."productId";
      end loop;
    end if;
    update public."OrderTrackingStep" set title=case when v_decision='approve' then 'Payment Confirmed' else 'Payment Rejected' end,
      "dateLabel"=v_date,completed=(v_decision='approve'),description=coalesce(p_payload->>'adminNotes','Payment verified by Super Admin.')
      where "orderId"=v_order.id and "sortOrder"=1;
  else
    raise exception 'Unsupported order action' using errcode='22023';
  end if;

  return v_order.id;
end;
$function$
