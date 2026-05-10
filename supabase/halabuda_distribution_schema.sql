create extension if not exists pgcrypto;

create table if not exists public.purchases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_type text not null check (plan_type in ('single', 'ep', 'album')),
  status text not null default 'pending' check (status in ('pending', 'paid', 'used')),
  price numeric not null,
  currency text not null default 'USD',
  created_at timestamptz not null default now(),
  paid_at timestamptz null,
  used_at timestamptz null
);

create table if not exists public.releases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  purchase_id uuid not null references public.purchases(id) on delete restrict,
  release_type text not null check (release_type in ('single', 'ep', 'album')),
  status text not null default 'draft' check (status in ('draft', 'submitted', 'review', 'approved', 'rejected', 'delivered')),
  artist_name text null,
  release_title text null,
  primary_genre text null,
  secondary_genre text null,
  language text null,
  release_date date null,
  explicit_content boolean not null default false,
  copyright_owner text null,
  phonogram_copyright_owner text null,
  label_name text null,
  upc text null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.tracks (
  id uuid primary key default gen_random_uuid(),
  release_id uuid not null references public.releases(id) on delete cascade,
  track_number int not null,
  track_title text null,
  artist_name text null,
  featured_artists text null,
  version_info text null,
  isrc text null,
  explicit_content boolean not null default false,
  lyrics text null,
  audio_url text null,
  created_at timestamptz not null default now()
);

create unique index if not exists releases_purchase_id_unique
on public.releases(purchase_id);

alter table public.releases alter column artist_name drop not null;
alter table public.releases alter column release_title drop not null;
alter table public.releases alter column primary_genre drop not null;
alter table public.releases alter column language drop not null;
alter table public.releases alter column release_date drop not null;
alter table public.releases alter column copyright_owner drop not null;
alter table public.releases alter column phonogram_copyright_owner drop not null;

alter table public.tracks alter column track_title drop not null;
alter table public.tracks alter column artist_name drop not null;
alter table public.tracks alter column audio_url drop not null;

create table if not exists public.release_assets (
  id uuid primary key default gen_random_uuid(),
  release_id uuid not null references public.releases(id) on delete cascade,
  asset_type text not null check (asset_type in ('cover', 'audio')),
  file_url text not null,
  storage_path text null,
  file_name text not null,
  mime_type text not null,
  file_size bigint not null,
  created_at timestamptz not null default now()
);

alter table public.release_assets
add column if not exists storage_path text null;

create table if not exists public.service_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  service_type text not null check (service_type in ('mixing_mastering')),
  plan_type text not null check (plan_type in ('basic_mix', 'halabuda_mix')),
  status text not null default 'paid' check (status in ('paid', 'draft', 'submitted', 'accepted', 'in_progress', 'needs_changes', 'completed', 'rejected', 'cancelled')),
  price numeric not null,
  currency text not null default 'USD',
  customer_name text null,
  customer_avatar text null,
  brief_text text null,
  reference_links text null,
  track_title text null,
  artist_name text null,
  desired_sound text null,
  deadline date null,
  archive_url text null,
  archive_file_name text null,
  archive_mime_type text null,
  archive_file_size bigint null,
  admin_notes text null,
  assigned_engineer_id uuid null references auth.users(id) on delete set null,
  assigned_engineer_name text null,
  accepted_at timestamptz null,
  started_at timestamptz null,
  completed_at timestamptz null,
  rejected_at timestamptz null,
  deadline_text text null,
  created_at timestamptz not null default now(),
  paid_at timestamptz null,
  submitted_at timestamptz null,
  updated_at timestamptz not null default now()
);

alter table public.service_orders
drop constraint if exists service_orders_status_check;

alter table public.service_orders
add constraint service_orders_status_check
check (status in ('paid', 'draft', 'submitted', 'accepted', 'in_progress', 'needs_changes', 'completed', 'rejected', 'cancelled'));

alter table public.service_orders add column if not exists assigned_engineer_id uuid null references auth.users(id) on delete set null;
alter table public.service_orders add column if not exists assigned_engineer_name text null;
alter table public.service_orders add column if not exists accepted_at timestamptz null;
alter table public.service_orders add column if not exists started_at timestamptz null;
alter table public.service_orders add column if not exists completed_at timestamptz null;
alter table public.service_orders add column if not exists rejected_at timestamptz null;
alter table public.service_orders add column if not exists deadline_text text null;
alter table public.service_orders add column if not exists customer_name text null;
alter table public.service_orders add column if not exists customer_avatar text null;

update public.service_orders
set deadline_text = case
  when plan_type = 'halabuda_mix' then '1–3 дня'
  else '4–7 дней'
end
where deadline_text is null;

create table if not exists public.staff_users (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  email text not null,
  role text not null check (role in ('admin', 'engineer')),
  display_name text null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique(user_id)
);

create or replace function public.get_my_staff_profile()
returns table (
  id uuid,
  user_id uuid,
  email text,
  role text,
  display_name text,
  is_active boolean,
  created_at timestamptz
) as $$
begin
  return query
  select
    staff_users.id,
    staff_users.user_id,
    staff_users.email,
    staff_users.role,
    staff_users.display_name,
    staff_users.is_active,
    staff_users.created_at
  from public.staff_users
  where staff_users.user_id = auth.uid()
    and staff_users.is_active = true
  limit 1;
end;
$$ language plpgsql security definer set search_path = public;

grant execute on function public.get_my_staff_profile() to authenticated;

create or replace function public.staff_update_service_order_status(
  p_order_id uuid,
  p_status text,
  p_admin_notes text default null
)
returns public.service_orders
language plpgsql
security definer
set search_path = public
as $$
declare
  staff_record public.staff_users%rowtype;
  updated_order public.service_orders%rowtype;
begin
  select *
  into staff_record
  from public.staff_users
  where user_id = auth.uid()
    and is_active = true
    and role in ('engineer', 'admin')
  limit 1;

  if staff_record.user_id is null then
    raise exception 'Нет доступа к изменению заявок';
  end if;

  if p_status = 'in_progress' then
    update public.service_orders
    set status = 'in_progress',
        assigned_engineer_id = staff_record.user_id,
        assigned_engineer_name = coalesce(staff_record.display_name, staff_record.email),
        started_at = coalesce(started_at, now())
    where id = p_order_id
      and status = 'submitted'
      and assigned_engineer_id is null
    returning * into updated_order;
  elsif p_status = 'rejected' then
    update public.service_orders
    set status = 'rejected',
        admin_notes = coalesce(nullif(p_admin_notes, ''), 'Заказ отклонён без указания причины.'),
        rejected_at = coalesce(rejected_at, now())
    where id = p_order_id
      and (
        status = 'submitted'
        or assigned_engineer_id = staff_record.user_id
        or staff_record.role = 'admin'
      )
    returning * into updated_order;
  elsif p_status = 'needs_changes' then
    update public.service_orders
    set status = 'needs_changes',
        admin_notes = p_admin_notes
    where id = p_order_id
      and (assigned_engineer_id = staff_record.user_id or staff_record.role = 'admin')
    returning * into updated_order;
  else
    raise exception 'Недоступный статус: %', p_status;
  end if;

  if updated_order.id is null then
    raise exception 'Заказ не найден или уже принят другим звукарём';
  end if;

  return updated_order;
end;
$$;

grant execute on function public.staff_update_service_order_status(uuid, text, text) to authenticated;

create or replace function public.confirm_service_order_completion(p_order_id uuid)
returns public.service_orders
language plpgsql
security definer
set search_path = public
as $$
declare
  updated_order public.service_orders%rowtype;
begin
  update public.service_orders
  set status = 'completed',
      completed_at = coalesce(completed_at, now())
  where id = p_order_id
    and user_id = auth.uid()
    and status in ('accepted', 'in_progress', 'needs_changes')
  returning * into updated_order;

  if updated_order.id is null then
    raise exception 'Заказ не найден или уже закрыт';
  end if;

  return updated_order;
end;
$$;

grant execute on function public.confirm_service_order_completion(uuid) to authenticated;

create table if not exists public.service_order_messages (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.service_orders(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  sender_role text not null check (sender_role in ('user', 'engineer', 'admin')),
  message text not null,
  created_at timestamptz not null default now()
);

create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists set_releases_updated_at on public.releases;
create trigger set_releases_updated_at
before update on public.releases
for each row execute function public.set_updated_at();

drop trigger if exists set_service_orders_updated_at on public.service_orders;
create trigger set_service_orders_updated_at
before update on public.service_orders
for each row execute function public.set_updated_at();

create or replace function public.is_admin()
returns boolean as $$
begin
  return coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'
    or coalesce(auth.jwt() -> 'user_metadata' ->> 'role', '') = 'admin';
end;
$$ language plpgsql security definer;

create or replace function public.has_staff_role(required_roles text[] default array['engineer', 'admin'])
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.staff_users
    where user_id = auth.uid()
      and is_active = true
      and role = any(required_roles)
  );
$$;

grant execute on function public.has_staff_role(text[]) to authenticated;

alter table public.purchases enable row level security;
alter table public.releases enable row level security;
alter table public.tracks enable row level security;
alter table public.release_assets enable row level security;
alter table public.service_orders enable row level security;
alter table public.staff_users enable row level security;
alter table public.service_order_messages enable row level security;

drop policy if exists "Users can read own purchases" on public.purchases;
create policy "Users can read own purchases"
on public.purchases for select
using (auth.uid() = user_id);

drop policy if exists "Users can create own purchases" on public.purchases;
create policy "Users can create own purchases"
on public.purchases for insert
with check (auth.uid() = user_id);

drop policy if exists "Users can update own purchases" on public.purchases;
create policy "Users can update own purchases"
on public.purchases for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "Users can read own releases" on public.releases;
create policy "Users can read own releases"
on public.releases for select
using (auth.uid() = user_id);

drop policy if exists "Users can create own releases" on public.releases;
create policy "Users can create own releases"
on public.releases for insert
with check (
  auth.uid() = user_id
  and exists (
    select 1 from public.purchases
    where purchases.id = purchase_id
      and purchases.user_id = auth.uid()
  )
);

drop policy if exists "Users can update own releases" on public.releases;
create policy "Users can update own releases"
on public.releases for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "Users can read tracks from own releases" on public.tracks;
create policy "Users can read tracks from own releases"
on public.tracks for select
using (
  exists (
    select 1 from public.releases
    where releases.id = tracks.release_id
      and releases.user_id = auth.uid()
  )
);

drop policy if exists "Users can create tracks for own releases" on public.tracks;
create policy "Users can create tracks for own releases"
on public.tracks for insert
with check (
  exists (
    select 1 from public.releases
    where releases.id = tracks.release_id
      and releases.user_id = auth.uid()
  )
);

drop policy if exists "Users can delete tracks from own releases" on public.tracks;
create policy "Users can delete tracks from own releases"
on public.tracks for delete
using (
  exists (
    select 1 from public.releases
    where releases.id = tracks.release_id
      and releases.user_id = auth.uid()
  )
);

drop policy if exists "Users can read assets from own releases" on public.release_assets;
create policy "Users can read assets from own releases"
on public.release_assets for select
using (
  exists (
    select 1 from public.releases
    where releases.id = release_assets.release_id
      and releases.user_id = auth.uid()
  )
);

drop policy if exists "Users can create assets for own releases" on public.release_assets;
create policy "Users can create assets for own releases"
on public.release_assets for insert
with check (
  exists (
    select 1 from public.releases
    where releases.id = release_assets.release_id
      and releases.user_id = auth.uid()
  )
);

drop policy if exists "Users can update assets from own releases" on public.release_assets;
create policy "Users can update assets from own releases"
on public.release_assets for update
using (
  exists (
    select 1 from public.releases
    where releases.id = release_assets.release_id
      and releases.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1 from public.releases
    where releases.id = release_assets.release_id
      and releases.user_id = auth.uid()
  )
);

drop policy if exists "Users can delete assets from own releases" on public.release_assets;
create policy "Users can delete assets from own releases"
on public.release_assets for delete
using (
  exists (
    select 1 from public.releases
    where releases.id = release_assets.release_id
      and releases.user_id = auth.uid()
  )
);

drop policy if exists "Users can read own service orders" on public.service_orders;
create policy "Users can read own service orders"
on public.service_orders for select
using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Users can create own service orders" on public.service_orders;
create policy "Users can create own service orders"
on public.service_orders for insert
with check (auth.uid() = user_id);

drop policy if exists "Users can update own service drafts" on public.service_orders;
create policy "Users can update own service drafts"
on public.service_orders for update
using (auth.uid() = user_id and status in ('paid', 'draft'))
with check (auth.uid() = user_id and status in ('paid', 'draft', 'submitted'));

drop policy if exists "Admins can update service orders" on public.service_orders;
create policy "Admins can update service orders"
on public.service_orders for update
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "Staff can read own staff profile" on public.staff_users;
create policy "Staff can read own staff profile"
on public.staff_users for select
using (auth.uid() = user_id);

drop policy if exists "Admins can manage staff users" on public.staff_users;
create policy "Admins can manage staff users"
on public.staff_users for all
using (public.has_staff_role(array['admin']))
with check (public.has_staff_role(array['admin']));

drop policy if exists "Engineers can read submitted and assigned service orders" on public.service_orders;
create policy "Engineers can read submitted and assigned service orders"
on public.service_orders for select
using (
  public.has_staff_role(array['engineer', 'admin'])
  and (
    status = 'submitted'
    or assigned_engineer_id = auth.uid()
    or public.has_staff_role(array['admin'])
  )
);

drop policy if exists "Engineers can update submitted or assigned service orders" on public.service_orders;
create policy "Engineers can update submitted or assigned service orders"
on public.service_orders for update
using (
  public.has_staff_role(array['engineer', 'admin'])
  and (
    status = 'submitted'
    or assigned_engineer_id = auth.uid()
    or public.has_staff_role(array['admin'])
  )
)
with check (
  public.has_staff_role(array['engineer', 'admin'])
);

drop policy if exists "Users and staff can read order messages" on public.service_order_messages;
create policy "Users and staff can read order messages"
on public.service_order_messages for select
using (
  exists (
    select 1 from public.service_orders
    where service_orders.id = service_order_messages.order_id
      and (
        service_orders.user_id = auth.uid()
        or service_orders.assigned_engineer_id = auth.uid()
        or public.has_staff_role(array['admin'])
      )
  )
);

drop policy if exists "Users and staff can create order messages" on public.service_order_messages;
create policy "Users and staff can create order messages"
on public.service_order_messages for insert
with check (
  auth.uid() = sender_id
  and exists (
    select 1 from public.service_orders
    where service_orders.id = service_order_messages.order_id
      and (
        service_orders.user_id = auth.uid()
        or service_orders.assigned_engineer_id = auth.uid()
        or public.has_staff_role(array['admin'])
      )
      and service_orders.status in ('accepted', 'in_progress', 'needs_changes', 'completed')
  )
);

insert into storage.buckets (id, name, public)
values ('release-covers', 'release-covers', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('release-audio', 'release-audio', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('service-files', 'service-files', true)
on conflict (id) do nothing;

update storage.buckets
set file_size_limit = 2147483648
where id = 'service-files';

drop policy if exists "Users can upload own cover files" on storage.objects;
create policy "Users can upload own cover files"
on storage.objects for insert
with check (
  bucket_id = 'release-covers'
  and auth.uid()::text = (storage.foldername(name))[1]
);

drop policy if exists "Users can read own cover files" on storage.objects;
create policy "Users can read own cover files"
on storage.objects for select
using (
  bucket_id = 'release-covers'
  and auth.uid()::text = (storage.foldername(name))[1]
);

drop policy if exists "Users can update own cover files" on storage.objects;
create policy "Users can update own cover files"
on storage.objects for update
using (
  bucket_id = 'release-covers'
  and auth.uid()::text = (storage.foldername(name))[1]
)
with check (
  bucket_id = 'release-covers'
  and auth.uid()::text = (storage.foldername(name))[1]
);

drop policy if exists "Users can delete own cover files" on storage.objects;
create policy "Users can delete own cover files"
on storage.objects for delete
using (
  bucket_id = 'release-covers'
  and auth.uid()::text = (storage.foldername(name))[1]
);

drop policy if exists "Users can upload own audio files" on storage.objects;
create policy "Users can upload own audio files"
on storage.objects for insert
with check (
  bucket_id = 'release-audio'
  and auth.uid()::text = (storage.foldername(name))[1]
);

drop policy if exists "Users can read own audio files" on storage.objects;
create policy "Users can read own audio files"
on storage.objects for select
using (
  bucket_id = 'release-audio'
  and auth.uid()::text = (storage.foldername(name))[1]
);

drop policy if exists "Users can update own audio files" on storage.objects;
create policy "Users can update own audio files"
on storage.objects for update
using (
  bucket_id = 'release-audio'
  and auth.uid()::text = (storage.foldername(name))[1]
)
with check (
  bucket_id = 'release-audio'
  and auth.uid()::text = (storage.foldername(name))[1]
);

drop policy if exists "Users can delete own audio files" on storage.objects;
create policy "Users can delete own audio files"
on storage.objects for delete
using (
  bucket_id = 'release-audio'
  and auth.uid()::text = (storage.foldername(name))[1]
);

drop policy if exists "Users can upload own service files" on storage.objects;
create policy "Users can upload own service files"
on storage.objects for insert
with check (
  bucket_id = 'service-files'
  and auth.uid()::text = (storage.foldername(name))[1]
);

drop policy if exists "Users can read own service files" on storage.objects;
create policy "Users can read own service files"
on storage.objects for select
using (
  bucket_id = 'service-files'
  and (auth.uid()::text = (storage.foldername(name))[1] or public.is_admin())
);

drop policy if exists "Staff can read submitted service files" on storage.objects;
create policy "Staff can read submitted service files"
on storage.objects for select
using (
  bucket_id = 'service-files'
  and exists (
    select 1 from public.service_orders
    where service_orders.id::text = (storage.foldername(name))[2]
      and (
        service_orders.status = 'submitted'
        or service_orders.assigned_engineer_id = auth.uid()
        or public.is_admin()
      )
      and exists (
        select 1 from public.staff_users
        where staff_users.user_id = auth.uid()
          and staff_users.is_active = true
          and staff_users.role in ('engineer', 'admin')
      )
  )
);

drop policy if exists "Users can update own service files" on storage.objects;
create policy "Users can update own service files"
on storage.objects for update
using (
  bucket_id = 'service-files'
  and auth.uid()::text = (storage.foldername(name))[1]
)
with check (
  bucket_id = 'service-files'
  and auth.uid()::text = (storage.foldername(name))[1]
);

drop policy if exists "Users can delete own service files" on storage.objects;
create policy "Users can delete own service files"
on storage.objects for delete
using (
  bucket_id = 'service-files'
  and auth.uid()::text = (storage.foldername(name))[1]
);

alter table public.releases
add column if not exists admin_notes text;

drop policy if exists "Admins can read all distribution releases" on public.releases;
create policy "Admins can read all distribution releases"
on public.releases for select
using (public.has_staff_role(array['admin']));

drop policy if exists "Admins can read all distribution tracks" on public.tracks;
create policy "Admins can read all distribution tracks"
on public.tracks for select
using (public.has_staff_role(array['admin']));

drop policy if exists "Admins can read all distribution assets" on public.release_assets;
create policy "Admins can read all distribution assets"
on public.release_assets for select
using (public.has_staff_role(array['admin']));

create or replace function public.admin_update_distribution_release_status(
  p_release_id uuid,
  p_status text,
  p_admin_notes text default null
)
returns public.releases
language plpgsql
security definer
set search_path = public
as $$
declare
  updated_release public.releases%rowtype;
begin
  if not public.has_staff_role(array['admin']) then
    raise exception 'Нет доступа к админке дистрибуции';
  end if;

  if p_status not in ('review', 'approved', 'rejected', 'delivered') then
    raise exception 'Неверный статус заявки на дистрибуцию: %', p_status;
  end if;

  update public.releases
  set
    status = p_status,
    admin_notes = case
      when p_status = 'rejected' then coalesce(nullif(p_admin_notes, ''), 'Заявка отклонена без причины.')
      when p_admin_notes is not null then p_admin_notes
      else admin_notes
    end,
    updated_at = now()
  where id = p_release_id
    and status in ('submitted', 'review', 'approved', 'rejected', 'delivered')
  returning * into updated_release;

  if updated_release.id is null then
    raise exception 'Заявка на дистрибуцию не найдена';
  end if;

  return updated_release;
end;
$$;

grant execute on function public.admin_update_distribution_release_status(uuid, text, text) to authenticated;
notify pgrst, 'reload schema';

alter table public.purchases
add column if not exists stripe_checkout_session_id text,
add column if not exists payment_provider text,
add column if not exists payment_id text;

alter table public.service_orders
add column if not exists stripe_checkout_session_id text,
add column if not exists payment_provider text,
add column if not exists payment_id text;

create unique index if not exists purchases_stripe_checkout_session_id_unique
on public.purchases(stripe_checkout_session_id)
where stripe_checkout_session_id is not null;

create unique index if not exists service_orders_stripe_checkout_session_id_unique
on public.service_orders(stripe_checkout_session_id)
where stripe_checkout_session_id is not null;

create table if not exists public.user_balances (
  user_id uuid primary key references auth.users(id) on delete cascade,
  balance numeric not null default 0,
  currency text not null default 'USD',
  updated_at timestamp with time zone not null default now()
);

create table if not exists public.balance_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  amount numeric not null,
  currency text not null default 'USD',
  transaction_type text not null default 'topup',
  status text not null default 'paid',
  stripe_checkout_session_id text,
  payment_provider text,
  payment_id text,
  created_at timestamp with time zone not null default now()
);

create unique index if not exists balance_transactions_stripe_checkout_session_id_unique
on public.balance_transactions(stripe_checkout_session_id)
where stripe_checkout_session_id is not null;

create table if not exists public.payment_events (
  id uuid primary key default gen_random_uuid(),
  stripe_event_id text not null unique,
  event_type text not null,
  payload jsonb not null,
  created_at timestamp with time zone not null default now()
);

alter table public.user_balances enable row level security;
alter table public.balance_transactions enable row level security;
alter table public.payment_events enable row level security;

drop policy if exists "Users can read own balance" on public.user_balances;
create policy "Users can read own balance"
on public.user_balances for select
using (auth.uid() = user_id);

drop policy if exists "Admins can read all balances" on public.user_balances;
create policy "Admins can read all balances"
on public.user_balances for select
using (public.has_staff_role(array['admin']));

drop policy if exists "Users can read own balance transactions" on public.balance_transactions;
create policy "Users can read own balance transactions"
on public.balance_transactions for select
using (auth.uid() = user_id);

drop policy if exists "Admins can read all balance transactions" on public.balance_transactions;
create policy "Admins can read all balance transactions"
on public.balance_transactions for select
using (public.has_staff_role(array['admin']));

create or replace function public.increment_user_balance(
  p_user_id uuid,
  p_amount numeric
)
returns public.user_balances
language plpgsql
security definer
set search_path = public
as $$
declare
  updated_balance public.user_balances%rowtype;
begin
  insert into public.user_balances (user_id, balance, currency, updated_at)
  values (p_user_id, p_amount, 'USD', now())
  on conflict (user_id) do update
  set
    balance = public.user_balances.balance + excluded.balance,
    updated_at = now()
  returning * into updated_balance;

  return updated_balance;
end;
$$;

grant execute on function public.increment_user_balance(uuid, numeric) to service_role;
notify pgrst, 'reload schema';
