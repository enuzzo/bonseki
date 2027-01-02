// Inlined into the public HTML. It paints before Three or React download.
// All route strings come from the same public recipes as the library.
export function ingresso(places) {
  const panel = document.getElementById("ingresso");
  const root = document.getElementById("root");
  const sheet = panel.querySelector(".tavola");
  const kit = panel.querySelector(".kit");
  const title = panel.querySelector(".titolo");
  const message = panel.querySelector(".stato span");
  const retry = panel.querySelector(".stato a");
  const query = new URLSearchParams(location.search);
  const own = ["progetto", "scatto"].some((k) => query.has(k));
  const key = query.get("luogo") ?? (query.has("acqua") ? "" : "corallo");
  const place =
    !own && places.find((p) => p.id === key || p.formerly?.includes(key));
  const controller = new AbortController();
  const options = { signal: controller.signal };
  root.inert = true;
  if (!place) panel.dataset.locale = "";
  if (place) {
    title.textContent = place.name;
    panel.classList.toggle("notte", place.night);
  }
  retry.href = location.href;
  const late = setTimeout(() => {
    message.textContent = "Il diorama sta impiegando più tempo del solito.";
    retry.hidden = false;
  }, 18000);
  let finishing = false;
  // How much of the sprue is full. Each stage opens the way to the next one and
  // the plastic slows down as it gets there, so it never claims to be done.
  function pour(full, seconds) {
    kit.style.transitionDuration = seconds + "s";
    kit.style.setProperty("--bk-full", full);
  }
  // The first style has to be painted, or there is nothing to move from.
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      if (!finishing && !kit.style.length) pour(0.45, 3.2);
    }),
  );
  function stop() {
    controller.abort();
    clearTimeout(late);
    root.inert = false;
  }
  function finish(now = false) {
    if (finishing) return;
    finishing = true;
    stop();
    if (now || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      panel.remove();
      return;
    }
    // The last letters close, and only then the sheet is lifted.
    pour(1, 0.4);
    setTimeout(() => {
      panel.classList.add("svela");
      setTimeout(() => panel.remove(), 555);
    }, 420);
  }
  function fail() {
    stop();
    panel.classList.add("errore");
    message.textContent = "Non riesco ad aprire il diorama.";
    retry.hidden = false;
  }
  function trace({ layers }) {
    if (finishing || !sheet.isConnected || sheet.childElementCount) return;
    const element = (tag) =>
      document.createElementNS("http://www.w3.org/2000/svg", tag);
    const start = {
      terra: 0,
      strade: 135,
      case: 220,
      particolari: 515,
      alberi: 630,
    };
    for (const { name, paths } of layers) {
      const group = element("g");
      group.setAttribute("class", name);
      paths.forEach((d, i) => {
        const path = element("path");
        path.setAttribute("d", d);
        path.setAttribute("pathLength", "1");
        path.style.setProperty(
          "--bs-attesa",
          Math.round(
            start[name] + (i / paths.length) * (name === "case" ? 595 : 430),
          ) + "ms",
        );
        group.appendChild(path);
      });
      sheet.appendChild(group);
    }
  }
  // An absent drawing never prevents the WebGL scene from opening.
  if (place)
    fetch(place.src, { priority: "high", signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) trace(data);
      })
      .catch(() => {});
  window.addEventListener(
    "bonseki-libro",
    (e) => {
      title.textContent = e.detail.name;
      panel.classList.toggle("notte", e.detail.night);
      if (retry.hidden) message.textContent = "Costruisco la scena";
      pour(0.74, 3);
    },
    options,
  );
  window.addEventListener("bonseki-tratti", (e) => trace(e.detail), options);
  window.addEventListener(
    "bonseki-sviluppo",
    () => {
      if (retry.hidden) message.textContent = "Preparo la luce";
      pour(0.94, 3);
    },
    options,
  );
  window.addEventListener("isola-ready", () => finish(), options);
  window.addEventListener("bonseki-avviso", () => finish(true), options);
  window.addEventListener("bonseki-errore", fail, options);
  window.addEventListener("vite:preloadError", fail, options);
  window.addEventListener(
    "error",
    (e) => {
      if (e.target?.matches?.("script[type=module]")) fail();
    },
    { ...options, capture: true },
  );
}
