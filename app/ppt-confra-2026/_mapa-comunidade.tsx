"use client";

import { useEffect, useRef, useState } from "react";
import { importLibrary, setOptions } from "@googlemaps/js-api-loader";
import s from "./deck.module.css";
import { COMUNIDADE, type Regiao } from "./_comunidade";

/* ══════════════════════════════════════════════════════════════════════════
   Onde está o público: bolhas por região sobre o Google Maps (DF e Entorno).

   O tamanho da bolha segue a participação da região na base com CEP. Se o
   mapa do Google não carregar (sem chave, sem internet no local), as mesmas
   bolhas aparecem num fundo escuro, na posição geográfica aproximada.
   ══════════════════════════════════════════════════════════════════════════ */

const CHAVE = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
/** Palco fixo: o mapa é desenhado neste tamanho e ampliado por CSS até caber na caixa. */
const PALCO = { w: 560, h: 500 };
const CENTRO = { lat: -15.835, lng: -47.93 };
const ZOOM = 10;
/** O que o palco enxerga com esse centro e esse zoom (para a reserva sem Google). */
const LIMITE = { norte: -15.505, sul: -16.165, oeste: -48.315, leste: -47.545 };
const ESPERA_MS = 9000;
const ROTULADAS = 8;

/** Mapa escuro e sem ruído, para as bolhas mandarem na leitura. */
const ESTILO: google.maps.MapTypeStyle[] = [
  { elementType: "geometry", stylers: [{ color: "#1b1b1b" }] },
  { elementType: "labels.icon", stylers: [{ visibility: "off" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#8a8a8a" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#141414" }] },
  { featureType: "poi", stylers: [{ visibility: "off" }] },
  { featureType: "transit", stylers: [{ visibility: "off" }] },
  { featureType: "administrative.neighborhood", stylers: [{ visibility: "off" }] },
  { featureType: "administrative.land_parcel", stylers: [{ visibility: "off" }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#2a2a2a" }] },
  { featureType: "road", elementType: "labels", stylers: [{ visibility: "off" }] },
  { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#353535" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#0d0d0d" }] },
  { featureType: "landscape.natural", elementType: "geometry", stylers: [{ color: "#181818" }] },
];

const REGIOES = COMUNIDADE.geo.regioes;
const MAIOR = Math.max(...REGIOES.map((r) => r.pct));

/** Só entra no mapa o que cabe no enquadramento do DF (Luziânia e Planaltina de Goiás ficam fora). */
const NO_MAPA = REGIOES.filter((r) => r.lat < LIMITE.norte && r.lat > LIMITE.sul && r.lng > LIMITE.oeste && r.lng < LIMITE.leste);

/** Diâmetro da bolha em pixels do palco (área proporcional à participação). */
const diametro = (pct: number) => 11 + 43 * Math.sqrt(pct / MAIOR);

function bolha(r: Regiao, i: number): HTMLDivElement {
  const el = document.createElement("div");
  el.className = s.bolha;
  el.dataset.tipo = r.tipo;
  el.style.width = el.style.height = `${Math.round(diametro(r.pct))}px`;
  el.style.setProperty("--ordem", String(i));
  if (i < ROTULADAS) {
    const pct = document.createElement("strong");
    pct.textContent = `${Math.round(r.pct)}%`;
    const nome = document.createElement("span");
    nome.textContent = r.nome;
    el.append(pct, nome);
  }
  el.title = `${r.nome}: ${String(r.pct).replace(".", ",")}%`;
  return el;
}

export function MapaComunidade({ ativo }: { ativo: boolean }) {
  const moldura = useRef<HTMLDivElement>(null);
  const palco = useRef<HTMLDivElement>(null);
  const caixa = useRef<HTMLDivElement>(null);
  const reserva = useRef<HTMLDivElement>(null);
  const [estado, setEstado] = useState<"carregando" | "google" | "reserva">("carregando");
  const pediu = useRef(false);

  useEffect(() => {
    if (!ativo || pediu.current) return;
    pediu.current = true;
    if (!CHAVE) {
      setEstado("reserva");
      return;
    }
    let cancelado = false;
    const desiste = setTimeout(() => !cancelado && setEstado((e) => (e === "carregando" ? "reserva" : e)), ESPERA_MS);
    setOptions({ key: CHAVE, v: "weekly", language: "pt-BR", region: "BR" });

    void (async () => {
      try {
        const { Map, OverlayView } = await importLibrary("maps");
        const el = caixa.current;
        if (cancelado || !el) return;

        const mapa = new Map(el, {
          center: CENTRO,
          zoom: ZOOM,
          styles: ESTILO,
          backgroundColor: "#141414",
          disableDefaultUI: true,
          gestureHandling: "none",
          keyboardShortcuts: false,
          clickableIcons: false,
        });

        class Bolhas extends OverlayView {
          private nos: HTMLDivElement[] = [];
          onAdd() {
            const camada = this.getPanes()?.overlayLayer;
            if (!camada) return;
            // Da maior para a menor: as pequenas ficam por cima e não somem atrás das grandes.
            this.nos = NO_MAPA.map((r, i) => bolha(r, i));
            this.nos.forEach((n) => camada.appendChild(n));
          }
          draw() {
            const proj = this.getProjection();
            if (!proj) return;
            NO_MAPA.forEach((r, i) => {
              const p = proj.fromLatLngToDivPixel(new google.maps.LatLng(r.lat, r.lng));
              const n = this.nos[i];
              if (!p || !n) return;
              n.style.left = `${p.x}px`;
              n.style.top = `${p.y}px`;
            });
          }
          onRemove() {
            this.nos.forEach((n) => n.remove());
            this.nos = [];
          }
        }
        new Bolhas().setMap(mapa);

        google.maps.event.addListenerOnce(mapa, "tilesloaded", () => {
          if (cancelado) return;
          clearTimeout(desiste);
          setEstado("google");
        });
      } catch {
        if (!cancelado) setEstado("reserva");
      }
    })();

    return () => {
      cancelado = true;
      clearTimeout(desiste);
    };
  }, [ativo]);

  /* Reserva: mesmas bolhas, posicionadas por latitude e longitude num fundo escuro. */
  useEffect(() => {
    const el = reserva.current;
    if (estado !== "reserva" || !el) return;
    el.replaceChildren();
    NO_MAPA.forEach((r, i) => {
      const n = bolha(r, i);
      n.style.left = `${((r.lng - LIMITE.oeste) / (LIMITE.leste - LIMITE.oeste)) * 100}%`;
      n.style.top = `${((LIMITE.norte - r.lat) / (LIMITE.norte - LIMITE.sul)) * 100}%`;
      el.appendChild(n);
    });
  }, [estado]);

  /* Amplia o palco fixo até a largura da moldura. */
  useEffect(() => {
    const m = moldura.current;
    const p = palco.current;
    if (!m || !p) return;
    const ajusta = () => {
      p.style.transform = `scale(${m.clientWidth / PALCO.w})`;
    };
    ajusta();
    const ro = new ResizeObserver(ajusta);
    ro.observe(m);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={moldura} className={s.mapa} data-estado={estado}>
      <div ref={palco} className={s.mapaPalco}>
        <div ref={caixa} className={s.mapaGoogle} aria-hidden={estado !== "google"} />
        {estado === "reserva" ? <div ref={reserva} className={s.mapaReserva} /> : null}
      </div>
      <p className={s.mapaLegenda}>
        <span>
          <i data-tipo="DF" /> Distrito Federal
        </span>
        <span>
          <i data-tipo="Entorno" /> Entorno
        </span>
        {estado === "reserva" ? <span>Mapa do Google indisponível agora: posições aproximadas</span> : null}
      </p>
    </div>
  );
}
