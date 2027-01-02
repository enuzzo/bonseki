import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ChevronDown,
  ChevronRight,
  Map,
  Check,
  X,
  Download,
  FolderOpen,
  Trash2,
  Pencil,
  CopyPlus,
} from "lucide-react";
import { places } from "../places/places.mjs";
import { onPages } from "./version.mjs";
import { encodeProject, decodeProject, maxBytes } from "./project-file.mjs";
import {
  newEntry,
  removeEntry,
  localReason,
  placePath,
  projectPath,
  selfPath,
} from "./library";
import { icon, word } from "../brand/sprue.mjs";
import "./shelf.css";
const featured = ["sakura", "neon", "corallo", "forra"];
const inGallery = onPages
  ? [
      ...featured.map((id) => places.find((p) => p.id === id)),
      ...places.filter((p) => !featured.includes(p.id)),
    ].map((p) => ({
      ...p,
      photo: import.meta.env.BONSEKI_COVERS?.[p.photo] ?? p.photo,
    }))
  : places;
const quiet = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const narrow = () => matchMedia("(max-width:620px)").matches;
const enter = "cubic-bezier(.16,.88,.18,1)";
function showFile(book) {
  const data = encodeProject(book.name, book.state, book.view());
  // An exported file must pass the very same checks as a file we would open.
  decodeProject(data);
  const blob = new Blob([data], { type: "application/json" });
  if (blob.size > maxBytes) throw new Error("Il file supera i 6 MiB.");
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.download =
    book.name
      .replace(/[^\p{L}\p{N} _.-]/gu, "")
      .trim()
      .slice(0, 55) + ".isola.json";
  link.href = url;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
function Picture({ card }) {
  return card?.photo ? (
    <img src={card.photo} alt="" draggable="false" />
  ) : (
    <span className="blankPhoto">
      <Map size={17} />
    </span>
  );
}
function veil(photo, rect) {
  if (!photo || quiet()) return;
  const image = document.createElement("img");
  image.className = "openingView";
  image.src = photo;
  image.alt = "";
  document.body.appendChild(image);
  if (rect) {
    const scale = Math.max(rect.width / innerWidth, rect.height / innerHeight);
    const dx = rect.left + rect.width / 2 - innerWidth / 2,
      dy = rect.top + rect.height / 2 - innerHeight / 2;
    return image.animate(
      [
        {
          transform: `translate(${dx}px,${dy}px) scale(${scale})`,
          borderRadius: "70px",
          opacity: 0.78,
        },
        { transform: "none", borderRadius: "0px", opacity: 1 },
      ],
      { duration: 270, easing: enter, fill: "both" },
    ).finished;
  }
}
export function entryPhoto(photo) {
  if (!photo || quiet()) return;
  veil(photo);
  const image = document.querySelector(".openingView");
  const clear = () => {
    clearTimeout(guard);
    window.removeEventListener("isola-ready", clear);
    if (!image) return;
    image
      .animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: 310,
        easing: "ease-out",
      })
      .finished.then(() => image.remove());
  };
  const guard = setTimeout(clear, 7500);
  window.addEventListener("isola-ready", clear, { once: true });
}
function Screen({ book, access, anchor, finish }) {
  const dialog = useRef(),
    uploader = useRef(),
    hand = useRef(),
    closing = useRef(false);
  const [cards, fill] = useState([]),
    [working, lock] = useState(false),
    [error, fail] = useState(""),
    [edit, editing] = useState(null),
    [fresh, update] = useState(null);
  const [value, setValue] = useState("");
  const refresh = async () => fill(await book.list());
  const home = cards.find((p) => p.id === "tavolo");
  const own = cards.filter((p) => p.id !== "tavolo");
  const photo = useRef(null),
    loading = useRef(null);
  function close() {
    if (closing.current || working) return;
    closing.current = true;
    const end = () => {
      dialog.current?.close();
      finish();
      anchor.current?.focus({ preventScroll: true });
    };
    if (quiet()) return end();
    const anim = dialog.current.animate([{}, startPose()], {
      duration: 172,
      easing: "cubic-bezier(.4,0,.7,1)",
      fill: "both",
    });
    anim.finished.then(end, end);
  }
  function startPose() {
    if (narrow())
      return { transform: "translateY(52px) scale(.98)", opacity: 0 };
    const b = dialog.current.getBoundingClientRect(),
      a = anchor.current.getBoundingClientRect();
    return {
      transform: `translate(${a.left - b.left}px,${a.top - b.top}px)`,
      clipPath: `inset(0px ${Math.max(0, b.width - a.width)}px ${Math.max(0, b.height - a.height)}px 0px round 23px)`,
      opacity: 0.31,
    };
  }
  useLayoutEffect(() => {
    const d = dialog.current;
    d.showModal();
    if (!quiet())
      d.animate(
        [
          startPose(),
          { transform: "none", opacity: 1, clipPath: "inset(0px round 22px)" },
        ],
        { duration: 302, easing: enter },
      );
    const activity = async () => {
      try {
        const shot = await access()?.postcard();
        photo.current = shot;
        if (shot) update(shot);
        await book.snapshot(shot);
      } catch (e) {
        fail(localReason(e));
      }
      try {
        await refresh();
      } catch (e) {
        fail(localReason(e));
      }
    };
    loading.current = activity();
    return () => {
      d.close();
    };
  }, []);
  useEffect(() => {
    if (edit && edit.kind !== "remove") hand.current?.select();
  }, [edit]);
  function cancel() {
    editing(null);
    dialog.current?.querySelector(".exitShelf")?.focus({ preventScroll: true });
  }
  function start(kind, card) {
    setValue(
      kind === "copy"
        ? (book.isHome ? "Il mio diorama" : book.name) + " · copia"
        : (card?.name ?? ""),
    );
    editing({ kind, card });
    fail("");
  }
  async function go(url, image, from) {
    if (working) return;
    lock(true);
    try {
      await loading.current;
      await book.flush();
      if (book.modified)
        throw new Error("Salva una copia prima di cambiare luogo.");
      const rect = from?.getBoundingClientRect();
      closing.current = true;
      dialog.current?.close();
      if (!onPages) await veil(image, rect);
      access()?.audio?.carry(url);
      location.assign(url);
    } catch (e) {
      lock(false);
      fail(localReason(e));
    }
  }
  async function action(fn) {
    if (working) return;
    lock(true);
    fail("");
    try {
      await loading.current;
      await fn();
    } catch (e) {
      fail(localReason(e));
    } finally {
      lock(false);
    }
  }
  async function save(e) {
    e.preventDefault();
    await action(async () => {
      if (edit.kind === "copy") {
        const created = await newEntry(
          value,
          book.state,
          book.view(),
          photo.current ?? book.picture ?? null,
        );
        // Space and revision errors on the original must not prevent a rescue copy.
        location.assign(projectPath(created.id));
        return;
      }
      if (edit.kind === "remove") await removeEntry(edit.card);
      else await book.rename(edit.card, value);
      await refresh();
      cancel();
    });
  }
  async function importFile(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    await action(async () => {
      if (file.size > maxBytes) throw new Error("Il file supera i 6 MiB.");
      const data = decodeProject(await file.text());
      await book.flush();
      if (book.modified)
        throw new Error("Salva una copia prima di cambiare luogo.");
      const created = await newEntry(data.name, data.state, data.pose, null);
      location.assign(projectPath(created.id));
    });
  }
  const editingName = edit && edit.kind !== "remove";
  return createPortal(
    <dialog
      ref={dialog}
      className="placesDialog"
      aria-labelledby="placesTitle"
      onCancel={(e) => {
        e.preventDefault();
        edit ? cancel() : close();
      }}
      onClick={(e) => {
        if (e.target === dialog.current) close();
      }}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <section>
        <div className="placesHead">
          <h2 id="placesTitle">
            {edit
              ? edit.kind === "remove"
                ? "Elimina copia"
                : edit.kind === "copy"
                  ? "Salva una copia"
                  : "Rinomina"
              : "Luoghi"}
          </h2>
          <button
            type="button"
            className="exitShelf"
            aria-label="Chiudi luoghi"
            onClick={() => (edit ? cancel() : close())}
            disabled={working}
          >
            <X size={17} />
          </button>
        </div>
        {edit ? (
          <form onSubmit={save} className="placeForm">
            {editingName ? (
              <>
                <label htmlFor="placeName">Nome del diorama</label>
                <input
                  ref={hand}
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  id="placeName"
                  required
                  autoComplete="off"
                  maxLength="50"
                />
                <p>
                  La copia resta in questo browser. Puoi esportarla per portarla
                  con te.
                </p>
              </>
            ) : (
              <p>
                Eliminare «{edit.card.name}» da questo browser? Il file
                esportato resterà intatto.
              </p>
            )}
            <div>
              <button type="button" onClick={cancel} disabled={working}>
                Annulla
              </button>
              <button
                className={editingName ? "on" : "danger"}
                type="submit"
                disabled={working || (!!editingName && !value.trim())}
              >
                {editingName ? "Salva" : "Elimina"}
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className="placesFlow">
              <button
                className="myDesk"
                aria-current={book.isHome ? "page" : undefined}
                onClick={(e) =>
                  book.isHome
                    ? close()
                    : go(
                        selfPath,
                        home?.photo,
                        e.currentTarget.querySelector("img"),
                      )
                }
              >
                <Picture
                  card={book.isHome && fresh ? { photo: fresh } : home}
                />
                <span>Il mio diorama</span>
                {book.isHome ? <Check size={16} /> : <ChevronRight size={16} />}
              </button>
              <div className="placesGrid">
                {inGallery.map((p) => (
                  <button
                    key={p.id}
                    aria-current={
                      book.isStudy && p.id === book.study.id
                        ? "page"
                        : undefined
                    }
                    onClick={(e) =>
                      go(placePath(p.id), p.photo, e.currentTarget)
                    }
                  >
                    <Picture card={p} />
                    <span>{p.name}</span>
                  </button>
                ))}
              </div>
              {!!own.length && (
                <div className="localCopies">
                  <h3>Su questo dispositivo</h3>
                  {own.map((row) => {
                    const active = book.id === row.id;
                    return (
                      <div key={row.id} className="fileRow">
                        <button
                          className="openFile"
                          aria-label={row.name}
                          aria-current={active ? "page" : undefined}
                          onClick={(e) =>
                            active
                              ? close()
                              : go(
                                  projectPath(row.id),
                                  row.photo,
                                  e.currentTarget.querySelector("img"),
                                )
                          }
                        >
                          <Picture
                            card={active && fresh ? { photo: fresh } : row}
                          />
                          <span>
                            {row.name}
                            <time
                              dateTime={new Date(row.changed).toISOString()}
                            >
                              {new Date(row.changed).toLocaleString("it-IT", {
                                day: "numeric",
                                month: "short",
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </time>
                          </span>
                        </button>
                        <button
                          onClick={() => start("rename", row)}
                          aria-label={"Rinomina " + row.name}
                          title="Rinomina"
                        >
                          <Pencil size={14} />
                        </button>
                        {!active && (
                          <button
                            title="Elimina copia"
                            aria-label={"Elimina " + row.name}
                            onClick={() => start("remove", row)}
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
            <div className="fileActions">
              <button
                className="on"
                onClick={() => start("copy")}
                disabled={working}
              >
                <CopyPlus size={15} />
                Salva una copia
              </button>
              <button
                onClick={() => uploader.current.click()}
                disabled={working}
                title="Apri un file .isola.json"
              >
                <FolderOpen size={15} />
                Importa
              </button>
              <button
                onClick={() => action(() => showFile(book))}
                disabled={working}
                title="Scarica il luogo aperto"
              >
                <Download size={15} />
                Esporta
              </button>
              <input
                ref={uploader}
                type="file"
                accept=".json,application/json"
                hidden
                onChange={importFile}
              />
            </div>
          </>
        )}
        {error && (
          <div role="alert" className="fileError">
            {error}
          </div>
        )}
      </section>
    </dialog>,
    document.body,
  );
}
export function Shelf({ book, name, access, before, children }) {
  const anchor = useRef();
  const [open, setOpen] = useState(false);
  const show = () => {
    before();
    setOpen(true);
  };
  return (
    <>
      {children ? (
        children(show, anchor, open)
      ) : (
        <>
          <button
            className={onPages ? "shelfTitle browsePlaces" : "shelfTitle"}
            ref={anchor}
            type="button"
            aria-label="Luoghi"
            aria-haspopup="dialog"
            aria-expanded={open}
            title={"Luoghi · " + name}
            onClick={show}
          >
            {onPages ? (
              <span
                className="brandSign"
                aria-hidden="true"
                dangerouslySetInnerHTML={{ __html: icon() + word() }}
              />
            ) : (
              "Isola"
            )}
            <ChevronDown size={15} strokeWidth={2.25} />
          </button>
          {!book.isHome && !book.proof && (
            <span className="pageName" title={name}>
              {name}
            </span>
          )}
        </>
      )}
      {open && (
        <Screen
          book={book}
          access={access}
          anchor={anchor}
          finish={() => setOpen(false)}
        />
      )}
    </>
  );
}
