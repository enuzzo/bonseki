import React, { useState, useLayoutEffect, useRef, useId } from "react";
import { createPortal } from "react-dom";
import {
  ChevronDown,
  Check,
  Sun,
  Cloud,
  CloudRain,
  CloudLightning,
  CloudFog,
  Snowflake,
  Anchor,
  Ship,
  Route,
  EyeOff,
  Waves,
  Wind,
  Minus,
  Mountain,
  Trees,
  Layers,
  Shell,
  Flower2,
  Leaf,
  CalendarDays,
  Fish,
  FishSymbol,
  Grid2X2,
  Map,
  WavesArrowDown,
} from "lucide-react";
import "./menus.css";
const palette = {
  Finitura: ["#996444", "#e7dfc9", "#b55d3b", "#42515a", "#96a989"],
  Ambiente: ["#33c7bc", "#52a28c", "#18577f", "#5b93ac", "#7c8a58"],
  Scafo: ["#fff1cc", "#ba3620", "#126c77"],
  Materiale: ["#e7c68d", "#8b8b83", "#7b8b49", "#ab9984", "#ebefec"],
  Suolo: ["#ea947e", "#e7c68d", "#236381", "#5c8a9e", "#83856f", "#b8ced1"],
};
const symbols = {
  Pesci: [EyeOff, FishSymbol, Fish],
  Stagione: [CalendarDays, Flower2, Sun, Leaf, Snowflake],
  Meteo: [Sun, Cloud, CloudRain, CloudLightning, CloudFog, Snowflake],
  Navigazione: [EyeOff, Anchor, Ship],
  Moto: [Minus, Wind, Waves, WavesArrowDown, CloudLightning],
  Coralli: [Shell, Trees, Layers, Flower2, Leaf],
  "Acqua e onde": [
    Minus,
    Wind,
    Mountain,
    Sun,
    Waves,
    WavesArrowDown,
    CloudLightning,
    CloudRain,
  ],
};
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
// Animate the panel outline from the actual control. Text never stretches.
export function Morph({ show, anchor, children, popup = false, section }) {
  const ref = useRef(null),
    last = useRef(),
    [held, hold] = useState(false);
  if (show) last.current = children;
  useLayoutEffect(() => {
    const el = ref.current,
      button = anchor.current;
    if (!el || !button || (reduced() && !show)) {
      hold(false);
      return;
    }
    const r = button.getBoundingClientRect();
    if (popup) {
      const below = innerHeight - r.bottom - 14,
        above = r.top - 14;
      const flip = below < el.scrollHeight && above > below;
      el.style.maxHeight = Math.max(50, flip ? above : below) + "px";
      el.style.left =
        Math.max(
          8,
          Math.min(innerWidth - el.offsetWidth - 8, r.right - el.offsetWidth),
        ) + "px";
      el.style.top = (flip ? r.top - 6 - el.offsetHeight : r.bottom + 6) + "px";
    }
    if (reduced()) return;
    const b = el.getBoundingClientRect();
    const w = Math.min(r.width, b.width),
      h = Math.min(r.height, b.height);
    const from = {
      clipPath:
        "inset(0px " +
        (b.width - w) +
        "px " +
        (b.height - h) +
        "px 0px round 20px)",
      transform:
        "translate(" + (r.left - b.left) + "px," + (r.top - b.top) + "px)",
      opacity: 0.38,
    };
    const to = {
      clipPath: "inset(0px 0px 0px 0px round " + (popup ? 15 : 20) + "px)",
      transform: "translate(0px,0px)",
      opacity: 1,
    };
    const a = el.animate(show ? [from, to] : [to, from], {
      duration: show ? 295 : 190,
      easing: show
        ? "cubic-bezier(.18,.84,.21,1)"
        : "cubic-bezier(.42,0,.68,1)",
      fill: "both",
    });
    if (show) hold(true);
    a.onfinish = () => {
      if (show) a.cancel();
      else hold(false);
    };
    return () => {
      a.onfinish = null;
      a.cancel();
    };
  }, [show, anchor, popup, section]);
  return show || held
    ? React.cloneElement(last.current, {
        ref,
        inert: !show,
        "aria-hidden": !show || undefined,
      })
    : null;
}
export function Choice({ label, items, index, onPick, icons, id, trigger }) {
  const uid = useId(),
    button = useRef(null),
    keys = useRef({ t: 0, s: "" });
  const [open, setOpen] = useState(false),
    [cursor, move] = useState(index);
  const close = () => setOpen(false);
  function choose(i) {
    keys.current.s = "";
    close();
    button.current.focus({ preventScroll: true });
    if (trigger || i !== index) onPick(i);
  }
  useLayoutEffect(() => {
    if (!open) return;
    const openedAt = button.current.getBoundingClientRect();
    function outside(e) {
      // A pending scroll event from making this button visible can arrive
      // *after* click. Only close if the anchor actually moved since opening.
      if (e.type === "scroll" && button.current) {
        const box = button.current.getBoundingClientRect();
        if (
          Math.abs(box.top - openedAt.top) +
            Math.abs(box.left - openedAt.left) <
          1
        )
          return;
      }
      if (
        !button.current?.contains(e.target) &&
        !document.getElementById(uid)?.contains(e.target)
      )
        close();
    }
    document.addEventListener("pointerdown", outside, true);
    window.addEventListener("resize", close);
    document.addEventListener("scroll", outside, true);
    return () => {
      document.removeEventListener("pointerdown", outside, true);
      window.removeEventListener("resize", close);
      document.removeEventListener("scroll", outside, true);
    };
  }, [open]);
  useLayoutEffect(() => {
    if (open)
      document
        .getElementById(uid + "-" + cursor)
        ?.scrollIntoView({ block: "nearest" });
  }, [open, cursor]);
  function key(e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const k = e.key;
    if (!open && ["h", "f", "[", "]"].includes(k.toLowerCase())) return;
    if (k === "Tab") {
      close();
      return;
    }
    if (k === "Escape" && !open) return;
    if (k === "Escape") close();
    else if (k === "Enter" || k === " ") {
      if (open) choose(cursor);
      else {
        move(index);
        setOpen(true);
      }
    } else {
      let i = open ? cursor : index;
      if (k === "ArrowDown" || k === "ArrowUp")
        i = Math.max(
          0,
          Math.min(items.length - 1, i + (k === "ArrowDown" ? 1 : -1)),
        );
      else if (k === "Home" || k === "End")
        i = k === "Home" ? 0 : items.length - 1;
      else if (k.length === 1) {
        const t = performance.now(),
          a = keys.current;
        a.s = (t - a.t < 550 ? a.s : "") + k.toLowerCase();
        a.t = t;
        const j = items.findIndex((v) => v.toLowerCase().startsWith(a.s));
        if (j < 0) {
          a.s = k.toLowerCase();
          const first = items.findIndex((v) => v.toLowerCase().startsWith(a.s));
          if (first < 0) {
            a.s = "";
            if (open) {
              e.stopPropagation();
              e.preventDefault();
            }
            return;
          }
          i = first;
        } else i = j;
      } else return;
      move(i);
      setOpen(true);
    }
    e.preventDefault();
    e.stopPropagation();
  }
  function badge(i) {
    const Icon = (icons || symbols[label])?.[i];
    return palette[label] ? (
      <span className="chip" style={{ backgroundColor: palette[label][i] }} />
    ) : Icon ? (
      <Icon size={15} />
    ) : null;
  }
  return (
    <>
      <button
        id={id}
        type="button"
        ref={button}
        className="choice"
        role="combobox"
        aria-label={label}
        aria-controls={open ? uid : undefined}
        aria-expanded={open}
        aria-activedescendant={open ? uid + "-" + cursor : undefined}
        onKeyDown={key}
        onClick={() => {
          move(index);
          setOpen(!open);
        }}
        onBlur={close}
      >
        {badge(index)}
        <span>{trigger ?? items[index]}</span>
        <ChevronDown size={13} />
      </button>
      {createPortal(
        <Morph show={open} anchor={button} popup>
          <div
            id={uid}
            role="listbox"
            aria-label={label}
            className="choiceList"
            onMouseDown={(e) => e.preventDefault()}
          >
            {items.map((v, i) => (
              <div
                key={v}
                id={uid + "-" + i}
                role="option"
                aria-selected={i === index}
                data-point={cursor === i}
                onPointerMove={(e) => {
                  if (e.pointerType === "mouse") move(i);
                }}
                onClick={() => choose(i)}
              >
                {badge(i)}
                {v}
                {i === index && <Check size={14} />}
              </div>
            ))}
          </div>
        </Morph>,
        document.body,
      )}
    </>
  );
}
export function Reveal({ value, onPick, river = false, sailing = false }) {
  const views = [
    "Mare",
    "Fondale",
    "Isoipse",
    "Trama",
    river ? "Flusso" : "Creste",
    ...(sailing || value === 5 ? ["Rotta"] : []),
  ];
  const [open, setOpen] = useState(false),
    root = useRef(null),
    trigger = useRef(null);
  useLayoutEffect(() => {
    if (!open) return;
    function out(e) {
      if (!root.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("pointerdown", out, true);
    return () => document.removeEventListener("pointerdown", out, true);
  }, [open]);
  function close() {
    setOpen(false);
    trigger.current.focus({ preventScroll: true });
  }
  return (
    <div
      ref={root}
      className={"peek" + (open ? " expanded" : "")}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          close();
        }
        if (["ArrowUp", "ArrowDown"].includes(e.key)) {
          e.preventDefault();
          const a = [...root.current.querySelectorAll("button")];
          setOpen(true);
          const i =
            (a.indexOf(e.target) + (e.key === "ArrowUp" ? 1 : -1) + a.length) %
            a.length;
          requestAnimationFrame(() => a[i]?.focus());
        }
      }}
    >
      <button
        ref={trigger}
        title="Rivela"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <Layers size={16} />
        {open || !value ? "Rivela" : views[value]}
        <ChevronDown size={12} />
      </button>
      <div className="revealBody" inert={!open}>
        <div>
          {views.map((v, i) => {
            const Icon = [
              Waves,
              Layers,
              Map,
              Grid2X2,
              river ? Wind : WavesArrowDown,
              Route,
            ][i];
            return (
              <button
                key={v}
                aria-pressed={i === value}
                onClick={() => {
                  onPick(i);
                  close();
                }}
              >
                <Icon size={15} />
                {v}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
