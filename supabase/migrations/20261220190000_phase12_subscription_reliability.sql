-- Phase 12: subscription lifecycle integrity, plan-specific grace periods and scheduled expiry.
create unique index if not exists "SellerSubscription_one_pending_per_seller_idx"
  on public."SellerSubscription" ("sellerId")
  where "status" in ('pending_payment','pending_approval');
create unique index if not exists "SellerSubscription_one_active_per_seller_idx"
  on public."SellerSubscription" ("sellerId")
  where "status" in ('active','grace');

create or replace function public.process_seller_subscription_expiry()
returns integer
language plpgsql
security invoker
set search_path = public
as $$
declare
  affected integer := 0;
  total_affected integer := 0;
begin
  with transitioned as (
    update public."SellerSubscription" s
    set status = 'grace',
        "graceEndsAt" = coalesce(s."graceEndsAt", s."expiresAt" + make_interval(days => coalesce(p."graceDays", 7))),
        "updatedAt" = now()
    from public."SellerSubscriptionPlan" p
    where p.id = s."planId"
      and s.status = 'active'
      and s."expiresAt" <= now()
    returning s.id, s."sellerId", s."expiresAt", s."graceEndsAt", coalesce(p."graceDays", 7) as grace_days
  )
  insert into public."UserNotification" ("id", "userId", "type", "title", "message", "data", "dedupeKey", "createdAt")
  select gen_random_uuid()::text, t."sellerId", 'subscription_grace', 'Subscription grace period started',
         'Your subscription has expired. You have ' || t.grace_days || ' day(s) to renew before your products are hidden.',
         jsonb_build_object('subscriptionId', t.id, 'expiresAt', t."expiresAt", 'graceEndsAt', t."graceEndsAt", 'graceDays', t.grace_days),
         'subscription:' || t.id || ':grace', now()
  from transitioned t
  on conflict ("userId", "dedupeKey") where "dedupeKey" is not null do nothing;
  get diagnostics affected = row_count;
  total_affected := total_affected + affected;

  with transitioned as (
    update public."SellerSubscription" s
    set status = 'expired', "updatedAt" = now()
    where s.status = 'grace' and s."graceEndsAt" <= now()
    returning s.id, s."sellerId", s."graceEndsAt"
  )
  insert into public."UserNotification" ("id", "userId", "type", "title", "message", "data", "dedupeKey", "createdAt")
  select gen_random_uuid()::text, t."sellerId", 'subscription_expired', 'Subscription expired',
         'Your grace period has ended. Your products are hidden from the public marketplace until your subscription is renewed and approved.',
         jsonb_build_object('subscriptionId', t.id, 'graceEndsAt', t."graceEndsAt"),
         'subscription:' || t.id || ':expired', now()
  from transitioned t
  on conflict ("userId", "dedupeKey") where "dedupeKey" is not null do nothing;
  get diagnostics affected = row_count;
  total_affected := total_affected + affected;
  return total_affected;
end;
$$;

revoke all on function public.process_seller_subscription_expiry() from public, anon, authenticated;
grant execute on function public.process_seller_subscription_expiry() to service_role;

create or replace function public.activate_seller_subscription(
  p_subscription_id text,
  p_admin_id text,
  p_mode text
)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_seller_id text;
  v_sub public."SellerSubscription"%rowtype;
  v_plan public."SellerSubscriptionPlan"%rowtype;
  v_now timestamptz := clock_timestamp();
  v_start timestamptz;
  v_seller jsonb;
begin
  if p_mode not in ('approve', 'renew') then
    raise exception 'Unsupported subscription action.' using errcode = '22023';
  end if;

  select s."sellerId" into v_seller_id
  from public."SellerSubscription" s
  where s.id = p_subscription_id;
  if not found then
    raise exception 'Subscription request not found.' using errcode = 'P0002';
  end if;

  -- Serialize all activations/renewals for this seller before changing any subscription rows.
  perform 1 from public."User" u where u.id = v_seller_id for update;
  if not found then
    raise exception 'Seller account not found.' using errcode = 'P0002';
  end if;

  select * into v_sub
  from public."SellerSubscription" s
  where s.id = p_subscription_id and s."sellerId" = v_seller_id
  for update;
  if not found then
    raise exception 'Subscription request not found.' using errcode = 'P0002';
  end if;

  if p_mode = 'approve' and v_sub.status not in ('pending_payment', 'pending_approval') then
    raise exception 'Only pending subscription requests can be approved.' using errcode = 'P0001';
  end if;
  if p_mode = 'renew' and v_sub.status not in ('active', 'grace', 'expired') then
    raise exception 'Only active, grace or expired subscriptions can be renewed.' using errcode = 'P0001';
  end if;

  select * into v_plan from public."SellerSubscriptionPlan" p where p.id = v_sub."planId";
  if not found or v_plan."durationDays" is null then
    raise exception 'A valid subscription plan is required before activation.' using errcode = 'P0001';
  end if;

  if p_mode = 'approve' then
    v_start := v_now;
  else
    v_start := greatest(coalesce(v_sub."expiresAt", v_now), v_now);
  end if;

  update public."SellerSubscription"
  set status = 'cancelled', "updatedAt" = v_now
  where "sellerId" = v_seller_id
    and id <> p_subscription_id
    and status in ('active', 'grace');

  update public."SellerSubscription"
  set status = 'active',
      "startsAt" = v_start,
      "expiresAt" = v_start + make_interval(days => v_plan."durationDays"),
      "graceEndsAt" = null,
      "approvedBy" = p_admin_id,
      "approvedAt" = v_now,
      "updatedAt" = v_now
  where id = p_subscription_id
  returning * into v_sub;

  select jsonb_build_object(
    'id', u.id, 'fullName', u."fullName", 'businessName', u."businessName",
    'email', u.email, 'phone', u.phone
  ) into v_seller
  from public."User" u where u.id = v_seller_id;

  return to_jsonb(v_sub) || jsonb_build_object('plan', to_jsonb(v_plan), 'seller', coalesce(v_seller, '{}'::jsonb));
end;
$$;

revoke all on function public.activate_seller_subscription(text, text, text) from public, anon, authenticated;
grant execute on function public.activate_seller_subscription(text, text, text) to service_role;

-- Run expiry even when no shopper or seller opens the marketplace.
do $$
begin
  if not exists (select 1 from cron.job where jobname = 'seller-subscription-expiry-daily') then
    perform cron.schedule(
      'seller-subscription-expiry-daily',
      '5 0 * * *',
      'select public.process_seller_subscription_expiry();'
    );
  end if;
end;
$$;
