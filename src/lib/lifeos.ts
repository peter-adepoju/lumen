"use client";
// Life OS, from Lumen.
//
// Lumen's server holds nothing: everything a person does lives on the
// device and in their own Drive folder, so there is nothing for Life OS
// to read from outside, and nothing to reach in and change. What works
// is this. While Lumen is open it says how the learning is going, and
// takes away anything Life OS has been asked to pass on: a link to save,
// one to mark done, a line for the journal. Lumen applies each one
// itself, through the same store the pages use.
//
// The token comes from Life OS, under Your apps. It is kept in Lumen's
// own store, which means the device and the Drive folder, like
// everything else here.

import { dueCards } from "./practice";
import { today } from "./recs";
import { makeSaved, upsertSaved } from "./saved";
import { store } from "./store/store";
import type { SavedLink, Stats } from "./model";

const ENDPOINT = "https://peter-life-os.vercel.app/api/bridge";

export interface Ask { id: string; what: string; detail: Record<string, unknown>; says: string | null }
export interface Did { id: string; ok: boolean; result?: unknown }
export interface Summary {
  headline: string;
  counts: Record<string, number>;
  things: { id: string; title: string; when?: string; status?: string }[];
  note?: string;
}

const str = (v: unknown): string => (typeof v === "string" ? v.trim() : "");

export interface State {
  stats: Stats | undefined;
  due: number;
  saved: SavedLink[];
  journalToday: number;
  day: string;
}

// ---- What Lumen says about itself ---------------------------------------

export function summarise(s: State): Summary {
  const streak = s.stats?.streak ?? 0;
  const doneToday = (s.stats?.sessions ?? []).some(x => x.day === s.day);
  const unread = s.saved.filter(x => !x.done);

  const headline = doneToday
    ? `today's session done, ${streak} day streak`
    : streak
      ? `${streak} day streak, today still open`
      : "not started yet";

  return {
    headline,
    counts: {
      "day streak": streak,
      "best streak": s.stats?.best ?? 0,
      lumens: s.stats?.lumens ?? 0,
      "cards due": s.due,
      "saved to get to": unread.length,
      "journal lines today": s.journalToday,
    },
    things: unread.slice(0, 20).map(x => ({
      id: `saved:${x.id}`,
      title: x.title,
      when: new Date(x.savedAt).toISOString().slice(0, 10),
      status: x.folder,
    })),
    note: doneToday ? undefined : "Today's session has not been done yet.",
  };
}

export function readState(day = today()): State {
  return {
    stats: store.get("stats"),
    due: dueCards(store.get("cards") ?? [], day).length,
    saved: store.get("saved") ?? [],
    journalToday: (store.get("journal") ?? []).filter(j => j.day === day).length,
    day,
  };
}

// ---- What a request means ------------------------------------------------

/** A saved link is named `saved:<id>`, or by its address, which is the same thing once it is canonical. */
export function findSaved(detail: Record<string, unknown>, list: SavedLink[]): SavedLink | { refused: string } {
  const raw = str(detail.id);
  const id = raw.startsWith("saved:") ? raw.slice(6) : raw;
  if (id) {
    const hit = list.find(x => x.id === id);
    if (hit) return hit;
  }
  const url = str(detail.url);
  if (url) {
    const made = makeSaved(url, null);
    const hit = made && list.find(x => x.id === made.id);
    if (hit) return hit;
  }
  const title = str(detail.title).toLowerCase();
  if (title) {
    const hits = list.filter(x => x.title.toLowerCase() === title);
    if (hits.length === 1) return hits[0];
    if (hits.length > 1) return { refused: `There are ${hits.length} saved links called "${str(detail.title)}".` };
  }
  return { refused: "Lumen could not tell which saved link that is." };
}

async function carryOut(ask: Ask): Promise<Did> {
  const refused = (why: string): Did => ({ id: ask.id, ok: false, result: { why } });
  const list = store.get("saved") ?? [];

  switch (ask.what) {
    case "add": {
      const url = str(ask.detail.url) || str(ask.detail.link);
      if (!url) return refused("Lumen saves links, so this needs a web address.");
      const made = makeSaved(url, null, {
        ...(str(ask.detail.title) ? { title: str(ask.detail.title) } : {}),
        ...(str(ask.detail.notes) ? { note: str(ask.detail.notes) } : {}),
        from: "share",
      });
      if (!made) return refused("That does not look like a link Lumen can save.");
      await store.set("saved", upsertSaved(list, made));
      return { id: ask.id, ok: true, result: { saved: made.id, title: made.title } };
    }

    case "close": {
      const found = findSaved(ask.detail, list);
      if ("refused" in found) return refused(found.refused);
      if (found.done) return { id: ask.id, ok: true, result: { already: true, title: found.title } };
      await store.set("saved", list.map(x => (x.id === found.id ? { ...x, done: true } : x)));
      return { id: ask.id, ok: true, result: { done: found.title } };
    }

    case "note": {
      const text = str(ask.detail.notes) || str(ask.says);
      if (!text) return refused("A note needs something to say.");
      const journal = store.get("journal") ?? [];
      await store.set("journal", [...journal, { day: today(), area: str(ask.detail.area) || "Life OS", text, at: Date.now() }]);
      return { id: ask.id, ok: true, result: { journal: true } };
    }

    case "update": {
      const found = findSaved(ask.detail, list);
      if ("refused" in found) return refused(found.refused);
      const folder = str(ask.detail.folder);
      if (!folder) return refused("The only thing Lumen will change from outside is which folder a saved link is in.");
      await store.set("saved", list.map(x => (x.id === found.id ? { ...x, folder } : x)));
      return { id: ask.id, ok: true, result: { moved: found.title, folder } };
    }

    default:
      return refused(`Lumen does not know how to "${ask.what}".`);
  }
}

// ---- The conversation ----------------------------------------------------

export const lifeOsToken = (): string => str(store.get("lifeos")?.token);

async function say(token: string, body: unknown): Promise<{ requests?: Ask[] }> {
  const r = await fetch(ENDPOINT, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`Life OS said ${r.status}`);
  return await r.json() as { requests?: Ask[] };
}

export async function talkToLifeOs(): Promise<{ said: boolean; carried: number }> {
  const token = lifeOsToken();
  if (!token || typeof navigator === "undefined" || !navigator.onLine) return { said: false, carried: 0 };

  const first = await say(token, { state: summarise(readState()) });
  const asks = first.requests ?? [];
  if (!asks.length) return { said: true, carried: 0 };

  const done: Did[] = [];
  for (const ask of asks) {
    try { done.push(await carryOut(ask)); }
    catch (e) { done.push({ id: ask.id, ok: false, result: { why: (e as Error).message } }); }
  }
  await say(token, { state: summarise(readState()), done });
  return { said: true, carried: done.length };
}

let started = false;
let last = 0;

/** On opening, on coming back to the front, and every five minutes in front of you. */
export function startLifeOs() {
  if (started || typeof document === "undefined") return;
  started = true;
  const go = () => {
    if (document.visibilityState !== "visible") return;
    if (Date.now() - last < 60_000) return;
    last = Date.now();
    void talkToLifeOs().catch(() => { /* Life OS being down is not Lumen's problem */ });
  };
  document.addEventListener("visibilitychange", go);
  window.addEventListener("online", go);
  setInterval(go, 5 * 60_000);
  go();
}
