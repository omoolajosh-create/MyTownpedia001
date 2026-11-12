-- MyTownpedia Finance Secretary Desk
-- Financial records are private to administrators and intended for accountable bookkeeping.
create table if not exists public.financial_records (
  id uuid primary key default gen_random_uuid(),
  record_type text not null check (record_type in ('income', 'expense')),
  status text not null default 'draft' check (status in ('draft', 'verified', 'reconciled')),
  transaction_date date not null default current_date,
  amount numeric(14,2) not null check (amount > 0),
  currency text not null default 'NGN',
  category text not null,
  description text not null,
  counterparty text,
  payment_method text,
  reference_number text,
  receipt_url text,
  notes text,
  created_by uuid not null references auth.users(id) on delete restrict,
  verified_by uuid references auth.users(id) on delete set null,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.financial_records enable row level security;

drop policy if exists "Admins can manage financial records" on public.financial_records;
create policy "Admins can manage financial records"
  on public.financial_records for all
  to authenticated
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

create index if not exists idx_financial_records_date on public.financial_records(transaction_date desc);
create index if not exists idx_financial_records_type on public.financial_records(record_type);
create index if not exists idx_financial_records_status on public.financial_records(status);
create index if not exists idx_financial_records_category on public.financial_records(category);

 drop trigger if exists set_financial_records_updated_at on public.financial_records;
 create trigger set_financial_records_updated_at
   before update on public.financial_records
   for each row execute function public.update_updated_at_column();
