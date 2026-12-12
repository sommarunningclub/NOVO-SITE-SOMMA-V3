import { COMUNIDADE as C } from "./_comunidade";

const nf = (n: number) => n.toLocaleString("pt-BR");
const pc = (n: number) => `${String(n).replace(".", ",")}%`;

/** Tópicos de cada slide para a cola do controle no celular. */
export const PONTOS_DADOS = {
  checkins: [
    `${nf(C.checkins.total)} check-ins pelo site desde 7 de março.`,
    `${nf(C.checkins.eventos)} encontros com check-in e ${nf(C.checkins.pessoas)} pessoas diferentes.`,
    `Média de ${nf(C.checkins.mediaEncontro)} check-ins por encontro aberto.`,
    `Mês mais forte: abril, com ${nf(Math.max(...C.checkins.porMes.map((m) => m.checkins)))}.`,
  ],
  base: [
    `De ${nf(C.base.antes)} pessoas até fevereiro para ${nf(C.base.total)} hoje.`,
    `${nf(C.base.novosNoAno)} pessoas novas desde março.`,
    `${nf(C.base.cadastros)} com cadastro completo no site.`,
    "Conta quem tem cadastro ou já fez check-in.",
  ],
  perfil: [
    `${C.sexo.pctMulheres}% mulheres e ${C.sexo.pctHomens}% homens.`,
    `Idade média de ${C.idades.media} anos; metade tem até ${C.idades.mediana}.`,
    `${C.idades.de25a39}% têm de 25 a 39 anos.`,
  ],
  mapa: [
    `${C.geo.pctDF}% no DF, ${C.geo.pctEntorno}% no Entorno, ${C.geo.pctFora}% em outros ${C.geo.estados} estados.`,
    ...C.geo.regioes.slice(0, 6).map((r) => `${r.nome}: ${pc(r.pct)}`),
    `Ceilândia, Taguatinga, Águas Claras, Samambaia e Vicente Pires: ${C.geo.pctOeste}%. Plano Piloto: ${C.geo.pctPlano}%.`,
    `Base: ${nf(C.geo.amostra)} cadastros com CEP.`,
  ],
  encontros: C.checkins.maiores.map((e) => `${e.data} · ${e.nome}: ${nf(e.n)}`),
  frequencia: [
    `${C.frequencia.pctVoltaram}% voltaram: ${nf(C.frequencia.voltaram)} pessoas em mais de um encontro.`,
    `${nf(C.frequencia.dezOuMais)} pessoas com 10 encontros ou mais; quem mais veio, ${C.frequencia.recorde}.`,
    `Pelotões: ${C.pelotoes.map((p) => `${p.rotulo} ${p.pct}%`).join(", ")}.`,
  ],
};
