import React from "react";
import {
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  EyeOff,
  Hand,
  Info,
  LayoutGrid,
  MoreHorizontal,
  Redo2,
  RotateCw,
  Scan,
  Shuffle,
  SlidersHorizontal,
  Undo2,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { icon, word } from "../brand/sprue.mjs";
import { releaseLabel } from "../app/release.mjs";
import "./Scelta.css";

const categorie = [
  ["Locali", ["Al banco", "Caffè", "Dischi", "Izakaya", "Konbini", "Ramen"]],
  [
    "Scorci e panorami",
    [
      "Quartiere",
      "A filo d’acqua",
      "Il riflesso del ponte",
      "Lanterne sul canale",
      "Fra i tetti",
      "La traversa",
      "Sopra le tende",
      "Sotto l’arco",
    ],
  ],
  [
    "Dettagli",
    [
      "Cabinati",
      "Capsule",
      "Distributore",
      "Giradischi",
      "Tre lanterne",
      "Due lanterne",
      "Azalea",
      "Felce",
      "La luce di pietra",
      "Il selciato",
    ],
  ],
  ["Giardini", ["Sotto le gronde", "Il portico", "I passi di pietra"]],
];
const chiave = (testo) =>
  testo.trim().replaceAll("'", "’").toLocaleLowerCase("it");
const gruppoPerNome = new Map(
  categorie.flatMap(([gruppo, nomi]) =>
    nomi.map((nome) => [chiave(nome), gruppo]),
  ),
);
const angoli = new Map([
  ["al banco", "Ramen di fronte"],
  ["ramen", "Ramen d’angolo"],
]);
const perNome = new Intl.Collator("it", { numeric: true }).compare;

function ordinaVedute(viste, paesaggio) {
  if (paesaggio)
    return [
      ["Inquadrature", viste.map((titolo, indice) => ({ indice, titolo }))],
    ];
  const gruppi = new Map(categorie.map(([nome]) => [nome, []]));
  gruppi.set("Altre vedute", []);
  viste.forEach((nome, indice) => {
    const id = chiave(nome);
    const gruppo = gruppoPerNome.get(id) ?? "Altre vedute";
    gruppi.get(gruppo).push({ indice, nome, titolo: angoli.get(id) ?? nome });
  });
  for (const elenco of gruppi.values()) {
    elenco.sort((a, b) => perNome(a.titolo, b.titolo));
  }
  return [...gruppi].filter(([, elenco]) => elenco.length > 0);
}

function Tasto({ icona: Icona, testo, classe = "", children, ...props }) {
  return (
    <button
      type="button"
      className={`ro-tasto ${classe}`}
      title={testo}
      aria-label={testo}
      {...props}
    >
      {Icona && <Icona aria-hidden="true" />}
      {children}
    </button>
  );
}

export default function Scelta({
  nome,
  modello,
  copia,
  ora,
  sfondo,
  viste,
  attiva,
  negozi,
  pronto,
  suono,
  ascolta,
  avviso,
  errore,
  puoAnnullare,
  puoRipetere,
  modo,
  inquadra,
  varia,
  annulla,
  ripeti,
  muovi,
  centra,
  foto,
  nascondi,
  luoghi,
  pulsanteLuoghi,
  luoghiAperti,
  paesaggio,
  strumenti,
}) {
  const [aperto, apri] = React.useState(null);
  const radice = React.useRef(null);
  const pannello = React.useRef(null);
  const origine = React.useRef(null);
  const id = React.useId();
  const gruppi = ordinaVedute(viste, paesaggio);
  const corrente = viste[attiva];
  const titoloVista = corrente && (angoli.get(chiave(corrente)) ?? corrente);
  const vedute = aperto === "vedute";
  const quanti = negozi === 1 ? "1 negozio" : `${negozi} negozi`;
  const cambia = negozi === 1 ? "Cambia negozio" : `Cambia i ${negozi} negozi`;
  const archivio = nome?.trim() || "Diorama senza titolo";
  const altro = aperto === "altro";
  // A larger font changes the number of columns that really fit, even
  // with an unchanged viewport (text-only zoom, user styles or OS scale).
  React.useLayoutEffect(() => {
    const root = radice.current;
    const label = root.querySelector(".ro-apri span");
    const observer = new ResizeObserver(() => {
      const width = root.getBoundingClientRect().width;
      const size = parseFloat(getComputedStyle(label).fontSize);
      root.toggleAttribute("data-grande", size > 19 && width / size < 26);
    });
    observer.observe(root);
    observer.observe(label);
    return () => observer.disconnect();
  }, []);
  const [restituisci, dopo] = React.useState(null);
  React.useLayoutEffect(() => {
    if (!restituisci) return;
    const dest = restituisci === "ripeti" ? ".ro-ripeti" : ".ro-annulla";
    const prova = radice.current.querySelector(dest);
    if (prova && !prova.disabled) prova.focus({ preventScroll: true });
    dopo(null);
  }, [restituisci]);
  function storia(azione, ritorno) {
    return (evento) => {
      if (!evento.detail) dopo(ritorno);
      comando(azione)();
    };
  }

  function chiudi() {
    apri(null);
    requestAnimationFrame(() =>
      origine.current?.focus({ preventScroll: true }),
    );
  }

  function comando(azione) {
    return () => {
      if (pannello.current?.contains(document.activeElement)) chiudi();
      else apri(null);
      azione();
    };
  }

  function selettore(tipo) {
    return {
      "aria-expanded": aperto === tipo,
      "aria-controls": aperto === tipo ? id : undefined,
      onClick: (evento) => {
        origine.current = evento.currentTarget;
        apri(aperto === tipo ? null : tipo);
      },
    };
  }

  React.useEffect(() => {
    if (!aperto) return;
    pannello.current?.focus({ preventScroll: true });
    function fuori(evento) {
      if (!radice.current?.contains(evento.target)) apri(null);
    }
    function esci(evento) {
      if (evento.key === "Escape") {
        evento.preventDefault();
        evento.stopPropagation();
        chiudi();
      }
    }
    document.addEventListener("wheel", fuori, { passive: true, capture: true });
    document.addEventListener("pointerdown", fuori, true);
    document.addEventListener("keydown", esci, true);
    return () => {
      document.removeEventListener("wheel", fuori, true);
      document.removeEventListener("pointerdown", fuori, true);
      document.removeEventListener("keydown", esci, true);
    };
  }, [aperto]);

  const camera = (
    <div className="ro-camera" role="group" aria-label="Inquadratura">
      <Tasto
        icona={RotateCw}
        testo="Ruota"
        aria-pressed={modo === "ruota"}
        disabled={!pronto}
        onClick={comando(() => muovi("ruota"))}
      >
        <span>Ruota</span>
      </Tasto>
      <Tasto
        icona={Hand}
        testo="Sposta"
        title="Sposta · per camminare W A S D, Q ed E per scendere e salire"
        aria-pressed={modo === "sposta"}
        disabled={!pronto}
        onClick={comando(() => muovi("sposta"))}
      >
        <span>Sposta</span>
      </Tasto>
      <Tasto
        icona={Scan}
        testo="Centra la scena"
        disabled={!pronto}
        onClick={comando(centra)}
      >
        <span>Centra</span>
      </Tasto>
    </div>
  );

  const editor = (
    <Tasto
      icona={SlidersHorizontal}
      testo="Strumenti completi"
      classe="ro-editor"
      disabled={!pronto}
      onClick={comando(strumenti)}
    >
      Strumenti
    </Tasto>
  );

  return (
    <div className="ro-vicoli" ref={radice} lang="it">
      <div className="ro-strumenti">
        <div className="ro-carta ro-identita">
          <Tasto
            classe="ro-luoghi"
            ref={pulsanteLuoghi}
            testo="Luoghi"
            title={"Luoghi · " + archivio}
            aria-expanded={luoghiAperti}
            aria-haspopup="dialog"
            onClick={comando(luoghi)}
          >
            <span
              className="ro-nome"
              aria-hidden="true"
              dangerouslySetInnerHTML={{ __html: icon() + word() }}
            />
            <span className="ro-progetto">
              <span>{archivio}</span>
              <small>
                {ora} ·{" "}
                {errore ? "Da salvare" : copia ? "Copia locale" : sfondo}
              </small>
            </span>
            <ChevronDown aria-hidden="true" />
          </Tasto>
        </div>
        <div className="ro-carta ro-mano">
          {camera}
          <Tasto
            icona={suono ? Volume2 : VolumeX}
            testo="Suoni del luogo"
            title="Suoni del luogo · M"
            aria-keyshortcuts="M"
            aria-pressed={suono}
            disabled={!pronto}
            onClick={comando(ascolta)}
          >
            <span>Suono</span>
          </Tasto>
          <Tasto
            icona={Camera}
            testo="Foto PNG"
            disabled={!pronto}
            onClick={comando(foto)}
          >
            <span>Foto</span>
          </Tasto>
          <Tasto
            icona={EyeOff}
            testo="Nascondi i comandi"
            onClick={comando(nascondi)}
          >
            <span>Nascondi</span>
          </Tasto>
          {editor}
          <Tasto
            classe="ro-altro"
            icona={MoreHorizontal}
            testo="Altri comandi e strumenti"
            {...selettore("altro")}
          />
        </div>
      </div>
      <div className={"ro-zona" + (altro ? " ro-alta" : "")}>
        <div
          className="ro-avviso"
          role={errore ? "alert" : "status"}
          aria-atomic="true"
        >
          {avviso || (!pronto ? "Preparazione della scena…" : "")}
        </div>
        {aperto && (
          <div
            key={aperto}
            ref={pannello}
            className="ro-foglio"
            role="region"
            tabIndex={-1}
            id={id}
            aria-labelledby={id + "-titolo"}
          >
            <div className="ro-testa">
              <div role="heading" aria-level={2} id={id + "-titolo"}>
                {vedute
                  ? "Vedute"
                  : aperto === "info"
                    ? "Negozi"
                    : "Altri comandi"}
              </div>
              {vedute && <span>{viste.length}</span>}
              <Tasto icona={X} testo="Chiudi" onClick={chiudi} />
            </div>
            {vedute ? (
              gruppi.length ? (
                <div className="ro-gruppi">
                  {gruppi.map(([titolo, elenco]) => (
                    <div key={titolo} role="group" aria-label={titolo}>
                      <div className="ro-categoria">{titolo}</div>
                      <div className="ro-elenco">
                        {elenco.map(({ nome, indice, titolo }) => (
                          <Tasto
                            key={indice}
                            classe="ro-veduta"
                            title={titolo}
                            disabled={!pronto}
                            aria-pressed={attiva === indice}
                            onClick={comando(() => inquadra(indice))}
                          >
                            <span>{titolo}</span>
                            {attiva === indice && <Check aria-hidden="true" />}
                          </Tasto>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="ro-vuoto">
                  Nessuna veduta disponibile.
                  <Tasto
                    icona={Scan}
                    disabled={!pronto}
                    onClick={comando(centra)}
                  >
                    Centra la scena
                  </Tasto>
                </div>
              )
            ) : (
              <div className="ro-dettagli">
                {aperto === "altro" && (
                  <>
                    <div className="ro-scheda">
                      {archivio} · {ora} · {sfondo}
                      <small className="ro-versione">{releaseLabel}</small>
                    </div>
                    <Tasto
                      icona={Camera}
                      classe="ro-foto"
                      testo="Foto PNG"
                      onClick={comando(foto)}
                      disabled={!pronto}
                    >
                      Foto PNG
                    </Tasto>
                    {camera}
                    {editor}
                  </>
                )}
                <div className="ro-nota">
                  {negozi > 0 && <strong>{quanti}</strong>}
                  {negozi > 0 && (
                    <div>
                      Cambiano anche arredi, stile, tetti e insegne. Strade,
                      posizione, ingombro e numero di piani degli edifici
                      restano invariati.
                    </div>
                  )}
                  <div>
                    {modello
                      ? "La prima modifica crea una copia su questo dispositivo. L’originale resta intatto."
                      : "Le modifiche restano in questo progetto sul dispositivo."}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
      <small className="ro-rilascio" title="Versione pubblicata">
        {releaseLabel}
      </small>
      <div className="ro-basso">
        {negozi > 0 && modello && (
          <div className="ro-esito" id={id + "-effetto"}>
            La prima modifica crea una copia locale
          </div>
        )}
        <div className="ro-tavolo ro-carta">
          <Tasto
            classe="ro-apri"
            icona={LayoutGrid}
            {...selettore("vedute")}
            testo={titoloVista ? `Vedute · ${titoloVista}` : "Vedute"}
          >
            <span>Vedute{titoloVista && <small>{titoloVista}</small>}</span>
            <ChevronUp aria-hidden="true" />
          </Tasto>
          {negozi > 0 && (
            <Tasto
              classe="ro-cambia"
              icona={Shuffle}
              disabled={!pronto}
              aria-describedby={modello ? id + "-effetto" : undefined}
              onClick={comando(varia)}
            >
              <span>
                {cambia}
                <small>Arredi e tetti inclusi</small>
              </span>
            </Tasto>
          )}
          {negozi > 0 && (
            <Tasto
              classe="ro-info"
              icona={Info}
              testo="Che cosa cambia nei negozi"
              {...selettore("info")}
            />
          )}
          <div
            className="ro-storia"
            role="group"
            aria-label="Cronologia delle modifiche"
          >
            <Tasto
              classe="ro-annulla"
              icona={Undo2}
              testo="Annulla"
              disabled={!pronto || !puoAnnullare}
              onClick={storia(annulla, "ripeti")}
            >
              <span>Annulla</span>
            </Tasto>
            <Tasto
              classe="ro-ripeti"
              icona={Redo2}
              testo="Ripeti"
              disabled={!pronto || !puoRipetere}
              onClick={storia(ripeti, "annulla")}
            >
              <span>Ripeti</span>
            </Tasto>
          </div>
        </div>
      </div>
    </div>
  );
}
