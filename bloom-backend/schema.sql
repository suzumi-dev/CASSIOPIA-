-- OPTIONAL. Only needed when you switch from the in-memory store to Supabase.
-- Run once in the Supabase SQL editor. RLS is ON with no policies, so only the backend
-- (service_role key) can touch these tables.

create table cases (
  id                  text primary key,
  token_hash          text not null,
  story_salt          text not null,
  story_iv            text not null,
  story_ct            text not null,
  services            text[] not null,
  contact_preference  text not null default 'In the app only',
  step                int  not null default 0,
  funded              boolean not null default false,
  messages            jsonb not null default '[]',
  created_at          bigint not null default (extract(epoch from now()) * 1000)::bigint
);

create table vault_items (
  vault_hash    text not null,
  client_id     text not null,
  kind          text not null check (kind in ('note','photo')),
  name          text not null,
  content_hash  text not null,
  client_ts     bigint not null,
  salt          text not null,
  iv            text not null,
  ct            text not null,
  received_at   bigint not null default (extract(epoch from now()) * 1000)::bigint,
  primary key (vault_hash, client_id)
);

create table services (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  category    text not null check (category in ('Health','Legal','Counseling','Shelter')),
  area        text not null,
  note        text not null default '',
  is_open     boolean not null default true
);

create table referrals (
  id          uuid primary key default gen_random_uuid(),
  case_id     text not null references cases(id) on delete cascade,
  service_id  uuid not null references services(id),
  status      text not null default 'pending'
              check (status in ('pending','acknowledged','scheduled','completed','declined')),
  notes       text,
  updated_at  bigint not null default (extract(epoch from now()) * 1000)::bigint
);

create table emergency_alerts (
  id             uuid primary key default gen_random_uuid(),
  lat            double precision,
  lng            double precision,
  accuracy_m     real,
  contact_count  int not null,
  created_at     bigint not null default (extract(epoch from now()) * 1000)::bigint
);

alter table cases            enable row level security;
alter table vault_items      enable row level security;
alter table services         enable row level security;
alter table referrals        enable row level security;
alter table emergency_alerts enable row level security;

insert into services (name, category, area, note, is_open) values
 ('Gandhi Memorial Hospital','Health','Addis Ababa','One-Stop Center',true),
 ('Menelik II Hospital','Health','Addis Ababa','One-Stop Center',true),
 ('Tirunesh Beijing Hospital','Health','Addis Ababa','One-Stop Center',false),
 ('Ethiopian Women Lawyers Association','Legal','Addis Ababa','Free legal aid',true),
 ('Sample counseling center','Counseling','Addis Ababa','Free sessions',true),
 ('Sample safe shelter','Shelter','Location kept private','Full this week',false);
