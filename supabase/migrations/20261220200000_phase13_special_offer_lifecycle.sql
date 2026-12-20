-- Phase 13: serialize Special Offer lifecycle changes and run scheduled transitions independently of storefront traffic.

create index if not exists special_offer_active_product_ids_gin_idx
  on public."SpecialOfferCampaign" using gin ("productIds")
  where status = 'active';

create or replace function public.process_special_offer_campaigns()
returns integer
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_campaign record;
  v_product_id text;
  v_changed integer := 0;
  v_now timestamptz := clock_timestamp();
begin
  -- Serialize lifecycle workers and admin actions to avoid cross-campaign product-flag races.
  perform pg_advisory_xact_lock(7138241::bigint);

  -- Start due campaigns exactly once; row locks prevent overlapping workers.
  for v_campaign in
    select id, "productIds"
    from public."SpecialOfferCampaign"
    where status = 'scheduled'
      and "startsAt" <= v_now
      and "endsAt" > v_now
    order by "startsAt", id
    for update skip locked
  loop
    update public."SpecialOfferCampaign"
    set status = 'active',
        "startedAt" = coalesce("startedAt", v_now),
        "updatedAt" = v_now
    where id = v_campaign.id
      and status = 'scheduled'
      and "endsAt" > v_now;

    if found then
      update public."Product"
      set "isSpecialOffer" = true, "updatedAt" = v_now
      where id = any(coalesce(v_campaign."productIds", array[]::text[]))
        and "approvalStatus" = 'APPROVED';
      v_changed := v_changed + 1;
    end if;
  end loop;

  -- End active or missed scheduled campaigns; preserve flags for products
  -- that are still included in another live campaign.
  for v_campaign in
    select id, "productIds"
    from public."SpecialOfferCampaign"
    where status in ('active','scheduled')
      and "endsAt" <= v_now
    order by "endsAt", id
    for update skip locked
  loop
    update public."SpecialOfferCampaign"
    set status = 'ended',
        "endedAt" = coalesce("endedAt", v_now),
        "updatedAt" = v_now
    where id = v_campaign.id
      and status in ('active','scheduled')
      and "endsAt" <= v_now;

    if found then
      foreach v_product_id in array coalesce(v_campaign."productIds", array[]::text[])
      loop
        if not exists (
          select 1
          from public."SpecialOfferCampaign" other
          where other.id <> v_campaign.id
            and other.status = 'active'
            and other."startsAt" <= v_now
            and other."endsAt" > v_now
            and other."productIds" @> array[v_product_id]::text[]
        ) then
          update public."Product"
          set "isSpecialOffer" = false, "updatedAt" = v_now
          where id = v_product_id;
        end if;
      end loop;
      v_changed := v_changed + 1;
    end if;
  end loop;

  return v_changed;
end;
$$;

create or replace function public.transition_special_offer_campaign(
  p_campaign_id text,
  p_action text,
  p_admin_id text,
  p_admin_notes text default null
)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_campaign public."SpecialOfferCampaign"%rowtype;
  v_now timestamptz := clock_timestamp();
  v_product_id text;
begin
  -- Use the same transaction lock as the scheduler so product flags remain consistent.
  perform pg_advisory_xact_lock(7138241::bigint);

  if p_action is null or p_action not in ('approve','reject','start','end') then
    raise exception 'Unsupported Special Offer action.' using errcode = '22023';
  end if;

  select * into v_campaign
  from public."SpecialOfferCampaign"
  where id = p_campaign_id
  for update;

  if not found then
    raise exception 'Special Offer campaign not found.' using errcode = 'P0002';
  end if;

  if p_action = 'approve' then
    if v_campaign.status <> 'pending_approval' then
      raise exception 'Only campaigns awaiting approval can be approved.' using errcode = 'P0001';
    end if;
    update public."SpecialOfferCampaign"
    set status = case when "startsAt" > v_now then 'scheduled' else 'approved' end,
        "approvedBy" = p_admin_id,
        "approvedAt" = v_now,
        "adminNotes" = p_admin_notes,
        "updatedAt" = v_now
    where id = p_campaign_id
    returning * into v_campaign;

  elsif p_action = 'reject' then
    if v_campaign.status <> 'pending_approval' then
      raise exception 'Only campaigns awaiting approval can be rejected.' using errcode = 'P0001';
    end if;
    update public."SpecialOfferCampaign"
    set status = 'rejected',
        "approvedBy" = p_admin_id,
        "approvedAt" = v_now,
        "adminNotes" = coalesce(p_admin_notes, 'Rejected by administrator'),
        "updatedAt" = v_now
    where id = p_campaign_id
    returning * into v_campaign;

  elsif p_action = 'start' then
    if v_campaign.status not in ('approved','scheduled') then
      raise exception 'Approve this campaign before starting it.' using errcode = 'P0001';
    end if;
    if v_campaign."endsAt" <= v_now then
      raise exception 'This campaign has passed its end date.' using errcode = 'P0001';
    end if;

    if v_campaign."startsAt" > v_now then
      update public."SpecialOfferCampaign"
      set status = 'scheduled', "updatedAt" = v_now
      where id = p_campaign_id
      returning * into v_campaign;
    else
      update public."SpecialOfferCampaign"
      set status = 'active',
          "startedAt" = coalesce("startedAt", v_now),
          "updatedAt" = v_now
      where id = p_campaign_id
      returning * into v_campaign;

      update public."Product"
      set "isSpecialOffer" = true, "updatedAt" = v_now
      where id = any(coalesce(v_campaign."productIds", array[]::text[]))
        and "approvalStatus" = 'APPROVED';
    end if;

  elsif p_action = 'end' then
    if v_campaign.status not in ('active','scheduled','approved') then
      raise exception 'This campaign cannot be ended from its current status.' using errcode = 'P0001';
    end if;
    update public."SpecialOfferCampaign"
    set status = 'ended',
        "endedAt" = v_now,
        "updatedAt" = v_now
    where id = p_campaign_id
    returning * into v_campaign;

    foreach v_product_id in array coalesce(v_campaign."productIds", array[]::text[])
    loop
      if not exists (
        select 1
        from public."SpecialOfferCampaign" other
        where other.id <> p_campaign_id
          and other.status = 'active'
          and other."startsAt" <= v_now
          and other."endsAt" > v_now
          and other."productIds" @> array[v_product_id]::text[]
      ) then
        update public."Product"
        set "isSpecialOffer" = false, "updatedAt" = v_now
        where id = v_product_id;
      end if;
    end loop;
  end if;

  return to_jsonb(v_campaign);
end;
$$;

revoke all on function public.process_special_offer_campaigns() from public, anon, authenticated;
grant execute on function public.process_special_offer_campaigns() to service_role;
revoke all on function public.transition_special_offer_campaign(text,text,text,text) from public, anon, authenticated;
grant execute on function public.transition_special_offer_campaign(text,text,text,text) to service_role;

-- Reconcile due campaigns every minute even if no customer visits the store.
do $$
begin
  if not exists (
    select 1 from cron.job
    where jobname = 'special-offer-campaign-lifecycle-every-minute'
  ) then
    perform cron.schedule(
      'special-offer-campaign-lifecycle-every-minute',
      '* * * * *',
      'select public.process_special_offer_campaigns();'
    );
  end if;
end;
$$;
