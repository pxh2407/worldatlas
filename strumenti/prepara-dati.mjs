// Rigenera data/mappa.json e data/paesi.json dai dataset pubblici.
// Uso:  npm i d3-geo mapshaper   poi   node strumenti/prepara-dati.mjs countries.geojson countries.json
// (i due file si scaricano da datasets/geo-countries e mledoze/countries, indirizzi in CLAUDE.md)
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { geoMercator, geoPath } from "d3-geo";
import mapshaper from "mapshaper";
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "data");
const TOLL = 0.05;        // semplificazione, in unita' della mappa 900x500 (a zoom 400% e' circa 1/4 di pixel)
const PICCOLO = 4;        // i Paesi piu' piccoli di cosi' restano al dettaglio originale
const geo = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const paesi = JSON.parse(fs.readFileSync(process.argv[3], "utf8"));

// Stessa identica proiezione dell'app: tutto combacia con scritte dei mari e vista iniziale
const gp = geoPath(geoMercator().fitSize([900, 500], geo));
const orig = geo.features.map((f) => gp(f) || "");
const anelli = (d) => d.split("M").slice(1).map((s) => s.replace("Z", "").split("L").map((p) => p.split(",").map(Number)));
const planare = { type: "FeatureCollection", features: orig.map((d, i) => ({
  type: "Feature", properties: { i },
  geometry: { type: "MultiLineString", coordinates: anelli(d).filter((r) => r.length > 2).map((r) => [...r, r[0]]) } })) };
// Semplificazione "topologica": i confini in comune restano identici per i due Paesi vicini
const res = await mapshaper.applyCommands(`-i p.json -simplify dp interval=${TOLL} planar -o out.json format=geojson`, { "p.json": planare });
const fc = JSON.parse(res["out.json"]);
const sempl = new Map(fc.features.map((f) => [f.properties.i, f.geometry]));

function n(v, dec) { return String(v / 10 ** dec).replace(/^(-?)0\./, "$1."); }
function scrivi(rings, dec) {
  const k = 10 ** dec; let s = "";
  for (const r of rings) {
    const q = r.map((p) => [Math.round(p[0] * k), Math.round(p[1] * k)]);
    if (q.length > 1 && q[0][0] === q.at(-1)[0] && q[0][1] === q.at(-1)[1]) q.pop();
    let [x, y] = q[0], t = "", c = 0;
    for (const [a, b] of q.slice(1)) {
      if (a === x && b === y) continue;
      const dx = n(a - x, dec), dy = n(b - y, dec);
      t += (c && dx[0] !== "-" ? " " : "") + dx + (dy[0] === "-" ? "" : " ") + dy; c++; x = a; y = b;
    }
    if (c < 2) continue;
    s += "M" + n(q[0][0], dec) + " " + n(q[0][1], dec) + "l" + t + "z";
  }
  return s;
}
const ISOLETTA = 0.3;     // le isolette sotto questa misura restano tutte, ridotte ai 4 punti estremi
function misura(r) {
  const X = r.map((p) => p[0]), Y = r.map((p) => p[1]);
  return Math.max(Math.max(...X) - Math.min(...X), Math.max(...Y) - Math.min(...Y));
}
function estremi(r) {
  const idx = new Set();
  for (const k of [0, 1]) for (const segno of [1, -1]) {
    let m = 0; r.forEach((p, j) => { if (p[k] * segno < r[m][k] * segno) m = j; }); idx.add(m);
  }
  if (idx.size < 3) idx.add(0).add(Math.floor(r.length / 2)).add(Math.floor(r.length / 4));
  return [...idx].sort((a, b) => a - b).map((j) => r[j]);
}
let piccoli = 0;
const features = geo.features.map((f, i) => {
  const src = anelli(orig[i]);
  let a = 1e9, b = 1e9, c = -1e9, e = -1e9;
  for (const r of src) for (const [x, y] of r) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); e = Math.max(e, y); }
  let d = "";
  if (Math.max(c - a, e - b) >= PICCOLO) {
    const g = sempl.get(i);
    const grandi = g ? (g.type === "LineString" ? [g.coordinates] : g.coordinates) : [];
    d = scrivi(grandi.filter((r) => misura(r) >= ISOLETTA), 2)
      + scrivi(src.filter((r) => r.length > 2 && misura(r) < ISOLETTA).map(estremi), 3);
  }
  if (!d) { piccoli++; d = scrivi(src, 3) || orig[i]; }
  const p = f.properties;
  return { type: "Feature", properties: { name: p.name, "ISO3166-1-Alpha-3": p["ISO3166-1-Alpha-3"] }, geometry: null, d };
});
const CAMPI = ["cca2", "cca3", "independent", "unMember", "currencies", "idd", "capital", "altSpellings", "region", "subregion", "languages", "borders", "area", "tld", "timezones", "population"];
const ridotti = paesi.map((c) => {
  const o = { name: { common: c.name.common, official: c.name.official } };
  for (const k of CAMPI) if (c[k] !== undefined) o[k] = c[k];
  if (c.translations && c.translations.ita) o.translations = { ita: c.translations.ita };
  return o;
});
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, "mappa.json"), JSON.stringify({ type: "FeatureCollection", features }));
fs.writeFileSync(path.join(OUT, "paesi.json"), JSON.stringify(ridotti));
console.log(`${features.length} forme (${piccoli} al dettaglio originale), ${ridotti.length} Paesi`);
