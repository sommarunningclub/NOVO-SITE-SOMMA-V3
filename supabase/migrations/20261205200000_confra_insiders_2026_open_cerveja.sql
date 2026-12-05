-- Confra Insiders 2026: open de cerveja opcional, R$ 35 por pessoa.
--
-- Na confirmação o Insider diz se bebe bebida alcoólica. Se bebe, pode
-- garantir o open de cerveja (além das caixinhas de Michelob que sobraram)
-- para ele e, se quiser, para o convidado. `open_pessoas` diz para quantos.
--
-- Nas cobranças, `open_pessoas` diz quantos opens aquela cobrança paga. Uma
-- cobrança pode ser só de open (pessoas = 0), quando a entrada já foi paga.

alter table public.confra_insiders_2026
  add column if not exists bebe boolean,
  add column if not exists open_pessoas smallint not null default 0;

alter table public.confra_insiders_2026
  drop constraint if exists confra_insiders_2026_open_check;
alter table public.confra_insiders_2026
  add constraint confra_insiders_2026_open_check check (open_pessoas between 0 and 2);

alter table public.confra_insiders_2026_pagamentos
  add column if not exists open_pessoas smallint not null default 0;

alter table public.confra_insiders_2026_pagamentos
  drop constraint if exists confra_insiders_2026_pagamentos_pessoas_check;
alter table public.confra_insiders_2026_pagamentos
  drop constraint if exists confra_insiders_2026_pagamentos_itens_check;
alter table public.confra_insiders_2026_pagamentos
  add constraint confra_insiders_2026_pagamentos_itens_check
  check (pessoas between 0 and 2 and open_pessoas between 0 and 2 and pessoas + open_pessoas >= 1);
