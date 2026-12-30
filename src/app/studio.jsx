import React, { useEffect, useMemo, useRef, useState } from "react";
import { boardPixels } from "../buildings/woodgrain.mjs";
const width = 1920,
  height = 1152;
function drawing(pixels, w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  c.getContext("2d").putImageData(new ImageData(pixels, w, h), 0, 0);
  return c;
}
export function Swatch({ kind }) {
  const wood = kind === 6 || kind === 7;
  const sample = useMemo(() => {
    if (!wood) return;
    const w = 148,
      h = 52,
      pixels = boardPixels({ kind, width: w, height: h, swatch: true });
    return drawing(pixels, w, h).toDataURL();
  }, [kind, wood]);
  return (
    <i
      className={"tone" + kind + (wood ? " sampleWood" : "")}
      style={sample ? { "--board": "url(" + sample + ")" } : undefined}
    />
  );
}

// The image is independent of the WebGL scene, like the existing studio
// shadow. One finished texture lives on screen. Changing the amount is CSS.
export function Table({ kind, seed, cut, amount }) {
  const [tile, setTile] = useState(null);
  const old = useRef(null);
  const blobs = useRef(new Set());
  useEffect(() => {
    const live = blobs.current;
    return () => {
      for (const blob of live) URL.revokeObjectURL(blob);
      live.clear();
    };
  }, []);
  useEffect(() => {
    if (!tile?.previous) return;
    const url = tile.previous;
    const release = () => {
      if (blobs.current.delete(url)) URL.revokeObjectURL(url);
    };
    const timer = setTimeout(() => {
      release();
      setTile((current) =>
        current === tile ? { ...tile, previous: null } : current,
      );
    }, 320);
    return () => {
      clearTimeout(timer);
      release();
    };
  }, [tile]);
  useEffect(() => {
    let worker,
      url,
      closed = false;
    const dispose = () => {
      worker?.terminate();
      worker = null;
    };
    async function ready(blob) {
      if (closed || !blob) return;
      url = URL.createObjectURL(blob);
      blobs.current.add(url);
      const img = new Image();
      img.src = url;
      try {
        await img.decode();
        if (!closed) {
          const previous = old.current;
          old.current = url;
          setTile({ kind, seed, cut, url, previous });
        }
      } catch {
        if (blobs.current.delete(url)) URL.revokeObjectURL(url);
      }
    }
    const timer = setTimeout(() => {
      try {
        worker = new Worker(new URL("../buildings/wood.worker.js", import.meta.url), {
          type: "module",
        });
        worker.onerror = dispose;
        worker.onmessage = ({ data }) => {
          dispose();
          if (closed) return;
          if (data.blob) ready(data.blob);
          else
            drawing(data.pixels, width, height).toBlob(
              ready,
              "image/webp",
              0.86,
            );
        };
        worker.postMessage({ kind, seed, cut, width, height });
      } catch {
        dispose();
      }
    }, 45);
    return () => {
      closed = true;
      clearTimeout(timer);
      dispose();
      if (url && url !== old.current && blobs.current.delete(url))
        URL.revokeObjectURL(url);
    };
  }, [kind, seed, cut]);
  const live = tile?.kind === kind && tile.seed === seed && tile.cut === cut;
  return (
    <span
      aria-hidden="true"
      data-board={live ? [kind, seed, cut].join("-") : "pending"}
      className="studioBoard"
      style={{
        "--board": tile ? "url(" + tile.url + ")" : "none",
        opacity: tile ? amount / 100 : 0,
      }}
    >
      {tile?.previous && (
        <span
          key={tile.url}
          className="formerBoard"
          style={{ "--board": "url(" + tile.previous + ")" }}
        />
      )}
    </span>
  );
}
