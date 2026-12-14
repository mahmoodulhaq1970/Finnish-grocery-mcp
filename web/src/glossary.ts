// Finnish → English food words, for people who shop in Finland but don't read
// Finnish. Used three ways: English names beside recipes and ingredients, a
// rough "≈" gloss under flyer headings, and English searches mapped to the
// Finnish word the flyers use.

/** Whole words and compound heads. Longer keys win when glossing compounds. */
export const FOOD: Record<string, string> = {
  // meat and poultry
  jauheliha: "minced meat",
  naudanjauheliha: "minced beef",
  "sika-nauta": "pork-beef mix",
  sekajauheliha: "mixed minced meat",
  nauta: "beef",
  naudanliha: "beef",
  naudan: "beef",
  härkä: "beef",
  paisti: "roast",
  paistipala: "roasting joint",
  lapa: "shoulder",
  sika: "pork",
  porsas: "pork",
  porsaan: "pork",
  possu: "pork",
  kassler: "smoked pork loin",
  kylki: "belly",
  ulkofilee: "sirloin",
  sisäfilee: "tenderloin",
  leike: "cutlet",
  pihvi: "steak",
  kinkku: "ham",
  pekoni: "bacon",
  makkara: "sausage",
  nakki: "frankfurter",
  nakit: "frankfurters",
  lenkkimakkara: "ring sausage",
  grillimakkara: "grill sausage",
  leikkele: "cold cuts",
  broileri: "chicken",
  broilerin: "chicken",
  kana: "chicken",
  kanan: "chicken",
  kananpoika: "chicken",
  kananpojan: "chicken",
  maksalaatikko: "liver casserole",
  kaurajuoma: "oat drink",
  kasvijuoma: "plant-based drink",
  wc: "toilet",
  "wc-paperi": "toilet paper",
  filee: "fillet",
  fileesuikale: "fillet strips",
  suikale: "strips",
  suikaleet: "strips",
  rinta: "breast",
  rintafilee: "breast fillet",
  koipi: "leg",
  koivet: "legs",
  reisi: "thigh",
  siivet: "wings",
  kokonainen: "whole",
  lammas: "lamb",
  karitsa: "lamb",
  riista: "game",
  poro: "reindeer",
  maksa: "liver",
  // fish
  kala: "fish",
  lohi: "salmon",
  lohifilee: "salmon fillet",
  kirjolohi: "rainbow trout",
  savulohi: "smoked salmon",
  kylmäsavulohi: "cold-smoked salmon",
  graavilohi: "cured salmon",
  turska: "cod",
  seiti: "saithe (coalfish)",
  silakka: "Baltic herring",
  silli: "pickled herring",
  muikku: "vendace",
  kuha: "pike-perch",
  ahven: "perch",
  hauki: "pike",
  siika: "whitefish",
  tonnikala: "tuna",
  kalapuikot: "fish fingers",
  katkarapu: "prawn",
  katkaravut: "prawns",
  simpukat: "mussels",
  // dairy and eggs
  maito: "milk",
  kevytmaito: "semi-skimmed milk",
  rasvaton: "skimmed",
  täysmaito: "whole milk",
  laktoositon: "lactose-free",
  kerma: "cream",
  ruokakerma: "cooking cream",
  vispikerma: "whipping cream",
  kermaviili: "sour cream (Finnish)",
  smetana: "smetana (sour cream)",
  ranskankerma: "crème fraîche",
  jogurtti: "yoghurt",
  rahka: "quark",
  viili: "viili (set milk)",
  piimä: "buttermilk",
  voi: "butter",
  levite: "spread",
  margariini: "margarine",
  juusto: "cheese",
  juustoraaste: "grated cheese",
  raejuusto: "cottage cheese",
  leipäjuusto: "squeaky cheese",
  sulatejuusto: "processed cheese",
  tuorejuusto: "cream cheese",
  parmesaani: "parmesan",
  kananmuna: "egg",
  kananmunat: "eggs",
  muna: "egg",
  munat: "eggs",
  // vegetables and fruit
  peruna: "potato",
  perunat: "potatoes",
  uusi: "new",
  kiinteä: "waxy",
  jauhoinen: "floury",
  sipuli: "onion",
  keltasipuli: "yellow onion",
  punasipuli: "red onion",
  kevätsipuli: "spring onion",
  valkosipuli: "garlic",
  porkkana: "carrot",
  porkkanat: "carrots",
  punajuuri: "beetroot",
  lanttu: "swede",
  nauris: "turnip",
  palsternakka: "parsnip",
  kaali: "cabbage",
  valkokaali: "white cabbage",
  kukkakaali: "cauliflower",
  parsakaali: "broccoli",
  lehtikaali: "kale",
  kurkku: "cucumber",
  tomaatti: "tomato",
  tomaatit: "tomatoes",
  kirsikkatomaatti: "cherry tomato",
  paprika: "bell pepper",
  chili: "chilli",
  salaatti: "lettuce",
  jäävuorisalaatti: "iceberg lettuce",
  pinaatti: "spinach",
  herne: "peas",
  herneet: "peas",
  kuivaherne: "dried peas",
  pavut: "beans",
  linssit: "lentils",
  kikherneet: "chickpeas",
  maissi: "sweetcorn",
  kesäkurpitsa: "courgette",
  munakoiso: "aubergine",
  sieni: "mushroom",
  sienet: "mushrooms",
  herkkusieni: "button mushroom",
  herkkusienet: "button mushrooms",
  tilli: "dill",
  persilja: "parsley",
  ruohosipuli: "chives",
  inkivääri: "ginger",
  sitruuna: "lemon",
  lime: "lime",
  omena: "apple",
  banaani: "banana",
  appelsiini: "orange",
  mandariini: "mandarin",
  päärynä: "pear",
  viinirypäle: "grapes",
  mansikka: "strawberry",
  mustikka: "blueberry",
  puolukka: "lingonberry",
  vadelma: "raspberry",
  marjat: "berries",
  vihannekset: "vegetables",
  kasvikset: "vegetables",
  wokkivihannekset: "stir-fry vegetables",
  // bread, grains, pantry
  leipä: "bread",
  ruisleipä: "rye bread",
  paahtoleipä: "toast bread",
  sämpylä: "bread roll",
  karjalanpiirakka: "Karelian pasty",
  piirakka: "pie",
  pulla: "sweet bun",
  korppujauho: "breadcrumbs",
  jauho: "flour",
  jauhot: "flour",
  vehnäjauho: "wheat flour",
  kaurahiutale: "rolled oats",
  puuro: "porridge",
  riisi: "rice",
  pasta: "pasta",
  makaroni: "macaroni",
  spagetti: "spaghetti",
  lasagnelevyt: "lasagne sheets",
  nuudelit: "noodles",
  tortilla: "tortilla",
  tortillat: "tortillas",
  tacokuoret: "taco shells",
  tacomauste: "taco seasoning",
  salsa: "salsa",
  tomaattimurska: "chopped tomatoes",
  tomaattipyree: "tomato purée",
  ketsuppi: "ketchup",
  sinappi: "mustard",
  majoneesi: "mayonnaise",
  soijakastike: "soy sauce",
  kookosmaito: "coconut milk",
  currytahna: "curry paste",
  liemikuutio: "stock cube",
  kanaliemikuutio: "chicken stock cube",
  kasvisliemikuutio: "vegetable stock cube",
  kalaliemikuutio: "fish stock cube",
  fondi: "stock",
  öljy: "oil",
  rypsiöljy: "rapeseed oil",
  oliiviöljy: "olive oil",
  suola: "salt",
  pippuri: "pepper",
  maustepippuri: "allspice",
  sokeri: "sugar",
  siirappi: "syrup",
  hunaja: "honey",
  pähkinät: "nuts",
  // drinks and other
  kahvi: "coffee",
  tee: "tea",
  mehu: "juice",
  täysmehu: "100% juice",
  limonadi: "soft drink",
  vesi: "water",
  olut: "beer",
  suklaa: "chocolate",
  jäätelö: "ice cream",
  sipsit: "crisps",
  keksit: "biscuits",
  pakaste: "frozen",
  pakastettu: "frozen",
  tuore: "fresh",
  savustettu: "smoked",
  marinoitu: "marinated",
  luomu: "organic",
  kotimainen: "Finnish-grown",
  suomalainen: "Finnish",
  valmisruoka: "ready meal",
  pizza: "pizza",
  keitto: "soup",
  kastike: "sauce",
  laatikko: "casserole",
};

/** English names for the Finnish starter recipes. */
export const RECIPE_EN: Record<string, string> = {
  Makaronilaatikko: "Macaroni and mince casserole",
  Lohikeitto: "Creamy salmon soup",
  "Jauhelihakastike ja perunamuusi": "Mince gravy with mashed potatoes",
  Kanakeitto: "Chicken soup",
  "Kermainen broileripasta": "Creamy chicken pasta",
  "Uunilohi ja uunijuurekset": "Oven salmon with roast root vegetables",
  Karjalanpaisti: "Karelian stew (beef and pork)",
  "Lihapullat ja perunat": "Meatballs and potatoes",
  "Broileri-riisipata": "Chicken and rice casserole",
  Kaalilaatikko: "Cabbage and mince casserole",
  "Nakkikastike ja perunat": "Sausage sauce with potatoes",
  "Porsaanleike ja kermaperunat": "Pork steak with creamy potatoes",
  "Kalapuikot ja perunamuusi": "Fish fingers and mash",
  Pinaattiohukaiset: "Spinach pancakes",
  Kasvissosekeitto: "Puréed vegetable soup",
  Hernekeitto: "Pea soup with pork",
  "Spagetti bolognese": "Spaghetti bolognese",
  Lasagne: "Lasagne",
  Lohipasta: "Salmon pasta",
  "Broilerin tortillat": "Chicken tortillas",
  Jauhelihatacot: "Beef tacos",
  "Broileri-kasviswokki": "Chicken and vegetable stir-fry",
  "Punainen kanacurry": "Red chicken curry",
  Kasvislasagne: "Vegetable lasagne",
};

/** English ingredient names for the starter recipes, where word lookup would be clumsy. */
const INGREDIENT_EN: Record<string, string> = {
  "Broilerin fileesuikale": "chicken fillet strips",
  "Broilerin koivet": "chicken legs",
  "Naudan paistipala": "beef roasting joint",
  "Porsaan kassler": "smoked pork loin",
  "Porsaan ulkofileepihvi": "pork sirloin steak",
  "Porsaan kylki": "pork belly",
  "Kuivatut herneet": "dried peas",
  "Suola ja pippuri": "salt and pepper",
  "Punainen currytahna": "red curry paste",
  Ruokaöljy: "cooking oil",
  Tacokuoret: "taco shells",
  Wokkivihannekset: "stir-fry vegetables",
};

const norm = (s: string) => s.toLowerCase().replace(/[^a-zåäö-]/g, "");

/** Gloss one Finnish word: exact match, else the longest known word it ends with (compound head). */
function glossWord(raw: string): string | null {
  const w = norm(raw);
  if (w.length < 3) return null;
  if (FOOD[w]) return FOOD[w];
  let best: string | null = null;
  for (const k of Object.keys(FOOD)) {
    if (k.length >= 4 && w.length > k.length && w.endsWith(k) && (!best || k.length > best.length)) best = k;
  }
  return best ? FOOD[best] : null;
}

/** English for an ingredient or short product name, or null when nothing is known. */
export function ingredientEn(name: string): string | null {
  if (INGREDIENT_EN[name]) return INGREDIENT_EN[name];
  const parts = name
    .split(/\s+/)
    .map(glossWord)
    .filter((x): x is string => !!x);
  return parts.length ? [...new Set(parts)].join(" ") : null;
}

/** Rough English for a flyer heading: known food words only, in order, deduplicated. */
export function glossHeading(heading: string): string | null {
  const words = heading.split(/[\s,/&+()]+/).map(glossWord).filter((x): x is string => !!x);
  const uniq = [...new Set(words)];
  return uniq.length ? uniq.slice(0, 4).join(", ") : null;
}

/** Build English → Finnish search lookups once. Prefers the shortest Finnish word. */
const EN_TO_FI: Map<string, string> = (() => {
  const m = new Map<string, string>();
  for (const [fi, en] of Object.entries(FOOD)) {
    for (const variant of [en, en.replace(/\s*\(.*\)/, "")]) {
      const key = variant.toLowerCase().trim();
      const cur = m.get(key);
      if (!cur || fi.length < cur.length) m.set(key, fi);
    }
  }
  const extra: Record<string, string> = {
    chicken: "broileri",
    "oat milk": "kaurajuoma",
    "ground beef": "jauheliha",
    mince: "jauheliha",
    "minced beef": "jauheliha",
    "chicken breast": "broilerin rintafilee",
    "chicken fillet": "broilerin filee",
    "pork chop": "porsaan kyljys",
    sausages: "makkara",
    potatoes: "peruna",
    onions: "sipuli",
    eggs: "kananmuna",
    egg: "kananmuna",
    "sour cream": "kermaviili",
    yogurt: "jogurtti",
    tomatoes: "tomaatti",
    carrots: "porkkana",
    bananas: "banaani",
    apples: "omena",
    bread: "leipä",
    cheese: "juusto",
    milk: "maito",
    cream: "kerma",
    oats: "kaurahiutale",
    "toilet paper": "wc-paperi",
    detergent: "pesuaine",
    diapers: "vaipat",
    nappies: "vaipat",
  };
  for (const [en, fi] of Object.entries(extra)) m.set(en, fi);
  return m;
})();

/** If an English search maps to a Finnish word, return that word; else null. */
export function englishToFinnish(query: string): string | null {
  const q = query.toLowerCase().trim();
  if (!q || FOOD[q]) return null; // already Finnish
  return EN_TO_FI.get(q) ?? (q.endsWith("s") ? (EN_TO_FI.get(q.slice(0, -1)) ?? null) : null);
}
