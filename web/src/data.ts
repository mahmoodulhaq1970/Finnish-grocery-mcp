// Everything the app remembers lives in this browser's localStorage under one
// key. Nothing is sent anywhere except deal searches to the deal service.

import { defaultRecipes } from "../../src/default-recipes.js";
import { finnishRecipes } from "../../src/fi-recipes.js";
import { type CountryCode, getLocale, SUPPORTED_COUNTRIES } from "../../src/locales.js";
import type { Recipe } from "../../src/store.js";
import { detectLang, type Lang } from "./i18n.js";

export type { Recipe };

export interface ListItem {
  id: string;
  name: string;
  detail: string;
  store: string;
  price: number | null;
  validUntil: string | null;
  warn?: string;
  alts?: string;
  source: "plan" | "deal" | "own";
}

export interface ShoppingList {
  title: string;
  createdAt: string;
  people: number;
  estTotal: number;
  items: ListItem[];
  skippedPantry: string[];
}

export interface SavedPlan {
  createdAt: string;
  country: CountryCode;
  days: { label: string; date?: string; recipe: string; cost: number; coverage: number; protein: string; cuisine: string; complexity: string }[];
  total: number;
  shared: number;
}

export interface AppData {
  v: 1;
  lang: Lang;
  /** Show English glosses for Finnish names and accept English searches. */
  help: boolean;
  country: CountryCode;
  people: number;
  /** Selected dealer IDs per country. Empty means the main national chains. */
  stores: Partial<Record<CountryCode, string[]>>;
  exclude: string[];
  pantry: string[];
  recipes: Partial<Record<CountryCode, Recipe[]>>;
  list: ShoppingList | null;
  checked: Record<string, boolean>;
  plan: SavedPlan | null;
  apiBase: string;
  planOpts: { days: number; maxPerProtein: number; maxPerCuisine: number; maxSlowDays: number; slowWeekends: boolean };
}

const KEY = "bargaintroll.web.v1";

export function starterRecipes(country: CountryCode): Recipe[] {
  const src = country === "FI" ? finnishRecipes : country === "DK" ? defaultRecipes : [];
  return structuredClone(src);
}

function fresh(): AppData {
  const lang = detectLang();
  return {
    v: 1,
    lang,
    help: lang === "en",
    country: "FI",
    people: 2,
    stores: {},
    exclude: [],
    pantry: ["Suola ja pippuri", "Ruokaöljy", "Vehnäjauho"],
    recipes: {},
    list: null,
    checked: {},
    plan: null,
    apiBase: "",
    planOpts: { days: 5, maxPerProtein: 2, maxPerCuisine: 3, maxSlowDays: 2, slowWeekends: true },
  };
}

export function load(): AppData {
  const base = fresh();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return base;
    const d = JSON.parse(raw) as Partial<AppData>;
    const merged: AppData = { ...base, ...d, planOpts: { ...base.planOpts, ...(d.planOpts ?? {}) } };
    if (!SUPPORTED_COUNTRIES.includes(merged.country)) merged.country = "FI";
    if (merged.lang !== "en" && merged.lang !== "fi") merged.lang = base.lang;
    return merged;
  } catch {
    return base;
  }
}

export function save(d: AppData): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(d));
    return true;
  } catch {
    return false;
  }
}

export function recipesFor(d: AppData): Recipe[] {
  const existing = d.recipes[d.country];
  if (existing) return existing;
  const seeded = starterRecipes(d.country);
  d.recipes[d.country] = seeded;
  return seeded;
}

/** One entry per chain: dealer ID and a display name, from the locale's known stores. */
export function chainsFor(country: CountryCode): { id: string; name: string }[] {
  const seen = new Map<string, string>();
  for (const [alias, id] of Object.entries(getLocale(country).knownStores)) {
    if (seen.has(id)) continue;
    seen.set(id, prettyStore(alias));
  }
  return [...seen].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
}

const SPECIAL: Record<string, string> = {
  "k-citymarket": "K-Citymarket",
  "k-supermarket": "K-Supermarket",
  "k-market": "K-Market",
  "s-market": "S-market",
  "rema 1000": "REMA 1000",
  "365discount": "365discount",
  "ica maxi": "ICA Maxi",
};

export function prettyStore(alias: string): string {
  if (SPECIAL[alias]) return SPECIAL[alias];
  return alias.replace(/(^|[\s-])(\p{L})/gu, (_m, sep: string, ch: string) => sep + ch.toUpperCase());
}

/** Store scope for searches and scoring, as resolveStoreScope does on the server. */
export function storeScope(d: AppData): { names: Set<string>; dealerIds: string[]; usingDefaults: boolean } {
  const known = getLocale(d.country).knownStores;
  const picked = d.stores[d.country] ?? [];
  const ids = picked.length ? picked : [...new Set(Object.values(known))];
  const names = new Set(
    Object.entries(known)
      .filter(([, id]) => ids.includes(id))
      .map(([alias]) => alias),
  );
  // Display names too, since offers carry the dealer's own spelling.
  for (const c of chainsFor(d.country)) if (ids.includes(c.id)) names.add(c.name.toLowerCase());
  return { names, dealerIds: ids, usingDefaults: picked.length === 0 };
}
