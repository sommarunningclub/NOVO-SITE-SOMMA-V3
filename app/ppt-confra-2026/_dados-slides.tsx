"use client";

import { useEffect, useState } from "react";
import s from "./deck.module.css";
import { COMUNIDADE as C } from "./_comunidade";
import { MapaComunidade } from "./_mapa-comunidade";

/* ══════════════════════════════════════════════════════════════════════════
   O clube em dados: seis slides com números reais de 2026 (check-ins, base,
   perfil, mapa, maiores encontros e frequência). Tudo agregado; a origem e o
   jeito de ler cada número estão em `_comunidade.ts`.
   ══════════════════════════════════════════════════════════════════════════ */

const nf = (n: number) => n.toLocaleString("pt-BR");
const pc = (n: number) => `${String(n).replace(".", ",")}%`;
const d = (n: number) => ({ "--d": n }) as React.CSSProperties;

/** Número que sobe de zero quando o slide entra na tela. */
function Sobe({ valor, ligado }: { valor: number; ligado: boolean }) {
  const [n, setN] = useState(valor);
  useEffect(() => {
    if (!ligado || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let quadro = 0;
    const inicio = performance.now();
    const passo = (agora: number) => {
      const t = Math.min(1, (agora - inicio) / 1500);
      setN(Math.round(valor * (1 - Math.pow(1 - t, 3))));
      if (t < 1) quadro = requestAnimationFrame(passo);
    };
    setN(0);
    quadro = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(quadro);
  }, [ligado, valor]);
  return <>{nf(n)}</>;
}

function Cabeca({ titulo, apoio }: { titulo: React.ReactNode; apoio: string }) {
  return (
    <>
      <h2 className={`${s.titulo} ${s.rv}`}>{titulo}</h2>
      <p className={`${s.apoio} ${s.rv}`} style={d(1)}>
        {apoio}
      </p>
    </>
  );
}

function Fonte({ children }: { children: React.ReactNode }) {
  return (
    <p className={`${s.fonte} ${s.rv}`} style={d(9)}>
      {children}
    </p>
  );
}

/* ── 1. Check-ins ──────────────────────────────────────────────────────── */

export function SlideCheckins({ visto }: { visto: boolean }) {
  const max = Math.max(...C.checkins.porMes.map((m) => m.checkins));
  return (
    <div className={s.dd}>
      <div className={s.ddTexto}>
        <p className={`${s.ddMega} ${s.rv}`}>
          <Sobe valor={C.checkins.total} ligado={visto} />
        </p>
        <Cabeca titulo="check-ins em 2026." apoio="Feitos pelo site desde 7 de março, quando o check-in digital começou." />
        <dl className={s.ddTrio}>
          {[
            [nf(C.checkins.eventos), "encontros com check-in"],
            [nf(C.checkins.pessoas), "pessoas diferentes"],
            [nf(C.checkins.mediaEncontro), "por encontro aberto, em média"],
          ].map(([v, r], i) => (
            <div key={r} className={s.rv} style={d(i + 2)}>
              <dd>{v}</dd>
              <dt>{r}</dt>
            </div>
          ))}
        </dl>
      </div>
      <div className={s.ddGrafico}>
        <p className={`${s.rotulo} ${s.rv}`} style={d(2)}>
          Check-ins por mês
        </p>
        <ol className={s.colunas}>
          {C.checkins.porMes.map((m, i) => (
            <li key={m.mes} data-parcial={m.mes === "Dez" ? "1" : undefined}>
              <span className={`${s.colValor} ${s.rv}`} style={d(i * 0.5 + 4)}>
                {nf(m.checkins)}
              </span>
              <i className={s.cresce} style={{ height: `${(m.checkins / max) * 100}%`, ...d(i * 0.5 + 2) }} />
              <span className={s.colMes}>{m.mes}</span>
            </li>
          ))}
        </ol>
        <Fonte>Dezembro até o dia 12.</Fonte>
      </div>
    </div>
  );
}

/* ── 2. Base ───────────────────────────────────────────────────────────── */

export function SlideBase({ visto }: { visto: boolean }) {
  const { serie, total, antes, novosNoAno, cadastros } = C.base;
  return (
    <div className={s.dd}>
      <div className={s.ddTexto}>
        <Cabeca
          titulo={
            <>
              A base <em>triplicou</em> em 2026.
            </>
          }
          apoio={`De ${nf(antes)} pessoas até fevereiro para ${nf(total)} hoje, somando quem tem cadastro ou já fez check-in pelo site.`}
        />
        <dl className={s.ddTrio}>
          <div className={s.rv} style={d(2)}>
            <dd>
              +<Sobe valor={novosNoAno} ligado={visto} />
            </dd>
            <dt>pessoas novas desde março</dt>
          </div>
          <div className={s.rv} style={d(3)}>
            <dd>{nf(cadastros)}</dd>
            <dt>com cadastro completo no site</dt>
          </div>
        </dl>
      </div>
      <div className={s.ddGrafico}>
        <p className={`${s.rotulo} ${s.rv}`} style={d(2)}>
          Pessoas na base, mês a mês
        </p>
        <ol className={`${s.colunas} ${s.colunasBase}`}>
          {serie.map((m, i) => (
            <li key={m.mes} data-inicio={i === 0 ? "1" : undefined}>
              <span className={`${s.colValor} ${s.rv}`} style={d(i * 0.5 + 4)}>
                {i === 0 || i === serie.length - 1 ? nf(m.total) : `+${nf(m.novos)}`}
              </span>
              <i className={s.cresce} style={{ height: `${(m.total / total) * 100}%`, ...d(i * 0.5 + 2) }}>
                {i > 0 ? <b style={{ height: `${(m.novos / m.total) * 100}%` }} /> : null}
              </i>
              <span className={s.colMes}>{m.mes}</span>
            </li>
          ))}
        </ol>
        <Fonte>
          Antes: quem já estava na base até fevereiro. Em laranja, quem chegou no mês, pela data do cadastro ou do primeiro
          check-in, o que veio antes.
        </Fonte>
      </div>
    </div>
  );
}

/* ── 3. Perfil ─────────────────────────────────────────────────────────── */

export function SlidePerfil({ visto }: { visto: boolean }) {
  const max = Math.max(...C.idades.faixas.map((f) => f.pct));
  return (
    <div className={s.dd}>
      <div className={s.ddTexto}>
        <Cabeca titulo="Quem corre com a gente." apoio="Sexo e idade de quem está na base do clube." />
        <div className={`${s.sexo} ${s.rv}`} style={d(2)}>
          <div className={s.sexoNumeros}>
            <p>
              <strong>
                <Sobe valor={C.sexo.pctMulheres} ligado={visto} />%
              </strong>
              mulheres
            </p>
            <p>
              <strong>{C.sexo.pctHomens}%</strong>
              homens
            </p>
          </div>
          <div className={s.sexoBarra} aria-hidden>
            <i className={s.estica} style={{ width: `${C.sexo.pctMulheres}%`, ...d(3) }} />
          </div>
        </div>
        <Fonte>
          Sexo: {nf(C.sexo.amostra)} pessoas que fizeram check-in. Idade: {nf(C.idades.amostra)} cadastros com data de nascimento.
        </Fonte>
      </div>
      <div className={s.ddGrafico}>
        <dl className={`${s.ddTrio} ${s.ddTrioIdade}`}>
          <div className={s.rv} style={d(2)}>
            <dd>{C.idades.media} anos</dd>
            <dt>idade média</dt>
          </div>
          <div className={s.rv} style={d(3)}>
            <dd>{C.idades.de25a39}%</dd>
            <dt>têm de 25 a 39 anos</dt>
          </div>
        </dl>
        <ol className={s.barras}>
          {C.idades.faixas.map((f, i) => (
            <li key={f.rotulo} className={s.rv} style={d(i * 0.6 + 3)}>
              <span>{f.rotulo}</span>
              <i>
                <b className={s.estica} style={{ width: `${(f.pct / max) * 100}%`, ...d(i * 0.6 + 4) }} />
              </i>
              <strong>{pc(Math.round(f.pct))}</strong>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/* ── 4. Mapa ───────────────────────────────────────────────────────────── */

export function SlideMapa({ visto }: { visto: boolean }) {
  const top = C.geo.regioes.slice(0, 7);
  const max = top[0].pct;
  return (
    <div className={`${s.dd} ${s.ddMapa}`}>
      <div className={s.ddTexto}>
        <Cabeca
          titulo="Onde mora o nosso público."
          apoio={`${C.geo.pctDF}% no Distrito Federal, ${C.geo.pctEntorno}% no Entorno e ${C.geo.pctFora}% em outros ${C.geo.estados} estados.`}
        />
        <ol className={`${s.barras} ${s.barrasRanking}`}>
          {top.map((r, i) => (
            <li key={r.nome} className={s.rv} style={d(i * 0.5 + 2)}>
              <span>{r.nome}</span>
              <i>
                <b className={s.estica} style={{ width: `${(r.pct / max) * 100}%`, ...d(i * 0.5 + 3) }} />
              </i>
              <strong>{pc(r.pct)}</strong>
            </li>
          ))}
        </ol>
        <p className={`${s.destaque} ${s.rv}`} style={d(7)}>
          Ceilândia, Taguatinga, Águas Claras, Samambaia e Vicente Pires somam <strong>{C.geo.pctOeste}%</strong> da base. O Plano
          Piloto, {C.geo.pctPlano}%.
        </p>
        <Fonte>Base: {nf(C.geo.amostra)} cadastros com CEP informado.</Fonte>
      </div>
      <div className={`${s.ddGrafico} ${s.rvFoto}`} style={d(2)}>
        <MapaComunidade ativo={visto} />
      </div>
    </div>
  );
}

/* ── 5. Maiores encontros ──────────────────────────────────────────────── */

export function SlideEncontros() {
  const max = C.checkins.maiores[0].n;
  return (
    <div className={s.dd}>
      <div className={s.ddTexto}>
        <Cabeca titulo="Os maiores encontros do ano." apoio="Check-ins por encontro. Os Somma Days e as edições com marcas puxam o público." />
        <dl className={s.ddTrio}>
          <div className={s.rv} style={d(2)}>
            <dd>{nf(max)}</dd>
            <dt>check-ins no maior encontro</dt>
          </div>
          <div className={s.rv} style={d(3)}>
            <dd>{nf(C.checkins.mediaEncontro)}</dd>
            <dt>média por encontro aberto</dt>
          </div>
        </dl>
      </div>
      <ol className={`${s.ddGrafico} ${s.podio}`}>
        {C.checkins.maiores.map((e, i) => (
          <li key={e.data} className={s.rv} style={d(i * 0.7 + 2)}>
            <p>
              <span>{e.data}</span>
              {e.nome}
            </p>
            <i>
              <b className={s.estica} style={{ width: `${(e.n / max) * 100}%`, ...d(i * 0.7 + 3) }} />
            </i>
            <strong>{nf(e.n)}</strong>
          </li>
        ))}
      </ol>
    </div>
  );
}

/* ── 6. Frequência e pelotões ──────────────────────────────────────────── */

export function SlideFrequencia({ visto }: { visto: boolean }) {
  const F = C.frequencia;
  const max = Math.max(...F.faixas.map((f) => f.pct));
  return (
    <div className={s.dd}>
      <div className={s.ddTexto}>
        <Cabeca
          titulo={
            <>
              Um em cada três <em>voltou.</em>
            </>
          }
          apoio={`${nf(F.voltaram)} das ${nf(C.checkins.pessoas)} pessoas fizeram check-in em mais de um encontro.`}
        />
        <dl className={s.ddTrio}>
          <div className={s.rv} style={d(2)}>
            <dd>
              <Sobe valor={F.dezOuMais} ligado={visto} />
            </dd>
            <dt>pessoas com 10 encontros ou mais</dt>
          </div>
          <div className={s.rv} style={d(3)}>
            <dd>{F.recorde}</dd>
            <dt>encontros de quem mais veio</dt>
          </div>
        </dl>
      </div>
      <div className={s.ddGrafico}>
        <p className={`${s.rotulo} ${s.rv}`} style={d(2)}>
          Quantas vezes cada pessoa veio
        </p>
        <ol className={s.barras}>
          {F.faixas.map((f, i) => (
            <li key={f.rotulo} className={s.rv} style={d(i * 0.6 + 3)}>
              <span>{f.rotulo}</span>
              <i>
                <b className={s.estica} style={{ width: `${(f.pct / max) * 100}%`, ...d(i * 0.6 + 4) }} />
              </i>
              <strong>{pc(Math.round(f.pct))}</strong>
            </li>
          ))}
        </ol>
        <p className={`${s.rotulo} ${s.rv} ${s.rotuloEspaco}`} style={d(6)}>
          Pelotão escolhido no check-in
        </p>
        <div className={`${s.pelotoes} ${s.rv}`} style={d(7)}>
          {C.pelotoes.map((p) => (
            <div key={p.rotulo} style={{ flexGrow: p.pct }}>
              <strong>{p.pct}%</strong>
              <span>{p.rotulo}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
