import { describe, expect, it } from "vitest";
import { findSaved, summarise, type State } from "./lifeos";
import type { SavedLink, Stats } from "./model";

const link = (p: Partial<SavedLink> & { id: string; title: string }): SavedLink => ({
  url: `https://example.com/${p.id}`, kind: "article", platform: "web", folder: "Unsorted",
  tags: [], savedAt: Date.parse("2026-12-20T10:00:00Z"), ...p,
});

const stats = (p: Partial<Stats> = {}): Stats => ({ streak: 0, best: 0, lastDay: null, lumens: 0, sessions: [], ...p });

const base = (p: Partial<State> = {}): State => ({
  stats: stats(), due: 0, saved: [], journalToday: 0, day: "2026-12-23", ...p,
});

describe("what Lumen tells Life OS", () => {
  it("says whether today has been done, and how long the run is", () => {
    const s = summarise(base({
      stats: stats({ streak: 9, best: 14, lumens: 320, sessions: [{ day: "2026-12-23", area: "Spanish", steps: [], minutes: 20, lumens: 10, at: 0 }] }),
      due: 6,
      saved: [link({ id: "a", title: "A paper on sleep" }), link({ id: "b", title: "Done one", done: true })],
      journalToday: 1,
    }));
    expect(s.headline).toBe("today's session done, 9 day streak");
    expect(s.counts).toEqual({
      "day streak": 9, "best streak": 14, lumens: 320, "cards due": 6,
      "saved to get to": 1, "journal lines today": 1,
    });
    expect(s.things.map(t => t.id)).toEqual(["saved:a"]);
    expect(s.note).toBeUndefined();
  });

  it("says plainly when today is still open", () => {
    const s = summarise(base({ stats: stats({ streak: 3 }) }));
    expect(s.headline).toBe("3 day streak, today still open");
    expect(s.note).toBe("Today's session has not been done yet.");
  });

  it("and when nothing has happened at all", () => {
    expect(summarise(base()).headline).toBe("not started yet");
  });

  it("offers at most twenty of the unread", () => {
    const many = Array.from({ length: 30 }, (_, i) => link({ id: `l${i}`, title: `t${i}` }));
    expect(summarise(base({ saved: many })).things).toHaveLength(20);
  });
});

describe("which saved link a request means", () => {
  const list = [link({ id: "one", title: "Sleep and memory" }), link({ id: "two", title: "Same name" }), link({ id: "three", title: "Same name" })];

  it("takes the id, with or without the prefix", () => {
    expect(findSaved({ id: "one" }, list)).toMatchObject({ id: "one" });
    expect(findSaved({ id: "saved:one" }, list)).toMatchObject({ id: "one" });
  });

  it("matches a title only when one link can be meant", () => {
    expect(findSaved({ title: "sleep and memory" }, list)).toMatchObject({ id: "one" });
    expect(findSaved({ title: "Same name" }, list)).toEqual({ refused: 'There are 2 saved links called "Same name".' });
  });

  it("refuses rather than guessing", () => {
    expect(findSaved({}, list)).toEqual({ refused: "Lumen could not tell which saved link that is." });
    expect(findSaved({ id: "missing" }, list)).toEqual({ refused: "Lumen could not tell which saved link that is." });
  });
});
