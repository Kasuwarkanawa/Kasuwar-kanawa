create table if not exists public."SpecialOfferCampaign" (
  id text primary key,
  title text not null check (char_length(btrim(title)) between 3 and 140),
  description text not null default '',
  "bannerImage" text,
  "productIds" text[] not null default '{}',
  "startsAt" timestamptz not null,
  "endsAt" timestamptz not null,
  status text not null default 'draft' check (status in ('draft','pending_approval','approved','scheduled','active','ended','rejected')),
  "adminNotes" text,
  "createdBy" text references public."User"(id) on delete set null,
  "approvedBy" text references public."User"(id) on delete set null,
  "approvedAt" timestamptz,
  "startedAt" timestamptz,
  "endedAt" timestamptz,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now(),
  constraint special_offer_campaign_dates check ("endsAt" > "startsAt")
);
create index if not exists special_offer_campaign_status_dates_idx
  on public."SpecialOfferCampaign"(status, "startsAt", "endsAt");
create index if not exists special_offer_campaign_created_idx
  on public."SpecialOfferCampaign"("createdAt" desc);
alter table public."SpecialOfferCampaign" enable row level security;
revoke all on public."SpecialOfferCampaign" from anon, authenticated;
grant all on public."SpecialOfferCampaign" to service_role;
