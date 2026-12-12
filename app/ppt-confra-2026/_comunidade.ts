/**
 * Retrato da comunidade em 2026, só com números agregados (nenhum dado pessoal).
 *
 * Gerado em 2026-12-12 a partir do Supabase da SOMMA: `checkins`, `eventos` e
 * `cadastro_site`. Para atualizar, refazer as contas e trocar este arquivo.
 *
 * Como ler:
 * - Check-ins são os feitos pelo site, desde 7 de março de 2026.
 * - Base = pessoas únicas (CPF) com cadastro ou check-in. A entrada de cada uma
 *   é o que veio primeiro, cadastro ou primeiro check-in. Não usamos só a data
 *   de cadastro porque 1.811 cadastros entraram num lote em 2 de junho, de gente
 *   que já fazia check-in desde março.
 * - Sexo: pessoas que fizeram check-in e informaram. Idade: cadastros com data
 *   de nascimento válida.
 * - Mapa: cadastros com CEP (amostra de 1081), agrupados por região
 *   administrativa do DF e por cidade do Entorno; só regiões com 5 ou mais.
 */
export const COMUNIDADE = {
  "geradoEm": "2026-12-12",
  "checkins": {
    "total": 12265,
    "eventos": 42,
    "pessoas": 5481,
    "mediaEncontro": 345,
    "porMes": [
      {
        "mes": "Mar",
        "checkins": 1653,
        "eventos": 4
      },
      {
        "mes": "Abr",
        "checkins": 1827,
        "eventos": 5
      },
      {
        "mes": "Mai",
        "checkins": 1568,
        "eventos": 6
      },
      {
        "mes": "Jun",
        "checkins": 1447,
        "eventos": 3
      },
      {
        "mes": "Jul",
        "checkins": 692,
        "eventos": 3
      },
      {
        "mes": "Ago",
        "checkins": 1398,
        "eventos": 7
      },
      {
        "mes": "Set",
        "checkins": 1358,
        "eventos": 4
      },
      {
        "mes": "Out",
        "checkins": 1067,
        "eventos": 6
      },
      {
        "mes": "Nov",
        "checkins": 1080,
        "eventos": 2
      },
      {
        "mes": "Dez",
        "checkins": 175,
        "eventos": 2
      }
    ],
    "maiores": [
      {
        "nome": "Esquenta Special Day · Edição Junina",
        "data": "28/06",
        "n": 939
      },
      {
        "nome": "Somma Day · Edição Especial de Setembro",
        "data": "26/09",
        "n": 869
      },
      {
        "nome": "Somma Day × Red Bull",
        "data": "26/04",
        "n": 825
      },
      {
        "nome": "Dexcomplica Love Run",
        "data": "07/11",
        "n": 724
      },
      {
        "nome": "Somma Day de maio",
        "data": "30/05",
        "n": 497
      },
      {
        "nome": "Somma Day de março",
        "data": "28/03",
        "n": 492
      }
    ]
  },
  "base": {
    "total": 8930,
    "antes": 2995,
    "novosNoAno": 5935,
    "vezes": 3,
    "cadastros": 7631,
    "serie": [
      {
        "mes": "Antes",
        "novos": 2995,
        "total": 2995
      },
      {
        "mes": "Mar",
        "novos": 859,
        "total": 3854
      },
      {
        "mes": "Abr",
        "novos": 1078,
        "total": 4932
      },
      {
        "mes": "Mai",
        "novos": 813,
        "total": 5745
      },
      {
        "mes": "Jun",
        "novos": 666,
        "total": 6411
      },
      {
        "mes": "Jul",
        "novos": 465,
        "total": 6876
      },
      {
        "mes": "Ago",
        "novos": 418,
        "total": 7294
      },
      {
        "mes": "Set",
        "novos": 593,
        "total": 7887
      },
      {
        "mes": "Out",
        "novos": 454,
        "total": 8341
      },
      {
        "mes": "Nov",
        "novos": 538,
        "total": 8879
      },
      {
        "mes": "Dez",
        "novos": 51,
        "total": 8930
      }
    ]
  },
  "sexo": {
    "pctMulheres": 64,
    "pctHomens": 36,
    "amostra": 5217
  },
  "idades": {
    "amostra": 5442,
    "media": 31,
    "mediana": 29,
    "de25a39": 58,
    "faixas": [
      {
        "rotulo": "Até 24",
        "pct": 25
      },
      {
        "rotulo": "25 a 29",
        "pct": 25.2
      },
      {
        "rotulo": "30 a 34",
        "pct": 20.5
      },
      {
        "rotulo": "35 a 39",
        "pct": 12.2
      },
      {
        "rotulo": "40 a 44",
        "pct": 8.4
      },
      {
        "rotulo": "45 a 49",
        "pct": 4.9
      },
      {
        "rotulo": "50 ou mais",
        "pct": 3.7
      }
    ]
  },
  "frequencia": {
    "faixas": [
      {
        "rotulo": "1 vez",
        "n": 3713,
        "pct": 67.7
      },
      {
        "rotulo": "2 a 4",
        "n": 1205,
        "pct": 22
      },
      {
        "rotulo": "5 a 9",
        "n": 354,
        "pct": 6.5
      },
      {
        "rotulo": "10 ou mais",
        "n": 209,
        "pct": 3.8
      }
    ],
    "pctVoltaram": 32,
    "voltaram": 1768,
    "dezOuMais": 209,
    "recorde": 32
  },
  "pelotoes": [
    {
      "rotulo": "4 km",
      "pct": 43
    },
    {
      "rotulo": "6 km",
      "pct": 41
    },
    {
      "rotulo": "8 km",
      "pct": 16
    }
  ],
  "geo": {
    "amostra": 1081,
    "pctDF": 89,
    "pctEntorno": 7,
    "pctFora": 4,
    "estados": 19,
    "pctOeste": 36,
    "pctPlano": 12,
    "regioes": [
      {
        "nome": "Plano Piloto",
        "tipo": "DF",
        "pct": 11.5,
        "lat": -15.7939,
        "lng": -47.8828
      },
      {
        "nome": "Ceilândia",
        "tipo": "DF",
        "pct": 9.4,
        "lat": -15.819,
        "lng": -48.108
      },
      {
        "nome": "Taguatinga",
        "tipo": "DF",
        "pct": 8.6,
        "lat": -15.833,
        "lng": -48.056
      },
      {
        "nome": "Águas Claras",
        "tipo": "DF",
        "pct": 8.3,
        "lat": -15.84,
        "lng": -48.027
      },
      {
        "nome": "Samambaia",
        "tipo": "DF",
        "pct": 6.8,
        "lat": -15.878,
        "lng": -48.096
      },
      {
        "nome": "Guará",
        "tipo": "DF",
        "pct": 6.8,
        "lat": -15.825,
        "lng": -47.978
      },
      {
        "nome": "Sobradinho",
        "tipo": "DF",
        "pct": 5.4,
        "lat": -15.653,
        "lng": -47.791
      },
      {
        "nome": "Vicente Pires",
        "tipo": "DF",
        "pct": 3.3,
        "lat": -15.802,
        "lng": -48.031
      },
      {
        "nome": "Sudoeste e Octogonal",
        "tipo": "DF",
        "pct": 3.1,
        "lat": -15.799,
        "lng": -47.927
      },
      {
        "nome": "Gama",
        "tipo": "DF",
        "pct": 2.5,
        "lat": -16.017,
        "lng": -48.065
      },
      {
        "nome": "Valparaíso de Goiás",
        "tipo": "Entorno",
        "pct": 2.5,
        "lat": -16.0658,
        "lng": -47.9786
      },
      {
        "nome": "Recanto das Emas",
        "tipo": "DF",
        "pct": 2.4,
        "lat": -15.914,
        "lng": -48.066
      },
      {
        "nome": "Planaltina",
        "tipo": "DF",
        "pct": 2.3,
        "lat": -15.622,
        "lng": -47.652
      },
      {
        "nome": "São Sebastião",
        "tipo": "DF",
        "pct": 2.1,
        "lat": -15.902,
        "lng": -47.779
      },
      {
        "nome": "Santa Maria",
        "tipo": "DF",
        "pct": 1.9,
        "lat": -16.019,
        "lng": -48.012
      },
      {
        "nome": "Riacho Fundo II",
        "tipo": "DF",
        "pct": 1.8,
        "lat": -15.905,
        "lng": -48.045
      },
      {
        "nome": "Jardim Botânico",
        "tipo": "DF",
        "pct": 1.8,
        "lat": -15.867,
        "lng": -47.795
      },
      {
        "nome": "Riacho Fundo",
        "tipo": "DF",
        "pct": 1.4,
        "lat": -15.883,
        "lng": -48.017
      },
      {
        "nome": "Park Way",
        "tipo": "DF",
        "pct": 1.3,
        "lat": -15.902,
        "lng": -47.962
      },
      {
        "nome": "Lago Norte",
        "tipo": "DF",
        "pct": 1.3,
        "lat": -15.732,
        "lng": -47.85
      },
      {
        "nome": "Paranoá",
        "tipo": "DF",
        "pct": 1.2,
        "lat": -15.774,
        "lng": -47.78
      },
      {
        "nome": "Águas Lindas de Goiás",
        "tipo": "Entorno",
        "pct": 1.1,
        "lat": -15.7619,
        "lng": -48.2817
      },
      {
        "nome": "Itapoã",
        "tipo": "DF",
        "pct": 0.9,
        "lat": -15.748,
        "lng": -47.769
      },
      {
        "nome": "Cruzeiro",
        "tipo": "DF",
        "pct": 0.8,
        "lat": -15.79,
        "lng": -47.937
      },
      {
        "nome": "Núcleo Bandeirante",
        "tipo": "DF",
        "pct": 0.8,
        "lat": -15.87,
        "lng": -47.968
      },
      {
        "nome": "Estrutural",
        "tipo": "DF",
        "pct": 0.8,
        "lat": -15.783,
        "lng": -47.994
      },
      {
        "nome": "Cidade Ocidental",
        "tipo": "Entorno",
        "pct": 0.7,
        "lat": -16.1097,
        "lng": -47.9326
      },
      {
        "nome": "Planaltina de Goiás",
        "tipo": "Entorno",
        "pct": 0.6,
        "lat": -15.4528,
        "lng": -47.6142
      },
      {
        "nome": "Novo Gama",
        "tipo": "Entorno",
        "pct": 0.6,
        "lat": -16.0592,
        "lng": -48.0394
      },
      {
        "nome": "Brazlândia",
        "tipo": "DF",
        "pct": 0.6,
        "lat": -15.669,
        "lng": -48.201
      },
      {
        "nome": "Luziânia",
        "tipo": "Entorno",
        "pct": 0.6,
        "lat": -16.2525,
        "lng": -47.9503
      },
      {
        "nome": "Santo Antônio do Descoberto",
        "tipo": "Entorno",
        "pct": 0.6,
        "lat": -15.9397,
        "lng": -48.255
      },
      {
        "nome": "Lago Sul",
        "tipo": "DF",
        "pct": 0.6,
        "lat": -15.842,
        "lng": -47.875
      },
      {
        "nome": "Candangolândia",
        "tipo": "DF",
        "pct": 0.5,
        "lat": -15.851,
        "lng": -47.95
      }
    ]
  }
} as const;

export type Regiao = (typeof COMUNIDADE.geo.regioes)[number];
