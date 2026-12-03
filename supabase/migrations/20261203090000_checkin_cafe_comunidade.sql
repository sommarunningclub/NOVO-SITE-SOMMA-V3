-- Café da Comunidade e corre solidário no check-in (SOMMA DAY 05/12/2026).
--
-- No check-in de eventos com café compartilhado, cada pessoa escolhe UM item
-- da lista para levar (ou "outros", com texto livre) e diz se vai levar um
-- brinquedo para a doação. A lista de itens fica no código
-- (lib/check-in/extras.ts); aqui só a escolha de cada pessoa.
--
-- Uma linha por CPF por evento. Leitura e escrita só pelo servidor (service
-- role): o site mostra ao público apenas os totais por item.

create table if not exists public.checkin_cafe_comunidade (
  id uuid primary key default gen_random_uuid(),
  checkin_id uuid references public.checkins(id) on delete cascade,
  evento_id uuid not null references public.eventos(id) on delete cascade,
  cpf text not null,
  nome text,
  item text not null,
  item_outro text,
  leva_brinquedo boolean not null default false,
  created_at timestamptz not null default now(),
  constraint checkin_cafe_comunidade_evento_cpf_key unique (evento_id, cpf),
  constraint checkin_cafe_comunidade_outro_check
    check (item <> 'outros' or (item_outro is not null and length(btrim(item_outro)) between 2 and 80))
);

create index if not exists checkin_cafe_comunidade_evento_item_idx
  on public.checkin_cafe_comunidade (evento_id, item);

alter table public.checkin_cafe_comunidade enable row level security;
-- Sem policies de propósito: anon e authenticated não leem nem escrevem.

comment on table public.checkin_cafe_comunidade is
  'Item que cada pessoa vai levar no café compartilhado do evento e se leva brinquedo (corre solidário). Escrito pelo /api/checkin.';
