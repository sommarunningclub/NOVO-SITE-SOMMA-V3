-- Confra Insiders 2026: confirmação de quem não é Insider (terceiros).
--
-- Se o CPF não está em dados_insiders, a pessoa informa nome e e-mail e entra
-- em confra_insiders_2026_externos. O id dela ocupa o mesmo lugar do id do
-- Insider (insider_id) nas confirmações e nos pagamentos, por isso as chaves
-- estrangeiras para dados_insiders saem. O convidado passa a ter CPF.

create table if not exists public.confra_insiders_2026_externos (
  id uuid primary key default gen_random_uuid(),
  cpf text not null unique,
  nome text not null,
  email text,
  criado_em timestamptz not null default now()
);
alter table public.confra_insiders_2026_externos enable row level security;

alter table public.confra_insiders_2026
  drop constraint if exists confra_insiders_2026_insider_id_fkey;
alter table public.confra_insiders_2026
  add column if not exists externo boolean not null default false,
  add column if not exists convidado_cpf text;

alter table public.confra_insiders_2026_pagamentos
  drop constraint if exists confra_insiders_2026_pagamentos_insider_id_fkey;
