-- CertChain schema
-- Module 3: Database and Backend APIs (Muhammad Sohaib Asim)
-- Run this in the Supabase SQL editor of a fresh project.

create table if not exists public.certificates (
  id text primary key,
  student_name text not null,
  roll_number text not null,
  degree text not null,
  department text not null,
  cgpa text not null,
  issue_date date not null,
  university text not null,
  status text not null default 'active' check (status in ('active', 'revoked')),
  revoke_reason text,
  revoked_at timestamptz,
  block_index integer not null unique,
  block_timestamp timestamptz not null,
  previous_hash text not null,
  hash text not null unique,
  nonce integer not null,
  difficulty integer not null default 2,
  merkle_root text not null,
  signature text not null,
  issuer_public_key text not null,
  issuer text not null,
  created_at timestamptz not null default now()
);

create index if not exists certificates_roll_number_idx
  on public.certificates (roll_number);
create index if not exists certificates_status_idx
  on public.certificates (status);
create index if not exists certificates_degree_idx
  on public.certificates (degree);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  at timestamptz not null default now(),
  actor text not null,
  action text not null,
  target text not null,
  result text not null check (result in ('success', 'failed', 'info')),
  details text not null default ''
);

create index if not exists audit_logs_at_idx
  on public.audit_logs (at desc);

create table if not exists public.verification_logs (
  id uuid primary key default gen_random_uuid(),
  at timestamptz not null default now(),
  certificate_id text not null,
  verdict text not null check (verdict in ('verified', 'revoked', 'fake', 'not-found')),
  checks jsonb not null default '{}'::jsonb
);

create index if not exists verification_logs_at_idx
  on public.verification_logs (at desc);

-- Row level security stays on with no public policies.
-- The Next.js server uses the service role key, which bypasses RLS.
-- The anon key therefore cannot read or write these tables directly,
-- so all access goes through the API routes where admin checks live.
alter table public.certificates enable row level security;
alter table public.audit_logs enable row level security;
alter table public.verification_logs enable row level security;
