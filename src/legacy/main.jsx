import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Hand,
  RefreshCw,
  Shovel,
  Waves,
  House,
  TreeDeciduous,
  Flower2,
  Eraser,
  Undo2,
  Redo2,
  Camera,
  RotateCw,
  Sun,
  Castle,
  Mountain,
  CloudRain,
  CloudSnow,
  Leaf,
  Snowflake,
  CloudFog,
  Building2,
  Landmark,
  FilePlus2,
} from "lucide-react";
import "@fontsource/fraunces/latin-900.css";
import "./style.css";
import { Choice } from "../app/menus";
import { studio } from "./world.js";
const tools = [
  ["Ruota", RefreshCw],
  ["Alza", Mountain],
  ["Scava", Shovel],
  ["Acqua", Waves],
  ["Casa", House],
  ["Albero", TreeDeciduous],
  ["Giardino", Flower2],
  ["Gomma", Eraser],
];
const choices = [
  { Estate: Sun, Autunno: Leaf, Inverno: Snowflake, Primavera: Flower2 },
  { Sereno: Sun, Pioggia: CloudRain, Neve: CloudSnow, Nebbia: CloudFog },
  { Medioevo: Castle, Giappone: Landmark, Futuro: Building2 },
];
let api;
const profiles = [
  "Specchio",
  "Placida",
  "Alpina",
  "Caraibi",
  "Oceano",
  "Grandi onde",
  "Tempesta",
  "Temporale",
];
function App() {
  const [profile, profileSet] = useState(
    localStorage.getItem("profilo") || "Caraibi",
  );
  const [tool, pick] = useState(0),
    [state, set] = useState(["Estate", "Sereno", "Medioevo"]),
    [msg, say] = useState(""),
    [history, hist] = useState([]);
  useEffect(() => {
    let timeout;
    api = studio(
      (v, a, b) => {
        set(v);
        hist([a, b]);
      },
      (m) => {
        say(m);
        clearTimeout(timeout);
        timeout = setTimeout(() => say(""), 2200);
      },
    );
  }, []);
  return (
    <>
      <canvas />
      <a
        href="?acqua"
        style={{
          position: "fixed",
          right: 20,
          bottom: "23%",
          padding: "7px 12px",
          background: "white",
          borderRadius: 18,
          color: "#144f50",
          fontSize: 12,
          textDecoration: "none",
        }}
      >
        Acqua ↗
      </a>
      <div id="mode">
        <a href={location.search.includes("cala") ? "./" : "?cala"}>
          {location.search.includes("cala") ? "← Borgo" : "Cala del faro →"}
        </a>{" "}
        <span id="fps" />
      </div>
      {location.search.includes("cala") && (
        <Choice
          id="waterProfile"
          label="Acqua e onde"
          items={profiles}
          index={profiles.indexOf(profile)}
          onPick={(i) => {
            profileSet(profiles[i]);
            api.profile(profiles[i]);
          }}
        />
      )}
      <header
        style={{
          color: location.search.includes("cala") ? "white" : undefined,
        }}
      >
        Isola
        <svg viewBox="0 0 90 70" fill="currentColor">
          <path d="M3 53Q7 42 21 41Q37 27 60 39Q79 39 87 54Q64 50 50 56Q40 59 25 54Q17 51 3 53M9 62Q20 57 34 62T59 62T78 62Q58 72 36 67T9 65" />
          {[32, 46, 60].map((x, i) => (
            <path
              key={x}
              transform={
                "translate(" + x + " 40) scale(1 " + (i === 1 ? 1 : 0.7) + ")"
              }
              d="M-1 0V-7Q-10 -8 0 -39Q10 -8 1 -7V0"
            />
          ))}
        </svg>
      </header>
      <aside>
        {choices.map((list, i) => (
          <Choice
            key={i}
            label={["Stagione", "Meteo", "Architettura"][i]}
            items={Object.keys(list)}
            icons={Object.values(list)}
            index={Object.keys(list).indexOf(state[i])}
            onPick={(j) => api.change(i, Object.keys(list)[j])}
          />
        ))}
      </aside>
      <nav>
        {tools.map(([name, Icon], i) => (
          <React.Fragment key={i}>
            {i === 1 && (
              <button
                className="hand"
                title="Sposta vista · Trascina col destro o con Spazio"
                aria-label="Sposta vista"
                aria-keyshortcuts="Space"
                aria-pressed={tool === -1}
                onClick={() => {
                  pick(-1);
                  api.tool = 0;
                  api.hand.selected = true;
                }}
              >
                <Hand />
                Mano
              </button>
            )}
            <button
              aria-pressed={i === tool}
              onClick={() => {
                pick(i);
                api.hand.selected = false;
                api.tool = i;
              }}
            >
              <Icon />
              {name}
            </button>
          </React.Fragment>
        ))}
      </nav>
      <section>
        {[
          [Undo2, "Annulla"],
          [Redo2, "Ripeti"],
          [FilePlus2, "Terreno vuoto"],
          [Camera, "Scarica foto"],
          [RotateCw, "Centra vista"],
          [Castle, "Ripristina scena"],
        ].map(([Icon, t], i) => (
          <button
            key={i}
            disabled={i < 2 && !history[i]}
            title={t}
            aria-label={t}
            onClick={() => api.action(i)}
          >
            <Icon />
          </button>
        ))}
      </section>
      {msg && <output>{msg}</output>}
    </>
  );
}
createRoot(document.querySelector("#root")).render(<App />);
