import React, { useLayoutEffect, useRef } from "react";
import {
  ChevronsUpDown,
  RotateCw,
  Settings2,
  Trash2,
  Plus,
  Dices,
} from "lucide-react";
import {
  styles,
  finishes,
  dimensions,
  shopNames,
  storeys,
  lots,
} from "../streets/lot.mjs";
import { Choice } from "./menus";
import "./houses.css";
const short = [
  "Borgo",
  "Kyoto",
  "Villa",
  "Faro",
  "Palazzo",
  "Torre",
  "Costa",
  "Riviera",
];
function sample(i) {
  if (i === 3)
    return (
      <svg
        className="specimen house-sample beacon-sample"
        viewBox="0 0 40 40"
        aria-hidden="true"
      >
        <path fill="#8d8073" d="m6 33 12-4 16 4v3l-12 3-16-3Z" />
        <path fill="#d0c3ac" d="m6 33 12-4 16 4-12 3Z" />
        <path
          fill="#f3ead4"
          stroke="#ae9f83"
          strokeWidth=".6"
          d="M15 14h10l3 19q-7 3-16 0Z"
        />
        <path fill="#b9aa90" d="M12 32q8 2 16 0v1q-8 3-16 0Z" />
        <path fill="#493d37" opacity=".24" d="M21 14h4l3 19-6 1Z" />
        <path
          fill="#353c3a"
          d="M17 34v-4a2 2 0 0 1 4 0v4ZM19 25v-3h2v3Zm-7-12h16l-2 3H14Z"
        />
        <path fill="#ffca59" stroke="#42413b" d="M16 7h8v6h-8Z" />
        <path fill="#fff9cd" d="M17 8h3v4h-3Z" />
        <path fill="#40413e" d="M14 7q6-7 12 0Z" />
        <path
          fill="none"
          stroke="#41413d"
          d="M20 1v3m1 3v6m-9 0v-3h4m8 0h4v3"
        />
      </svg>
    );
  if (i === 4)
    return (
      <svg
        className="specimen house-sample beacon-sample"
        viewBox="0 0 40 40"
        aria-hidden="true"
      >
        <path fill="#8d8073" d="m4 34 14-4 18 4-13 4Z" />
        <path fill="#e4e0d6" d="M9 8l14 3v26L9 33Z" />
        <path fill="#b3aea2" d="m23 11 9-3v26l-9 3Z" />
        <path fill="#cfcabd" d="m9 8 9-3 14 3-9 3Z" />
        <path
          stroke="#6d7577"
          strokeWidth="1.7"
          d="m10 13 12 2.6M10 18l12 2.6M10 23l12 2.6M10 28l12 2.6"
        />
        <path
          fill="#dfe2df"
          stroke="#6b6f6e"
          strokeWidth=".5"
          d="M14 2h5v4h-5Z"
        />
      </svg>
    );
  if (i === 5)
    return (
      <svg
        className="specimen house-sample beacon-sample"
        viewBox="0 0 40 40"
        aria-hidden="true"
      >
        <path fill="#8d8073" d="m5 35 13-3 17 3-13 4Z" />
        <path
          fill="#cfc3aa"
          d="M10 24h12v14l-12-3Zm3-12h8v13h-8Zm2-6h5v7h-5Z"
        />
        <path
          fill="#9c927d"
          d="M22 24h9v11l-9 3Zm-1-12h7v12h-7Zm-1-6h4v6h-4Z"
        />
        <path stroke="#8c8f8e" d="M19.500 6V1" />
        <path
          stroke="#5a625f"
          strokeWidth=".9"
          d="M12.500 26v9m3-9v10m3-10v11M15 14v10m3-10v10m6-10v10m3 2v9m-2-9v10"
        />
      </svg>
    );
  if (i === 6)
    return (
      <svg
        className="specimen house-sample beacon-sample"
        viewBox="0 0 40 40"
        aria-hidden="true"
      >
        <path fill="#9a948b" d="m3 34 6-7h22l6 6-7 6H10Z" />
        <path fill="#c4beb1" d="M9 21h7v11l-8-1Zm15 0h7l1 10-8 1Z" />
        <path fill="#e9b777" d="M16 21h8v11h-8Z" />
        <path fill="#4a3330" d="m5 16 11 2h8l11-2v4l-11 2h-8L5 20Z" />
        <path fill="#dfc79c" d="m6 12 10 1h8l10-1v4l-10 2h-8L6 16Z" />
        <path fill="#6b625c" d="m2 12 14-7h8l14 7-14 2h-8Z" />
        <path
          stroke="#4a3330"
          strokeWidth=".7"
          d="M18.700 21v11m2.600-11v11M11 12.500v4.500m5-4v5m4-5v5m4-5v5m5-5.500v4.500"
        />
      </svg>
    );
  if (i === 7)
    return (
      <svg
        className="specimen house-sample beacon-sample"
        viewBox="0 0 40 40"
        aria-hidden="true"
      >
        <path fill="#8b8375" d="m11 31 9 3 9-3v5l-9 3-9-3Z" />
        <path fill="#d98d74" d="m11 11 9 3v20l-9-3Z" />
        <path fill="#b9705b" d="m20 14 9-3v20l-9 3Z" />
        <path fill="#77736c" d="m10 11 8-5 12 4.500-10 4.200Z" />
        <path fill="#c9bba4" d="M22 5h3v5h-3Z" />
        <path
          stroke="#1f4a41"
          strokeWidth="2"
          d="M14 15v3.500m3.500-2.500v3.500M14 21v3.500m3.500-2.500v3.500M14 27v3.500m9-14.500v3.500m3.500-4.500v3.500M23 22v3.500m3.500-4.500v3.500M23 28v3.500m3.500-4.500v3.500"
        />
      </svg>
    );
  return (
    <span
      className="specimen house-sample"
      aria-hidden="true"
      style={{ backgroundPosition: i * 50 + "% 50%" }}
    />
  );
}
export function HouseRack({ builder, picked, template, panel, select }) {
  const h = picked || template;
  const item = (I, name, title, action, active = false, disabled = false) => (
    <button
      aria-pressed={active || undefined}
      aria-label={title}
      title={title}
      onClick={action}
      disabled={disabled}
    >
      <I size={18} />
      <span className="plant-title">{name}</span>
    </button>
  );
  return (
    <div role="group" aria-label="Case" className="rack">
      {styles.map((label, i) => (
        <button
          key={i}
          title={label}
          aria-label={label}
          aria-pressed={h.style === i}
          onClick={() => {
            const [w, d] = dimensions[i];
            builder.change(picked ? { style: i } : { style: i, w, d });
          }}
        >
          {sample(i)}
          <span className="plant-title">{short[i]}</span>
        </button>
      ))}
      <em />
      {item(RotateCw, "Gira", "Gira di 90 gradi", () =>
        builder.change({ angle: (h.angle + 90) % 360 }),
      )}
      {item(
        Settings2,
        "Regola",
        "Regola casa",
        (e) => select(8, e.currentTarget, true),
        panel === 4,
      )}
      {item(Plus, "Nuova", "Nuova casa", () => builder.clear(), false, !picked)}
      {item(
        Trash2,
        "Togli",
        "Togli casa",
        () => builder.remove(),
        false,
        !picked,
      )}
    </div>
  );
}
export function HouseSettings({ builder, picked, template, start, end, vary }) {
  const h = picked || template;
  function size(k, name, min, max, unit, step = 1) {
    return (
      <label>
        {name}
        <b>
          {String(h[k]).replace(".", ",")}
          {unit}
        </b>
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={h[k]}
          aria-label={name}
          onPointerDown={start}
          onLostPointerCapture={end}
          onPointerUp={end}
          onPointerCancel={end}
          onChange={(e) => builder.change({ [k]: Number(e.target.value) })}
        />
      </label>
    );
  }
  return (
    <>
      <div className="selected-plant">
        {sample(h.style)}
        {styles[h.style]}
        <button
          className="varied"
          title="Cambia variante"
          aria-label="Cambia variante"
          onClick={() => builder.change({ variant: (h.variant % 99) + 1 })}
        >
          <Dices size={16} />
          Varia
        </button>
      </div>
      <div className="sel">
        Finitura
        <Choice
          label="Finitura"
          items={finishes}
          index={h.finish}
          onPick={(finish) => builder.change({ finish })}
        />
      </div>
      {(h.style === 1 || h.style === 2) && (
        <div className="sel">
          Piano terra
          <Choice
            label="Piano terra"
            items={shopNames}
            index={h.shop ?? 0}
            onPick={(shop) => builder.change({ shop })}
          />
        </div>
      )}
      {h.shop > 0 && (
        <div className="sel">
          Altra vetrina
          <Choice
            label="Altra vetrina"
            items={["Nessuna", "A sinistra", "A destra"]}
            index={h.corner === -1 ? 1 : h.corner === 1 ? 2 : 0}
            onPick={(i) => builder.change({ corner: [0, -1, 1][i] })}
          />
        </div>
      )}
      <div className="build-sliders">
        {size("w", "Larghezza", ...lots(h.style), " m", 0.5)}
        {size("d", "Profondità", ...lots(h.style), " m", 0.5)}
        {size("floors", "Piani", ...storeys(h.style), "")}
        {size("angle", "Orientamento", 0, 359, "°")}
      </div>
      {vary}
      <small className="garden-hint">
        {h.style === 3
          ? "Il lato più corto della base regola il diametro della torre. Aumenta i piani per alzare la lanterna."
          : picked
            ? "Trascina la casa per spostarla. La maniglia in alto regola i piani, quella in basso l’orientamento."
            : "Tocca per costruire o trascina da un angolo. Sull’acqua nascerà una palafitta."}
      </small>
    </>
  );
}
export function SiteGuide({ builder, select }) {
  const ref = useRef();
  useLayoutEffect(() => {
    builder.attach(ref.current, select);
    return () => builder.attach(null, null);
  }, [builder, select]);
  function handle(axis, label, I) {
    return (
      <button
        aria-label={label}
        title={label}
        className={axis === "floors" ? "lot-height" : "lot-angle"}
        onPointerDown={(e) => {
          if (e.button === 0) builder.start(e, axis);
        }}
        onPointerMove={(e) => {
          if (builder.active) builder.move(e);
        }}
        onPointerCancel={(e) => builder.end(e, true)}
        onLostPointerCapture={(e) => builder.end(e, true)}
        onPointerUp={(e) => builder.end(e)}
        onClick={(e) => {
          if (!e.detail) builder.step(axis);
        }}
      >
        <I size={16} />
      </button>
    );
  }
  return (
    <div className="lot-ui" ref={ref} hidden>
      <svg aria-hidden="true" width="100%" height="100%">
        <path className="lot-fill" />
        <path className="lot-frame" />
      </svg>
      <span className="lot-readout" role="status" />
      {handle("floors", "Regola i piani", ChevronsUpDown)}
      {handle("angle", "Orienta l’ingresso", RotateCw)}
    </div>
  );
}
