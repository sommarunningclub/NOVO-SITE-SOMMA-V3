-- Confra Insiders 2026: pagamento de R$ 35 por pessoa (Insider e convidado).
--
-- Cada linha é uma cobrança no Asaas (Pix ou cartão), feita pela página
-- /confra-insiders-2026 depois que o Insider confirma presença. Um Insider pode
-- ter mais de uma: por exemplo, paga a própria vaga e depois inclui o convidado
-- e paga a diferença. O que conta como pago é a soma de `pessoas` das linhas
-- com status RECEIVED, CONFIRMED ou RECEIVED_IN_CASH.
--
-- Status: os do Asaas (PENDING, RECEIVED, CONFIRMED, OVERDUE...) mais dois
-- nossos: RECUSADO (cartão negado, sem cobrança no Asaas) e CANCELADO (Pix
-- trocado ou dispensado, removido no Asaas).
--
-- Leitura e escrita só pelo servidor (service role).

create table if not exists public.confra_insiders_2026_pagamentos (
  id uuid primary key default gen_random_uuid(),
  insider_id uuid not null references public.dados_insiders(id) on delete cascade,
  nome text,
  email text,
  pessoas smallint not null check (pessoas between 1 and 2),
  valor numeric(10, 2) not null check (valor > 0),
  forma text not null check (forma in ('PIX', 'CREDIT_CARD')),
  status text not null default 'PENDING',
  asaas_customer_id text,
  asaas_payment_id text unique,
  pix_payload text,
  pix_imagem text,
  erro text,
  pago_em timestamptz,
  email_enviado_em timestamptz,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index if not exists confra_insiders_2026_pagamentos_insider_idx
  on public.confra_insiders_2026_pagamentos (insider_id, criado_em desc);

alter table public.confra_insiders_2026_pagamentos enable row level security;
-- Sem policies de propósito: anon e authenticated não leem nem escrevem.

comment on table public.confra_insiders_2026_pagamentos is
  'Cobranças da Confra Insiders 2026 (R$ 35 por pessoa) no Asaas. Escrito por /api/confra-insiders e pelo webhook do Asaas.';
