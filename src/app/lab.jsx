import { defaults, springLimit } from "./setup.mjs";
import { crisp } from "../render/optics.mjs";
import { preference, profiles } from "./governor.mjs";
import { Table, Swatch } from "./studio";
import { edition, feature, labTitle, onPages } from "./version.mjs";
import { releaseLabel } from "./release.mjs";
import { PathSettings } from "./paths";
import { fishChoices } from "../life/fish.mjs";
import { HouseSettings, HouseRack, SiteGuide } from "./houses";
import { varyShops } from "../places/yokocho.mjs";
import { turnClock } from "./daybreak.mjs";
import { gardenGates, varyGates } from "../streets/stone-street.mjs";
import { streetViews } from "../places/street-views.mjs";
import { Tools, toolNames, Specimen } from "./tools";
import { varieties, isSapling } from "../plants/garden.mjs";
import { species } from "../plants/arboretum.mjs";
import { colonyLabels } from "../reef/reef-sites.mjs";
import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Waves,
  Ship,
  Layers,
  Sun,
  Palette,
  Camera,
  Images,
  Scan,
  ChevronDown,
  EyeOff,
  Settings2,
  Volume2,
  VolumeX,
  ArrowLeft,
} from "lucide-react";
import "@fontsource-variable/sofia-sans/wght.css";
import "@fontsource/sofia-sans-condensed/latin-800.css";
import "../brand/brand.css";
import "./lab.css";
import { Choice, Morph, Reveal } from "./menus";
import { plate } from "../land/plate.mjs";
import { films } from "../render/film.mjs";
import { stages as backdrops } from "../render/backdrop.js";
import { oceanLab } from "../render/oceanLab";
import { listening } from "./listening.mjs";
import { openLibrary } from "./library";
import { Shelf, entryPhoto } from "./shelf";
import Visita from "../visit/Scelta";
import { posaLibera as adattaPosa } from "../visit/posa.mjs";
import { vedute } from "../visit/vedute.mjs";
const stages = [
  ["Magra", { level: -0.8, current: 0.45, clarity: 86, tide: 2 }],
  ["Ordinaria", { level: 0, current: 1.25, clarity: 50, tide: 2 }],
  ["Piena", { level: 1.2, current: 2.4, clarity: 22, tide: 4 }],
];
const types = ["Caraibi", "Laguna", "Oceano", "Lago alpino", "Fiume"];
const beds = [
  "Corallino",
  "Sabbia",
  "Marino",
  "Lacustre",
  "Fluviale",
  "Piatto",
];
const moods = [
  "Porcellana",
  "Sabbia rosa",
  "Ardesia",
  "Nebbia",
  "Petrolio",
  "Lino",
  "Noce",
  "Rovere",
  "Grafite",
  "Ossidiana",
];
const seas = ["Specchio", "Placida", "Brezza", "Onda lunga", "Burrasca"];
const climate = [
  "Sereno",
  "Coperto",
  "Pioggia",
  "Temporale",
  "Foschia",
  "Neve",
];
const options = ["Acqua", "Fondale", "Luce", "Studio", "Pennello", "Barca"];
let api, dragStart;

// Position by keyboard on the same terrain intersection as a tap.
function SpringAim({ warn }) {
  const [aim, move] = useState({
    clientX: innerWidth / 2,
    clientY: innerHeight / 2,
  });
  const step = (e) => {
    const dx = (e.key === "ArrowRight") - (e.key === "ArrowLeft");
    const dy = (e.key === "ArrowDown") - (e.key === "ArrowUp");
    if (!dx && !dy) return;
    e.preventDefault();
    const size = e.shiftKey ? 1 : 12;
    move({
      clientX: Math.max(0, Math.min(innerWidth - 1, aim.clientX + size * dx)),
      clientY: Math.max(0, Math.min(innerHeight - 1, aim.clientY + size * dy)),
    });
    warn("");
  };
  useEffect(() => {
    const tip = document.querySelector(".placement-tip");
    tip.hidden = false;
    tip.style.transform =
      "translate(" + (aim.clientX - 10) + "px," + (aim.clientY - 10) + "px)";
    tip.dataset.valid = api.waterSpot(aim) ? "yes" : "no";
  }, [aim]);
  return (
    <button
      autoFocus
      onKeyDown={step}
      onClick={() => api.place(api.waterSpot(aim))}
    >
      Posa
    </button>
  );
}

const localTime = (hour) => {
  const minute = Math.floor(hour * 60 + 0.000001);
  return [Math.floor(minute / 60), minute % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
};
function App({ book }) {
  const opening = book.opening;
  const [preview, setPreview] = useState(preference);
  const [notice, message] = useState(null);
  const [subject, file] = useState(book.name);
  useEffect(() => {
    if (onPages) document.title = labTitle + " · " + subject;
  }, [subject]);
  const noteTimer = React.useRef();
  book.report = (status, text) => {
    file(book.name);
    clearTimeout(noteTimer.current);
    if (status === "error") message({ text, error: true });
    else if (status === "copy") {
      message({ text: "Modifichi una copia su questo dispositivo." });
      noteTimer.current = setTimeout(() => message(null), 3100);
    } else if (status === "saved") message(null);
  };
  const [view, reveal] = useState(0);
  const [wayId, setWayId] = useState(null);
  const [selection, setSelection] = useState(null);
  const [guide, showGuide] = useState(false);
  const [reading, read] = useState({});
  const [s, set] = useState(book.state),
    [panel, panelSet] = useState(-1),
    [tool, pick] = useState(0),
    [hide, vis] = useState(false),
    [hist, update] = useState([[], []]),
    [error, fail] = useState("");
  const [poseIndex, setPoseIndex] = useState(0);
  const [editing, setEditing] = useState(!onPages);
  const [ready, setReady] = useState(false);
  const [listeningNow, setListening] = useState(false);
  const [soundError, setSoundError] = useState("");
  useEffect(() => {
    if (!ready || !api) return;
    const engine = api;
    const audio = listening(engine, setListening, setSoundError);
    engine.audio = audio;
    function muteKey(e) {
      if (
        e.key.toLowerCase() !== "m" ||
        e.repeat ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.isComposing ||
        e.defaultPrevented ||
        e.target.closest?.(
          "input,textarea,select,dialog,[contenteditable=true]",
        )
      )
        return;
      e.preventDefault();
      toggleSound();
    }
    window.addEventListener("keydown", muteKey);
    return () => {
      window.removeEventListener("keydown", muteKey);
      audio.dispose();
      delete engine.audio;
    };
  }, [ready]);
  function toggleSound() {
    setSoundError("");
    api?.audio?.toggle();
  }
  useEffect(() => {
    if (onPages && error) window.dispatchEvent(new Event("bonseki-avviso"));
  }, [error]);
  const backToVisit = React.useRef(null);
  useEffect(() => {
    const show = () => setReady(true);
    if (document.querySelector("main canvas")?.dataset.ready) show();
    window.addEventListener("isola-ready", show);
    return () => window.removeEventListener("isola-ready", show);
  }, []);
  const [stops, setStops] = useState(null);
  const [courts, setCourts] = useState(null);
  const [secrets, setSecrets] = useState(0);
  const views = React.useMemo(
    () =>
      streetViews(
        s,
        stops?.items,
        courts?.sites,
        courts?.trees,
        stops?.canal,
        stops?.waterfront,
      ),
    [s.houses, s.paths, stops, courts],
  );
  const gates = React.useMemo(
    () => gardenGates(s.houses, s.paths, false, plate(s)),
    [s.houses, s.paths, s.width, s.length],
  );
  const district = views.some((v) => v.name === "Quartiere");
  const tour = React.useMemo(
    () => (views.length ? views : vedute(book.study, opening)),
    [views, book, opening],
  );
  const vary = district ? (
    <>
      {s.houses.some((h) => h.shop) && (
        <>
          <button
            className="tradeShuffle"
            onClick={() => change({ houses: varyShops(s.houses, s.seed) })}
          >
            Varia botteghe
          </button>
          <small className="garden-hint">
            Cambia attività, arredi e stile. Conserva vie, ingombri e numero di
            piani.
          </small>
        </>
      )}
      {!!gates.length && (
        <>
          <button
            className="tradeShuffle"
            onClick={() => change({ houses: varyGates(s) })}
          >
            Varia portici
          </button>
          <small className="garden-hint">
            Cambia tende, vasi e lanterne lungo il granito.
            {secrets === 3 && " Cerca tre piccole pietre fra i ventagli."}
          </small>
        </>
      )}
    </>
  ) : null;
  const picked = s.houses.find((h) => h.id === selection);
  function apply(next) {
    set(next);
    book.change(next);
    api?.sync(next);
  }
  function change(delta) {
    const prev = api?.state || s;
    if (
      Object.keys(delta).every((k) =>
        [
          "power",
          "soft",
          "brush",
          "ink",
          "alt",
          "plantSize",
          "spacing",
          "specimen",
          "template",
          "wayStyle",
          "plot",
          "clearing",
        ].includes(k),
      )
    ) {
      apply({ ...prev, ...delta });
      return;
    }
    delta = turnClock(prev, delta);
    if (!dragStart || dragStart === prev || delta.marks || delta.garden)
      update(([a]) => [[...a.slice(-34), prev], []]);
    apply({ ...prev, ...delta });
  }
  function undo(i) {
    const [a, b] = hist;
    if (i) {
      if (!b.length) return;
      update([[...a, s], b.slice(1)]);
      apply(b[0]);
    } else {
      if (!a.length) return;
      update([a.slice(0, -1), [s, ...b]]);
      apply(a.at(-1));
    }
  }
  useEffect(() => {
    try {
      api = oceanLab(
        s,
        change,
        opening,
        (id, open) => {
          setWayId(id);
          if (open) {
            origin.current = document.querySelector(
              '.ground-tools button[aria-label="Sentiero"]',
            );
            panelSet(4);
          }
        },
        fail,
      );
      api.thresholds = (items, n, canal, waterfront) => {
        setStops({ items, canal, waterfront });
        setSecrets(n);
      };
      api.courtyards = setCourts;
      book.view = api.pose;
      window.addEventListener("pagehide", () => book.remember());
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "hidden" && book.modified)
          book.remember();
      });
    } catch (e) {
      fail(e.message);
      console.error(e);
    }
    window.addEventListener("keydown", (e) => {
      if (!api || e.target.closest?.("dialog")) return;
      if (
        e.key.toLowerCase() === "f" &&
        !e.repeat &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        api.state.tilt &&
        !api.view
      )
        showGuide((g) => !g);
      if (e.key === "Escape") {
        showGuide(false);
        vis(false);
        panelSet(-1);
      }
      if (e.key === "[" || e.key === "]")
        change({
          brush: Math.max(
            0.5,
            Math.min(12, api.state.brush + (e.key === "]" ? 0.5 : -0.5)),
          ),
        });
      if (e.key === "h") vis((h) => !h);
    });
  }, []);
  useEffect(() => {
    if (!api) return;
    api.guide = guide && !!s.tilt && !view;
    if (!s.tilt || view) showGuide(false);
  }, [guide, s.tilt, view]);
  useEffect(() => {
    if (api && view === 5 && s.boatMode !== 2) {
      api.reveal(0);
      reveal(0);
    }
  }, [s.boatMode, view]);
  useEffect(() => {
    if (!api || panel !== 3) return;
    function updateLens() {
      const lens = api.lensInfo();
      const swing = +lens.swing.toFixed(1),
        iris = +lens.iris.toFixed(1);
      read((prev) =>
        prev.swing === swing && prev.iris === iris ? prev : { swing, iris },
      );
    }
    updateLens();
    const timer = setInterval(updateLens, 180);
    return () => clearInterval(timer);
  }, [panel]);
  const [placing, place] = useState(false),
    [warning, warn] = useState("");
  const [springIndex, chooseSpring] = useState(0);
  const source = Math.min(springIndex, s.springs.length - 1);
  const spring = s.springs[source];
  const placingSpring = placing?.kind === "spring";
  function beginSpring(e, moving = false) {
    if (view) {
      api.reveal(0);
      reveal(0);
    }
    warn("");
    place({ kind: "spring", moving, keyboard: e.detail === 0 });
  }
  React.useLayoutEffect(() => {
    if (!api) return;
    const shoal = panel === 0 && !!s.fish && !placingSpring;
    if (
      (placingSpring
        ? panel !== 0 ||
          (placing.moving ? !spring : s.springs.length >= springLimit)
        : !shoal && (panel !== 5 || !s.boatMode)) ||
      hide ||
      view ||
      (placing && !placingSpring && placing !== (shoal ? "fish" : "boat"))
    ) {
      place(false);
      warn("");
      api.place = null;
      return;
    }
    if (!placing) return;
    if (tool !== 0) {
      api.chooseTool(0);
      pick(0);
    }
    api.fishPlacement = shoal;
    api.springPlacement = placingSpring;
    api.place = (p) => {
      if (!p) {
        warn(
          placingSpring
            ? "Scegli un punto di terra sopra il livello dell’acqua."
            : "Scegli acqua più profonda, lontano dai bordi.",
        );
        return;
      }
      if (placingSpring) {
        const springs = s.springs.slice();
        const i = placing.moving ? source : springs.length;
        const { hx, hz } = plate(s);
        const clamp = (x, h) => Math.min(h, Math.max(-h, x));
        springs[i] = [
          clamp(p[0], hx),
          clamp(p[1], hz),
          springs[i]?.[2] ?? 1000,
        ];
        chooseSpring(i);
        change({ springs });
      } else change(shoal ? { school: p } : { mooring: p });
      place(false);
      warn("");
    };
    return () => {
      api.place = null;
      api.fishPlacement = false;
      api.springPlacement = false;
    };
  }, [
    placing,
    panel,
    view,
    hide,
    s.boatMode,
    s.fish,
    s.type,
    s.springs,
    source,
  ]);
  useEffect(() => {
    function historyKey(e) {
      if (
        !api ||
        !(e.metaKey || e.ctrlKey) ||
        e.altKey ||
        e.defaultPrevented ||
        e.isComposing
      )
        return;
      if (
        e.target.matches?.(
          "input:not([type=range]),textarea,[contenteditable=true]",
        )
      )
        return;
      if (e.target.closest?.("dialog") || e.key.toLowerCase() !== "z") return;
      e.preventDefault();
      if (!document.querySelector("canvas[data-edit]"))
        undo(e.shiftKey ? 1 : 0);
    }
    window.addEventListener("keydown", historyKey);
    return () => window.removeEventListener("keydown", historyKey);
  }, [hist, s]);
  const active = s.theme < 0 ? defaults[s.type] : s.theme;
  const wooden = active === 6 || active === 7;
  const autoTilt = s.autoSwing ?? s.swing === 1.2;
  const row = (k, name, min, max, unit = "", step = 1) => {
    const readingText =
      k === "hour"
        ? localTime(s.hour)
        : k === "iris"
          ? s[k]
            ? "f/" + s[k]
            : "Auto" + (reading.iris ? " · f/" + reading.iris : "")
          : k === "swing" && autoTilt
            ? "Auto · " + (reading.swing ?? s.swing)
            : s[k];
    return (
      <label>
        {name}
        <b>
          {readingText}
          {unit}
        </b>
        <input
          aria-label={name}
          aria-valuetext={String(readingText) + unit}
          onPointerDown={() => (dragStart = api.state)}
          onLostPointerCapture={() => (dragStart = null)}
          onPointerUp={() => (dragStart = null)}
          type="range"
          min={min}
          max={max}
          value={k === "swing" && autoTilt ? (reading.swing ?? s[k]) : s[k]}
          step={step}
          onChange={(e) =>
            change({
              [k]: +e.target.value,
              ...(k === "swing" ? { autoSwing: false } : {}),
            })
          }
        />
      </label>
    );
  };
  function select(k, name, list, extra = () => ({})) {
    return (
      <div className="sel">
        {name}
        <Choice
          key={k}
          label={name}
          items={list}
          index={s[k]}
          onPick={(i) => change({ [k]: i, ...extra(i) })}
        />
      </div>
    );
  }
  const btn = (title, I, fn, on = false, disabled = false) => (
    <button
      key={title}
      aria-label={title}
      title={title}
      disabled={disabled}
      onClick={fn}
      className={on ? "on" : ""}
    >
      <I size={17} />
    </button>
  );
  const origin = React.useRef(null);
  const toggle = (i) => {
    if (panel !== i)
      origin.current =
        i < 4
          ? document.querySelectorAll("aside button")[i]
          : document.querySelector('footer button[title="Barca"]');
    panelSet(panel === i ? -1 : i);
  };
  function selectTool(i, anchor, settings = false) {
    if ((i === 7 && view > 1) || (i >= 8 && view)) {
      api.reveal(0);
      reveal(0);
    }
    origin.current = anchor;
    api.chooseTool(i);
    pick(i);
    panelSet(settings && !(panel === 4 && tool === i) ? 4 : -1);
  }
  return (
    <main
      data-shelf={
        tool > 0
          ? tool === 7
            ? "garden"
            : tool === 8
              ? "houses"
              : "soil"
          : undefined
      }
      className={"tone" + active + (hide || !editing ? " hide" : "")}
    >
      {wooden && (
        <Table kind={active} amount={s.figure} cut={s.cut} seed={s.boardSeed} />
      )}
      <div className="shade" aria-hidden="true">
        <div className="plinth" style={{ opacity: s.shade / 100 }} />
      </div>
      <canvas style={{ cursor: placing ? "crosshair" : undefined }} />
      {tool === 8 && <SiteGuide builder={api.builder} select={setSelection} />}
      <span className="focus-ring" aria-hidden="true" />
      {guide && !view && s.tilt > 0 && (
        <button className="focus-chip" onClick={() => showGuide(false)}>
          Zona nitida · F <span>×</span>
        </button>
      )}
      {error && <output>{error}</output>}
      {editing && notice && (
        <span
          className={"fileNote" + (notice.error ? " problem" : "")}
          role={notice.error ? "alert" : "status"}
        >
          {notice.text}
        </span>
      )}
      {editing && !hide && soundError && !notice && (
        <span className="fileNote" role="status">
          {soundError}
        </span>
      )}
      {placing && !hide && (
        <>
          <i aria-hidden="true" hidden className="placement-tip" />
          <div className="placement-callout">
            <span role="status">
              {warning ||
                (placingSpring
                  ? placing.keyboard
                    ? "Frecce per mirare sul terreno, Invio per posare."
                    : "Tocca il terreno sopra il livello dell’acqua."
                  : placing === "fish"
                    ? "Tocca l’acqua per spostare il banco."
                    : "Tocca l’acqua per spostare la barca.")}
            </span>
            {placing.keyboard && <SpringAim warn={warn} />}
            <button
              autoFocus={!placing.keyboard}
              aria-label="Annulla posa"
              onClick={() => {
                place(false);
                warn("");
              }}
            >
              Annulla
            </button>
          </div>
        </>
      )}
      {!editing && !hide && (
        <Shelf
          book={book}
          name={subject}
          access={() => api}
          before={() => showGuide(false)}
        >
          {(openGallery, trigger, galleryOpen) => (
            <Visita
              modello={book.isStudy}
              copia={!!book.id}
              nome={subject}
              ora={localTime(s.hour)}
              sfondo={moods[active]}
              viste={tour.map((v) => v.name)}
              paesaggio={!views.length}
              attiva={Math.min(tour.length - 1, poseIndex)}
              negozi={district ? s.houses.filter((h) => h.shop).length : 0}
              pronto={ready}
              suono={listeningNow}
              ascolta={toggleSound}
              avviso={notice?.text || soundError}
              errore={!!notice?.error}
              puoAnnullare={!!hist[0].length}
              puoRipetere={!!hist[1].length}
              modo={tool === -1 ? "sposta" : "ruota"}
              inquadra={(i) => {
                if (!api || !tour[i]) return;
                selectTool(0, null);
                setPoseIndex(i);
                api.compose(
                  adattaPosa(
                    tour[i],
                    s.houses,
                    innerWidth / innerHeight,
                    innerHeight,
                  ),
                );
              }}
              varia={() => change({ houses: varyShops(s.houses, s.seed) })}
              annulla={() => undo(0)}
              ripeti={() => undo(1)}
              muovi={(m) => selectTool(m === "ruota" ? 0 : -1, null)}
              centra={() => {
                api.reset();
                setPoseIndex(-1);
              }}
              foto={() => api.photo()}
              nascondi={() => vis(true)}
              luoghi={openGallery}
              pulsanteLuoghi={trigger}
              luoghiAperti={galleryOpen}
              strumenti={() => {
                setEditing(true);
                requestAnimationFrame(() =>
                  backToVisit.current?.focus({ preventScroll: true }),
                );
              }}
            />
          )}
        </Shelf>
      )}
      <header
        style={
          s.hour <= 6 || s.hour >= 18
            ? { color: "#fff", textShadow: "0 1px 5px #132a37" }
            : undefined
        }
      >
        {!onPages && (
          <a
            href={!book.isHome ? "?acqua" : "?cala"}
            aria-label={
              !book.isHome ? "Torna al tuo diorama" : "Torna alla cala"
            }
            title={!book.isHome ? "Torna al tuo diorama" : "Torna alla cala"}
          >
            <ArrowLeft size={15} />
          </a>
        )}
        {editing && (
          <Shelf
            book={book}
            name={subject}
            access={() => api}
            before={() => {
              panelSet(-1);
              showGuide(false);
              place(false);
            }}
          />
        )}
        {book.proof && (
          <small className="proof" title="Salvataggio separato dal tuo diorama">
            Prova
          </small>
        )}{" "}
        <small id="meter" title={"Acqua " + edition + " · " + feature} />
        {onPages && editing && (
          <button
            type="button"
            className="backToVisit"
            title="Torna alla visita"
            aria-label="Torna"
            ref={backToVisit}
            onClick={() => {
              api.reveal(0);
              reveal(0);
              showGuide(false);
              place(false);
              selectTool(0, null);
              setEditing(false);
              requestAnimationFrame(() =>
                document
                  .querySelector(".ro-luoghi")
                  ?.focus({ preventScroll: true }),
              );
            }}
          >
            <ArrowLeft size={17} aria-hidden="true" />
            <span>Torna</span>
          </button>
        )}
      </header>
      <aside>
        {[Waves, Layers, Sun, Palette].map((I, i) => (
          <button
            key={i}
            aria-expanded={panel === i}
            onClick={() => toggle(i)}
            className={panel === i ? "on" : ""}
          >
            <I size={16} />
            <span>
              {
                [
                  district ? "Acqua" : types[s.type],
                  district ? "Quartiere" : beds[s.bed],
                  localTime(s.hour),
                  moods[active],
                ][i]
              }
            </span>
            <ChevronDown size={12} />
          </button>
        ))}
      </aside>
      <Morph section={panel} show={panel >= 0 && !hide} anchor={origin}>
        <article
          className={
            placing ? "is-placing" : panel === 4 ? "parameters" : undefined
          }
        >
          <strong>
            {panel === 4
              ? toolNames[tool]
              : onPages && district && panel === 1
                ? "Quartiere"
                : options[panel]}
          </strong>
          <button
            className="close"
            aria-label="Chiudi"
            onClick={() => toggle(panel)}
          >
            ×
          </button>
          {panel === 0 && (
            <>
              {select("type", "Ambiente", types, (i) => ({
                density: 61,
                fish: s.fish ? 1 : 0,
                specimen: i < 3 && s.specimen === 9 ? 7 : s.specimen,
                school: null,
                bed: [0, 1, 2, 3, 4][i],
                depth: [9, 4, 14, 10, 4][i],
                wind: [6, 2, 12, 3, 4][i],
                tide: [2, 1, 3, 1, 1][i],
                clarity: [84, 77, 65, 91, 46][i],
                theme: -1,
                level: 0,
              }))}
              {s.type === 4 && (
                <div
                  className="stages"
                  role="group"
                  aria-label="Regime del fiume"
                >
                  {stages.map(([label, delta]) => {
                    const selected = Object.entries(delta).every(
                      ([k, v]) => s[k] === v,
                    );
                    return (
                      <button
                        key={label}
                        aria-pressed={selected}
                        className={selected ? "on" : ""}
                        onClick={() => change(delta)}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              )}
              {select("tide", "Moto", seas, (i) => ({
                wind: [0, 2, 6, 12, 19][i],
              }))}
              {row("level", "Livello", -3, 3, " m", 0.1)}
              {s.type === 4 && row("current", "Corrente", 0.2, 3, " m/s", 0.05)}
              {s.type === 4 && row("vortices", "Vortici", 0, 100, "%")}
              <div className="springs" role="group" aria-label="Sorgenti">
                <button
                  disabled={s.springs.length >= springLimit}
                  onClick={(e) => beginSpring(e)}
                >
                  Aggiungi sorgente
                </button>
                {spring && (
                  <>
                    <div className="sel">
                      Sorgente
                      <Choice
                        label="Sorgente"
                        items={s.springs.map(
                          ([x, z], i) =>
                            i + 1 + " · " + x.toFixed(1) + " / " + z.toFixed(1),
                        )}
                        index={source}
                        onPick={chooseSpring}
                      />
                    </div>
                    <label>
                      Portata <b>{spring[2]} L/s</b>
                      <input
                        type="range"
                        aria-label="Portata"
                        aria-valuetext={spring[2] + " litri al secondo"}
                        min={10}
                        max={5000}
                        value={spring[2]}
                        onPointerDown={() => (dragStart = api.state)}
                        onLostPointerCapture={() => (dragStart = null)}
                        onPointerUp={() => (dragStart = null)}
                        onChange={(e) => {
                          const springs = s.springs.slice();
                          springs[source] = [
                            spring[0],
                            spring[1],
                            +e.target.value,
                          ];
                          change({ springs });
                        }}
                      />
                    </label>
                    <button
                      aria-label="Sposta sorgente"
                      onClick={(e) => beginSpring(e, true)}
                    >
                      Sposta
                    </button>
                    <button
                      aria-label="Rimuovi sorgente"
                      onClick={() =>
                        change({
                          springs: s.springs.filter((_, i) => i !== source),
                        })
                      }
                    >
                      Rimuovi
                    </button>
                  </>
                )}
              </div>
              {s.type !== 4 &&
                s.tide > 0 &&
                row("waveHeight", "Altezza onde", 25, 170, "%")}
              {row("wind", "Vento", 0, 24, " m/s")}
              {row("angle", "Direzione vento", 0, 360, "°")}
              {row("clarity", "Limpidezza", 0, 100, "%")}
              {s.type >= 3 && row("amber", "Tono ambrato", 0, 100, "%")}
              {row("polarizer", "Polarizzatore", 0, 100, "%")}
              {s.type !== 4 && row("spume", "Spuma di riva", 0, 100, "%")}
              <button
                aria-pressed={s.opticalDepth}
                title="Confronta la profondità apparente con quella del modello"
                className={s.opticalDepth ? "on" : ""}
                onClick={() => change({ opticalDepth: !s.opticalDepth })}
              >
                Rifrazione
              </button>
              {select("fish", "Pesci", fishChoices(s.type))}
              {!!s.fish && (
                <>
                  {row("fishCount", "Numero", 1, 32)}
                  {row("fishSize", "Dimensioni", 65, 135, "%")}
                  {row("activity", "Vivacità", 0, 100, "%")}
                  <button
                    aria-pressed={placing === "fish"}
                    className={placing === "fish" ? "on" : ""}
                    onClick={() => {
                      place(placing ? false : "fish");
                      warn("");
                    }}
                  >
                    {placing === "fish" ? "Annulla posa" : "Sposta banco"}
                  </button>
                  <button
                    onClick={() => {
                      if (api.seeFish()) panelSet(-1);
                      else warn("Serve acqua più profonda.");
                    }}
                  >
                    Da vicino
                  </button>
                  {!placing &&
                    (warning ? (
                      <p role="status">{warning}</p>
                    ) : (
                      <p id="fish-note" role="status" />
                    ))}
                </>
              )}
            </>
          )}
          {panel === 1 && (
            <>
              {select("bed", "Suolo", beds, () => ({ density: 61 }))}
              {row("depth", "Profondità di base", 3, 18, " m", 0.5)}
              {select(
                "landform",
                "Profilo",
                [
                  "Isole",
                  "Falesie",
                  "Crinale",
                  "Baia",
                  "Valle",
                  "Canale",
                  "Promontorio",
                ],
                (i) => ({ islands: i ? Math.max(1, s.islands) : s.islands }),
              )}
              {s.landform >= 4
                ? null
                : row("islands", s.landform ? "Rilievi" : "Isole", 0, 2)}
              {row(
                "relief",
                s.landform ? "Dislivello" : "Quota isole",
                0,
                12,
                " m",
                0.5,
              )}
              {row("rockiness", "Affioramenti", 0, 100, "%")}
              {row("grain", "Grana", 0, 100, "%")}
              {(s.bed === 3 || s.bed === 4) &&
                row("bankRelief", "Greto", 0, 100, "%")}
              {s.type < 2 &&
                s.bed < 2 &&
                row("strand", "Battigia", 0, 100, "%")}
              {row("growth", "Vegetazione", 0, 100, "%")}
              {s.growth > 0 &&
                (s.bed === 3 || s.bed === 4 || (s.type < 2 && s.bed !== 5)) &&
                row("turf", "Erbe basse", 0, 100, "%")}
              {((s.type < 2 && !s.treeKind && s.growth > 0) ||
                s.garden?.some(([k]) => k === 5)) &&
                row("roots", "Radici esposte", 0, 100, "%")}
              {s.growth > 0 && (
                <>
                  {select("treeKind", "Chiome", species)}
                  {row("treeSize", "Taglia", 45, 155, "%")}
                </>
              )}
              {(s.growth > 0 || s.garden?.some(([k]) => k > 0 && k <= 5)) && (
                <>
                  {row("leafMass", "Foltezza", 0, 100, "%")}
                  {row("sway", "Oscillazione", 0, 100, "%")}
                  {s.growth > 0 &&
                    s.type >= 2 &&
                    s.bed !== 5 &&
                    row("bloom", "Fioritura", 0, 100, "%")}
                </>
              )}
              {s.bed === 0 && select("reef", "Coralli", colonyLabels)}
              {s.bed === 0 &&
                s.density > 0 &&
                row("colony", "Crescita", 0, 100, "%")}
              {s.bed !== 5 &&
                row(
                  "density",
                  s.bed === 0 ? "Barriera" : "Densità",
                  0,
                  100,
                  "%",
                )}
              {s.bed === 3 && row("reeds", "Erbe sommerse", 0, 100, "%")}
              {s.type >= 3 && row("lilies", "Ninfee spontanee", 0, 100, "%")}
              {(s.bed === 3 || s.bed === 4) &&
                row("round", "Levigatura", 0, 100, "%")}
              {vary}
              <button onClick={() => change({ seed: s.seed + 1 })}>
                Varia paesaggio
              </button>
              <button
                onClick={() =>
                  change({
                    marks: [],
                    garden: [],
                    houses: [],
                    islands: 0,
                    landform: 0,
                    bed: 5,
                    level: 0,
                    density: 0,
                  })
                }
              >
                Spiana
              </button>
            </>
          )}
          {panel === 2 && (
            <>
              {row("hour", "Ora locale", 0, 23.75, "", 0.25)}
              {row("sunTurn", "Ruota la luce", -180, 180, "°")}
              {s.hour > 6 &&
                s.hour < 18 &&
                row("sunLift", "Inclina la luce", -25, 40, "°")}
              {row("direct", "Sole diretto", 0, 100, "%")}
              {row("caustics", "Luce sul fondo", 0, 100, "%")}
              {select(
                "season",
                "Stagione",
                ["Libera", "Primavera", "Estate", "Autunno", "Inverno"],
                (i) => ({ snow: i === 4 ? 66 : 0 }),
              )}
              {select("weather", "Meteo", climate, (i) => ({
                cloud: [10, 88, 84, 100, 60, 78][i],
                ...(i === 3 ? { tide: 4, wind: 19 } : {}),
              }))}
              {row("cloud", "Nuvolosità", 0, 100, "%")}
              {row("haze", "Foschia", 0, 100, "%")}
              {select(
                "film",
                "Pellicola",
                films.map((f) => f.name),
              )}
              {(s.weather === 2 || s.weather === 3) && (
                <>
                  {row("rainfall", "Intensità pioggia", 0, 100, "%")}
                  {s.rainfall > 0 &&
                    select("shutter", "Scatto", [
                      "Rapido",
                      "Naturale",
                      "Lento",
                    ])}
                </>
              )}
              {s.season === 1 &&
                row("blossom", "Ciliegi in fiore", 0, 100, "%")}
              {(s.season === 1 || s.season === 3) &&
                row(
                  "leafFall",
                  s.season === 1 ? "Petali di ciliegio" : "Caduta foglie",
                  0,
                  100,
                  "%",
                )}
              {s.weather === 5 && row("flakes", "Fiocchi", 0, 100, "%")}
              {(s.season === 4 || s.weather === 5 || s.snow > 0) &&
                row("snow", "Manto di neve", 0, 100, "%")}
              {!!s.houses.length &&
                row("litRooms", "Luci delle case", 0, 140, "%")}
              {s.litRooms > 0 &&
                s.houses.some(
                  (h) =>
                    h.style === 3 ||
                    h.style === 1 ||
                    (h.style === 0 && h.w >= 5),
                ) &&
                row("lanterns", "Lanterne", 0, 100, "%")}
              <button
                onClick={() => api.sideLight()}
                title="Ruota la camera fuori dal riflesso del sole"
              >
                <Sun size={15} /> Luce laterale
              </button>
              <br />
              <button onClick={() => change({ hour: 6 })}>Alba</button>
              <button onClick={() => change({ hour: 18 })}>Tramonto</button>
              <button onClick={() => change({ hour: 23 })}>Notte</button>
            </>
          )}
          {panel === 3 && (
            <>
              <div className="sel">
                Anteprima
                <Choice
                  label="Anteprima"
                  items={profiles}
                  index={preview}
                  onPick={(i) => {
                    api.preview(i);
                    setPreview(i);
                  }}
                />
              </div>
              <small className="focus-help">
                {
                  [
                    "Adatta il carico della GPU. Rallenta dopo 12 s senza gesti.",
                    "Qualità costante, anche a scena ferma.",
                    "Fino a 30 fps. Foto a piena risoluzione.",
                  ][preview]
                }
              </small>
              {row("tilt", "Sfocatura", 0, 100, "%")}
              {s.tilt > 0 && (
                <>
                  {autoTilt && row("miniature", "Miniatura", 0, 100, "%")}
                  {row("focus", "Fuoco · vicino / lontano", -85, 85)}
                  {row("swing", "Basculaggio", -8.5, 8.5, "°", 0.1)}
                  {row("iris", "Diaframma", 0, 22, "", 0.5)}
                </>
              )}
              {row("macro", "Macro · oltre 10×", 0, 100, "%")}
              <div className="optic-tools">
                {s.tilt > 0 && (
                  <button
                    aria-pressed={guide}
                    className={guide ? "on" : ""}
                    title="Mostra la zona nitida · F"
                    onClick={() => showGuide(!guide)}
                  >
                    Zona nitida
                  </button>
                )}
                <button
                  onClick={() => {
                    api.autoFocus();
                    showGuide(false);
                    change({
                      ...crisp,
                      macro: 100,
                      focus: 0,
                      iris: 0,
                      swing: 1.2,
                      autoSwing: true,
                    });
                  }}
                >
                  Ottica automatica
                </button>
              </div>
              {s.tilt > 0 && (
                <small className="focus-help">
                  <span>
                    In Ruota tocca per il fuoco. Spazio e trascina per spostare
                    la vista.
                  </span>
                  <button onClick={() => api.autoFocus()}>
                    Sblocca il fuoco
                  </button>
                </small>
              )}
              {select("edges", "Contorni", ["Automatici", "Fini", "Leggeri"])}
              {row("contact", "Ombre vicine", 0, 100, "%")}
              {!!(s.houses.length || s.paths.length || s.boatMode) &&
                row("wear", "Patina", 0, 100, "%")}
              {row("shade", "Ombra della base", 0, 100, "%")}
              {select("stage", "Sfondo", backdrops)}
              {row("slice", "Spessore terra", 0.5, 6, " m", 0.1)}
              <div className="swatches">
                {moods.map((v, i) => (
                  <button
                    key={v}
                    className={i === active ? "chosen" : ""}
                    aria-pressed={i === active}
                    onClick={() => {
                      change({ theme: i, stage: 0 });
                      if (i === 6 || i === 7)
                        requestAnimationFrame(() => {
                          document
                            .querySelector(".boardControl")
                            ?.scrollIntoView({
                              block: "nearest",
                              behavior: matchMedia(
                                "(prefers-reduced-motion: reduce)",
                              ).matches
                                ? "instant"
                                : "smooth",
                            });
                        });
                    }}
                  >
                    <Swatch kind={i} />
                    {v}
                  </button>
                ))}
              </div>
              {wooden && (
                <>
                  {select("cut", "Taglio", ["Fiammato", "Rigatino"])}
                  {row("figure", "Venatura", 0, 100, "%")}
                  <button
                    className="boardControl"
                    onClick={() =>
                      change({ boardSeed: (s.boardSeed + 1) % 100000 })
                    }
                  >
                    Altra tavola
                  </button>
                </>
              )}
              <button onClick={() => change({ theme: -1, stage: 0 })}>
                Predefinito ambiente
              </button>
            </>
          )}
          {panel === 5 && (
            <>
              {select(
                "boatMode",
                "Navigazione",
                ["Assente", "In rada", "In moto"],
                () => ({ mooring: api.location() }),
              )}
              {!!s.boatMode && (
                <>
                  {select("livery", "Scafo", [
                    "Avorio",
                    "Corallo",
                    "Petrolio",
                    "Legno",
                  ])}
                  {row("glassTint", "Vetro fumé", 0, 100, "%")}
                  {row("cabinLight", "Luce in cabina", 0, 100, "%")}
                  {s.boatMode === 2 && (
                    <>
                      {select("voyage", "Rotta", ["Crociera", "In cerchio"])}
                      {row("knots", "Velocità", 1, 9, " nodi")}
                      {row("wake", "Scia", 0, 100, "%")}
                    </>
                  )}
                  {s.boatMode === 1 && (
                    <label>
                      Orientamento
                      <input
                        type="range"
                        min="0"
                        max="359"
                        value={Math.round(
                          ((((s.mooring[2] * 180) / Math.PI) % 360) + 360) %
                            360,
                        )}
                        onPointerDown={() => (dragStart = api.state)}
                        onPointerUp={() => (dragStart = null)}
                        onLostPointerCapture={() => (dragStart = null)}
                        onChange={(e) =>
                          change({
                            mooring: [
                              ...s.mooring.slice(0, 2),
                              (Number(e.target.value) * Math.PI) / 180,
                            ],
                          })
                        }
                      />
                    </label>
                  )}
                  <button
                    className={placing ? "on" : ""}
                    onClick={() => {
                      place(placing ? false : "boat");
                      warn("");
                    }}
                  >
                    {placing ? "Annulla posa" : "Sposta"}
                  </button>
                  <button
                    onClick={() => {
                      api.focus();
                      panelSet(-1);
                    }}
                  >
                    Da vicino
                  </button>
                  {!placing && <p id="boat-note" role="status" />}
                </>
              )}
            </>
          )}
          {panel === 4 && tool === 7 && (
            <>
              <div className="selected-plant">
                {!!s.specimen && <Specimen k={s.specimen} />}
                <span>{varieties[s.specimen]}</span>
              </div>
              {!!s.specimen &&
                row(
                  "plantSize",
                  s.specimen === 10 ? "Altezza rocce" : "Taglia",
                  40,
                  165,
                  "%",
                )}
              {isSapling(s.specimen)
                ? row("spacing", "Distanza", 1.25, 8, " m", 0.25)
                : s.specimen
                  ? row("plot", "Raggio", 0.45, 3.8, " m", 0.05)
                  : row("clearing", "Raggio", 0.6, 7, " m", 0.1)}
              <small className="garden-hint">
                {!s.specimen
                  ? "Trascina per aprire un varco tra le piante."
                  : isSapling(s.specimen)
                    ? "Tocca per piantare un albero. Trascina per creare un filare."
                    : s.specimen === 10
                      ? "Tocca un terreno libero, piano e asciutto. La corte si apre verso il sentiero. Per toglierla, usa Radura al centro."
                      : s.specimen === 9
                        ? "Pianta in acqua dolce, tra 20 cm e 3 m di profondità. I fiori si aprono al sole."
                        : "Tocca per piantare un gruppo. Trascina per seguire la riva."}
              </small>
            </>
          )}
          {panel === 4 && tool === 8 && (
            <HouseSettings
              builder={api.builder}
              vary={vary}
              picked={picked}
              template={s.template}
              start={() => (dragStart = api.state)}
              end={() => (dragStart = null)}
            />
          )}
          {panel === 4 && tool === 9 && (
            <PathSettings
              api={api.roads}
              picked={s.paths.find((p) => p.id === wayId)}
              template={s.wayStyle}
              start={() => (dragStart = api.state)}
              end={() => (dragStart = null)}
            />
          )}
          {panel === 4 && tool < 7 && (
            <>
              {tool === 6 &&
                select("ink", "Materiale", [
                  "Sabbia",
                  "Roccia",
                  "Muschio",
                  "Ghiaia",
                  "Ripristina",
                ])}
              {tool === 4 && row("alt", "Quota", -18, 12, " m", 0.25)}
              {row("brush", "Raggio", 0.5, 12, " m", 0.5)}
              {row("power", "Intensità", 1, 100, "%")}
              {row("soft", "Morbidezza", 0, 100, "%")}
              <small>[ ] &nbsp; Raggio · Esc &nbsp; Chiudi</small>
            </>
          )}
        </article>
      </Morph>
      <Reveal
        river={s.type === 4}
        sailing={s.boatMode === 2}
        value={view}
        onPick={(v) => {
          if (v && tool >= 8) {
            api.chooseTool(0);
            pick(0);
          }
          api.reveal(v);
          reveal(v);
          panelSet(-1);
        }}
      />
      <Tools
        tool={tool}
        state={s}
        change={change}
        select={selectTool}
        panel={panel}
        undo={undo}
        history={hist}
        homes={
          tool === 8 ? (
            <HouseRack
              builder={api.builder}
              picked={picked}
              template={s.template}
              panel={panel}
              select={selectTool}
            />
          ) : null
        }
      />
      {tool === 7 && (
        <div className="garden-note" role="status">
          <span className="wet-note">
            {s.specimen === 10
              ? "Cerca uno spazio piano e libero o riduci il raggio"
              : s.specimen === 9
                ? "Scegli acqua dolce profonda tra 20 cm e 3 m"
                : "Scegli un tratto di terra più piano e asciutto"}
          </span>
          <span className="plant-note">{varieties[s.specimen]}</span>
        </div>
      )}
      <footer>
        {editing && (
          <button
            type="button"
            className={listeningNow ? "on" : ""}
            title="Suoni del luogo · M"
            aria-label="Suoni del luogo"
            aria-pressed={listeningNow}
            aria-keyshortcuts="M"
            disabled={!ready}
            onClick={toggleSound}
          >
            {listeningNow ? <Volume2 size={16} /> : <VolumeX size={16} />}
          </button>
        )}
        {btn(
          "Barca",
          Ship,
          () => {
            if (view) {
              api.reveal(0);
              reveal(0);
            }
            api.chooseTool(0);
            pick(0);
            toggle(5);
          },
          panel === 5,
        )}
        {views.length > 0 && (
          <Choice
            label="Vedute"
            trigger={
              <>
                <Images size={17} aria-hidden="true" />
                <span>Vedute</span>
              </>
            }
            items={views.map((q) => q.name)}
            index={Math.min(views.length - 1, poseIndex)}
            onPick={(i) => {
              if (!api) return;
              if (view) {
                api.reveal(0);
                reveal(0);
              }
              api.chooseTool(0);
              pick(0);
              panelSet(-1);
              place(false);
              setPoseIndex(i);
              api.compose(views[i]);
            }}
          />
        )}
        {btn("Centra", Scan, () => api.reset())}
        {btn("Foto PNG", Camera, () => api.photo())}
        {btn("Nascondi · H", EyeOff, () => vis(true))}
      </footer>
      <small className="release" title="Versione pubblicata">
        {releaseLabel + (onPages ? "" : " · locale")}
      </small>
      {hide && (
        <button
          className="back"
          aria-label="Mostra i comandi"
          onClick={() => vis(false)}
        >
          <Settings2 size={16} />
        </button>
      )}
    </main>
  );
}
const root = createRoot(document.querySelector("#root"));
openLibrary()
  .then((book) => {
    if (onPages) {
      const { hour } = book.state;
      window.dispatchEvent(
        new CustomEvent("bonseki-libro", {
          detail: { name: book.name, night: hour >= 18.5 || hour < 6 },
        }),
      );
    } else if (book.picture) entryPhoto(book.picture);
    root.render(<App book={book} />);
  })
  .catch((error) => {
    if (onPages) window.dispatchEvent(new Event("bonseki-avviso"));
    root.render(
      <div className="lostPlace">
        <h1>{onPages ? "Bonseki" : "Isola"}</h1>
        <p>{error.message}</p>
        <a href="?acqua">Torna al tuo diorama</a>
      </div>,
    );
  });
