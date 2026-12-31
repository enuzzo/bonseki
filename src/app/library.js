import { plate } from "../land/plate.mjs";
import { cove } from "../places/camera-scene.mjs";
import { initial } from "./setup.mjs";
import { findPlace } from "../places/places.mjs";
import { onPages } from "./version.mjs";
import {
  readFrame,
  readState,
  restoreLegacy,
  titleFor,
} from "./project-file.mjs";
const rootKey = "isola.lab1";
// Keep every saved project on the current site, even under a Pages path.
export const selfPath = "?acqua";
export const projectPath = (id) =>
  selfPath + "&progetto=" + encodeURIComponent(id);
export const placePath = (id) => selfPath + "&luogo=" + encodeURIComponent(id);
const dbName = "isola.luoghi";
let connection = null;
const stores = ["photos", "worlds"];
// Avoid copying every world's arrays when the drawer only needs its cover.
async function openDB() {
  if (!connection)
    connection = new Promise((resolve, reject) => {
      const task = indexedDB.open(dbName, 1);
      task.onupgradeneeded = () => {
        for (const name of stores) task.result.createObjectStore(name);
      };
      task.onerror = () => reject(task.error);
      task.onblocked = () =>
        reject(
          new Error(
            "Chiudi l'altra scheda di Isola per aggiornare la raccolta.",
          ),
        );
      task.onsuccess = () => {
        const db = task.result;
        db.onversionchange = () => {
          db.close();
          connection = null;
        };
        db.onclose = () => {
          connection = null;
        };
        resolve(db);
      };
    });
  try {
    return await connection;
  } catch (e) {
    connection = null;
    throw e;
  }
}
async function database(write, run) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(stores, write ? "readwrite" : "readonly");
    let result, problem;
    tx.oncomplete = () => resolve(result);
    tx.onabort = () =>
      reject(problem || tx.error || new Error("Scrittura incompleta."));
    const error = (e) => {
      problem = e;
      tx.abort();
    };
    try {
      run(
        tx.objectStore("photos"),
        tx.objectStore("worlds"),
        (value) => {
          result = value;
        },
        error,
      );
    } catch (e) {
      error(e);
    }
  });
}
function entries() {
  return database(false, (cards, data, out) => {
    const req = cards.getAll();
    req.onsuccess = () => out(req.result.sort((a, b) => b.changed - a.changed));
  });
}
function retrieve(id) {
  return database(false, (cards, data, out) => {
    const a = cards.get(id),
      b = data.get(id);
    b.onsuccess = () =>
      out(a.result && b.result ? { ...a.result, ...b.result } : null);
  });
}
function save(row, expected) {
  const { state, pose, ...info } = row;
  return database(true, (cards, data, out, fail) => {
    // Resolve automatic duplicate names atomically, on creation only.
    // Typical edits read the current card and never scan the gallery.
    const r = expected ? cards.get(info.id) : cards.getAll();
    r.onsuccess = () => {
      const row = expected ? r.result : r.result.find((x) => x.id === info.id);
      if ((row?.revision ?? 0) !== expected) {
        fail(
          new Error(
            "Un'altra scheda ha cambiato questo luogo. Salva una copia per conservare le tue modifiche.",
          ),
        );
        return;
      }
      const next = { ...info, revision: expected + 1, changed: Date.now() };
      if (!expected) {
        const used = new Set(r.result.map((x) => x.name));
        let i = 2;
        while (used.has(next.name)) {
          const suffix = " · " + i++;
          next.name =
            Array.from(info.name)
              .slice(0, 50 - suffix.length)
              .join("")
              .trimEnd() + suffix;
        }
      }
      cards.put(next, next.id);
      data.put({ state, pose }, next.id);
      out(next);
    };
  });
}
export async function removeEntry(row) {
  await database(true, (cards, data, out, fail) => {
    const r = cards.get(row.id);
    r.onsuccess = () => {
      if (row.id === "tavolo" || r.result?.revision !== row.revision) {
        fail(
          new Error(
            "Il luogo è cambiato. Riapri la raccolta prima di rimuoverlo.",
          ),
        );
        return;
      }
      cards.delete(row.id);
      data.delete(row.id);
    };
  });
}
export async function renameEntry(card, name) {
  const row = await retrieve(card.id);
  if (!row || row.revision !== card.revision)
    throw new Error("Il luogo è cambiato. Riapri la raccolta.");
  return save({ ...row, name: titleFor(name) }, row.revision);
}
function uid() {
  return Array.from(crypto.getRandomValues(new Uint8Array(12)), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
}
export async function newEntry(name, state, pose, photo) {
  return save({ name: titleFor(name), id: uid(), state, pose, photo }, 0);
}
export function localReason(e) {
  if (e?.name === "QuotaExceededError")
    return "Spazio locale esaurito. Esporta il progetto in un file.";
  if (e?.name === "SecurityError" || e?.name === "InvalidStateError")
    return "Archivio non disponibile. Esporta il progetto in un file.";
  return (
    e?.message ||
    "Salvataggio locale non riuscito. Esporta il progetto in un file."
  );
}
const deskName = "Il mio diorama";
// A reload immediately after a first stroke can precede the asynchronous
// IndexedDB commit. The journal lives only in this tab, never in the
// personal diorama. Discard it only when the matching write has finished.
const journal = (id) => "isola.pending." + id;
function forget(id) {
  try {
    sessionStorage.removeItem(journal(id));
  } catch {}
}
async function recover(id, current) {
  let raw;
  try {
    raw = sessionStorage.getItem(journal(id));
  } catch {}
  if (!raw) return current;
  const draft = JSON.parse(raw);
  if (draft.id !== id || !Number.isInteger(draft.revision))
    throw Error("Copia temporanea non leggibile.");
  const name = titleFor(draft.name);
  const saved = readState(draft.state),
    pose = readFrame(draft.pose, plate(saved)),
    state = restoreLegacy(saved, draft.state, pose);
  if (
    current &&
    current.writer === draft.writer &&
    current.stamp >= draft.stamp
  ) {
    forget(id);
    return current;
  }
  const conflict =
    (current?.revision ?? 0) !== draft.revision &&
    current?.writer !== draft.writer;
  const row = await save(
    {
      id: conflict ? uid() : id,
      name: conflict ? titleFor(name + " · recupero") : name,
      state,
      pose,
      writer: draft.writer,
      stamp: draft.stamp,
      photo: current?.photo || null,
    },
    conflict ? 0 : (current?.revision ?? 0),
  );
  forget(id);
  if (conflict) history.replaceState(null, "", projectPath(row.id));
  return { ...row, state, pose };
}
export async function openLibrary() {
  const q = new URLSearchParams(location.search);
  // The storefront is an example, never the visitor's personal workspace.
  // Keep old deep links and the bare ?acqua storage slot intact.
  const showcase =
    onPages &&
    !["acqua", "luogo", "progetto", "scatto"].some((key) => q.has(key));
  const study = findPlace(showcase ? "corallo" : q.get("luogo"));
  const id = q.get("progetto");
  const proof = q.get("scatto") === "caraibi";
  if (id && !/^[a-f0-9]{24}$/.test(id))
    throw Error("Indirizzo di progetto non valido.");
  let current = id ? await recover(id, await retrieve(id)) : null;
  let writer = uid(),
    stamp = 0;
  let savedView = JSON.stringify(current?.pose);
  function backup() {
    if (!current) return;
    try {
      sessionStorage.setItem(
        journal(current.id),
        JSON.stringify({
          id: current.id,
          name: current.name,
          revision: current.revision,
          writer,
          stamp,
          state,
          pose: book.view(),
        }),
      );
    } catch {
      /* The durable store may still work when tab storage is full. */
    }
  }
  if (
    (id && !current) ||
    (q.has("luogo") && !study) ||
    (q.has("progetto") && !id)
  )
    throw new Error("Questo luogo non è disponibile in questo browser.");
  const legacy = proof ? cove.key : rootKey;
  // The old two storage slots keep their exact formats and identities.
  // Visiting a sample never reads or writes the personal scene.
  const source = current || study;
  const raw = source
    ? source.state
    : JSON.parse(localStorage.getItem(legacy) || "null");
  let state = {
    ...initial,
    ...(!source && proof ? cove.defaults : null),
    ...raw,
  };
  let saved = null;
  if (!source && !proof)
    try {
      saved = readFrame(
        JSON.parse(localStorage.getItem(rootKey + ".camera") || "null"),
        plate(state),
      );
    } catch {}
  const opening = source ? source.pose : proof ? cove : saved;
  if (!proof) state = restoreLegacy(state, raw, opening);
  let pending = false,
    running = null,
    delay = 0,
    stale = false;
  const book = {
    state,
    opening,
    proof,
    study,
    get isHome() {
      return !current && !study && !proof;
    },
    get id() {
      return current?.id;
    },
    get isStudy() {
      return !!study && !current;
    },
    get name() {
      return (
        current?.name ?? study?.name ?? (proof ? "Prova caraibica" : deskName)
      );
    },
    get picture() {
      return current?.photo ?? study?.photo;
    },
    get modified() {
      return pending || !!running || stale;
    },
    view: () => opening,
    report: () => {},
    change(next) {
      state = book.state = next;
      stamp++;
      if (book.isStudy) {
        current = {
          id: uid(),
          revision: 0,
          photo: study.photo,
          name: study.name + " · copia",
        };
        backup();
        history.replaceState(null, "", projectPath(current.id));
        book.report("copy");
      }
      if (!current) {
        try {
          localStorage.setItem(legacy, JSON.stringify(next));
          if (stale) {
            stale = false;
            book.report("saved");
          }
        } catch (e) {
          stale = true;
          book.report("error", localReason(e));
        }
        return;
      }
      pending = true;
      if (!current.revision && !running) book.flush().catch(() => {});
      else if (!delay)
        delay = setTimeout(() => book.flush().catch(() => {}), 130);
    },
    // Never queue a write for every pointermove. Coalesce pending changes and
    // use an atomic revision check to protect a second tab's newer edit.
    flush() {
      clearTimeout(delay);
      delay = 0;
      if (running) return running;
      if (!pending || !current) return Promise.resolve();
      running = (async () => {
        while (pending) {
          pending = false;
          const values = {
            ...current,
            state,
            pose: book.view(),
            writer,
            stamp,
          };
          try {
            const info = await save(values, current.revision);
            savedView = JSON.stringify(values.pose);
            if (stamp === values.stamp) forget(current.id);
            const renamed = current.name !== info.name;
            current = {
              ...current,
              name: info.name,
              revision: info.revision,
              changed: info.changed,
            };
            if (renamed) book.report("rename");
            if (stale) {
              stale = false;
              book.report("saved");
            }
          } catch (e) {
            pending = true;
            stale = true;
            backup();
            book.report("error", localReason(e));
            throw e;
          }
        }
      })().finally(() => {
        running = null;
      });
      return running;
    },
    async snapshot(photo) {
      if (current) {
        stamp++;
        current.photo = photo || current.photo;
        pending = true;
        await book.flush();
      } else if (book.isHome) {
        const pose = book.view();
        if (pose)
          localStorage.setItem(rootKey + ".camera", JSON.stringify(pose));
        if (photo)
          await database(true, (cards) =>
            cards.put(
              { id: "tavolo", name: deskName, photo, changed: Date.now() },
              "tavolo",
            ),
          );
      }
    },
    async list() {
      return entries();
    },
    async rename(row, value) {
      const updated = await renameEntry(row, value);
      if (current?.id === row.id) {
        current = { ...current, ...updated };
        book.report("rename");
      }
    },
    remember() {
      if (current) {
        const pose = JSON.stringify(book.view());
        if (savedView === pose && !book.modified) return;
        stamp++;
        backup();
        pending = true;
        book.flush().catch(() => {});
      } else if (book.isHome) {
        try {
          const pose = book.view();
          if (pose)
            localStorage.setItem(rootKey + ".camera", JSON.stringify(pose));
        } catch {}
      }
    },
  };
  return book;
}
