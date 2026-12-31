import React from "react";
import {
  Hand,
  Rotate3d,
  Route,
  Mountain,
  Shovel,
  Waves,
  AlignVerticalSpaceAround,
  Blend,
  Paintbrush,
  Sprout,
  House,
  Eraser,
  Settings2,
  Undo2,
  Redo2,
} from "lucide-react";
import { varieties } from "../plants/garden.mjs";
import "./tools.css";

export const toolNames = [
  "Ruota",
  "Alza",
  "Scava",
  "Canale",
  "Livella",
  "Leviga",
  "Dipingi",
  "Giardino",
  "Casa",
  "Sentiero",
];
const soil = [
  Mountain,
  Shovel,
  Waves,
  AlignVerticalSpaceAround,
  Blend,
  Paintbrush,
  Route,
];
const hints = [
  "Tocca per il fuoco, trascina per ruotare",
  "Solleva il suolo",
  "Abbassa il suolo",
  "Scava un canale",
  "Stendi la terra alla quota scelta",
  "Addolcisci un pendio",
  "Scegli il materiale del suolo",
  "Pianta o apri una radura",
  "Tocca per costruire o trascina da un angolo",
  "Trascina per un sentiero o un ponte. Con Maiusc disegni una linea retta.",
];
export function Specimen({ k }) {
  if (k === 11)
    return (
      <svg
        className="specimen garden-sample"
        viewBox="0 0 40 40"
        aria-hidden="true"
      >
        <path
          d="M12 37l4-5 1-7 6-7-3-7 1-4 3 6 8 2-1 1-6-1 1 4-6 7 11-2 .4 1.5-12 3.5-.5 4 2 4-4-1z"
          fill="#584337"
        />
        <path
          d="M20 22L10 19l-1-3m13 4-4-5"
          fill="none"
          stroke="#584337"
          strokeWidth="1.75"
        />
        <path
          d="M11 12q-1-4 4-5 5-9 13-1 6 0 5 5l-7 .5-2-2-2 2zm-9 6q.4-5 6-5 4-5 8 1 4 0 3 4H9l-3 1zm20 6q0-4 5-5 1-5 6-3 5 .4 5 6l-7 1z"
          fill="#265240"
        />
        <path
          d="M12 9q0-2 4-3 5-8 12 0l-7 1zm-9 7 4-3q3-5 9 0l-5 1zm22 5q3-9 10-4l-3 2z"
          fill="#83a059"
        />
      </svg>
    );
  if (k === 10)
    return (
      <svg
        className="specimen garden-sample"
        viewBox="0 0 40 40"
        aria-hidden="true"
      >
        <path fill="#9d9273" d="M2 25l19-9 17 7v3l-17 10-19-8Z" />
        <path fill="#efead8" stroke="#bdbcaa" d="M2 25l19-9 17 7-17 10Z" />
        <g fill="none" stroke="#b5ac93" strokeWidth=".9">
          <ellipse cx="16" cy="24" rx="8" ry="3.2" />
          <ellipse cx="16" cy="24" rx="10" ry="4.65" />
          <path d="M15 30l4 2m.5-3.1 3.2 1.65M24 28l2 1M9 22l-3.5 2" />
        </g>
        <ellipse cx="16" cy="24" rx="6.4" ry="2.64" fill="#809145" />
        <path fill="#606262" d="M11 24l2-9 3-4 4 3 2 9-5 2z" />
        <path fill="#3b4341" d="M11 24l2-9 3-4 1 14z" />
        <path fill="#9a998b" d="M16 11l4 3 1 6-4-4z" />
        <ellipse cx="28" cy="23" rx="5.52" ry="2.29" fill="#747c34" />
        <path fill="#646259" d="M24 23l1-4 4-2 2 2 1 4-4 1Z" />
        <path fill="#464c49" d="M24 23l1-4 4-2-1 7Z" />
      </svg>
    );
  return (
    <span
      className="specimen"
      aria-hidden="true"
      style={{ backgroundPosition: ((k - 1) * 100) / 8 + "% 50%" }}
    />
  );
}
export function Tools({
  tool,
  state,
  change,
  select,
  panel,
  undo,
  history,
  homes,
}) {
  const ground = (tool > 0 && tool <= 6) || tool === 9;
  const planting = tool === 7;
  const last = React.useRef(1);
  if (ground) last.current = tool;
  const building = tool === 8,
    shelf = ground || planting || building;
  function primary(id, I, text, title, active, run) {
    return (
      <button
        aria-pressed={active}
        aria-label={id === -1 ? "Sposta vista" : text}
        title={title}
        aria-keyshortcuts={id === -1 ? "Space" : undefined}
        className={(id === -1 ? "hand " : "") + (active ? "on" : "")}
        onClick={(e) => run(e.currentTarget)}
      >
        <I size={17} />
        <span>{text}</span>
      </button>
    );
  }
  function place(k) {
    change({ specimen: k });
  }
  return (
    <>
      <div
        className={
          "tool-shelf" +
          (shelf ? " open" : "") +
          (planting ? " botanical" : building ? " botanical housing" : "")
        }
        inert={!shelf}
        aria-hidden={!shelf}
      >
        {building && homes}
        {ground && (
          <div
            role="group"
            aria-label="Pennelli del terreno"
            className="rack ground-tools"
          >
            {soil.map((I, j) => {
              const id = j === 6 ? 9 : j + 1;
              return (
                <button
                  key={j}
                  className={tool === id ? "on" : ""}
                  aria-pressed={tool === id}
                  aria-label={toolNames[id]}
                  title={hints[id]}
                  onClick={(e) => select(id, e.currentTarget, true)}
                >
                  <I size={17} />
                  <span>{toolNames[id]}</span>
                </button>
              );
            })}
          </div>
        )}
        {planting && (
          <div role="group" aria-label="Piante e radure" className="rack">
            {varieties.slice(1).map((text, j) =>
              j + 1 === 9 && state.type < 3 ? null : (
                <button
                  aria-pressed={state.specimen === j + 1}
                  aria-label={text}
                  key={j}
                  title={text}
                  onClick={() => place(j + 1)}
                >
                  <Specimen k={j + 1} />
                  <span className="plant-title">{text}</span>
                </button>
              ),
            )}
            <button
              title="Libera il terreno dalle piante"
              aria-label="Radura"
              aria-pressed={!state.specimen}
              onClick={() => place(0)}
            >
              <Eraser size={18} />
              <span className="plant-title">Radura</span>
            </button>
            <em />
            <button
              title="Regola dimensioni e distanza"
              aria-label="Regola giardino"
              aria-pressed={panel === 4}
              onClick={(e) => select(7, e.currentTarget, true)}
            >
              <Settings2 size={18} />
              <span className="plant-title">Regola</span>
            </button>
          </div>
        )}
      </div>
      <nav aria-label="Strumenti">
        {primary(0, Rotate3d, "Ruota", hints[0], tool === 0, (el) =>
          select(0, el),
        )}
        {primary(
          -1,
          Hand,
          "Mano",
          "Sposta vista · Trascina col destro o con Spazio, cammina con W A S D",
          tool === -1,
          (el) => select(-1, el),
        )}
        <em />
        {primary(
          1,
          Mountain,
          "Terreno",
          "Modella il terreno e dipingi",
          ground,
          (el) => select(last.current, el, ground),
        )}
        {primary(7, Sprout, "Giardino", hints[7], planting, (el) =>
          select(7, el, planting),
        )}
        {primary(8, House, "Casa", hints[8], building, (el) =>
          select(8, el, building),
        )}
        <em />
        <button
          aria-label="Annulla"
          title="Annulla · ⌘Z"
          disabled={!history[0].length}
          onClick={() => undo(0)}
        >
          <Undo2 size={17} />
        </button>
        <button
          aria-label="Ripeti"
          title="Ripeti · ⇧⌘Z"
          disabled={!history[1].length}
          onClick={() => undo(1)}
        >
          <Redo2 size={17} />
        </button>
      </nav>
    </>
  );
}
