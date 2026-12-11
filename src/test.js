// Site testleri: node src/test.js  (önce node src/build.js)
// Kırık iç bağlantı, hreflang/canonical tutarlılığı, şema geçerliliği, doldurulmamış yer tutucu,
// yinelenen başlık/açıklama, başlık/açıklama uzunluğu, eksik h1/lang/dir, sayfa boyutu.
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..");
const DIST = path.join(ROOT, "dist");
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, "config.json"), "utf8"));

const files = [];
(function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); e.isDirectory() ? walk(p) : e.name === "index.html" && files.push(p); } })(DIST);

const errs = {}; const add = (k, m) => (errs[k] = errs[k] || []).push(m);
const exists = u => {
  const p = decodeURIComponent(u.split(/[?#]/)[0]);
  const f = path.join(DIST, p);
  return fs.existsSync(f) && (fs.statSync(f).isFile() || fs.existsSync(path.join(f, "index.html")));
};
const seen = new Map(); const assetOk = u => { if (!seen.has(u)) seen.set(u, exists(u)); return seen.get(u); };
const titles = new Map(), descs = new Map();
let maxSize = 0, maxFile = "";
const strip = h => h.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<style[\s\S]*?<\/style>/g, "").replace(/<[^>]+>/g, " ");

for (const f of files) {
  const rel = "/" + path.relative(DIST, path.dirname(f)).split(path.sep).join("/") + (f === path.join(DIST, "index.html") ? "" : "/");
  const h = fs.readFileSync(f, "utf8");
  if (h.length > maxSize) { maxSize = h.length; maxFile = rel; }
  const isGo = rel.startsWith("/go/"), isRoot = rel === "/";
  // iç bağlantılar
  for (const m of h.matchAll(/href="(\/[^"]*)"/g)) if (!exists(m[1])) add("kırık bağlantı", `${rel} → ${m[1]}`);
  for (const m of h.matchAll(/src="(\/[^"]*)"/g)) if (!exists(m[1])) add("kırık kaynak", `${rel} → ${m[1]}`);
  for (const m of new Set(h.match(/\/assets\/[A-Za-z0-9._\/-]+\.[a-z0-9]+/g) || [])) if (!assetOk(m)) add("kırık varlık yolu", `${rel} → ${m}`);
  if (isGo || isRoot) continue;
  // hreflang / canonical
  const canon = (h.match(/rel="canonical" href="([^"]+)"/) || [])[1];
  if (!canon) add("canonical yok", rel); else if (canon !== cfg.domain + rel) add("canonical uyuşmuyor", `${rel} ≠ ${canon}`);
  const alts = [...h.matchAll(/hreflang="([^"]+)" href="([^"]+)"/g)];
  const lang = (h.match(/<html lang="([^"]+)"/) || [])[1];
  if (!alts.some(a => a[1] === lang)) add("kendine hreflang yok", rel);
  for (const [, , u] of alts) if (!exists(u.replace(cfg.domain, ""))) add("hreflang hedefi yok", `${rel} → ${u}`);
  if (!/ dir="(ltr|rtl)"/.test(h)) add("dir yok", rel);
  // başlık, açıklama, h1
  const t = (h.match(/<title>([^<]*)<\/title>/) || [])[1] || "";
  const d = (h.match(/name="description" content="([^"]*)"/) || [])[1] || "";
  if (!t) add("başlık yok", rel); if (!d) add("açıklama yok", rel);
  if ([...t].length > 75) add("başlık uzun (>75)", `${rel} (${[...t].length})`);
  if ([...d].length > 200) add("açıklama uzun (>200)", `${rel} (${[...d].length})`);
  if ((h.match(/<h1[ >]/g) || []).length !== 1) add("h1 sayısı ≠ 1", rel);
  titles.set(t, [...(titles.get(t) || []), rel]); descs.set(d, [...(descs.get(d) || []), rel]);
  // yer tutucu / bozuk değer
  const text = strip(h);
  const bad = text.match(/\{[a-zA-Z]+\}|undefined|NaN|\[object|\[ŞİRKET|\[ADRES|\[E-POSTA/);
  if (bad) add("bozuk metin", `${rel}: ${bad[0]}`);
  // JSON-LD
  for (const m of h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) { try { JSON.parse(m[1]); } catch (e) { add("şema bozuk", rel); } }
}
for (const [t, r] of titles) if (r.length > 1) add("yinelenen başlık", `${t} ← ${r.slice(0, 3).join(", ")}${r.length > 3 ? " …" : ""}`);
for (const [d, r] of descs) if (r.length > 1) add("yinelenen açıklama", `${d.slice(0, 60)}… ← ${r.length} sayfa`);

// site haritaları
const idx = fs.readFileSync(path.join(DIST, "sitemap.xml"), "utf8");
let smCount = 0;
for (const m of idx.matchAll(/<loc>([^<]+)<\/loc>/g)) {
  const sm = fs.readFileSync(path.join(DIST, m[1].replace(cfg.domain, "")), "utf8");
  for (const u of sm.matchAll(/<loc>([^<]+)<\/loc>/g)) { smCount++; if (!exists(u[1].replace(cfg.domain, ""))) add("site haritasında olmayan sayfa", u[1]); }
}
// 404 sayfası, CSS içi yollar, simge listesi, yayına gitmemesi gerekenler
const nf = path.join(DIST, "404.html");
if (!fs.existsSync(nf)) add("404.html yok", "");
else {
  const h = fs.readFileSync(nf, "utf8");
  if (!/name="robots" content="noindex/.test(h)) add("404 indekslenebilir", "");
  for (const m of h.matchAll(/(?:href|src)="(\/[^"]*)"/g)) if (!exists(m[1])) add("kırık bağlantı", `/404.html → ${m[1]}`);
}
for (const f of fs.readdirSync(path.join(DIST, "assets")).filter(n => n.endsWith(".css"))) {
  const css = fs.readFileSync(path.join(DIST, "assets", f), "utf8");
  for (const m of css.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)) {
    if (/^(data:|https?:|#)/.test(m[1])) continue;
    const u = m[1].startsWith("/") ? m[1] : "/assets/" + m[1];
    if (!exists(path.posix.normalize(u))) add("CSS'te kırık yol", `${f} → ${m[1]}`);
  }
}
const mf = path.join(DIST, "assets/icons/site.webmanifest");
if (fs.existsSync(mf)) for (const i of JSON.parse(fs.readFileSync(mf, "utf8")).icons || []) {
  const u = i.src.startsWith("/") ? i.src : "/assets/icons/" + i.src;
  if (!exists(u)) add("simge listesinde kırık yol", i.src);
}
if (!fs.existsSync(path.join(DIST, "favicon.ico"))) add("favicon.ico yok", "");
if (fs.existsSync(path.join(DIST, "assets/tasarim"))) add("tasarım klasörü yayında", "dist/assets/tasarim");
if (fs.existsSync(path.join(DIST, "yonetim"))) add("yönetim paneli yayında", "dist/yonetim");
if (!fs.existsSync(path.join(DIST, "CNAME"))) add("CNAME yok", "");
if (!fs.existsSync(path.join(DIST, cfg.indexNowKey + ".txt"))) add("IndexNow anahtarı yok", "");

console.log(`${files.length} sayfa tarandı · site haritasında ${smCount} adres · en büyük sayfa ${(maxSize / 1024).toFixed(1)} KB (${maxFile})`);
const keys = Object.keys(errs);
if (!keys.length) { console.log("✓ Tüm testler geçti"); process.exit(0); }
for (const k of keys) { console.log(`✗ ${k}: ${errs[k].length}`); for (const m of errs[k].slice(0, 5)) console.log("   ", m); }
process.exit(1);
