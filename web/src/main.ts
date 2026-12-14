// Bargain Troll web app: deals, dinner planner, recipes, shopping list, settings.
// Interface in English or Finnish; English help for Finnish product names.

import { getStoreOffers, type Offer, searchDeals } from "../../src/api.js";
import { type CountryCode, getLocale, SUPPORTED_COUNTRIES } from "../../src/locales.js";
import { findExcludedTag, type ScoredRecipe } from "../../src/scoring.js";
import {
  type AppData,
  chainsFor,
  type ListItem,
  load,
  type Recipe,
  recipesFor,
  type SavedPlan,
  type ShoppingList,
  save,
  starterRecipes,
  storeScope,
} from "./data.js";
import { buildContext, buildList, type Context, daysLeft, planWeek, scoreRecipes } from "./engine.js";
import { englishToFinnish, FOOD, glossHeading, ingredientEn, RECIPE_EN } from "./glossary.js";
import { activeApiBase, clearHttpCache, setApiBase } from "./http.js";
import { COUNTRY_NAME, DICTS, type Lang } from "./i18n.js";

const d: AppData = load();
setApiBase(d.apiBase);
const $ = (id: string) => document.getElementById(id) as HTMLElement;
const app = $("app");

// ---------- helpers ----------
const t = () => DICTS[d.lang];
const esc = (v: unknown) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string,
  );
const loc = () => getLocale(d.country);
const countryName = (c: string = d.country) => COUNTRY_NAME[d.lang][c] ?? c;
const sym = () => loc().currencySymbol;
const numLocale = () => (d.lang === "fi" || d.country === "FI" ? "fi-FI" : "en-GB");
const fmt = (n: number | null | undefined) =>
  n == null ? "–" : n.toLocaleString(numLocale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const price = (n: number | null | undefined) => (sym() === "€" ? `${fmt(n)} €` : `${fmt(n)} kr`);
const persist = () => {
  if (!save(d)) toast(t().storageFail);
};
function shortDate(iso: string | null | undefined) {
  if (!iso) return "";
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const dt = m ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return `${t().weekdays[dt.getDay()]} ${dt.getDate()}.${dt.getMonth() + 1}.`;
}
const uid = () => Math.random().toString(36).slice(2, 10);
const helpOn = () => d.help && d.country === "FI";
/** "≈ English" line for a Finnish name, when English help is on. */
const enLine = (en: string | null | undefined, cls = "en") => (helpOn() && en ? `<span class="${cls}">≈ ${esc(en)}</span>` : "");
const recipeEn = (name: string) => (helpOn() ? (RECIPE_EN[name] ?? null) : null);
const itemEn = (i: ListItem) => {
  if (!helpOn() || i.source === "own") return null;
  if (i.source === "deal") return glossHeading(i.name);
  const parts = i.name.split(" + ").map((n) => ingredientEn(n)).filter(Boolean);
  return parts.length ? parts.join(" + ") : null;
};
const warnFor = (validUntil: string | null) => {
  if (!validUntil) return "";
  const n = daysLeft(validUntil);
  return n <= 0 ? t().mayHaveEnded : n <= 1 ? t().endsToday : n <= 2 ? t().endsTomorrow : "";
};

let toastTimer = 0;
function toast(text: string) {
  let el = document.getElementById("toast");
  if (!el) {
    el = document.createElement("div");
    el.id = "toast";
    el.setAttribute("role", "status");
    document.body.append(el);
  }
  el.textContent = text;
  el.className = "show";
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => el?.classList.remove("show"), 2600);
}

function errorText(e: unknown) {
  const m = e instanceof Error ? e.message : String(e);
  const net = /reach|network|fetch/i.test(m);
  return `<div class="msg err"><b>${esc(m)}</b>${
    net ? `<p class="small">${esc(t().netHelp)} <a href="#settings">${esc(t().settingsDeal)}</a>.</p>` : ""
  }</div>`;
}

// ---------- session (not saved) ----------
const S: {
  q: string;
  mapped: { fi: string; en: string } | null;
  storeId: string | null;
  mine: boolean;
  sort: string;
  results: Offer[] | null;
  dealErr: unknown;
  loading: boolean;
  ctx: Context | null;
  ctxKey: string;
  scored: ScoredRecipe[] | null;
  planRecipes: ScoredRecipe[] | null;
  planning: { done: number; total: number } | null;
  planErr: unknown;
  openDay: number | null;
  swapIdx: Record<number, number>;
  recipeFilter: string;
  selected: Set<string>;
  editing: Recipe | null | "new";
} = {
  q: "",
  mapped: null,
  storeId: null,
  mine: true,
  sort: "match",
  results: null,
  dealErr: null,
  loading: false,
  ctx: null,
  ctxKey: "",
  scored: null,
  planRecipes: null,
  planning: null,
  planErr: null,
  openDay: null,
  swapIdx: {},
  recipeFilter: "",
  selected: new Set(),
  editing: null,
};

// ---------- chrome ----------
const ICONS: Record<string, string> = {
  deals: '<path d="M3 12V4h8l10 10-8 8L3 12z"/><circle cx="7.5" cy="8.5" r="1.5"/>',
  plan: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  recipes: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3V4z"/><path d="M5 17a3 3 0 0 1 3-3h11"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/>',
  settings:
    '<circle cx="12" cy="12" r="3"/><path d="M19 12a7 7 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-2-1.2L14 3h-4l-.5 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6a7 7 0 0 0 0 2.4l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 2 1.2L10 21h4l.5-2.6a7 7 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2z"/>',
};
const TAB_KEYS = ["deals", "plan", "recipes", "list", "settings"] as const;
type Tab = (typeof TAB_KEYS)[number];
const route = (): Tab => {
  const h = location.hash.slice(1) as Tab;
  return TAB_KEYS.includes(h) ? h : "deals";
};

function renderChrome() {
  const left = d.list ? d.list.items.filter((i) => !d.checked[i.id]).length : 0;
  document.documentElement.lang = d.lang;
  $("tabs").innerHTML = TAB_KEYS.map(
    (k) =>
      `<a href="#${k}" ${route() === k ? 'aria-current="page"' : ""}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[k]}</svg>${esc(t().tabs[k])}${
        k === "list" && left ? `<span class="badge">${left}</span>` : ""
      }</a>`,
  ).join("");
  $("cty").innerHTML = SUPPORTED_COUNTRIES.map(
    (c) =>
      `<button data-cty="${c}" aria-pressed="${c === d.country}" title="${esc(countryName(c))}" aria-label="${esc(countryName(c))}">${c}</button>`,
  ).join("");
  $("cty").setAttribute("aria-label", t().country);
  const other: Lang = d.lang === "en" ? "fi" : "en";
  const lb = $("langbtn");
  lb.textContent = other === "fi" ? "Suomeksi" : "In English";
  lb.setAttribute("lang", other);
  lb.dataset.lang = other;
  $("sub").textContent = t().tagline(countryName());
}

function render() {
  renderChrome();
  const r = route();
  const busy =
    S.planning && r !== "plan"
      ? `<div class="card pad" style="margin-bottom:16px"><p id="ptext" style="margin:0 0 10px">${esc(t().checking)}</p><div class="bar" id="pbar"><i style="width:0%"></i></div></div>`
      : "";
  app.innerHTML =
    busy +
    (r === "plan"
      ? viewPlan()
      : r === "recipes"
        ? viewRecipes()
        : r === "list"
          ? viewList()
          : r === "settings"
            ? viewSettings()
            : viewDeals());
  document.title = `${t().tabs[r]} · ${t().appName}`;
}

// ---------- deals ----------
const QUICK: Record<CountryCode, string[]> = {
  FI: ["jauheliha", "broileri", "lohi", "maito", "juusto", "kahvi", "peruna", "kananmuna", "banaani", "leipä"],
  DK: ["hakket oksekød", "kylling", "laks", "mælk", "ost", "kaffe", "kartofler", "æg", "bananer", "rugbrød"],
  NO: ["kjøttdeig", "kylling", "laks", "melk", "ost", "kaffe", "poteter", "egg", "bananer", "brød"],
  SE: ["köttfärs", "kyckling", "lax", "mjölk", "ost", "kaffe", "potatis", "ägg", "bananer", "bröd"],
};

function savingPct(o: Offer) {
  return o.prePrice && o.price && o.prePrice > o.price ? Math.round((1 - o.price / o.prePrice) * 100) : 0;
}
function unitValue(o: Offer) {
  const m = o.pricePerUnit?.match(/^([\d.]+)/);
  return m ? Number.parseFloat(m[1]) : Number.POSITIVE_INFINITY;
}
function sortedResults(): Offer[] {
  const r = [...(S.results ?? [])];
  if (S.sort === "price") r.sort((a, b) => (a.price ?? 1e9) - (b.price ?? 1e9));
  if (S.sort === "unit") r.sort((a, b) => unitValue(a) - unitValue(b));
  if (S.sort === "save") r.sort((a, b) => savingPct(b) - savingPct(a));
  return r;
}

function offerCard(o: Offer) {
  const pct = savingPct(o);
  const w = warnFor(o.validUntil);
  const inList = d.list?.items.some((i) => i.id === `d:${o.id}`);
  const unit = o.pricePerUnit ? (d.country === "FI" ? o.pricePerUnit.replace("/pcs", "/kpl") : o.pricePerUnit) : "";
  return `<article class="offer card">
   <div class="ph">${o.imageUrl ? `<img loading="lazy" src="${esc(o.imageUrl)}" alt="">` : ""}${pct ? `<span class="pct">−${pct}%</span>` : ""}</div>
   <div class="ob">
    <h3>${esc(o.heading)}</h3>${enLine(glossHeading(o.heading))}
    <p class="mute small">${esc(o.store)}${o.validUntil ? ` · ${esc(t().until)} ${esc(shortDate(o.validUntil))}` : ""} ${w ? `<span class="warn">${esc(w)}</span>` : ""}</p>
    <div class="pr"><span class="tagp">${esc(fmt(o.price))}<small>${esc(sym())}</small></span>${o.prePrice && o.prePrice > (o.price ?? 0) ? `<span class="was">${esc(fmt(o.prePrice))}</span>` : ""}</div>
    ${unit ? `<p class="small mute">${esc(unit)}</p>` : ""}
   </div>
   <button class="btn sm add ${inList ? "" : "dark"}" data-add="${esc(o.id)}" ${inList ? "disabled" : ""}>${esc(inList ? t().onList : t().addList)}</button>
  </article>`;
}

function viewDeals() {
  const T = t();
  const chains = chainsFor(d.country);
  const mineIds = storeScope(d).dealerIds;
  const shownChains = d.stores[d.country]?.length ? chains.filter((c) => mineIds.includes(c.id)) : chains;
  const storeName = chains.find((c) => c.id === S.storeId)?.name;
  let body = "";
  if (S.loading) body = `<div class="grid">${'<div class="offer card sk"></div>'.repeat(6)}</div>`;
  else if (S.dealErr) body = errorText(S.dealErr);
  else if (S.results && S.results.length === 0)
    body = `<div class="msg">${esc(T.noOffers(S.q))}${S.mine && !S.storeId ? esc(T.noOffersMine) : ""}</div>`;
  else if (S.results) {
    const head = storeName ? T.offersAt(S.results.length, storeName) : S.q ? T.offersFor(S.results.length, S.q) : T.offersN(S.results.length);
    body = `<p class="mute small">${esc(head)}${S.mapped ? ` · ${esc(T.searchedAs(S.mapped.fi, S.mapped.en))}` : ""}</p><div class="grid">${sortedResults().map(offerCard).join("")}</div>`;
  } else
    body = `<div class="hero card"><img src="icon-512.png" alt="" width="160" height="160"><div><h3>${esc(T.heroTitle)}</h3><p class="mute">${esc(T.heroText(countryName()))}</p>${helpOn() && T.heroTextFi ? `<p class="mute">${esc(T.heroTextFi)}</p>` : ""}</div></div>`;
  const ph = helpOn() ? T.searchPhEn : T.searchPh(QUICK[d.country][0]);
  const chip = (q: string) =>
    `<button class="chip" data-q="${esc(q)}" aria-pressed="${S.q === q && !S.storeId}">${esc(helpOn() && FOOD[q] ? FOOD[q] : q)}${helpOn() && FOOD[q] ? ` <span class="fi" lang="fi">${esc(q)}</span>` : ""}</button>`;
  return `<div class="sec-h"><h2>${esc(T.dealsTitle)}</h2></div>
  <form id="sf" class="sbar" role="search"><input id="q" type="search" placeholder="${esc(ph)}" value="${esc(S.q)}" enterkeyhint="search" autocomplete="off" aria-label="${esc(T.search)}"><button class="btn pri">${esc(T.search)}</button></form>
  <div class="scroll" style="margin:12px 0 6px">${QUICK[d.country].map(chip).join("")}</div>
  <div class="scroll" style="margin-bottom:10px" aria-label="${esc(T.browseStore)}">${shownChains.map((c) => `<button class="chip" data-store="${esc(c.id)}" aria-pressed="${S.storeId === c.id}">${esc(c.name)}</button>`).join("")}</div>
  <div class="row" style="margin-bottom:16px;justify-content:space-between">
   <label class="tog"><input type="checkbox" id="mine" ${S.mine ? "checked" : ""}> ${esc(T.myStoresOnly)}</label>
   <select id="sort" style="width:auto;min-height:40px" aria-label="${esc(T.sort)}">${[
     ["match", T.sortMatch],
     ["price", T.sortPrice],
     ["unit", T.sortUnit(sym())],
     ["save", T.sortSave],
   ]
     .map(([v, l]) => `<option value="${v}" ${S.sort === v ? "selected" : ""}>${esc(l)}</option>`)
     .join("")}</select>
  </div>${body}`;
}

async function runSearch() {
  S.loading = true;
  S.dealErr = null;
  S.mapped = null;
  render();
  try {
    if (S.storeId) {
      const q = S.q.toLowerCase();
      S.results = (await getStoreOffers({ dealerId: S.storeId, limit: 100 })).filter(
        (o) => !q || o.heading.toLowerCase().includes(q) || (glossHeading(o.heading) ?? "").includes(q),
      );
    } else {
      const fi = helpOn() ? englishToFinnish(S.q) : null;
      if (fi) S.mapped = { fi, en: S.q };
      S.results = await searchDeals({
        query: fi ?? S.q,
        limit: 48,
        country: d.country,
        dealerIds: S.mine ? storeScope(d).dealerIds : undefined,
      });
    }
  } catch (e) {
    S.dealErr = e;
    S.results = null;
  }
  S.loading = false;
  if (route() === "deals") render();
}

function ensureList(): ShoppingList {
  if (!d.list)
    d.list = { title: t().myList, createdAt: new Date().toISOString(), people: d.people, estTotal: 0, items: [], skippedPantry: [] };
  return d.list;
}

function addOffer(id: string) {
  const o = S.results?.find((x) => x.id === id);
  if (!o) return;
  const list = ensureList();
  list.items.push({
    id: `d:${o.id}`,
    name: o.heading,
    detail: o.pricePerUnit ?? "",
    store: o.store,
    price: o.price,
    validUntil: o.validUntil,
    source: "deal",
  });
  list.estTotal = Math.round(list.items.reduce((s, i) => s + (i.price ?? 0), 0) * 100) / 100;
  persist();
  toast(t().added(o.heading));
  render();
}

// ---------- plan ----------
function ctxKeyNow(recipes: Recipe[]) {
  return JSON.stringify([d.country, d.people, d.pantry, storeScope(d).dealerIds, recipes.map((r) => r.name + r.ingredients.length)]);
}

async function getContext(recipes: Recipe[]): Promise<Context> {
  const key = ctxKeyNow(recipes);
  if (S.ctx && S.ctxKey === key) return S.ctx;
  S.planning = { done: 0, total: 1 };
  render();
  const ctx = await buildContext(d, recipes, (done, total) => {
    S.planning = { done, total };
    const b = document.getElementById("pbar");
    if (b) {
      (b.firstElementChild as HTMLElement).style.width = `${Math.round((done / total) * 100)}%`;
      const p = document.getElementById("ptext");
      if (p) p.textContent = t().checkingN(done, total);
    }
  });
  S.ctx = ctx;
  S.ctxKey = key;
  S.planning = null;
  return ctx;
}

function excludedRecipe(r: ScoredRecipe) {
  if (!d.exclude.length) return false;
  if (d.exclude.includes(r.proteinType)) return true;
  return findExcludedTag(r.ingredients, d.exclude, loc().ingredientTags) !== null;
}

async function runPlan() {
  const recipes = recipesFor(d);
  S.planErr = null;
  if (recipes.length < d.planOpts.days) {
    S.planErr = new Error(t().needRecipes(d.planOpts.days));
    render();
    return;
  }
  try {
    const ctx = await getContext(recipes);
    S.scored = scoreRecipes(recipes, ctx);
    const plan = planWeek(S.scored, d, ctx.locale);
    if (!plan) {
      S.planErr = new Error(t().noPlan);
      S.planRecipes = null;
    } else {
      S.planRecipes = plan.recipes;
      S.swapIdx = {};
      savePlan(plan.labels.map((l) => l.label));
    }
  } catch (e) {
    S.planErr = e;
    S.planning = null;
  }
  render();
}

function savePlan(dates: string[]) {
  if (!S.planRecipes) return;
  const seen = new Set<string>();
  let total = 0;
  let shared = 0;
  for (const ing of S.planRecipes.flatMap((r) => r.ingredients)) {
    if (!ing.bestDeal) continue;
    const k = ing.name.toLowerCase();
    if (seen.has(k)) shared += ing.bestDeal.price;
    else {
      seen.add(k);
      total += ing.bestDeal.price;
    }
  }
  d.plan = {
    createdAt: new Date().toISOString(),
    country: d.country,
    total,
    shared,
    days: S.planRecipes.map((r, i) => ({
      label: dates[i] ?? `${i + 1}`,
      date: dates[i],
      recipe: r.name,
      cost: r.estimatedCost,
      coverage: r.dealCoverage,
      protein: r.proteinType,
      cuisine: r.cuisineType,
      complexity: r.complexity,
    })),
  };
  persist();
}

function swapDay(i: number) {
  if (!S.scored || !S.planRecipes) return;
  const used = new Set(S.planRecipes.map((r) => r.name));
  const pool = S.scored
    .filter((r) => !used.has(r.name) && !excludedRecipe(r))
    .sort((a, b) => a.estimatedCost - b.estimatedCost);
  if (!pool.length) return toast(t().noSwap);
  const n = (S.swapIdx[i] ?? -1) + 1;
  S.swapIdx[i] = n % pool.length;
  S.planRecipes[i] = pool[S.swapIdx[i]];
  savePlan(d.plan?.days.map((x) => x.date ?? x.label) ?? []);
  render();
}

const protName = (p: string) => t().protein[p] ?? p;
const cuisName = (c: string) => t().cuisine[c] ?? c;
const effortName = (c: string) => t().complexity[c] ?? c;

function dayCard(day: SavedPlan["days"][number], i: number) {
  const T = t();
  const full = S.planRecipes?.[i];
  const open = S.openDay === i && full;
  return `<article class="day card">
   <div class="dl">${esc(shortDate(day.date ?? day.label))}</div>
   <div class="dm">
    <h3>${esc(day.recipe)}</h3>${enLine(recipeEn(day.recipe))}
    <p class="small mute">${esc(protName(day.protein))} · ${esc(cuisName(day.cuisine))} · ${esc(effortName(day.complexity))}</p>
    <div class="cov"><div class="bar"><i style="width:${day.coverage}%"></i></div><span class="small mute">${esc(T.onOffer(day.coverage))}</span></div>
   </div>
   <div class="dc"><span class="tagp">${esc(fmt(day.cost))}<small>${esc(sym())}</small></span>
    ${full ? `<div class="row" style="justify-content:flex-end"><button class="btn sm" data-swap="${i}">${esc(T.swap)}</button><button class="btn sm" data-open="${i}" aria-expanded="${!!open}">${esc(open ? T.hide : T.details)}</button></div>` : ""}
   </div>
   ${
     open
       ? `<ul class="ings">${full.ingredients
           .map(
             (g) =>
               `<li><span>${esc(g.name)} <span class="mute">${esc(g.quantity)}</span>${enLine(ingredientEn(g.name), "en in")}</span>${
                 g.bestDeal
                   ? `<span class="small">${esc(g.bestDeal.heading)} · ${esc(g.bestDeal.store)} · <b>${esc(price(g.bestDeal.price))}</b>${g.confidence === "low" ? ` <span class="warn">${esc(T.check)}</span>` : ""}</span>`
                   : `<span class="small mute">${esc(T.noOfferWeek)}</span>`
               }</li>`,
           )
           .join("")}</ul>`
       : ""
   }
  </article>`;
}

function viewPlan() {
  const T = t();
  const o = d.planOpts;
  const recipes = recipesFor(d);
  const plan = d.plan && d.plan.country === d.country ? d.plan : null;
  const num = (id: string, label: string, v: number) =>
    `<label class="f">${esc(label)}<div class="step"><button class="btn sm" data-step="${id}:-1" aria-label="${esc(T.fewer)}">−</button><output>${v}</output><button class="btn sm" data-step="${id}:1" aria-label="${esc(T.more)}">+</button></div></label>`;
  const busy = !!S.planning;
  let out = "";
  if (busy)
    out = `<div class="card pad"><p id="ptext" style="margin:0 0 10px">${esc(T.checking)}</p><div class="bar" id="pbar"><i style="width:${S.planning ? Math.round((S.planning.done / Math.max(1, S.planning.total)) * 100) : 0}%"></i></div></div>`;
  else if (S.planErr) out = errorText(S.planErr);
  if (!busy && plan) {
    out += `<section class="psum">
     <div><p class="mute small" style="margin:0">${esc(T.basket(plan.days.length, d.people))}</p><p class="big">${esc(price(plan.total))}</p>${plan.shared > 0 ? `<p class="small mute" style="margin:0">${esc(T.sharedSave(price(plan.shared)))}</p>` : ""}<p class="small mute" style="margin:4px 0 0">${esc(T.basketNote)}</p></div>
     <button class="btn pri" id="mklist" ${S.planRecipes ? "" : "disabled"}>${esc(T.makeList)}</button>
    </section>
    ${S.planRecipes ? "" : `<p class="small mute">${esc(T.savedPlan(shortDate(plan.createdAt)))}</p>`}
    <div class="days">${plan.days.map((x, i) => dayCard(x, i)).join("")}</div>`;
  }
  if (!busy && S.scored) {
    out += `<details class="card pad" style="margin-top:16px"><summary><b>${esc(T.ranked(S.scored.length))}</b></summary><ol class="rank">${S.scored
      .map(
        (r) =>
          `<li class="${excludedRecipe(r) ? "mute" : ""}"><span>${esc(r.name)}${enLine(recipeEn(r.name), "en in")}</span><span class="small mute">${esc(T.onOffer(r.dealCoverage))}</span><b>${esc(price(r.estimatedCost))}</b></li>`,
      )
      .join("")}</ol></details>`;
  }
  const diet = d.exclude.length ? T.avoiding(d.exclude.map((x) => T.diets[x] ?? x).join(", ")) : T.noDiet;
  return `<div class="sec-h"><h2>${esc(T.planTitle)}</h2><p>${esc(T.planIntro(recipes.length))}</p></div>
  <div class="card pad pctl">
   <div class="g4">
    ${num("days", T.dinners, o.days)}
    ${num("maxPerProtein", T.maxProtein, o.maxPerProtein)}
    ${num("maxPerCuisine", T.maxCuisine, o.maxPerCuisine)}
    ${num("maxSlowDays", T.slowDays, o.maxSlowDays)}
   </div>
   <div class="row" style="justify-content:space-between;margin-top:14px">
    <label class="tog"><input type="checkbox" id="slowwk" ${o.slowWeekends ? "checked" : ""}> ${esc(T.slowWeekends)}</label>
    <span class="small mute">${esc(diet)} · ${esc(T.people(d.people))} · <a href="#settings">${esc(T.change)}</a></span>
   </div>
   <button class="btn pri wide" id="doplan" ${busy ? "disabled" : ""} style="margin-top:14px">${esc(plan ? T.planAgain : T.planBtn)}</button>
  </div>${out}`;
}

async function listFromRecipes(title: string, recipes: Recipe[]) {
  try {
    const ctx = await getContext(recipesFor(d));
    const list = buildList(title, recipes, ctx, d, t());
    list.items.push(...(d.list?.items.filter((i) => i.source !== "plan") ?? []));
    d.list = list;
    d.checked = {};
    persist();
    location.hash = "#list";
    render();
  } catch (e) {
    S.planning = null;
    S.planErr = e;
    render();
    toast(t().listFail);
  }
}

// ---------- recipes ----------
function recipeForm(r: Recipe | null) {
  const T = t();
  const lines = r ? r.ingredients.map((g) => `${g.name}, ${g.quantity}, ${g.searchTerms.join(" / ")}, ${g.category}`).join("\n") : "";
  const opt = (vals: string[], cur: string, name: (v: string) => string) =>
    vals.map((v) => `<option value="${esc(v)}" ${v === cur ? "selected" : ""}>${esc(name(v))}</option>`).join("");
  return `<form id="rform" class="card pad rform">
   <h3>${esc(r ? T.editRecipe : T.newRecipeH)}</h3>
   <div class="g2">
    <label class="f">${esc(T.name)}<input type="text" name="name" required value="${esc(r?.name ?? "")}" ${r ? "readonly" : ""}></label>
    <label class="f">${esc(T.serves)}<input type="number" name="servings" min="1" max="20" value="${r?.servings ?? 4}"></label>
    <label class="f">${esc(T.effort)}<select name="complexity">${opt(["quick", "medium", "slow"], r?.complexity ?? "quick", effortName)}</select></label>
    <label class="f">${esc(T.mainProtein)}<select name="proteinType">${opt(Object.keys(DICTS.en.protein), r?.proteinType ?? "chicken", protName)}</select></label>
    <label class="f">${esc(T.cuisineL)}<select name="cuisineType">${opt(Object.keys(DICTS.en.cuisine), r?.cuisineType ?? (d.country === "FI" ? "finnish" : "italian"), cuisName)}</select></label>
   </div>
   <label class="f" style="margin-top:12px">${esc(T.ingLines)}
    <span class="small mute" style="font-weight:400">${esc(T.ingHelp)}</span>
    <textarea name="ings" rows="8" placeholder="Jauheliha, 400 g, jauheliha / naudan jauheliha, meat&#10;Sipuli, 1 kpl, sipuli, produce">${esc(lines)}</textarea></label>
   <div class="row" style="margin-top:12px"><button class="btn pri">${esc(T.saveRecipe)}</button><button type="button" class="btn" id="rcancel">${esc(T.cancel)}</button></div>
  </form>`;
}

function viewRecipes() {
  const T = t();
  const recipes = recipesFor(d);
  const f = S.recipeFilter.toLowerCase();
  const shown = recipes.filter(
    (r) =>
      !f ||
      r.name.toLowerCase().includes(f) ||
      (RECIPE_EN[r.name] ?? "").toLowerCase().includes(f) ||
      cuisName(r.cuisineType).toLowerCase().includes(f) ||
      protName(r.proteinType).toLowerCase().includes(f) ||
      r.ingredients.some((g) => g.name.toLowerCase().includes(f) || (ingredientEn(g.name) ?? "").includes(f)),
  );
  const editing = S.editing === "new" ? recipeForm(null) : S.editing ? recipeForm(S.editing) : "";
  const n = S.selected.size;
  const hasStarter = starterRecipes(d.country).length > 0;
  return `<div class="sec-h"><h2>${esc(T.recipesTitle)}</h2><p>${esc(T.recipesIntro(recipes.length, countryName()))}</p></div>
  ${editing}
  <div class="row" style="margin-bottom:12px"><input type="search" id="rf" placeholder="${esc(T.filterPh)}" value="${esc(S.recipeFilter)}" style="flex:1 1 220px"><button class="btn dark" id="rnew">${esc(T.newRecipe)}</button></div>
  ${recipes.length === 0 ? `<div class="msg">${esc(T.noRecipes(countryName()))}${hasStarter ? `, <button class="btn sm" id="rreset">${esc(T.restoreStarter)}</button>` : ""}.</div>` : ""}
  <div class="rgrid">${shown
    .map(
      (r) => `<article class="rc card ${S.selected.has(r.name) ? "on" : ""}">
     <label class="rsel"><input type="checkbox" data-sel="${esc(r.name)}" ${S.selected.has(r.name) ? "checked" : ""}><span><b>${esc(r.name)}</b>${enLine(recipeEn(r.name))}<span class="small mute">${esc(protName(r.proteinType))} · ${esc(cuisName(r.cuisineType))} · ${esc(effortName(r.complexity))} · ${esc(T.servesN(r.servings))}</span></span></label>
     <details><summary class="small">${esc(T.ingredientsN(r.ingredients.length))}</summary><ul class="small">${r.ingredients
       .map((g) => {
         const en = helpOn() ? ingredientEn(g.name) : null;
         return `<li>${esc(g.name)} <span class="mute">${esc(g.quantity)}</span>${en ? ` <span class="en in">≈ ${esc(en)}</span>` : ""}</li>`;
       })
       .join("")}</ul>
      <div class="row"><button class="btn sm" data-edit="${esc(r.name)}">${esc(T.edit)}</button><button class="btn sm" data-del="${esc(r.name)}">${esc(T.del)}</button></div></details>
    </article>`,
    )
    .join("")}</div>
  ${shown.length === 0 && recipes.length ? `<div class="msg">${esc(T.noMatch)}</div>` : ""}
  <div class="sticky ${n ? "" : "hide"}"><span><b>${n}</b> ${esc(T.selected)}</span><button class="btn sm" id="rclear">${esc(T.clear)}</button><button class="btn pri" id="rlist">${esc(T.shoppingList)}</button></div>
  ${recipes.length && hasStarter ? `<p class="small mute" style="margin-top:20px"><button class="btn sm" id="rreset">${esc(T.restoreBtn)}</button> ${esc(T.restoreHelp)}</p>` : ""}`;
}

function saveRecipeForm(form: HTMLFormElement) {
  const T = t();
  const fd = new FormData(form);
  const name = String(fd.get("name") ?? "").trim();
  if (!name) return toast(T.nameIt);
  const ingredients = String(fd.get("ings") ?? "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const [n, q, terms, cat] = l.split(",").map((s) => s.trim());
      const searchTerms = (terms || n || "")
        .split("/")
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean);
      return { name: n || "?", quantity: q || "", searchTerms, category: cat || "other" };
    });
  if (!ingredients.length) return toast(T.addIng);
  const recipe: Recipe = {
    name,
    servings: Math.max(1, Number(fd.get("servings")) || 4),
    complexity: (String(fd.get("complexity")) as Recipe["complexity"]) || "quick",
    proteinType: String(fd.get("proteinType") || "vegetarian"),
    cuisineType: String(fd.get("cuisineType") || "other").toLowerCase(),
    ingredients,
  };
  const list = recipesFor(d);
  const i = list.findIndex((r) => r.name.toLowerCase() === name.toLowerCase());
  if (i >= 0 && S.editing === "new") return toast(T.nameTaken);
  if (i >= 0) list[i] = recipe;
  else list.push(recipe);
  S.editing = null;
  persist();
  toast(T.saved(name));
  render();
}

// ---------- list ----------
function groupList(l: ShoppingList) {
  const T = t();
  const g = new Map<string, ListItem[]>();
  for (const i of l.items) {
    const k = i.source === "own" ? "\u0001own" : i.store;
    g.set(k, [...(g.get(k) ?? []), i]);
  }
  const rank = (k: string) => (k === "" ? 2 : k === "\u0001own" ? 3 : 1);
  return [...g]
    .sort(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b))
    .map(([k, items]) => ({ key: k, title: k === "" ? T.noOfferGroup : k === "\u0001own" ? T.ownGroup : k, items }));
}

function listText(l: ShoppingList) {
  const T = t();
  const out = [l.title, ""];
  for (const g of groupList(l)) {
    out.push(`${g.key === "" ? T.regularPrice : g.title}:`);
    for (const i of g.items) {
      const en = itemEn(i);
      out.push(`${d.checked[i.id] ? "[x]" : "[ ]"} ${i.name}${en ? ` (${en})` : ""}${i.price != null ? ` – ${price(i.price)}` : ""}`);
    }
    out.push("");
  }
  out.push(`${T.estTotal}: ${price(l.estTotal)}`);
  return out.join("\n");
}

function viewList() {
  const T = t();
  const l = d.list;
  const addOwn = `<form id="own" class="row" style="margin:0 0 16px"><input type="text" id="ownt" placeholder="${esc(T.ownPh)}" aria-label="${esc(T.ownPh)}" style="flex:1 1 200px"><button class="btn dark">${esc(T.add)}</button></form>`;
  if (!l || !l.items.length)
    return `<div class="sec-h"><h2>${esc(T.listTitle)}</h2></div>${addOwn}<div class="msg">${esc(T.emptyList)}<div class="row" style="margin-top:12px"><a class="btn pri" href="#plan">${esc(T.planDinners)}</a><a class="btn" href="#deals">${esc(T.browseDeals)}</a></div></div>`;
  const left = l.items.filter((i) => !d.checked[i.id]);
  const remaining = left.reduce((s, i) => s + (i.price ?? 0), 0);
  const expiring = left.filter((i) => warnFor(i.validUntil));
  return `<div class="sec-h"><h2>${esc(T.listTitle)}</h2><p>${esc(T.listMeta(l.title, l.people, shortDate(l.createdAt)))}</p></div>
  <section class="psum"><div><p class="mute small" style="margin:0">${esc(T.leftToBuy(left.length, l.items.length))}</p><p class="big">${esc(price(remaining))}</p><p class="small mute" style="margin:0">${esc(T.offerOnly)}</p></div>
   <div class="row"><button class="btn" id="copy">${esc(T.copyList)}</button><button class="btn" id="uncheck">${esc(T.untick)}</button><button class="btn" id="clearl">${esc(T.clearList)}</button></div></section>
  ${addOwn}
  ${expiring.length ? `<div class="msg" style="margin-bottom:14px"><b>${esc(T.buyFirst)}</b> ${expiring.map((i) => `${esc(i.name)} ${esc(T.at)} ${esc(i.store)} (${esc(warnFor(i.validUntil))})`).join("; ")}</div>` : ""}
  <div class="lgrid">${groupList(l)
    .map(
      (g) => `<section class="card lg"><h3>${esc(g.title)} <span class="mute small">${esc(T.itemsN(g.items.length))}${g.key && g.key !== "\u0001own" ? ` · ${esc(price(g.items.reduce((s, i) => s + (i.price ?? 0), 0)))}` : ""}</span></h3>
     <ul>${g.items
       .map((i) => {
         const w = warnFor(i.validUntil);
         return `<li class="${d.checked[i.id] ? "done" : ""}"><label><input type="checkbox" data-chk="${esc(i.id)}" ${d.checked[i.id] ? "checked" : ""}><span class="ln"><span class="nm">${esc(i.name)}</span>${enLine(itemEn(i))}${i.detail ? `<span class="small mute">${esc(i.detail)}</span>` : ""}${w ? `<span class="warn">${esc(w)}</span>` : ""}${i.alts ? `<span class="small alt">${esc(i.alts)}</span>` : ""}</span></label>${i.price != null ? `<b class="lp">${esc(fmt(i.price))}</b>` : ""}<button class="x" data-rm="${esc(i.id)}" aria-label="${esc(`${T.remove} ${i.name}`)}">×</button></li>`;
       })
       .join("")}</ul></section>`,
    )
    .join("")}</div>
  ${l.skippedPantry.length ? `<p class="small mute">${esc(T.skipped(l.skippedPantry.join(", ")))}</p>` : ""}`;
}

// ---------- settings ----------
const DIETS = ["pork", "beef", "lamb", "fish", "shellfish", "dairy", "gluten", "egg", "nuts", "beans"];

function viewSettings() {
  const T = t();
  const chains = chainsFor(d.country);
  const picked = d.stores[d.country] ?? [];
  return `<div class="sec-h"><h2>${esc(T.settingsTitle)}</h2><p>${esc(T.settingsIntro)}</p></div>
  <div class="sgrid">
   <section class="card pad"><h3>${esc(T.lang)} · Language · Kieli</h3>
    <div class="seg" role="group" aria-label="${esc(T.lang)}" style="margin-top:12px"><button data-setlang="en" aria-pressed="${d.lang === "en"}" lang="en">English</button><button data-setlang="fi" aria-pressed="${d.lang === "fi"}" lang="fi">Suomi</button></div>
    <label class="tog" style="margin-top:12px"><input type="checkbox" id="help" ${d.help ? "checked" : ""}> ${esc(T.translate)}</label>
    <p class="small mute" style="margin:0">${esc(T.translateHelp)}</p>
   </section>
   <section class="card pad"><h3>${esc(T.household)}</h3>
    <label class="f" style="margin-top:12px">${esc(T.country)}<select id="scty">${SUPPORTED_COUNTRIES.map((c) => `<option value="${c}" ${c === d.country ? "selected" : ""}>${esc(countryName(c))}</option>`).join("")}</select></label>
    <label class="f" style="margin-top:12px">${esc(T.peopleEating)}<div class="step"><button class="btn sm" data-ppl="-1" aria-label="${esc(T.fewer)}">−</button><output>${d.people}</output><button class="btn sm" data-ppl="1" aria-label="${esc(T.more)}">+</button></div></label>
    <p class="f" style="margin:16px 0 8px">${esc(T.leaveOut)}</p>
    <div class="row">${DIETS.map((x) => `<button class="chip" data-diet="${x}" aria-pressed="${d.exclude.includes(x)}">${esc(T.diets[x] ?? x)}</button>`).join("")}</div>
   </section>
   <section class="card pad"><h3>${esc(T.myStores)}</h3><p class="small mute">${esc(picked.length ? T.storesChosen(picked.length) : T.storesNone)} ${esc(T.storesHelp)}</p>
    <div class="stores">${chains.map((c) => `<label class="tog"><input type="checkbox" data-st="${esc(c.id)}" ${picked.includes(c.id) ? "checked" : ""}> ${esc(c.name)}</label>`).join("")}</div>
   </section>
   <section class="card pad"><h3>${esc(T.pantry)}</h3><p class="small mute">${esc(T.pantryHelp)}</p>
    <textarea id="pantry" rows="6" aria-label="${esc(T.pantry)}">${esc(d.pantry.join("\n"))}</textarea>
   </section>
   <section class="card pad"><h3>${esc(T.yourData)}</h3><p class="small mute">${esc(T.dataHelp)}</p>
    <div class="row"><button class="btn" id="exp">${esc(T.backup)}</button><label class="btn">${esc(T.restore)}<input type="file" id="imp" accept="application/json" class="hide"></label><button class="btn" id="wipe">${esc(T.reset)}</button></div>
   </section>
   <section class="card pad"><h3>${esc(T.dealService)}</h3><p class="small mute">${esc(T.dealHelp)}</p>
    <input type="url" id="api" placeholder="https://api.etilbudsavis.dk" value="${esc(d.apiBase)}" aria-label="${esc(T.dealService)}">
    <div class="row" style="margin-top:10px"><button class="btn" id="apisave">${esc(T.save)}</button><button class="btn" id="apitest">${esc(T.test)}</button><span id="apires" class="small"></span></div>
    <p class="small mute" style="margin:8px 0 0">${esc(activeApiBase())}</p>
   </section>
   <section class="card pad"><h3>${esc(T.about)}</h3><p class="small mute">${esc(T.aboutText)} <a href="https://github.com/olgasafonova/tilbudstrolden-mcp">github.com/olgasafonova/tilbudstrolden-mcp</a></p></section>
  </div>`;
}

function setCountry(c: CountryCode) {
  if (c === d.country) return;
  d.country = c;
  S.results = null;
  S.q = "";
  S.mapped = null;
  S.storeId = null;
  S.ctx = null;
  S.scored = null;
  S.planRecipes = null;
  S.selected.clear();
  persist();
  render();
}

function setLang(l: Lang) {
  if (l === d.lang) return;
  d.lang = l;
  persist();
  render();
}

// ---------- events ----------
document.addEventListener("click", (ev) => {
  const T = t();
  const b = (ev.target as HTMLElement).closest("button") as HTMLButtonElement | null;
  if (!b) return;
  const ds = b.dataset;
  if (ds.cty) return setCountry(ds.cty as CountryCode);
  if (ds.lang) return setLang(ds.lang as Lang);
  if (ds.setlang) return setLang(ds.setlang as Lang);
  if (ds.q) {
    S.q = ds.q;
    S.storeId = null;
    return void runSearch();
  }
  if (ds.store) {
    S.storeId = S.storeId === ds.store ? null : ds.store;
    if (!S.storeId) {
      S.results = null;
      return render();
    }
    S.q = "";
    return void runSearch();
  }
  if (ds.add) return addOffer(ds.add);
  if (ds.step) {
    const [k, dv] = ds.step.split(":");
    const key = k as keyof AppData["planOpts"];
    const lim: Record<string, [number, number]> = { days: [2, 7], maxPerProtein: [1, 7], maxPerCuisine: [1, 7], maxSlowDays: [0, 7] };
    const [lo, hi] = lim[k];
    (d.planOpts[key] as number) = Math.min(hi, Math.max(lo, (d.planOpts[key] as number) + Number(dv)));
    persist();
    return render();
  }
  if (ds.swap) return swapDay(Number(ds.swap));
  if (ds.open) {
    S.openDay = S.openDay === Number(ds.open) ? null : Number(ds.open);
    return render();
  }
  if (ds.edit) {
    S.editing = recipesFor(d).find((r) => r.name === ds.edit) ?? null;
    render();
    return window.scrollTo({ top: 0, behavior: "smooth" });
  }
  if (ds.del) {
    if (ds.armed !== "1") {
      ds.armed = "1";
      b.textContent = T.delConfirm;
      return;
    }
    d.recipes[d.country] = recipesFor(d).filter((r) => r.name !== ds.del);
    S.selected.delete(ds.del);
    persist();
    toast(T.deleted(ds.del));
    return render();
  }
  if (ds.rm && d.list) {
    d.list.items = d.list.items.filter((i) => i.id !== ds.rm);
    delete d.checked[ds.rm];
    persist();
    return render();
  }
  if (ds.ppl) {
    d.people = Math.min(12, Math.max(1, d.people + Number(ds.ppl)));
    S.ctx = null;
    persist();
    return render();
  }
  if (ds.diet) {
    d.exclude = d.exclude.includes(ds.diet) ? d.exclude.filter((x) => x !== ds.diet) : [...d.exclude, ds.diet];
    persist();
    return render();
  }
  switch (b.id) {
    case "doplan":
      return void runPlan();
    case "mklist":
      if (S.planRecipes) {
        const all = recipesFor(d);
        const chosen = S.planRecipes.map((r) => all.find((x) => x.name === r.name)).filter((x): x is Recipe => !!x);
        return void listFromRecipes(T.dinnersList(chosen.map((r) => r.name).join(", ")), chosen);
      }
      return;
    case "rnew":
      S.editing = "new";
      return render();
    case "rcancel":
      S.editing = null;
      return render();
    case "rclear":
      S.selected.clear();
      return render();
    case "rlist": {
      const chosen = recipesFor(d).filter((r) => S.selected.has(r.name));
      S.selected.clear();
      return void listFromRecipes(T.recipesList(chosen.map((r) => r.name).join(", ")), chosen);
    }
    case "rreset": {
      const mine = recipesFor(d);
      const names = new Set(mine.map((r) => r.name));
      d.recipes[d.country] = [...mine, ...starterRecipes(d.country).filter((r) => !names.has(r.name))];
      persist();
      toast(T.restored);
      return render();
    }
    case "copy":
      if (d.list)
        navigator.clipboard
          ?.writeText(listText(d.list))
          .then(() => toast(T.copied))
          .catch(() => toast(T.noCopy));
      return;
    case "uncheck":
      d.checked = {};
      persist();
      return render();
    case "clearl":
      if (ds.armed !== "1") {
        ds.armed = "1";
        b.textContent = T.clearConfirm;
        return;
      }
      d.list = null;
      d.checked = {};
      persist();
      return render();
    case "exp": {
      const blob = new Blob([JSON.stringify(d, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `bargain-troll-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      return;
    }
    case "wipe":
      if (ds.armed !== "1") {
        ds.armed = "1";
        b.textContent = T.resetConfirm;
        return;
      }
      try {
        localStorage.clear();
      } catch {}
      location.reload();
      return;
    case "apisave":
      d.apiBase = (document.getElementById("api") as HTMLInputElement).value.trim();
      setApiBase(d.apiBase);
      S.ctx = null;
      persist();
      toast(T.savedOk);
      return;
    case "apitest": {
      const out = $("apires");
      out.textContent = T.testing;
      d.apiBase = (document.getElementById("api") as HTMLInputElement).value.trim();
      setApiBase(d.apiBase);
      clearHttpCache();
      searchDeals({ query: QUICK[d.country][3], limit: 3, country: d.country })
        .then((r) => {
          out.textContent = T.working(r.length);
          out.style.color = "var(--ok)";
        })
        .catch((e) => {
          out.textContent = T.failed(e instanceof Error ? e.message : String(e));
          out.style.color = "var(--lingon-ink)";
        });
      return;
    }
  }
});

document.addEventListener("change", (ev) => {
  const T = t();
  const el = ev.target as HTMLInputElement;
  const ds = el.dataset;
  if (ds.chk) {
    d.checked[ds.chk] = el.checked;
    persist();
    return render();
  }
  if (ds.sel) {
    if (el.checked) S.selected.add(ds.sel);
    else S.selected.delete(ds.sel);
    return render();
  }
  if (ds.st) {
    const cur = new Set(d.stores[d.country] ?? []);
    if (el.checked) cur.add(ds.st);
    else cur.delete(ds.st);
    d.stores[d.country] = [...cur];
    S.ctx = null;
    persist();
    return render();
  }
  switch (el.id) {
    case "mine":
      S.mine = el.checked;
      if (S.q && !S.storeId) void runSearch();
      return;
    case "sort":
      S.sort = el.value;
      return render();
    case "slowwk":
      d.planOpts.slowWeekends = el.checked;
      persist();
      return;
    case "help":
      d.help = el.checked;
      persist();
      return render();
    case "scty":
      return setCountry(el.value as CountryCode);
    case "pantry":
      d.pantry = (el as unknown as HTMLTextAreaElement).value
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean);
      S.ctx = null;
      persist();
      toast(T.pantrySaved);
      return;
    case "imp": {
      const file = el.files?.[0];
      if (!file) return;
      file
        .text()
        .then((txt) => {
          const x = JSON.parse(txt) as Partial<AppData>;
          if (x.v !== 1 || !x.country || !x.recipes) throw new Error(T.notBackup);
          Object.assign(d, x);
          setApiBase(d.apiBase);
          persist();
          toast(t().restoredBackup);
          render();
        })
        .catch((e) => toast(T.restoreFail(e instanceof Error ? e.message : String(e))));
      return;
    }
  }
});

document.addEventListener("input", (ev) => {
  const el = ev.target as HTMLInputElement;
  if (el.id === "rf") {
    S.recipeFilter = el.value;
    const pos = el.selectionStart;
    render();
    const n = document.getElementById("rf") as HTMLInputElement;
    n.focus();
    n.setSelectionRange(pos, pos);
  }
});

document.addEventListener("submit", (ev) => {
  ev.preventDefault();
  const f = ev.target as HTMLFormElement;
  if (f.id === "sf") {
    const q = document.getElementById("q") as HTMLInputElement;
    S.q = q.value.trim();
    if (!S.q && !S.storeId) return;
    q.blur();
    return void runSearch();
  }
  if (f.id === "rform") return saveRecipeForm(f);
  if (f.id === "own") {
    const inp = document.getElementById("ownt") as HTMLInputElement;
    const v = inp.value.trim();
    if (!v) return;
    ensureList().items.push({ id: `o:${uid()}`, name: v, detail: "", store: "", price: null, validUntil: null, source: "own" });
    persist();
    render();
    (document.getElementById("ownt") as HTMLInputElement)?.focus();
  }
});

window.addEventListener("hashchange", () => {
  render();
  window.scrollTo(0, 0);
});

render();

if ("serviceWorker" in navigator && location.protocol === "https:") {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}
