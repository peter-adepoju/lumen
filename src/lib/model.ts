// Lumen's data model. Everything here is saved in the user's own Google Drive
// (Lumen folder) with a working copy on the device.

export type Category = "skill" | "lang" | "career" | "mind" | "interest" | "news";
export type Freq = "Daily" | "Weekly" | "Sometimes" | "Paused";
export type PlanMode = "Lumen plans each day" | "Same focus every day" | "I choose each day";
export type Format = "Videos" | "Short clips" | "Podcasts" | "Books" | "Articles" | "Exercises and games";

export interface Area { id: string; name: string; cat: Category; freq: Freq; star: boolean }

export interface Profile {
  goal: string;
  formats: Format[];
  minutes: number;
  planMode: PlanMode;
  areas: Area[];
  steps: Record<SessionPart, boolean>;
  createdAt: number;
  /** A daily reminder at a local clock time, e.g. "19:00". */
  reminder?: { on: boolean; time: string };
}

export type SessionPart = "Warm-up" | "Learn" | "Practise" | "Reflect" | "News brief" | "Unwind picks" | "Games";

export interface AiSettings { mode: "own" | "none"; key?: string; connectedAt?: number }

export type BlockType = "item" | "creator" | "topic" | "platform";
export interface Block { type: BlockType; value: string; reason?: string; at: number }

export interface Added { url: string; source: string; area: string; why?: string; creator?: string; title?: string; at: number }

/** What a recommendation is. "clip" covers short videos from YouTube Shorts, TikTok, Instagram and so on. */
export type ItemKind = "video" | "playlist" | "clip" | "podcast" | "book" | "article" | "course";
export const KIND_LABEL: Record<ItemKind, string> = { video: "Video", playlist: "Playlist", clip: "Short clip", podcast: "Podcast", book: "Book", article: "Article", course: "Course" };

/** A checked, real piece of content Lumen recommends. */
export interface Item {
  id: string;            // stable: derived from the canonical URL
  kind: ItemKind;
  url: string;           // canonical link
  title: string;
  creator: string;
  platform: string;      // "YouTube", "TikTok", "Open Library", "Apple Podcasts", a site name…
  thumb?: string;
  embed?: string;        // an embeddable player address, when the platform offers one
  minutes?: number;
  why?: string;          // one line on why it fits this person
  notice?: string;       // a "what to notice" prompt
  area: string;          // area id it was picked for
}

/** One day's picks for one area. Kept so picks don't change every time Learn opens. */
export interface PickSet { area: string; day: string; items: Item[]; at: number }

export type Rating = "up" | "down" | "too easy" | "too hard" | "done";
export interface Feedback { id: string; title: string; creator: string; platform: string; area: string; rating: Rating; at: number }

/** Where the person stopped in each item: seconds for video/audio, a fraction for articles, a page for books. */
export interface Progress { seconds?: number; duration?: number; index?: number; fraction?: number; done?: boolean; at: number }

export interface JournalEntry { day: string; area: string; text: string; at: number }

export interface SessionRecord { day: string; area: string; steps: string[]; minutes: number; lumens: number; at: number }

export interface Stats { streak: number; best: number; lastDay: string | null; lumens: number; sessions: SessionRecord[] }


/* ---------- Practice ---------- */
export type Grade = "again" | "hard" | "good" | "easy";
/** A flashcard with its spaced-repetition schedule. `due` is a day like "2026-11-12". */
export interface Card { id: string; area: string; front: string; back: string; source?: string; due: string; interval: number; ease: number; reps: number; lapses: number; created: number }
export type DrillKind = "digit-span" | "odd-one-out" | "quiz";
export interface DrillScore { kind: DrillKind; area?: string; score: number; out?: number; day: string; at: number }

/* ---------- Games ---------- */
export interface GameScore { kind: "pairs" | "target"; score: number; day: string; at: number }

/* ---------- News and Unwind ---------- */
export type NewsStatus = "Confirmed" | "Reported" | "Rumour" | "Fixture" | "Research";
/** `fresh`: arrived with your latest refresh (it wasn't in the brief you had before). */
export interface NewsItem { id: string; topic: string; title: string; summary: string; status: NewsStatus; source: string; url: string; date?: string; fresh?: boolean }
export interface NewsSet { topic: string; day: string; items: NewsItem[]; at: number }
export interface UnwindPick { id: string; title: string; kind: "series" | "film" | "documentary"; year?: string; why: string; area?: string; where?: string; url: string }
export interface UnwindSet { week: string; items: UnwindPick[]; at: number }

/** Every document Lumen stores, by name. Each is one JSON file in the user's Lumen folder. */
export interface Docs {
  profile: Profile;
  ai: AiSettings;
  blocked: Block[];
  added: Added[];
  picks: PickSet[];
  feedback: Feedback[];
  progress: Record<string, Progress>;
  journal: JournalEntry[];
  stats: Stats;
  cards: Card[];
  drills: DrillScore[];
  news: NewsSet[];
  newsSources: Record<string, string[]>;
  unwind: UnwindSet[];
  games: GameScore[];
}
export type DocName = keyof Docs;

export const CATEGORY_NAME: Record<Category, string> = {
  skill: "Skill", lang: "Language", career: "Career", mind: "Mind and habits", interest: "Interest", news: "News",
};

export const AREA_LIBRARY: [Category, string, string[]][] = [
  ["skill", "Skills", ["Communication", "Public speaking", "Presentation", "Writing", "Critical thinking", "Problem solving", "Leadership", "Management", "Negotiation", "Storytelling", "Sales"]],
  ["lang", "Languages", ["English", "Advanced English", "French", "Spanish", "German", "Chinese", "Arabic", "Portuguese", "Japanese", "Yoruba", "Igbo", "Hausa", "Swahili"]],
  ["career", "Career and tech", ["Coding", "Data analysis", "AI tools", "Design", "Product management", "Marketing", "Personal finance", "Investing", "Entrepreneurship", "Project management"]],
  ["mind", "Mind and habits", ["Focus", "Memory", "Confidence", "Presence", "Discipline", "Consistency", "Organization", "Attention to detail", "Processing speed", "Mindfulness", "Sleep", "Fitness"]],
  ["interest", "Interests", ["General knowledge", "History", "Science", "Philosophy", "Chess", "Music", "Art", "Cooking", "Faith and scripture", "Parenting"]],
  ["news", "News to follow", ["Manchester United", "Arsenal", "Real Madrid", "NBA", "Formula 1", "Tech news", "AI news", "Business news", "Science news", "World news"]],
];

export const FORMATS: Format[] = ["Videos", "Short clips", "Podcasts", "Books", "Articles", "Exercises and games"];
export const PLAN_MODES: { mode: PlanMode; hint: string }[] = [
  { mode: "Lumen plans each day", hint: "Rotates through your areas, weighted by your goals and weak spots" },
  { mode: "Same focus every day", hint: "Best for one big goal, like an exam" },
  { mode: "I choose each day", hint: "A short menu every morning; Lumen still suggests one" },
];
export const SESSION_PARTS: SessionPart[] = ["Warm-up", "Learn", "Practise", "Reflect", "News brief", "Unwind picks", "Games"];

export function slug(name: string): string {
  return name.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/\s+/g, "-").slice(0, 60) || "area";
}

export function makeArea(name: string, cat: Category, star = false): Area {
  return { id: slug(name), name: name.trim(), cat, freq: cat === "lang" || cat === "news" ? "Daily" : "Weekly", star };
}

export function defaultProfile(areas: Area[] = []): Profile {
  return {
    goal: "",
    formats: ["Videos", "Short clips", "Podcasts", "Books", "Exercises and games"],
    minutes: 20,
    planMode: "Lumen plans each day",
    areas,
    steps: Object.fromEntries(SESSION_PARTS.map(p => [p, true])) as Record<SessionPart, boolean>,
    createdAt: Date.now(),
  };
}
