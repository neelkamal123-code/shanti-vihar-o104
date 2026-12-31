import type { GeyserModel } from "./types";

export const GEYSER_VERIFY_DATE = "2026-12-30";

export function weightToKg(lb: number | null | undefined): string | null {
  return lb ? (lb * 0.453592).toFixed(2) : null;
}

export const POPULARITY_MAP: Record<string, { pop: string; reviews: number }> = {
  "vg-iris": { pop: "Popular", reviews: 4.3 },
  "vg-zio": { pop: "Bestseller", reviews: 4.4 },
  "hv-inst": { pop: "Bestseller", reviews: 4.4 },
  "hv-prime": { pop: "Trending", reviews: 4.3 },
  "cr-rj": { pop: "Bestseller", reviews: 4.3 },
  "cr-dlx": { pop: "Popular", reviews: 4.2 },
  "cr-rjneo": { pop: "Trending", reviews: 4.3 },
  "bj-flora": { pop: "Bestseller", reviews: 4.3 },
  "rc-neo": { pop: "Popular", reviews: 4.2 },
  "rc-stylo": { pop: "Popular", reviews: 4.3 },
  "hr-c1": { pop: "Popular", reviews: 4.3 },
  "hr-pret": { pop: "Top Rated", reviews: 4.4 },
  "hr-zyon": { pop: "Trending", reviews: 4.2 },
  "ao-faston": { pop: "Premium", reviews: 4.4 },
  "ao-forcenxt": { pop: "Popular", reviews: 4.3 },
  "ao-instapod": { pop: "Popular", reviews: 4.2 },
  "us-neo": { pop: "Popular", reviews: 4.2 },
  "us-line": { pop: "Popular", reviews: 4.3 },
  "us-fresh": { pop: "Trending", reviews: 4.3 },
  "or-edge": { pop: "Top Rated", reviews: 4.5 },
  "or-curve": { pop: "Popular", reviews: 4.2 },
  "cm-4315": { pop: "Budget Hit", reviews: 4.1 },
  "cm-4318": { pop: "Budget Hit", reviews: 4.1 },
  "hw-fraiso": { pop: "Popular", reviews: 4.2 },
  "hw-imm": { pop: "Popular", reviews: 4.1 },
  "hw-cyro": { pop: "Popular", reviews: 4.2 },
  "ks-max": { pop: "Popular", reviews: 4.1 },
};

export const POP_RANK: Record<string, number> = {
  Bestseller: 1,
  "Top Rated": 2,
  Trending: 3,
  Premium: 4,
  Popular: 5,
  "Budget Hit": 6,
  Standard: 7,
};

export function sortGeyserModels(arr: GeyserModel[]): GeyserModel[] {
  return [...arr].sort((a, b) => {
    const popA = POPULARITY_MAP[a.id]?.pop || "Standard";
    const popB = POPULARITY_MAP[b.id]?.pop || "Standard";
    const rankDiff = (POP_RANK[popA] || 99) - (POP_RANK[popB] || 99);
    if (rankDiff !== 0) return rankDiff;
    return a.w - b.w;
  });
}

export function getGeyserRating(m: GeyserModel) {
  let score = 5.5;
  if (m.ipx === "IPX4") score += 1.4;
  else if (m.ipx === "Variant IPX4") score += 0.7;
  if ((m.pressure || "").includes("8.0")) score += 0.9;
  else if ((m.pressure || "").includes("6.5")) score += 0.4;
  if (/10Y Tank/i.test(m.warranty || "")) score += 0.9;
  else if (/7Y Tank/i.test(m.warranty || "")) score += 0.6;
  if (/6Y Elem/i.test(m.warranty || "")) score += 0.4;
  if (/Incoloy/i.test(m.element || "")) score += 0.5;
  if (/Glass-Lined|Glassline|UMC|Feroglas/i.test(m.tank || "")) score += 0.3;
  const meta = POPULARITY_MAP[m.id] || { pop: "Standard", reviews: 4.1 };
  if (meta.pop === "Bestseller" || meta.pop === "Top Rated") score += 0.4;
  const finalScore = Math.min(9.8, Math.max(5.5, score));
  const stars = Math.round(meta.reviews * 2) / 2;
  const fullStars = Math.floor(stars);
  const halfStar = stars % 1 >= 0.5 ? 1 : 0;
  const emptyStars = 5 - fullStars - halfStar;
  const starStr = "★".repeat(fullStars) + (halfStar ? "½" : "") + "☆".repeat(emptyStars);
  return {
    score: finalScore.toFixed(1),
    stars: meta.reviews.toFixed(1),
    starStr,
    pop: meta.pop,
  };
}

export function lowestGeyserPrice(m: GeyserModel): number | null {
  const valid = (m.prices || [])
    .map((p) => Number(p.price))
    .filter((n) => !Number.isNaN(n) && n > 0);
  return valid.length ? Math.min(...valid) : null;
}

export const EXCLUDED_GEYSER_MODELS = [
  { name: "Orient Primus 3L", w: '9.06"', reason: 'Width 230 mm exceeds strict <9.00" limit' },
  { name: "AO Smith EWS-3 / EWS Plus 3L", w: '9.65"', reason: 'Width 245 mm exceeds strict <9.00" limit' },
  { name: "Haier EI3V-PRET (Variant B)", w: '9.65"', reason: "Alternate spec sheet width 245 mm exceeds limit" },
  { name: "Venus Lava 3L (3L30)", w: '9.76"', reason: "Official manual width 248 mm exceeds limit" },
  { name: "Hindware Atlantic H103PDB30", w: '9.84"', reason: "Cabinet width 250 mm exceeds limit" },
  { name: "Bajaj Shield Series Flora Plus 3L", w: '10.43"', reason: "Width 265 mm exceeds limit" },
  { name: "Bajaj Perfectto 3L", w: '13.78"', reason: "Width 350 mm exceeds limit" },
];

export const DEFAULT_GEYSER_MODELS: GeyserModel[] = [
  {
    id: "vg-iris", brand: "V-Guard", model: "Iris 3L", sku: "IRIS-3L-3KW", watts: 3000, pressure: "6.5 Bar", ipx: "No IPX4", body: "ABS Rust-Proof", thermostat: "Auto 55°C / Cutout 90°C", kit: "Manual, wall bracket, warranty card", warranty: "2Y Prod / 5Y Tank / 2Y Elem", weightLb: 6.88, cert: "IS:2082 / IS:302", verStatus: "Verified", w: 6.65, d: 6.65, h: 13.43, tank: "SS304 Jindal Steel", element: "ISI Copper Element", safety: "PRV, Anti-Siphon, Thermostat", notes: 'Narrowest qualifying model (6.65" W cylindrical profile). Weight: 3.12 kg (6.88 lb).', source: "https://www.vguard.in/product-details/iris-3-ltr",
    prices: [
      { retailer: "Moglix", mrp: 5700, price: 3131, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://www.moglix.com/v-guard-3-litre-iris-instant-geyser-and-water-heater/mp/msn2ve5h45n1bx" },
      { retailer: "IndiaMART", mrp: 5700, price: 2995, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://www.indiamart.com/proddetail/v-guard-iris-water-heater-22819457448.html" },
      { retailer: "Amazon India (Search)", mrp: 5700, price: 3249, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://www.amazon.in/s?k=V-Guard+Iris+3L+Instant+Water+Heater" },
    ],
    photos: [],
  },
  {
    id: "hw-amelio", brand: "Hindware", model: "Atlantic Amelio 3L", sku: "AMELIO-3L-3KW", watts: 3000, pressure: "6.5 Bar", ipx: "No IPX4", body: "ABS Rust-Proof", thermostat: "i-Thermostat System", kit: "Mounting kit, manual", warranty: "2Y Prod / 5Y Tank / 2Y Elem", weightLb: null, cert: "ISI Certified", verStatus: "Verified", w: 7.09, d: 7.72, h: 13.70, tank: "SS304 High Grade", element: "Heavy Duty Copper", safety: "4-Level Safety, PRV", notes: "Ultra-narrow Hindware Atlantic series. Net weight unverified online.", source: "https://www.indiamart.com/proddetail/hindware-atlantic-amelio-3-l-instant-water-geyser-2849947658133.html",
    prices: [
      { retailer: "IndiaMART", mrp: 4200, price: 2699, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://www.indiamart.com/proddetail/hindware-atlantic-amelio-3-l-instant-water-geyser-2849947658133.html" },
      { retailer: "Flipkart (Search)", mrp: 4200, price: 2749, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://www.flipkart.com/search?q=Hindware+Atlantic+Amelio+3L+Instant+Water+Geyser" },
    ],
    photos: [],
  },
  {
    id: "vg-zio", brand: "V-Guard", model: "Zio 3L", sku: "ZIO-3L-3KW", watts: 3000, pressure: "6.5 Bar", ipx: "No IPX4", body: "ABS Shock-Proof", thermostat: "Auto 55°C / Cutout 90°C", kit: "Manual, wall kit", warranty: "2Y Prod / 5Y Tank / 2Y Elem", weightLb: 5.07, cert: "ISI Certified", verStatus: "Verified", w: 7.17, d: 6.85, h: 12.09, tank: "SS304 Jointless", element: "Sheathed Copper", safety: "4-Layer Safety, PRV, Anti-Siphon", notes: "Smallest standard tank bounding volume (593.79 cu in). Weight: 2.3 kg (5.07 lb, Zepto/Smartprix).", source: "https://vguard.com/products/zio-instant-water-geyser-3l-3kw",
    prices: [
      { retailer: "Amazon India (Search)", mrp: 4400, price: 3249, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://www.amazon.in/s?k=V-Guard+Zio+3L+Instant+Water+Geyser" },
      { retailer: "Flipkart", mrp: 4400, price: 3309, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://www.flipkart.com/v-guard-3-l-instant-water-geyser-zio-white/p/itm9864d33a3f1b7" },
      { retailer: "Brand Store", mrp: 4400, price: 3899, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://vguard.com/products/zio-instant-water-geyser-3l-3kw" },
    ],
    photos: [],
  },
  {
    id: "hv-inst", brand: "Havells", model: "Instanio 3L", sku: "GHWVNSUWAW03", watts: 3000, pressure: "6.5 Bar", ipx: "IPX4", body: "ABS Shock-Proof", thermostat: "Preset Cut-off Thermostat, MFV, Fire Cord", kit: "Power cord (no plug), manual, wall kit", warranty: "2Y Prod / 5Y Tank / 2Y Elem", weightLb: 6.61, cert: "ISI / IPX4", verStatus: "Verified", w: 7.24, d: 8.86, h: 14.69, tank: "SS304 Ultra Thick", element: "Heavy Duty Copper", safety: "MFV, Thermal Cut-off, Fire Cord", notes: "Color-changing LED indicator; IPX4 splash proof. Approx. 3.0–3.2 kg (6.61 lb).", source: "https://havells.com/home-appliances/water-heaters/instanio-instant-water-heater-geyser-ghwvnsuwaw03.html",
    prices: [
      { retailer: "BigBasket", mrp: 6190, price: 3500, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://www.bigbasket.com/pd/40350097/havells-india-instanio-3-litre-3-star-vertical-instant-geyser-with-safety-valve-white-blue-1-unit/" },
      { retailer: "Amazon India (Search)", mrp: 6190, price: 3549, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://www.amazon.in/s?k=Havells+Instanio+3L+Instant+Water+Geyser" },
      { retailer: "Flipkart (Search)", mrp: 6190, price: 3699, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://www.flipkart.com/search?q=Havells+Instanio+3L+Instant+Water+Geyser" },
      { retailer: "Reliance Digital (Search)", mrp: 6190, price: 3800, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://www.reliancedigital.in/search?q=Havells%20Instanio%203L" },
    ],
    photos: [],
  },
  {
    id: "hw-fraiso", brand: "Hindware", model: "Atlantic Fraiso 3L", sku: "519566", watts: 3000, pressure: "8.0 Bar", ipx: "No IPX4", body: "ABS", thermostat: "i-Thermostat Cut-off", kit: "Manual, wall kit", warranty: "2Y Prod / 7Y Tank / 4Y Elem", weightLb: 8.82, cert: "ISI Certified", verStatus: "Verified", w: 7.28, d: 7.68, h: 12.68, tank: "Glass-Lined Coated", element: "Copper Sheathed", safety: "PRV Valve, Thermal Fuse", notes: "8.0 Bar glass-lined coated tank with 7Y tank warranty. Official weight: 4.0 kg (8.82 lb, Croma).", source: "https://www.moglix.com/hindware-atlantic-fraiso-3l-3000w-turquoise-white-instant-water-heater-519566/mp/msn4k6zgz763kq",
    prices: [
      { retailer: "Moglix", mrp: 5890, price: 2899, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://www.moglix.com/hindware-atlantic-fraiso-3l-3000w-turquoise-white-instant-water-heater-519566/mp/msn4k6zgz763kq" },
      { retailer: "Amazon India (Search)", mrp: 5890, price: 2999, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://www.amazon.in/s?k=Hindware+Atlantic+Fraiso+3L" },
    ],
    photos: [],
  },
  {
    id: "cr-rj", brand: "Crompton", model: "Rapid Jet 3L", sku: "AIWH-3L3KW-RJ", watts: 3000, pressure: "6.5 Bar", ipx: "No IPX4", body: "ABS Rust-Proof", thermostat: "Capillary Thermostat 75°C", kit: "Manual, warranty card", warranty: "2Y Prod / 5Y Tank / 2Y Elem", weightLb: 5.51, cert: "ISI Certified", verStatus: "Verified", w: 7.28, d: 7.48, h: 14.17, tank: "SS304L Single Weld", element: "Nickel-Coated Copper", safety: "4-Level Safety, PRV, Fusible Plug", notes: "Best value pick; 304L single-weld stainless steel tank.", source: "https://www.crompton.co.in/products/crompton-rapid-jet-3000w-instant-water-heater",
    prices: [
      { retailer: "Gauryog Trade", mrp: 4600, price: 2622, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://www.gauryog.in/Crompton-Rapid-Jet-3-Litres-Instant-Water-Heater" },
      { retailer: "Amazon India (Search)", mrp: 4600, price: 3095, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://www.amazon.in/s?k=Crompton+Rapid+Jet+3L+Instant+Water+Heater" },
      { retailer: "Croma", mrp: 4600, price: 3122, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://www.croma.com/crompton-rapid-jet-3-litre-5-star-vertical-instant-geyser-with-rapid-heating-technology-white-/p/312225" },
    ],
    photos: [],
  },
  {
    id: "cm-4318", brand: "Croma", model: "AV4318 3L", sku: "316401", watts: 3000, pressure: "6.5 Bar", ipx: "No IPX4", body: "ABS Shock-Proof", thermostat: "Automatic Thermostat", kit: "Manual, wall kit", warranty: "2Y Prod / 5Y Tank / 2Y Elem", weightLb: null, cert: "ISI Certified", verStatus: "Verified", w: 7.48, d: 7.09, h: 13.39, tank: "SS304 Corrosion Proof", element: "High Thermal Copper", safety: "PRV, Dual Indicator", notes: "Compact Infiniti Retail / Croma exclusive instant geyser. Net weight not published.", source: "https://www.croma.com/croma-3-litre-vertical-instant-geyser-with-built-in-thermostat-white-/p/316401",
    prices: [{ retailer: "Croma", mrp: 5200, price: 2499, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://www.croma.com/croma-3-litre-vertical-instant-geyser-with-built-in-thermostat-white-/p/316401" }],
    photos: [],
  },
  {
    id: "ks-avenza", brand: "Kenstar", model: "Avenza 3L", sku: "AVENZA-3L", watts: 3000, pressure: "6.5 Bar", ipx: "No IPX4", body: "ABS", thermostat: "Stem Thermostat + Cut-out", kit: "Manual, wall kit", warranty: "2Y Prod / 5Y Tank / 2Y Elem", weightLb: null, cert: "ISI Certified", verStatus: "Verified", w: 7.48, d: 7.87, h: 14.37, tank: "SS304 Premium Tank", element: "ISI Copper Element", safety: "PRV Valve, Thermal Cut-out", notes: "Budget-friendly narrow Kenstar model. Net weight not published.", source: "https://kenstar.in/products/avenza-3l-instant-water-heater",
    prices: [
      { retailer: "Brand Store", mrp: 5490, price: 2299, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://kenstar.in/products/avenza-3l-instant-water-heater" },
      { retailer: "Flipkart (Search)", mrp: 5490, price: 2399, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://www.flipkart.com/search?q=Kenstar+Avenza+3L+Instant+Water+Geyser" },
    ],
    photos: [],
  },
  {
    id: "hw-imm", brand: "Hindware", model: "Immedio X 3L", sku: "IMMEDIO-X-3L", watts: 3000, pressure: "6.5 Bar", ipx: "No IPX4", body: "ABS", thermostat: "Auto Cut-off", kit: "Manual, wall kit", warranty: "2Y Prod / 7Y Tank / 2Y Elem", weightLb: 5.22, cert: "ISI Certified", verStatus: "Verified", w: 7.48, d: 7.48, h: 13.78, tank: "SS304 High Grade", element: "Copper Element", safety: "PRV, Thermal Cut-out", notes: "2.37 kg lightweight instant geyser.", source: "https://www.flipkart.com/hindware-smart-appliances-3-l-instant-water-geyser-immedio-x-3l-n-a/p/itmd5f80046179a3",
    prices: [{ retailer: "Flipkart", mrp: 5990, price: 2606, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://www.flipkart.com/hindware-smart-appliances-3-l-instant-water-geyser-immedio-x-3l-n-a/p/itmd5f80046179a3" }],
    photos: [],
  },
  {
    id: "cr-solneo", brand: "Crompton", model: "Solarium Neo 3L", sku: "SOLARIUM-NEO-3L", watts: 3000, pressure: "6.5 Bar", ipx: "No IPX4", body: "ABS", thermostat: "Capillary Thermostat", kit: "Manual, warranty card", warranty: "2Y Prod / 5Y Tank / 2Y Elem", weightLb: 5.95, cert: "ISI Certified", verStatus: "Verified", w: 7.48, d: 7.52, h: 15.16, tank: "SS304", element: "Copper", safety: "4-Level Safety, PRV", notes: "Slim tall vertical profile. Official weight: 2.7 kg (5.95 lb, Crompton).", source: "https://www.crompton.co.in/products/crompton-solarium-neo-3-l-3000w-instant-water-heater-geyser-with-advanced-4-level-safety-and-rust-free-bodyivory",
    prices: [{ retailer: "myG", mrp: 4600, price: 2790, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://www.myg.in/small-appliances/water-heaters/crompton-3-l-instant-water-geyser-solarium-neo-ivory/" }],
    photos: [],
  },
  {
    id: "or-iwau", brand: "Orient", model: "IWAU03VPS8M3 3L", sku: "IWAU03VPS8M3-WG", watts: 3000, pressure: "6.5 Bar", ipx: "No IPX4", body: "High-Strength Polymer", thermostat: "Auto Cut-off", kit: "Manual, wall kit", warranty: "2Y Prod / 5Y Tank / 2Y Elem", weightLb: null, cert: "ISI Certified", verStatus: "Verified", w: 7.48, d: 8.58, h: 13.07, tank: "SS304", element: "Heavy Copper", safety: "5-Level Safety Shield", notes: "Orient vertical instant model. Net weight not published.", source: "https://www.flipkart.com/orient-electric-iwau03vps8m3-wg-3-l-instant-water-geyser/p/itm5d59febd447ce",
    prices: [{ retailer: "Flipkart", mrp: 4800, price: 2990, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://www.flipkart.com/orient-electric-iwau03vps8m3-wg-3-l-instant-water-geyser/p/itm5d59febd447ce" }],
    photos: [],
  },
  {
    id: "ks-atom", brand: "Kenstar", model: "Atom Pro 3L", sku: "ATOM-PRO-3L", watts: 3000, pressure: "6.5 Bar", ipx: "No IPX4", body: "ABS", thermostat: "Stem Thermostat", kit: "Manual, wall kit", warranty: "2Y Prod / 5Y Tank / 2Y Elem", weightLb: 5.73, cert: "ISI Certified", verStatus: "Verified", w: 7.56, d: 7.68, h: 15.16, tank: "SS304", element: "Copper", safety: "PRV, Thermal Cutout", notes: "Slim tall Kenstar model. Weight: 2.6 kg (5.73 lb, Atom series).", source: "https://www.flipkart.com/kenstar-atom-pro-3-l-instant-water-geyser/p/itmbce4af92ef7f7",
    prices: [{ retailer: "Flipkart", mrp: 4700, price: 2899, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://www.flipkart.com/kenstar-atom-pro-3-l-instant-water-geyser/p/itmbce4af92ef7f7" }],
    photos: [],
  },
  {
    id: "cr-dlx", brand: "Crompton", model: "RapidJet DLX 3L", sku: "RAPIDJET-DLX-3L", watts: 3000, pressure: "6.5 Bar", ipx: "No IPX4", body: "ABS", thermostat: "Capillary Thermostat", kit: "Manual, wall kit", warranty: "2Y Prod / 5Y Tank / 2Y Elem", weightLb: 5.05, cert: "ISI Certified", verStatus: "Verified", w: 7.68, d: 7.87, h: 14.76, tank: "SS304 Heavy Duty", element: "Copper Sheathed", safety: "4-Level Safety, PRV", notes: "Upgraded RapidJet DLX chassis. Official weight: 2.29 kg (5.05 lb, Crompton).", source: "https://www.crompton.co.in/products/crompton-rapidjet-dlx-3-litre-3000w-instant-water-heater",
    prices: [
      { retailer: "Brand Store", mrp: 4800, price: 2499, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://www.crompton.co.in/products/crompton-rapidjet-dlx-3-litre-3000w-instant-water-heater" },
      { retailer: "Flipkart", mrp: 4800, price: 3199, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://www.flipkart.com/crompton-rapid-jet-dlx-new-3-l-instant-water-geyser/p/itm670ecf65056b2" },
    ],
    photos: [],
  },
  {
    id: "cm-4315", brand: "Croma", model: "AV4315 3L", sku: "311096", watts: 3000, pressure: "6.5 Bar", ipx: "No IPX4", body: "ABS Rust-Proof", thermostat: "i-Thermostat High Speed", kit: "Manual, wall kit", warranty: "2Y Prod / 5Y Tank / 2Y Elem", weightLb: null, cert: "ISI Certified", verStatus: "Verified", w: 7.68, d: 8.27, h: 12.44, tank: "SS304 Grade Steel", element: "Copper Element", safety: "Pressure Relief Safety Valve", notes: "Lowest verified retail price pick (₹2,287 BigBasket). Net weight not published.", source: "https://www.croma.com/croma-3-litres-instant-geyser-with-rustproof-design-white-/p/311096",
    prices: [
      { retailer: "BigBasket", mrp: 5000, price: 2287, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://www.bigbasket.com/pd/40350217/croma-av4315-3-litre-instant-geyser-with-i-thermostat-white-1-unit/" },
      { retailer: "Croma", mrp: 5000, price: 2499, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://www.croma.com/croma-3-litres-instant-geyser-with-rustproof-design-white-/p/311096" },
    ],
    photos: [],
  },
  {
    id: "bj-flora", brand: "Bajaj", model: "Flora 3L", sku: "150704", watts: 3000, pressure: "8.0 Bar", ipx: "No IPX4", body: "Thermoplastic ABS", thermostat: "Auto Cut-off Thermostat", kit: "Manual, wall kit, fire cord", warranty: "2Y Prod / 5Y Tank / 2Y Elem", weightLb: 7.05, cert: "ISI Approved", verStatus: "Verified", w: 7.87, d: 7.09, h: 13.19, tank: "SS304", element: "Coated Copper", safety: "MFV, Fusible Plug, Fire Cord", notes: "8.0 Bar rated; official cabinet 200×180×335 mm. Weight: 3.2 kg (7.05 lb, Flipkart).", source: "https://www.bajajelectricals.com/products/bajaj-flora-instant-water-heater",
    prices: [
      { retailer: "Brand Store", mrp: 6140, price: 3080, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://www.bajajelectricals.com/products/bajaj-flora-instant-water-heater" },
      { retailer: "Flipkart (Search)", mrp: 6140, price: 3399, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://www.flipkart.com/search?q=Bajaj+Flora+3L+Instant+Water+Geyser" },
      { retailer: "Amazon India (Search)", mrp: 6140, price: 3499, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://www.amazon.in/s?k=Bajaj+Flora+3L+Instant+Water+Heater" },
    ],
    photos: [],
  },
  {
    id: "ks-max", brand: "Kenstar", model: "Maximus 3L", sku: "KGTMAX03WP6V4K", watts: 3000, pressure: "6.5 Bar", ipx: "No IPX4", body: "Non-Corrosive Plastic", thermostat: "Dual Thermostat Sensors", kit: "Manual, wall kit", warranty: "2Y Prod / 5Y Tank / 2Y Elem", weightLb: null, cert: "ISI Certified", verStatus: "Verified", w: 7.87, d: 8.27, h: 14.37, tank: "SS304 + Glass Wool Insulation", element: "Nickel-Coated Copper", safety: "7-Level Safety Shield, PRV", notes: "Glass wool insulation + SwirlHeat technology. Net weight not published.", source: "https://kenstar.in/products/maximus-3l-water-heater",
    prices: [
      { retailer: "Vijay Sales", mrp: 7490, price: 2949, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://www.vijaysales.com/p/245003/kenstar-3-litres-instant-water-heater-6-5-bar-pressure-ipx1-protection-swirlheat-technology-7-level-safety-shield-durable-and-non-corrosive-plastic-body-white" },
      { retailer: "Amazon India (Search)", mrp: 7490, price: 3299, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://www.amazon.in/s?k=Kenstar+Maximus+3L+Water+Heater" },
    ],
    photos: [],
  },
  {
    id: "hr-c1", brand: "Haier", model: "EI3V-C1 3L", sku: "EI3V-C1(W)-P", watts: 3000, pressure: "8.0 Bar", ipx: "IPX4", body: "ABS Shock-Proof", thermostat: "Bi-Capillary Twin Thermostat (TTS), ELCB", kit: "MUV valve, fasteners, mounting bracket", warranty: "3Y Prod / 5Y Tank / 3Y Elem", weightLb: 7.19, cert: "ISI / IPX4", verStatus: "Verified", w: 7.87, d: 8.66, h: 14.02, tank: "UMC Glass-Lined + Mg Anode", element: "Incoloy 800SS Alloy", safety: "MFV, Dual Overheat Proof, ELCB", notes: "8.0 Bar, European Mg Anode, TTS dual thermal cut-off. 3.26 kg net (some dealers list 4.0–4.5 kg).", source: "https://www.haier.com/in/water-heaters/water-heatersinstantwaterheaterei3v-c1-w-.shtml",
    prices: [
      { retailer: "IndiaMART", mrp: 6500, price: 2990, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://www.indiamart.com/proddetail/haier-instant-water-heater-3l-ei3v-2857065031612.html" },
      { retailer: "Amazon India (Search)", mrp: 6500, price: 3799, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://www.amazon.in/s?k=Haier+EI3V-C1+3L+Instant+Water+Heater" },
      { retailer: "Flipkart", mrp: 6500, price: 3850, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://www.flipkart.com/as/haier-ei3v-c1-i-p-3-l-instant-water-geyser/p/itm8f0ffd783861c" },
      { retailer: "Reliance Digital (Search)", mrp: 6500, price: 3990, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://www.reliancedigital.in/search?q=Haier%20EI3V-C1%203L" },
    ],
    photos: [],
  },
  {
    id: "us-neo", brand: "Usha", model: "Instafresh Neo 3L", sku: "US-IFNEO-3L", watts: 3000, pressure: "6.5 Bar", ipx: "IPX4", body: "ABS Rust-Proof", thermostat: "Auto Cut-off Thermostat, Overheat Protection", kit: "Wall bracket, fasteners, manual", warranty: "2Y Prod / 10Y Tank / 2Y Elem", weightLb: 5.29, cert: "ISI / IPX4", verStatus: "Verified", w: 7.87, d: 7.68, h: 13.58, tank: "SS304L Single-Weld", element: "Copper Heating Element", safety: "Auto Shutoff, Overheat Protection", notes: "Compact 3kW Usha model with 10Y tank warranty and IPX4. Official weight: 2.4 kg (5.29 lb).", source: "https://www.reliancedigital.in/product/usha-instafresh-neo-3-kw-3-l-instant-geyser-mifzuq-9654985",
    prices: [
      { retailer: "Reliance Digital", mrp: 4990, price: 3299, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://www.reliancedigital.in/product/usha-instafresh-neo-3-kw-3-l-instant-geyser-mifzuq-9654985" },
      { retailer: "Cayroshop", mrp: 4990, price: 3099, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://www.cayroshop.com/product?name=usha-insta-fresh-neo-3-l-instant-water-geyser-white&product_id=68cd2bcb8a6722a8d2af41ab" },
    ],
    photos: [],
  },
  {
    id: "vn-splash", brand: "Venus", model: "Splash Instant 3L", sku: "SPLASH-3L", watts: 3000, pressure: "6.0 Bar", ipx: "No IPX4", body: "ABS", thermostat: "Disc Thermostat / 90°C Cutout", kit: "Manual, wall kit", warranty: "2Y Prod / 5Y Tank / 2Y Elem", weightLb: null, cert: "ISI Certified", verStatus: "Verified", w: 7.87, d: 5.12, h: 11.81, tank: "Pure Copper / SS", element: "Copper", safety: "Multi-Function Valve", notes: 'Ultra-shallow 5.12" depth; 475.88 cu in bounding volume. Net weight not published.', source: "https://dir.indiamart.com/items/venus-3-l-instant-geyser-splash-instant-white-s190270.html",
    prices: [{ retailer: "IndiaMART", mrp: 3800, price: 3420, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://dir.indiamart.com/items/venus-3-l-instant-geyser-splash-instant-white-s190270.html" }],
    photos: [],
  },
  {
    id: "ao-forcenxt", brand: "AO Smith", model: "ForceNXT / MiniBot 3L", sku: "FORCENXT-003L", watts: 3000, pressure: "8.0 Bar", ipx: "No IPX4", body: "ABS Rust-Proof", thermostat: "Auto Cut-off", kit: "Manual, mounting kit", warranty: "1Y Prod / 5Y Tank / 2Y Elem", weightLb: 5.95, cert: "ISI Certified", verStatus: "Verified", w: 7.95, d: 7.09, h: 13.58, tank: "Blue Diamond Glass-Lined + Anode", element: "Glass-Coated Alloy", safety: "PRV, Thermal Cutout", notes: "Compact 8.0 Bar high-rise AO Smith unit. Official weight: 2.7 kg (5.95 lb, Smartprix/Desertcart).", source: "https://www.vijaysales.com/p/P172763/172764/ao-smith-minibot-3-ltr-3kw-geyser-white",
    prices: [{ retailer: "Vijay Sales", mrp: 6150, price: 4450, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://www.vijaysales.com/p/P172763/172764/ao-smith-minibot-3-ltr-3kw-geyser-white" }],
    photos: [],
  },
  {
    id: "rc-neo", brand: "Racold", model: "Pronto Neo 3L", sku: "PRONTO-NEO-3I", watts: 3000, pressure: "6.5 Bar", ipx: "No IPX4", body: "ABS Rust-Proof", thermostat: "Stem Thermostat + Cutout", kit: "Manual, warranty card", warranty: "2Y Prod / 5Y Tank / 2Y Elem", weightLb: 6.17, cert: "ISI Certified", verStatus: "Verified", w: 8.23, d: 8.23, h: 13.19, tank: "SS304 + PUF Insulation", element: "High Speed Copper", safety: "Anti-Backflow, 3-Safety Levels", notes: "Dense PUF insulation + fire retardant cable. Net weight: 2.8 kg (6.17 lb).", source: "https://mtechmart.com",
    prices: [
      { retailer: "MTechMart", mrp: 5199, price: 3851, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://mtechmart.com" },
      { retailer: "Amazon India (Search)", mrp: 5199, price: 3899, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://www.amazon.in/s?k=Racold+Pronto+Neo+3L+Instant+Water+Heater" },
    ],
    photos: [],
  },
  {
    id: "rc-stylo", brand: "Racold", model: "Pronto Stylo 3L", sku: "PRONTO-STYLO-3L", watts: 3000, pressure: "6.5 Bar", ipx: "Variant IPX4", body: "Rust-Proof ABS + PUF", thermostat: "Stem Thermostat & Cut-off, Anti-Siphon", kit: "Mounting kit, manual, warranty card", warranty: "2Y Prod / 5Y Tank / 2Y Elem", weightLb: 5.95, cert: "ISI / Variant IPX4", verStatus: "Verified", w: 8.23, d: 8.07, h: 13.19, tank: "SS304L + PUF Insulation", element: "High Speed Copper", safety: "3-Safety Levels, Anti-Siphon", notes: "20.9 × 20.5 × 33.5 cm. Variant IPX4. 2.7 kg (Girias) / 3.3 kg (Reliance Digital).", source: "https://www.racold.com",
    prices: [{ retailer: "Amazon India (Search)", mrp: 5299, price: 3393, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://www.amazon.in/s?k=Racold+Pronto+Stylo+3L+Instant+Water+Heater" }],
    photos: [],
  },
  {
    id: "hw-cyro", brand: "Hindware", model: "Atlantic Cyro 3L", sku: "521715", watts: 3000, pressure: "6.5 Bar", ipx: "No IPX4", body: "ABS", thermostat: "i-Thermostat Auto Cut-off", kit: "Manual, wall kit", warranty: "2Y Prod / 5Y Tank / 2Y Elem", weightLb: 6.61, cert: "ISI Certified", verStatus: "Verified", w: 8.23, d: 7.60, h: 12.44, tank: "Stainless Steel Inner", element: "Incoloy 800 Glass-Coated", safety: "Shield Safety, PRV", notes: "Compact Hindware unit with Incoloy 800 element. Weight: 3.0 kg (6.61 lb, IndustryBuying/Velan).", source: "https://www.croma.com/hindware-atlantic-cyro-3-litres-instant-water-geyser-3000-watts-521715-white-/p/267609",
    prices: [{ retailer: "Croma", mrp: 3950, price: 3499, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://www.croma.com/hindware-atlantic-cyro-3-litres-instant-water-geyser-3000-watts-521715-white-/p/267609" }],
    photos: [],
  },
  {
    id: "or-curve", brand: "Orient", model: "Instacurve 3L", sku: "OR-INSTACURVE-3L", watts: 3000, pressure: "6.5 Bar", ipx: "IPX4", body: "High-Strength Polymer", thermostat: "Thermostat & Thermal Cutout, MFV", kit: "Mounting bracket, fasteners", warranty: "2Y Prod / 5Y Tank / 2Y Elem", weightLb: 6.61, cert: "ISI / IPX4", verStatus: "Verified", w: 8.27, d: 8.66, h: 12.20, tank: "SS304 Stainless Steel", element: "Heavy Duty Copper", safety: "MFV, Anti-Siphon Protection", notes: "IPX4 splash-proof curved polymer cabinet. 3.0 kg (6.61 lb).", source: "https://orientelectric.com/products/instacurve-instant-water-heater-geyser",
    prices: [
      { retailer: "Brand Store", mrp: 4890, price: 2999, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://orientelectric.com/products/instacurve-instant-water-heater-geyser" },
      { retailer: "Flipkart (Search)", mrp: 4890, price: 3099, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://www.flipkart.com/search?q=Orient+Instacurve+3L+Instant+Water+Heater" },
      { retailer: "Amazon India (Search)", mrp: 4890, price: 3199, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://www.amazon.in/s?k=Orient+Instacurve+3L+Instant+Water+Heater" },
    ],
    photos: [],
  },
  {
    id: "us-fresh", brand: "Usha", model: "Insta Fresh 3L (4.5kW)", sku: "INSTAFRESH-4.5KW", watts: 4500, pressure: "6.5 Bar", ipx: "No IPX4", body: "ABS", thermostat: "Adjustable Thermostat", kit: "Manual, wall kit", warranty: "2Y Prod / 10Y Tank / 3Y Elem", weightLb: 6.83, cert: "ISI Certified", verStatus: "Verified", w: 8.43, d: 7.68, h: 13.98, tank: "SS304 Heavy Tank", element: "Copper Sheathed 4.5kW", safety: "Whirlflow Tech, Auto Shutoff", notes: "Fastest heating 4.5kW pick (~1.52 min for ΔT 30°C). Weight: 3.1 kg (6.83 lb, Reliance Digital).", source: "https://www.flipkart.com/usha-3-l-instant-water-geyser-instafresh-wine-silver/p/itmecd29105dd335",
    prices: [{ retailer: "Flipkart", mrp: 5990, price: 4130, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://www.flipkart.com/usha-3-l-instant-water-geyser-instafresh-wine-silver/p/itmecd29105dd335" }],
    photos: [],
  },
  {
    id: "us-line", brand: "Usha", model: "Instaline 3L", sku: "44761NL03AX426N", watts: 3000, pressure: "6.5 Bar", ipx: "IPX4", body: "ABS Rust-Proof", thermostat: "Auto Cut-off Thermostat, Safety Valve", kit: "Wall mounting kit, manual", warranty: "2Y Prod / 10Y Tank / 2Y Elem", weightLb: 6.72, cert: "ISI / IPX4", verStatus: "Verified", w: 8.46, d: 8.07, h: 13.98, tank: "SS304L Single-Weld", element: "Heavy Duty Copper", safety: "PRV, Thermal Cut-out, IPX4", notes: "Croma & myG verified 3kW model with 10Y tank warranty. Official weight: 3.05 kg (6.72 lb).", source: "https://www.croma.com/usha-instaline-3-litres-instant-water-geyser-3000-watts-44761nl03ax426n-white-/p/275444",
    prices: [{ retailer: "Croma", mrp: 5200, price: 3190, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://www.croma.com/usha-instaline-3-litres-instant-water-geyser-3000-watts-44761nl03ax426n-white-/p/275444" }],
    photos: [],
  },
  {
    id: "hr-pret", brand: "Haier", model: "EI3V-PRET 3L", sku: "EI3V-PRET-3.0KW-I", watts: 3000, pressure: "8.0 Bar", ipx: "IPX4", body: "ABS Shock-Proof", thermostat: "Bi-Capillary Dual Thermostat", kit: "MFV, mounting kit", warranty: "3Y Prod / 7Y Tank / 3Y Elem", weightLb: 7.30, cert: "ISI / IPX4", verStatus: "Verified", w: 8.54, d: 8.27, h: 12.99, tank: "UMC Glass-Lined + Mg Anode", element: "Incoloy 800SS Alloy", safety: "MFV, RSC Tech, IPX4", notes: 'Best overall pick (Variant A: 8.54" W). Weight: 3.31 kg (7.30 lb).', source: "https://www.haierindia.com/water-heaters/instant-water-heaters/haier-3l-isi-certified-instant-water-heater/ei3v-pret-3-0kw-i",
    prices: [
      { retailer: "Haier Direct", mrp: 6300, price: 3600, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://www.haierindia.com/water-heaters/instant-water-heaters/haier-3l-isi-certified-instant-water-heater/ei3v-pret-3-0kw-i" },
      { retailer: "Reliance Digital", mrp: 6300, price: 3799, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://www.reliancedigital.in/product/haier-pret-3-l-instant-geyser-white-ei3v-pret-mcxcpr-9285132" },
    ],
    photos: [],
  },
  {
    id: "ao-faston", brand: "AO Smith", model: "FastOn 3L", sku: "FASTON-3L", watts: 3000, pressure: "8.0 Bar", ipx: "IPX4", body: "ABS", thermostat: "Dual Stage Thermostat", kit: "Manual, wall kit", warranty: "2Y Prod / 5Y Tank / 2Y Elem", weightLb: 9.26, cert: "ISI / IPX4", verStatus: "Verified", w: 8.62, d: 8.23, h: 12.05, tank: "Blue Diamond Glass-Lined (2mm)", element: "Heavy Gauge Alloy", safety: "PRV, Thermal Cutout", notes: "2X tank thickness (2mm); official leaflet weight 4.2 kg (9.26 lb).", source: "https://www.aosmithindia.com/wp-content/uploads/2021/03/FastOn-Leaflet.pdf",
    prices: [
      { retailer: "Mahajan Electronics", mrp: 6800, price: 4999, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://mahajanelectronics.com/products/ao-smith-fast-on-3l-instant-water-geyser-black" },
      { retailer: "Amazon India (Search)", mrp: 6800, price: 5200, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://www.amazon.in/s?k=AO+Smith+FastOn+3L+Instant+Water+Heater" },
    ],
    photos: [],
  },
  {
    id: "hv-prime", brand: "Havells", model: "Instanio Prime 3L", sku: "GHWVNPUWCB03", watts: 3000, pressure: "8.0 Bar", ipx: "IPX4", body: "ABS Rust-Proof", thermostat: "High Precision Thermostat, MFV", kit: "2 flex pipes, wall mounting kit", warranty: "2Y Prod / 5Y Tank / 2Y Elem", weightLb: 9.70, cert: "ISI / IPX4", verStatus: "Verified", w: 8.62, d: 8.43, h: 13.86, tank: "Feroglas Coated Tank", element: "Incoloy Glass Coated", safety: "MFV, Color-Changing LED", notes: "8.0 Bar high-rise rated; Feroglas tank + Incoloy element. Net weight: 4.4 kg (9.70 lb, Reliance Digital).", source: "https://havells.com/reo/instanio-prime-instant-water-heater-geyser-ghwvnpuwcb03.html",
    prices: [
      { retailer: "Havells Studio", mrp: 6490, price: 3999, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://havells.com/reo/instanio-prime-instant-water-heater-geyser-ghwvnpuwcb03.html" },
      { retailer: "Flipkart (Search)", mrp: 6490, price: 4099, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://www.flipkart.com/search?q=Havells+Instanio+Prime+3L" },
      { retailer: "Reliance Digital", mrp: 6490, price: 4199, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://www.reliancedigital.in/product/havells-3-l-instanio-prime-instant-geyser-3-kw-mwywxu-11114653" },
      { retailer: "Croma (Search)", mrp: 6490, price: 4299, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://www.croma.com/searchB?q=Havells+Instanio+Prime+3L%3Arelevance" },
    ],
    photos: [],
  },
  {
    id: "cr-rjneo", brand: "Crompton", model: "Rapid Jet Neo 3L", sku: "RAPIDJET-NEO-3L", watts: 3000, pressure: "6.0 Bar", ipx: "No IPX4", body: "Rust-Proof ABS", thermostat: "Capillary Thermostat", kit: "Manual, wall kit", warranty: "2Y Prod / 5Y Tank / 4Y Elem", weightLb: 5.29, cert: "ISI Certified", verStatus: "Verified", w: 8.66, d: 7.87, h: 15.75, tank: "Food-Grade SS304 Tank", element: "Anti-Scale (2000 ppm)", safety: "4-Level Safety, Smart LED", notes: "Anti-scale heating element; 4Y element warranty. Weight: 2.4 kg (5.29 lb).", source: "https://mahajanelectronics.com/products/crompton-rapid-jet-neo-3l-instant-water-heater-white",
    prices: [
      { retailer: "Mahajan Elec", mrp: 4990, price: 2899, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://mahajanelectronics.com/products/crompton-rapid-jet-neo-3l-instant-water-heater-white" },
      { retailer: "Amazon India (Search)", mrp: 4990, price: 3399, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://www.amazon.in/s?k=Crompton+Rapid+Jet+Neo+3L" },
    ],
    photos: [],
  },
  {
    id: "or-edge", brand: "Orient", model: "Instaedge 3L", sku: "IWIE03VPS8M3-WW", watts: 3000, pressure: "8.0 Bar", ipx: "IPX4", body: "ABS Shock-Proof", thermostat: "Capillary Thermostat & Cutout", kit: "MFV, pair of connecting pipes, fasteners", warranty: "2Y Prod / 7Y Tank / 6Y Elem", weightLb: 8.38, cert: "ISI / IPX4", verStatus: "Verified", w: 8.66, d: 8.86, h: 12.99, tank: "Glassline Coated Tank", element: "Glassline Incoloy 840", safety: "Non-Ferrous MFV, IPX4, Anti-Siphon", notes: "Best warranty & build pick (7Y Tank / 6Y Element). Official weight: 3.8 kg (8.38 lb).", source: "https://orientelectric.com/products/instaedge-instant-water-heater-geyser",
    prices: [
      { retailer: "DPanda / ONDC", mrp: 8490, price: 4889, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://shop.dpanda.in/products/orient-electric-instaedge-3000w-instant-water-heater-geyser-with-led-indicator?product_id=602457" },
      { retailer: "Amazon India (Search)", mrp: 8490, price: 5199, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://www.amazon.in/s?k=Orient+Instaedge+3L+Instant+Water+Heater" },
    ],
    photos: [],
  },
  {
    id: "ao-instapod", brand: "AO Smith", model: "InstaPod 3L", sku: "INSTAPOD-3L", watts: 3000, pressure: "6.5 Bar", ipx: "No IPX4", body: "ABS", thermostat: "Auto Cut-off", kit: "Manual, wall kit", warranty: "2Y Prod / 5Y Tank / 2Y Elem", weightLb: 4.85, cert: "ISI Certified", verStatus: "Verified", w: 8.70, d: 8.66, h: 12.01, tank: "SS304L", element: "Copper", safety: "PRV, Thermal Cutout", notes: "22.1 × 22.0 × 30.5 cm compact AO Smith model. Official net weight: 2.2 kg (4.85 lb, Croma/Manual).", source: "https://www.aosmithindia.com/product/instapod-4-5kw/",
    prices: [{ retailer: "Amazon India (Search)", mrp: 5499, price: 3799, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://www.amazon.in/s?k=AO+Smith+InstaPod+3L+Instant+Water+Heater" }],
    photos: [],
  },
  {
    id: "hr-zyon", brand: "Haier", model: "EI3V-ZYON 3L", sku: "EI3V-ZYON (W)", watts: 3000, pressure: "8.0 Bar", ipx: "IPX4", body: "ABS Shock-Proof", thermostat: "Dual Twin Thermostats, MFV, Bacteria Proof", kit: "Mounting kit, manual", warranty: "2Y Prod / 5Y Tank / 2Y Elem", weightLb: 8.82, cert: "ISI / IPX4", verStatus: "Verified", w: 8.86, d: 8.03, h: 12.60, tank: "Glass-Lined UMC Tank", element: "Incoloy 800 Heating Gun", safety: "MFV Valve, Bacteria Proof System", notes: '8.0 Bar, IPX4 splash proof; widest qualifying model (<9.00"). Weight: 4.0 kg (8.82 lb).', source: "https://www.haier.com/in/water-heaters/water-heatersinstantwaterheaterei3v-zyon-w-.shtml",
    prices: [
      { retailer: "Haier MOP", mrp: 6000, price: 3050, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://www.haier.com/in/water-heaters/water-heatersinstantwaterheaterei3v-zyon-w-.shtml" },
      { retailer: "Amazon India (Search)", mrp: 6000, price: 3299, stock: "In Stock", date: GEYSER_VERIFY_DATE, url: "https://www.amazon.in/s?k=Haier+EI3V-ZYON+3L+Instant+Water+Heater" },
    ],
    photos: [],
  },
];
