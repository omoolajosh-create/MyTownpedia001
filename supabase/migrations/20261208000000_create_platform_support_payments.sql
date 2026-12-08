-- MyTownpedia platform-support payments
-- Keeps gifts for the platform separate from community campaign donations.
create table if not exists public.platform_support_payments (
  id uuid primary key default gen_random_uuid(),
  amount numeric(14,2) not null check (amount > 0),
  currency text not null default 'NGN',
  donor_name text,
  donor_email text not null,
  donor_message text,
  is_anonymous boolean not null default false,
  payment_status text not null default 'pending' check (payment_status in ('pending', 'paid', 'failed', 'refunded')),
  payment_reference text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.platform_support_payments enable row level security;

drop policy if exists "Admins can manage platform support payments" on public.platform_support_payments;
create policy "Admins can manage platform support payments"
  on public.platform_support_payments for all
  to authenticated
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

create index if not exists idx_platform_support_payments_status
  on public.platform_support_payments(payment_status);
create index if not exists idx_platform_support_payments_created_at
  on public.platform_support_payments(created_at desc);

drop trigger if exists set_platform_support_payments_updated_at on public.platform_support_payments;
create trigger set_platform_support_payments_updated_at
  before update on public.platform_support_payments
  for each row execute function public.update_updated_at_column();
