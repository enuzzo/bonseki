import React from "react";
import { Plus, Trash2 } from "lucide-react";
import { Choice } from "./menus";
import { pathNames, spanNames } from "../streets/ways.mjs";
import "./paths.css";

export function PathSettings({ api, picked, template, start, end }) {
  const route = picked ?? template;
  function size(k, name, min, max, step, suffix) {
    return (
      <label>
        {name}
        <b>
          {String(route[k]).replace(".", ",")}
          {suffix}
        </b>
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={route[k]}
          aria-label={name}
          onPointerDown={start}
          onPointerCancel={end}
          onPointerUp={end}
          onLostPointerCapture={end}
          onChange={(e) => api.change({ [k]: Number(e.target.value) })}
        />
      </label>
    );
  }
  return (
    <>
      <div className="path-kinds">
        <div className="sel">
          Su terra
          <Choice
            label="Su terra"
            items={pathNames}
            index={route.paving}
            onPick={(paving) => api.change({ paving })}
          />
        </div>
        <div className="sel">
          Ponte
          <Choice
            label="Ponte"
            items={spanNames}
            index={route.bridge}
            onPick={(bridge) => api.change({ bridge })}
          />
        </div>
      </div>
      <div className="build-sliders">
        {size("width", "Larghezza", 0.85, 3.55, 0.05, " m")}
        {size("rise", "Arco", 0, 100, 1, "%")}
      </div>
      <div className="path-edits">
        <button
          className="switch-rail"
          aria-pressed={!!route.rail}
          onClick={() => api.change({ rail: route.rail ? 0 : 1 })}
        >
          <i />
          Parapetto
        </button>
        {picked && (
          <>
            <button
              title="Nuovo sentiero"
              aria-label="Nuovo sentiero"
              onClick={() => api.clear()}
            >
              <Plus size={16} />
            </button>
            <button
              title="Togli sentiero"
              aria-label="Togli sentiero"
              onClick={() => api.remove()}
            >
              <Trash2 size={15} />
            </button>
          </>
        )}
      </div>
      <small className="garden-hint">
        {picked
          ? "Stai modificando il tratto selezionato. Trascina altrove per crearne un altro."
          : "Trascina sulla terra e sull’acqua. Tocca un tratto per modificarlo."}
      </small>
    </>
  );
}
