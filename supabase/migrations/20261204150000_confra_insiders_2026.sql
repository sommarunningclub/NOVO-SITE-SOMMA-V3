-- Confra Insiders 2026 (sábado 12/12/2026, a partir das 11h).
--
-- Cada Insider (dados_insiders) entra com o CPF em /confra-insiders-2026,
-- confirma se vai e, se quiser, leva um convidado (nome e sobrenome), que pode
-- ser incluído ou trocado depois com o mesmo CPF.
--
-- Uma linha por Insider. Leitura e escrita só pelo servidor (service role).

create table if not exists public.confra_insiders_2026 (
  id uuid primary key default gen_random_uuid(),
  insider_id uuid not null unique references public.dados_insiders(id) on delete cascade,
  nome text,
  vai boolean not null default true,
  leva_convidado boolean not null default false,
  convidado_nome text,
  convidado_maior_18 boolean not null default false,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  constraint confra_insiders_2026_convidado_check
    check (convidado_nome is null or length(btrim(convidado_nome)) between 3 and 80)
);

alter table public.confra_insiders_2026 enable row level security;
-- Sem policies de propósito: anon e authenticated não leem nem escrevem.

comment on table public.confra_insiders_2026 is
  'Confirmações da Confra Insiders 2026 (12/12). Escrito por /api/confra-insiders.';
