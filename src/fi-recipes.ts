// Starter recipe pack: 24 everyday dinners for Finnish households.
// Common home-cooking versions of each dish; quantities are for the stated
// servings and are scaled to the household size when planning and shopping.
// Search terms are the words Finnish flyers use in offer headings.

import type { Ingredient, Recipe } from "./store.js";

type Cat = Ingredient["category"];

/** Compact ingredient builder: name, quantity, category, search terms. */
const i = (
  name: string,
  quantity: string,
  category: Cat,
  ...searchTerms: string[]
): Ingredient => ({
  name,
  quantity,
  category,
  searchTerms: searchTerms.length ? searchTerms : [name.toLowerCase()],
});

// Shared staples, so the same product is named the same way in every recipe.
const sipuli = (q = "1 kpl") => i("Sipuli", q, "produce", "sipuli", "keltasipuli");
const valkosipuli = (q = "2 kpl") => i("Valkosipuli", q, "produce", "valkosipuli");
const peruna = (q = "1 kg") =>
  i("Peruna", q, "produce", "peruna", "perunat", "kiinteä peruna", "jauhoinen peruna");
const porkkana = (q = "2 kpl") => i("Porkkana", q, "produce", "porkkana", "porkkanat");
const kerma = (q = "2 dl") => i("Ruokakerma", q, "dairy", "ruokakerma", "kerma", "kermaa");
const maito = (q = "5 dl") => i("Maito", q, "dairy", "maito", "kevytmaito", "rasvaton maito");
const voi = (q = "50 g") => i("Voi", q, "dairy", "voi", "levite");
const juusto = (q = "150 g") => i("Juustoraaste", q, "dairy", "juustoraaste", "emmental", "juusto");
const kananmuna = (q = "2 kpl") => i("Kananmuna", q, "dairy", "kananmuna", "kananmunat", "munat");
const jauheliha = (q = "400 g") =>
  i(
    "Jauheliha",
    q,
    "meat",
    "jauheliha",
    "naudan jauheliha",
    "sika-nauta jauheliha",
    "sekajauheliha",
  );
const broilerinFilee = (q = "400 g") =>
  i(
    "Broilerin fileesuikale",
    q,
    "meat",
    "broilerin fileesuikale",
    "broilerin suikale",
    "broilerin filee",
    "kananfilee",
  );
const lohi = (q = "400 g") => i("Lohifilee", q, "meat", "lohifilee", "lohi", "kirjolohi");
const riisi = (q = "3 dl") => i("Riisi", q, "pantry", "riisi", "jasmiiniriisi", "basmatiriisi");
const pasta = (q = "400 g") => i("Pasta", q, "pantry", "pasta", "spagetti", "makaroni", "penne");
const tomaattimurska = (q = "400 g") =>
  i("Tomaattimurska", q, "pantry", "tomaattimurska", "tomaattipyree", "säilyketomaatti");
const suolaJaPippuri = () => i("Suola ja pippuri", "maun mukaan", "pantry", "suola", "pippuri");

export const finnishRecipes: Recipe[] = [
  {
    name: "Makaronilaatikko",
    servings: 4,
    complexity: "medium",
    cuisineType: "finnish",
    proteinType: "beef",
    ingredients: [
      i("Makaroni", "400 g", "pantry", "makaroni", "pasta"),
      jauheliha(),
      sipuli(),
      kananmuna("2 kpl"),
      maito("6 dl"),
      juusto("100 g"),
      suolaJaPippuri(),
    ],
  },
  {
    name: "Lohikeitto",
    servings: 4,
    complexity: "quick",
    cuisineType: "finnish",
    proteinType: "fish",
    ingredients: [
      lohi(),
      peruna("600 g"),
      porkkana("2 kpl"),
      sipuli(),
      kerma("2 dl"),
      i("Tilli", "1 kpl", "produce", "tilli", "ruukkutilli"),
      i("Kalaliemikuutio", "1 kpl", "pantry", "kalaliemikuutio", "kalaliemi", "kalafondi"),
    ],
  },
  {
    name: "Jauhelihakastike ja perunamuusi",
    servings: 4,
    complexity: "quick",
    cuisineType: "finnish",
    proteinType: "beef",
    ingredients: [
      jauheliha(),
      sipuli(),
      peruna(),
      maito("3 dl"),
      voi(),
      i("Vehnäjauho", "2 rkl", "pantry", "vehnäjauho", "jauho"),
      suolaJaPippuri(),
    ],
  },
  {
    name: "Kanakeitto",
    servings: 4,
    complexity: "quick",
    cuisineType: "finnish",
    proteinType: "chicken",
    ingredients: [
      broilerinFilee(),
      peruna("500 g"),
      porkkana("3 kpl"),
      sipuli(),
      i("Kanaliemikuutio", "2 kpl", "pantry", "kanaliemikuutio", "kanaliemi", "kanafondi"),
      i("Persilja", "1 kpl", "produce", "persilja"),
    ],
  },
  {
    name: "Kermainen broileripasta",
    servings: 4,
    complexity: "quick",
    cuisineType: "italian",
    proteinType: "chicken",
    ingredients: [
      broilerinFilee(),
      pasta(),
      kerma("4 dl"),
      i("Herkkusieni", "250 g", "produce", "herkkusieni", "herkkusienet", "sienet"),
      valkosipuli(),
      juusto("100 g"),
    ],
  },
  {
    name: "Uunilohi ja uunijuurekset",
    servings: 4,
    complexity: "medium",
    cuisineType: "finnish",
    proteinType: "fish",
    ingredients: [
      lohi("600 g"),
      peruna("800 g"),
      porkkana("3 kpl"),
      i("Punajuuri", "3 kpl", "produce", "punajuuri", "punajuuret"),
      i("Sitruuna", "1 kpl", "produce", "sitruuna"),
      i("Ruokaöljy", "3 rkl", "pantry", "rypsiöljy", "ruokaöljy", "oliiviöljy"),
    ],
  },
  {
    name: "Karjalanpaisti",
    servings: 6,
    complexity: "slow",
    cuisineType: "finnish",
    proteinType: "beef",
    ingredients: [
      i(
        "Naudan paistipala",
        "600 g",
        "meat",
        "naudan paisti",
        "naudan lapa",
        "naudanliha",
        "paistipala",
      ),
      i(
        "Porsaan kassler",
        "500 g",
        "meat",
        "porsaan kassler",
        "kassler",
        "porsaan lapa",
        "porsaanliha",
      ),
      sipuli("2 kpl"),
      peruna("1 kg"),
      i("Maustepippuri", "1 tl", "pantry", "maustepippuri"),
      i("Puolukka", "200 g", "frozen", "puolukka", "puolukat", "puolukkasurvos"),
    ],
  },
  {
    name: "Lihapullat ja perunat",
    servings: 4,
    complexity: "medium",
    cuisineType: "finnish",
    proteinType: "beef",
    ingredients: [
      jauheliha("500 g"),
      sipuli(),
      kananmuna("1 kpl"),
      i("Korppujauho", "1 dl", "pantry", "korppujauho"),
      kerma("2 dl"),
      peruna(),
      i("Puolukka", "200 g", "frozen", "puolukka", "puolukat", "puolukkasurvos"),
    ],
  },
  {
    name: "Broileri-riisipata",
    servings: 4,
    complexity: "medium",
    cuisineType: "finnish",
    proteinType: "chicken",
    ingredients: [
      i(
        "Broilerin koivet",
        "1 kg",
        "meat",
        "broilerin koivet",
        "broilerin reisi",
        "koipireisi",
        "broileri",
      ),
      riisi("3 dl"),
      sipuli(),
      i("Paprika", "1 kpl", "produce", "paprika"),
      i("Kanaliemikuutio", "1 kpl", "pantry", "kanaliemikuutio", "kanaliemi", "kanafondi"),
    ],
  },
  {
    name: "Kaalilaatikko",
    servings: 6,
    complexity: "slow",
    cuisineType: "finnish",
    proteinType: "beef",
    ingredients: [
      i("Valkokaali", "1 kg", "produce", "valkokaali", "kaali"),
      jauheliha(),
      riisi("1 dl"),
      sipuli(),
      i("Siirappi", "3 rkl", "pantry", "siirappi", "tumma siirappi"),
      i("Puolukka", "200 g", "frozen", "puolukka", "puolukat", "puolukkasurvos"),
    ],
  },
  {
    name: "Nakkikastike ja perunat",
    servings: 4,
    complexity: "quick",
    cuisineType: "finnish",
    proteinType: "pork",
    ingredients: [
      i("Nakki", "400 g", "meat", "nakki", "nakit", "lenkkimakkara"),
      sipuli(),
      tomaattimurska("400 g"),
      kerma("2 dl"),
      peruna(),
    ],
  },
  {
    name: "Porsaanleike ja kermaperunat",
    servings: 4,
    complexity: "medium",
    cuisineType: "finnish",
    proteinType: "pork",
    ingredients: [
      i(
        "Porsaan ulkofileepihvi",
        "600 g",
        "meat",
        "porsaan ulkofilee",
        "porsaan leike",
        "porsaan sisäfilee",
        "porsaanpihvi",
      ),
      peruna("800 g"),
      kerma("3 dl"),
      juusto("100 g"),
      valkosipuli("1 kpl"),
    ],
  },
  {
    name: "Kalapuikot ja perunamuusi",
    servings: 4,
    complexity: "quick",
    cuisineType: "finnish",
    proteinType: "fish",
    ingredients: [
      i("Kalapuikot", "500 g", "frozen", "kalapuikot", "kalapuikko"),
      peruna(),
      maito("3 dl"),
      voi(),
      i("Herneet", "300 g", "frozen", "herne", "herneet", "pakasteherne"),
    ],
  },
  {
    name: "Pinaattiohukaiset",
    servings: 4,
    complexity: "medium",
    cuisineType: "finnish",
    proteinType: "vegetarian",
    ingredients: [
      i("Pinaatti", "150 g", "frozen", "pinaatti", "pakastepinaatti", "lehtipinaatti"),
      maito("5 dl"),
      kananmuna("2 kpl"),
      i("Vehnäjauho", "3 dl", "pantry", "vehnäjauho", "jauho"),
      voi(),
      i("Puolukka", "200 g", "frozen", "puolukka", "puolukat", "puolukkasurvos"),
    ],
  },
  {
    name: "Kasvissosekeitto",
    servings: 4,
    complexity: "quick",
    cuisineType: "finnish",
    proteinType: "vegetarian",
    ingredients: [
      i("Kukkakaali", "1 kpl", "produce", "kukkakaali"),
      porkkana("3 kpl"),
      peruna("400 g"),
      sipuli(),
      kerma("2 dl"),
      i("Kasvisliemikuutio", "2 kpl", "pantry", "kasvisliemikuutio", "kasvisliemi", "kasvisfondi"),
    ],
  },
  {
    name: "Hernekeitto",
    servings: 4,
    complexity: "slow",
    cuisineType: "finnish",
    proteinType: "pork",
    ingredients: [
      i("Kuivatut herneet", "500 g", "pantry", "kuivaherne", "kuivatut herneet", "herne"),
      i("Porsaan kylki", "400 g", "meat", "porsaan kylki", "kassler", "porsaanliha", "siankylki"),
      sipuli(),
      i("Sinappi", "1 kpl", "pantry", "sinappi"),
    ],
  },
  {
    name: "Spagetti bolognese",
    servings: 4,
    complexity: "medium",
    cuisineType: "italian",
    proteinType: "beef",
    ingredients: [
      i("Spagetti", "400 g", "pantry", "spagetti", "pasta"),
      jauheliha("500 g"),
      tomaattimurska("800 g"),
      sipuli(),
      porkkana("1 kpl"),
      valkosipuli(),
      i("Parmesaani", "50 g", "dairy", "parmesaani", "parmesan", "grana padano"),
    ],
  },
  {
    name: "Lasagne",
    servings: 6,
    complexity: "slow",
    cuisineType: "italian",
    proteinType: "beef",
    ingredients: [
      i("Lasagnelevyt", "250 g", "pantry", "lasagnelevyt", "lasagne"),
      jauheliha("500 g"),
      tomaattimurska("800 g"),
      sipuli(),
      maito("6 dl"),
      voi(),
      juusto("200 g"),
    ],
  },
  {
    name: "Lohipasta",
    servings: 4,
    complexity: "quick",
    cuisineType: "italian",
    proteinType: "fish",
    ingredients: [
      i("Kylmäsavulohi", "200 g", "meat", "kylmäsavulohi", "savulohi", "lohi"),
      pasta(),
      kerma("3 dl"),
      i("Pinaatti", "100 g", "produce", "pinaatti", "babypinaatti", "lehtipinaatti"),
      i("Sitruuna", "1 kpl", "produce", "sitruuna"),
    ],
  },
  {
    name: "Broilerin tortillat",
    servings: 4,
    complexity: "quick",
    cuisineType: "mexican",
    proteinType: "chicken",
    ingredients: [
      broilerinFilee(),
      i("Tortillat", "8 kpl", "bakery", "tortilla", "tortillat", "tortillalättyjä"),
      i("Salsa", "1 kpl", "pantry", "salsa", "tacokastike"),
      i("Jäävuorisalaatti", "1 kpl", "produce", "jäävuorisalaatti", "salaatti"),
      i("Tomaatti", "3 kpl", "produce", "tomaatti", "tomaatit", "kirsikkatomaatti"),
      juusto("150 g"),
      i("Smetana", "2 dl", "dairy", "smetana", "kermaviili"),
    ],
  },
  {
    name: "Jauhelihatacot",
    servings: 4,
    complexity: "quick",
    cuisineType: "mexican",
    proteinType: "beef",
    ingredients: [
      jauheliha(),
      i("Tacokuoret", "1 kpl", "bakery", "tacokuori", "tacokuoret", "taco", "tortilla"),
      i("Tacomauste", "1 kpl", "pantry", "tacomauste", "taco mauste"),
      i("Kurkku", "1 kpl", "produce", "kurkku", "kasvihuonekurkku"),
      i("Tomaatti", "3 kpl", "produce", "tomaatti", "tomaatit", "kirsikkatomaatti"),
      juusto("150 g"),
      i("Kermaviili", "2 dl", "dairy", "kermaviili", "smetana"),
    ],
  },
  {
    name: "Broileri-kasviswokki",
    servings: 4,
    complexity: "quick",
    cuisineType: "asian",
    proteinType: "chicken",
    ingredients: [
      broilerinFilee(),
      i(
        "Wokkivihannekset",
        "500 g",
        "frozen",
        "wokkivihannekset",
        "wokkikasvikset",
        "kasvissekoitus",
      ),
      riisi("3 dl"),
      i("Soijakastike", "1 dl", "pantry", "soijakastike", "soija"),
      valkosipuli(),
      i("Inkivääri", "1 kpl", "produce", "inkivääri"),
    ],
  },
  {
    name: "Punainen kanacurry",
    servings: 4,
    complexity: "quick",
    cuisineType: "asian",
    proteinType: "chicken",
    ingredients: [
      broilerinFilee("500 g"),
      i("Kookosmaito", "400 ml", "pantry", "kookosmaito", "kookoskerma"),
      i("Punainen currytahna", "1 kpl", "pantry", "currytahna", "punainen currytahna", "red curry"),
      i("Paprika", "2 kpl", "produce", "paprika"),
      riisi("3 dl"),
    ],
  },
  {
    name: "Kasvislasagne",
    servings: 6,
    complexity: "slow",
    cuisineType: "italian",
    proteinType: "vegetarian",
    ingredients: [
      i("Lasagnelevyt", "250 g", "pantry", "lasagnelevyt", "lasagne"),
      i("Kesäkurpitsa", "1 kpl", "produce", "kesäkurpitsa"),
      i("Pinaatti", "150 g", "frozen", "pinaatti", "pakastepinaatti", "lehtipinaatti"),
      tomaattimurska("800 g"),
      i("Raejuusto", "400 g", "dairy", "raejuusto"),
      juusto("200 g"),
      sipuli(),
    ],
  },
];
