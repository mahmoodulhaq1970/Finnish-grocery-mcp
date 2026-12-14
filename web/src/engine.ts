// Deal lookups, recipe scoring, week planning and shopping lists for the web
// app. The matching and pricing rules are the server's own (src/scoring.ts,
// src/quantity.ts, src/week-planner.ts); this file only does what the MCP tool
// handlers do around them, returning data instead of text.

import { type Offer, searchDeals } from "../../src/api.js";
import { getLocale, type Locale } from "../../src/locales.js";
import {
  aggregateQuantities,
  computeIngredientCost,
  computeShoppingCost,
  computeShoppingCostFromTotal,
  formatQuantity,
  roundShare,
  scaledQuantity,
} from "../../src/quantity.js";
import {
  calculateBasketCost,
  expandSearchTerms,
  findBestDeal,
  type ScoredIngredient,
  type ScoredRecipe,
} from "../../src/scoring.js";
import type { Ingredient } from "../../src/store.js";
import { findOptimalWeek } from "../../src/week-planner.js";
import type { Dict } from "./i18n.js";
import { type AppData, type ListItem, type Recipe, recipesFor, type ShoppingList, storeScope } from "./data.js";

export type Progress = (done: number, total: number) => void;

export interface Context {
  locale: Locale;
  dealMap: Map<string, Offer[]>;
  preferred: Set<string>;
  people: number;
  pantry: Set<string>;
}

/** Search many terms, at most 4 at a time. One failed term does not sink the batch. */
async function searchMany(
  terms: string[],
  d: AppData,
  dealerIds: string[],
  onProgress?: Progress,
): Promise<Map<string, Offer[]>> {
  const out = new Map<string, Offer[]>();
  let done = 0;
  let failures = 0;
  let lastErr: unknown = null;
  let next = 0;
  const worker = async () => {
    while (next < terms.length) {
      const term = terms[next++];
      try {
        out.set(term, await searchDeals({ query: term, limit: 8, country: d.country, dealerIds }));
      } catch (e) {
        failures++;
        lastErr = e;
        out.set(term, []);
      }
      onProgress?.(++done, terms.length);
    }
  };
  await Promise.all(Array.from({ length: Math.min(4, terms.length) }, worker));
  if (terms.length && failures === terms.length) {
    throw lastErr instanceof Error ? lastErr : new Error("Could not reach the deal service");
  }
  return out;
}

export async function buildContext(d: AppData, recipes: Recipe[], onProgress?: Progress): Promise<Context> {
  const locale = getLocale(d.country);
  const pantry = new Set(d.pantry.map((p) => p.toLowerCase()));
  const scope = storeScope(d);
  const terms = new Set<string>();
  for (const r of recipes)
    for (const ing of r.ingredients) {
      if (pantry.has(ing.name.toLowerCase())) continue;
      for (const t of expandSearchTerms(ing.searchTerms, locale.synonymMap)) terms.add(t);
    }
  const dealMap = await searchMany([...terms], d, scope.dealerIds, onProgress);
  // Offers carry the chain's own spelling; trust any offer from a chosen dealer.
  const preferred = new Set(scope.names);
  for (const offers of dealMap.values())
    for (const o of offers) if (scope.dealerIds.includes(o.storeId)) preferred.add(o.store.toLowerCase());
  return { locale, dealMap, preferred, people: d.people, pantry };
}

function scoreIngredient(ing: Ingredient, servings: number, ctx: Context): ScoredIngredient {
  const r = findBestDeal(ing, ctx.dealMap, ctx.preferred, ctx.locale);
  const cost = r.best
    ? computeIngredientCost(r.best, { quantity: ing.quantity, recipeServings: servings, householdSize: ctx.people })
    : 0;
  return {
    name: ing.name,
    quantity: ing.quantity,
    category: ing.category,
    bestDeal: r.best ? { heading: r.best.heading, price: cost, store: r.best.store } : null,
    estimatedCost: cost,
    confidence: r.confidence,
  };
}

export function scoreRecipes(recipes: Recipe[], ctx: Context): ScoredRecipe[] {
  const scored = recipes.map((recipe) => {
    let total = 0;
    let withDeals = 0;
    let counted = 0;
    const ingredients: ScoredIngredient[] = [];
    for (const ing of recipe.ingredients) {
      if (ctx.pantry.has(ing.name.toLowerCase())) continue;
      counted++;
      const s = scoreIngredient(ing, recipe.servings, ctx);
      ingredients.push(s);
      if (s.bestDeal) {
        total += s.estimatedCost;
        withDeals++;
      }
    }
    return {
      name: recipe.name,
      servings: recipe.servings,
      complexity: recipe.complexity,
      proteinType: recipe.proteinType,
      cuisineType: recipe.cuisineType,
      estimatedCost: Math.round(total * 100) / 100,
      dealCoverage: counted ? Math.round((withDeals / counted) * 100) : 100,
      ingredients,
    };
  });
  return scored.sort((a, b) => b.dealCoverage - a.dealCoverage || a.estimatedCost - b.estimatedCost);
}

/** The plan's dates, starting today, as local YYYY-MM-DD strings. */
export function dayLabels(days: number, from = new Date()): { label: string; weekend: boolean }[] {
  return Array.from({ length: days }, (_, i) => {
    const dt = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i);
    const wd = dt.getDay();
    const iso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
    return { label: iso, weekend: wd === 0 || wd === 6 };
  });
}

export function planWeek(scored: ScoredRecipe[], d: AppData, locale: Locale) {
  const o = d.planOpts;
  const labels = dayLabels(o.days);
  const slowDays = labels.flatMap((l, i) => (l.weekend ? [i + 1] : []));
  const plan = findOptimalWeek(scored, o.days, {
    maxPerProtein: o.maxPerProtein,
    maxPerCuisine: o.maxPerCuisine,
    maxSlowDays: o.maxSlowDays,
    excludeProteins: d.exclude.length ? d.exclude : undefined,
    slowOnlyOnDays: o.slowWeekends ? slowDays : undefined,
    ingredientTags: locale.ingredientTags,
  });
  if (!plan) return null;
  const basket = calculateBasketCost(plan.recipes);
  return { recipes: plan.recipes, labels, basket };
}

// --- Shopping list (mirrors src/tools/shopping-list.ts) ---

interface Agg {
  name: string;
  searchTerms: string[];
  category: string;
  contributions: { quantity: string; recipeServings: number; recipeName: string }[];
  fromRecipes: string[];
}

function collect(recipes: Recipe[], pantry: Set<string>): Map<string, Agg> {
  const all = new Map<string, Agg>();
  for (const r of recipes)
    for (const ing of r.ingredients) {
      const key = ing.name.toLowerCase();
      if (pantry.has(key)) continue;
      const c = { quantity: ing.quantity, recipeServings: r.servings, recipeName: r.name };
      const ex = all.get(key);
      if (ex) {
        ex.contributions.push(c);
        if (!ex.fromRecipes.includes(r.name)) ex.fromRecipes.push(r.name);
        for (const t of ing.searchTerms) if (!ex.searchTerms.includes(t)) ex.searchTerms.push(t);
      } else {
        all.set(key, {
          name: ing.name,
          searchTerms: [...ing.searchTerms],
          category: ing.category,
          contributions: [c],
          fromRecipes: [r.name],
        });
      }
    }
  return all;
}

/** Ingredients that land on the same offer are bought once, with their needs summed. */
function mergeShared(all: Map<string, Agg>, ctx: Context): Agg[] {
  const byOffer = new Map<string, Agg>();
  const out: Agg[] = [];
  for (const ing of all.values()) {
    const id = findBestDeal(ing, ctx.dealMap, ctx.preferred, ctx.locale).best?.id;
    const owner = id ? byOffer.get(id) : undefined;
    if (owner) {
      owner.name = `${owner.name} + ${ing.name}`;
      owner.contributions.push(...ing.contributions);
      for (const r of ing.fromRecipes) if (!owner.fromRecipes.includes(r)) owner.fromRecipes.push(r);
      for (const t of ing.searchTerms) if (!owner.searchTerms.includes(t)) owner.searchTerms.push(t);
      continue;
    }
    const copy = { ...ing, contributions: [...ing.contributions], fromRecipes: [...ing.fromRecipes], searchTerms: [...ing.searchTerms] };
    out.push(copy);
    if (id) byOffer.set(id, copy);
  }
  return out;
}

const piece = (s: string, country: string) => (country === "FI" ? s.replace(/\bstk\b/g, "kpl") : s);

function displayQty(ing: Agg, people: number, country: string) {
  const aggregated = aggregateQuantities(ing.contributions, people);
  let text: string;
  if (ing.contributions.length > 1 && aggregated) {
    const parts = ing.contributions.map((c) => {
      const s = scaledQuantity({ ...c, householdSize: people });
      return s ? formatQuantity({ amount: roundShare(s), unit: s.unit }) : c.quantity;
    });
    text = `${parts.join(" + ")} = ${formatQuantity({ amount: aggregated.totalAmount, unit: aggregated.unit })}`;
  } else if (aggregated) {
    text = formatQuantity({ amount: aggregated.totalAmount, unit: aggregated.unit });
  } else {
    text = ing.contributions.map((c) => c.quantity).join(" + ");
  }
  return { text: piece(text, country), aggregated };
}

export function daysLeft(validUntil: string | null | undefined): number {
  if (!validUntil) return 999;
  return Math.ceil((new Date(validUntil).getTime() - Date.now()) / 86400000);
}

const money = (n: number) => Math.round(n * 100) / 100;

export function buildList(title: string, recipes: Recipe[], ctx: Context, d: AppData, t: Dict): ShoppingList {
  const sym = ctx.locale.currencySymbol;
  const all = collect(recipes, ctx.pantry);
  const items: ListItem[] = [];
  let total = 0;
  for (const ing of mergeShared(all, ctx)) {
    const r = findBestDeal(ing, ctx.dealMap, ctx.preferred, ctx.locale);
    const { text, aggregated } = displayQty(ing, ctx.people, d.country);
    const id = `p:${ing.name.toLowerCase()}`;
    if (!r.best) {
      items.push({ id, name: ing.name, detail: `${text} · ${ing.fromRecipes.join(", ")}`, store: "", price: null, validUntil: null, source: "plan" });
      continue;
    }
    const best = r.best;
    let shop = aggregated
      ? computeShoppingCostFromTotal(best, { amount: aggregated.totalAmount, unit: aggregated.unit })
      : null;
    if (!shop) shop = computeShoppingCost(best, { ...ing.contributions[0], householdSize: ctx.people });
    const cost = shop ? shop.totalCost : (best.price ?? 0);
    total += cost;
    const packs = shop && shop.packsNeeded > 1 ? `${shop.packsNeeded} × ${shop.pricePerPack} ${sym}` : null;
    const left = shop && shop.leftover > 0 ? `${piece(formatQuantity({ amount: shop.leftover, unit: shop.unitNeeded }), d.country)} ${t.leftOver}` : null;
    const days = daysLeft(best.validUntil);
    items.push({
      id,
      name: ing.name,
      detail: [`${t.need} ${text}`, best.heading, packs, left].filter(Boolean).join(" · "),
      store: best.store,
      price: money(cost),
      validUntil: best.validUntil,
      warn: days <= 0 ? t.mayHaveEnded : days <= 2 ? (days <= 1 ? t.endsToday : t.endsTomorrow) : undefined,
      alts:
        r.confidence === "low" && r.candidates.length > 1
          ? `${t.unsure} ${r.candidates
              .slice(1)
              .map((c) => `${c.offer.heading} ${c.offer.price ?? ""} ${sym} @ ${c.offer.store}`)
              .join("; ")}`
          : undefined,
      source: "plan",
    });
  }
  const skipped = d.pantry.filter((p) =>
    recipes.some((r) => r.ingredients.some((i) => i.name.toLowerCase() === p.toLowerCase())),
  );
  return { title, createdAt: new Date().toISOString(), people: ctx.people, estTotal: money(total), items, skippedPantry: skipped };
}

export { recipesFor };
