// GlobalTransfer statik site üreticisi — bağımlılık yok, Node 20+ (Intl ile ülke/para adları).
// Kullanım: node src/build.js [--langs en,tr] [--out dist]
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, "config.json"), "utf8"));
const COUNTRIES = JSON.parse(fs.readFileSync(path.join(ROOT, "data/countries.json"), "utf8"));
const { providers: PROVIDERS } = JSON.parse(fs.readFileSync(path.join(ROOT, "data/providers.json"), "utf8"));
// Sağlayıcı logoları: yonetim/ panelinde onaylanıp assets/saglayici/ altına yazılanlar (yoksa harf gösterilir)
const LOGOS = Object.fromEntries(PROVIDERS.map(p => [p.id, ["svg", "png", "webp"].map(e => `${p.id}.${e}`)
  .find(f => fs.existsSync(path.join(ROOT, "assets/saglayici", f)))]).filter(([, f]) => f).map(([id, f]) => [id, `/assets/saglayici/${f}`]));
const CORE = { ...require(path.join(ROOT, "i18n/strings.js")), ...require(path.join(ROOT, "i18n/more.js")) };
const EXTRA = require(path.join(ROOT, "i18n/extra.js"));
const LEGAL = require(path.join(ROOT, "i18n/legal.js"));
const LIVE = require(path.join(ROOT, "i18n/canli.js"));
const SEO = require(path.join(ROOT, "i18n/seo.js"));
const PAYOUT = JSON.parse(fs.readFileSync(path.join(ROOT, "data/payout.json"), "utf8"));
// Wise karşılaştırma verisindeki takma adlar → bizim sağlayıcı kimliklerimiz (ortaklık bağlantısı için)
// Kimlik v3 (assets/tasarim/ENTEGRASYON): sıra önemli, tokens ve tema style.css'ten sonra
const STYLES = `<link rel="stylesheet" href="/assets/style.css"><link rel="stylesheet" href="/assets/fonts.css"><link rel="stylesheet" href="/assets/tokens.css"><link rel="stylesheet" href="/assets/tema.css">
<link rel="preload" href="/assets/fonts/InterTight-latin.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="/assets/fonts/Inter-latin.woff2" as="font" type="font/woff2" crossorigin>`;
const ALIAS = { wise: "wise", remitly: "remitly", "world-remit": "worldremit", "western-union": "westernunion", moneygram: "moneygram", xe: "xe", revolut: "revolut", paysend: "paysend", ria: "ria", instarem: "instarem", skrill: "skrill" };
// Para birimine göre makul varsayılan gönderim tutarı
const DEFAULT_AMOUNT = { JPY: 100000, KRW: 1000000, IDR: 10000000, VND: 20000000, INR: 50000, PKR: 200000, BDT: 100000, PHP: 50000, NGN: 1000000, ARS: 1000000, COP: 3000000, EGP: 30000, KES: 100000, THB: 30000, RUB: 100000, UAH: 30000, TRY: 30000, MXN: 15000, BRL: 5000, ZAR: 15000, GHS: 10000, SEK: 10000, NOK: 10000, CNY: 5000, MAD: 10000, PLN: 4000, MYR: 4000, AED: 4000, SAR: 4000, QAR: 4000 };
const grammar = require(path.join(ROOT, "i18n/grammar.js"));
// Artikel/edat gerektiren dillerde kalıpları dilbilgisel biçimlere çevir (do Brasil, du Brésil, in die Türkei, dal Brasile)
const RX = {
  pt: [[/\bde \{from\}/g, "{fromDe}"], [/\bpara \{to\}/g, "{toPara}"]],
  fr: [[/\bdepuis \{from\}/g, "depuis {fromLe}"], [/\bde \{from\}/g, "{fromDe}"], [/\bvers \{to\}/g, "{toEn}"]],
  de: [[/\b(von|aus) \{from\}/g, "{fromAus}"], [/\bnach \{to\}/g, "{toNach}"]],
  it: [[/\bda \{from\}/g, "{fromDa}"], [/\ba \{to\}/g, "{toA}"]]
};

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > -1 ? process.argv[i + 1] : d; };
const LANGS = arg("--langs", cfg.langs.join(",")).split(",");
const T = Object.fromEntries(LANGS.map(L => {
  const o = { ...CORE[L], ...EXTRA[L] };
  for (const k of Object.keys(o)) if (typeof o[k] === "string" && !/Slug$/.test(k)) for (const [re, to] of RX[L] || []) o[k] = o[k].replace(re, to);
  return [L, o];
}));
const OUT = path.resolve(ROOT, arg("--out", "dist"));
const CODES = Object.keys(COUNTRIES);
const BRAND = cfg.brand;
const DEF = cfg.defaultLang;
const TODAY = new Date().toISOString().slice(0, 10);
const SANCTIONED_ORIGIN = ["RU", "IR", "SY", "KP", "CU"];
for (const L of LANGS) for (const k of ["title", "notice", "rank", "priv", "ad", "legal", "alt"]) if (!T[L][k]) throw new Error(`${L}: '${k}' metni eksik`);

// ---------- yardımcılar ----------
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const slugify = s => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ı/g, "i").replace(/ß/g, "ss").replace(/[đĐ]/g, "d")
  .replace(/[łŁ]/g, "l").replace(/[øØ]/g, "o").replace(/[æÆ]/g, "ae")
  .toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const flag = c => String.fromCodePoint(...[...c].map(ch => 0x1f1e6 + ch.charCodeAt(0) - 65));
const fill = (tpl, v) => tpl.replace(/\{(\w+)\}/g, (m, k) => (v[k] !== undefined ? v[k] : m));
const write = (rel, content) => { const f = path.join(OUT, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, content); };

// Türkçe ek uyumu: Almanya'dan / Fransa'ya / Krallık'tan / Devletleri'nden
function trSuffix(name, kind) {
  const low = name.toLocaleLowerCase("tr");
  const vowels = [...low].filter(ch => "aeıioöuü".includes(ch));
  const back = "aıou".includes(vowels[vowels.length - 1] || "a");
  const last = low[low.length - 1];
  if (/(leri|ları)$/.test(low)) return name + (kind === "abl" ? (back ? "'ndan" : "'nden") : (back ? "'na" : "'ne"));
  if (kind === "abl") return name + "'" + ("fstkçşhp".includes(last) ? "t" : "d") + (back ? "an" : "en");
  return name + "'" + ("aeıioöuü".includes(last) ? "y" : "") + (back ? "a" : "e");
}

// Dil başına ülke ve para birimi adları
const names = {};
for (const L of new Set([...LANGS, "en"])) {
  const rn = new Intl.DisplayNames([L], { type: "region" });
  const cn = new Intl.DisplayNames([L], { type: "currency" });
  names[L] = {};
  for (const c of CODES) names[L][c] = { name: rn.of(c), cur: COUNTRIES[c], curName: cn.of(COUNTRIES[c]) };
}
const cslug = (L, c) => slugify((T[L].latinSlug ? names[L] : names.en)[c].name);
const corridorPath = (L, f, t) => `/${L}/${fill(T[L].corridorSlug, { from: cslug(L, f), to: cslug(L, t) })}/`;
const hubPath = (L, f) => `/${L}/${fill(T[L].hubSlug, { from: cslug(L, f) })}/`;
const legalPath = L => `/${L}/legal/`;

// Güzergâh sayfası hangi dillerde var: İngilizce + iki ülkenin dilleri (insanlar kendi dilinde arar)
const CL = cfg.countryLangs;
const langsFor = (f, t) => LANGS.filter(L => L === DEF || (CL[f] || []).includes(L) || (CL[t] || []).includes(L));
const hasCorridor = (L, f, t) => langsFor(f, t).includes(L);
const corridorHref = (L, f, t) => corridorPath(hasCorridor(L, f, t) ? L : DEF, f, t);

// Güzergâhta hizmet veren sağlayıcılar (puana göre sıralı; komisyon sıralamaya girmez)
const SPEED = { minutes: 0, "minutes-2d": 1, "1-3d": 2 };
const FEE = { none: 0, low: 1, fixed: 2, medium: 3 };
function providersFor(f, t) {
  return PROVIDERS.filter(p => {
    const sends = p.sendFrom.includes(f) || (p.sendFrom.includes("*") && !SANCTIONED_ORIGIN.includes(f));
    const recv = p.receiveOnly ? p.receiveOnly.includes(t) : !p.receiveExclude.includes(t);
    return f !== t && sends && recv;
  }).sort((a, b) => (a.rateType === "mid" ? 0 : 1) - (b.rateType === "mid" ? 0 : 1) || FEE[a.fee] - FEE[b.fee] || SPEED[a.speed] - SPEED[b.speed]);
}

// ---------- şablon ----------
function vars(L, f, t, extra = {}) {
  const N = names[L];
  const v = { brand: BRAND, ...extra };
  if (f) Object.assign(v, { from: N[f].name, fc: N[f].cur, fcn: N[f].curName });
  if (t) Object.assign(v, { to: N[t].name, tc: N[t].cur, tcn: N[t].curName });
  if (L === "tr") { if (f) v.fromAbl = trSuffix(N[f].name, "abl"); if (t) v.toDat = trSuffix(N[t].name, "dat"); }
  if (RX[L]) {
    if (f) { const g = grammar(L, f, N[f].name); Object.assign(v, { fromDe: g.de, fromLe: g.le, fromAus: g.aus, fromDa: g.da }); }
    if (t) { const g = grammar(L, t, N[t].name); Object.assign(v, { toPara: g.para, toEn: g.en, toNach: g.nach, toA: g.a }); }
  }
  return v;
}

function layout({ L, title, desc, pathOf, alt = LANGS, body, jsonld = [] }) {
  const S = T[L];
  // Arama sonuçlarında kesilmesin: uzun başlıkta " – " sonrasını at
  if ([...title].length > 70 && title.includes(" – ")) title = title.split(" – ")[0];
  const canonical = cfg.domain + pathOf(L);
  const alts = alt.map(l => `<link rel="alternate" hreflang="${l}" href="${cfg.domain + pathOf(l)}">`).join("")
    + (alt.includes(DEF) ? `<link rel="alternate" hreflang="x-default" href="${cfg.domain + pathOf(DEF)}">` : "");
  const langMenu = alt.map(l => `<a href="${pathOf(l)}" hreflang="${l}" lang="${l}"${l === L ? ' aria-current="true"' : ""}>${T[l].label}</a>`).join("");
  return `<!DOCTYPE html><html lang="${L}" dir="${S.dir}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}"><link rel="canonical" href="${canonical}">${alts}
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${canonical}"><meta property="og:type" content="website"><meta property="og:site_name" content="${BRAND}"><meta property="og:locale" content="${L}">
<meta property="og:image" content="${cfg.domain}/assets/og/ebankamatik-og-1200x630.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#FFFFFF"><link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" href="/assets/icons/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/assets/icons/apple-touch-icon.png"><link rel="manifest" href="/assets/icons/site.webmanifest">
<link rel="preconnect" href="https://api.wise.com" crossorigin>${STYLES}
${jsonld.map(j => `<script type="application/ld+json">${JSON.stringify(j)}</script>`).join("")}
</head><body>
<header class="top"><div class="wrap row"><a class="logo" href="/${L}/"><img src="/assets/brand/ebankamatik-logo-renkli-acik-zemin.svg" alt="${BRAND}" width="160" height="30"></a>
<details class="lang"><summary>${S.label}</summary><nav>${langMenu}</nav></details></div></header>
<main>${body}</main>
<footer class="foot"><div class="wrap"><p class="disc">${esc(fill(S.notice, { brand: BRAND }))}</p>
<p class="disc">${esc(fill(S.disclosure, { brand: BRAND }))} ${esc(S.priv)}</p>
<p><a href="${legalPath(L)}">${esc(S.legal)}</a> · © ${new Date().getFullYear()} ${BRAND}. ${S.rights}</p></div></footer>
<script src="/assets/app.js" defer></script><script src="/assets/canli.js" defer></script></body></html>`;
}

function searchForm(L, f = "", t = "") {
  const S = T[L], N = names[L];
  const sorted = [...CODES].sort((a, b) => N[a].name.localeCompare(N[b].name, L));
  const opts = sel => sorted.map(c => `<option value="${c}"${c === sel ? " selected" : ""}>${flag(c)} ${esc(N[c].name)}</option>`).join("");
  return `<form class="search" data-lang="${L}">
<label><span>${S.from}</span><select name="from" required>${f ? "" : '<option value="" selected disabled>—</option>'}${opts(f)}</select></label>
<button type="button" class="swap" aria-label="⇄">⇄</button>
<label><span>${S.to}</span><select name="to" required>${t ? "" : '<option value="" selected disabled>—</option>'}${opts(t)}</select></label>
<button type="submit" class="cta">${S.compare}</button></form>`;
}

function providerCard(L, p, f, t, rank) {
  const S = T[L];
  const href = `/go/${p.id}/?from=${f}&to=${t}&lang=${L}`;
  return `<article class="card${rank === 0 ? " best" : ""}">
<div class="pname">${LOGOS[p.id] ? `<span class="plogo"><img src="${LOGOS[p.id]}" alt="" loading="lazy"></span>` : `<span class="mono">${esc(p.name.slice(0, 1))}</span>`}<div><h3>${esc(p.name)}</h3><small>${p.type.map(x => S.types[x]).join(" · ")}</small></div></div>
<dl><div><dt>${S.rate}</dt><dd>${S.rates[p.rateType]}</dd></div><div><dt>${S.fee}</dt><dd>${S.fees[p.fee]}</dd></div><div><dt>${S.speed}</dt><dd>${S.speeds[p.speed]}</dd></div></dl>
<div class="go-col"><a class="cta" href="${href}" rel="sponsored nofollow noopener" target="_blank">${esc(fill(S.go, { p: p.name }))} →</a><small class="ad">${esc(S.ad)}</small></div></article>`;
}

function liveBox(L, f, t, v) {
  const S = T[L], Z = LIVE[L] || LIVE.en;
  const ids = new Set(PROVIDERS.map(p => p.id));
  const aff = Object.fromEntries(Object.entries(ALIAS).filter(([, id]) => ids.has(id)));
  const logos = Object.fromEntries(Object.entries(aff).filter(([, id]) => LOGOS[id]).map(([a, id]) => [a, LOGOS[id]]));
  const i18n = { ...Z, rate: S.rate, fee: S.fee, go: S.go, ad: S.ad };
  return `<section class="live" data-lang="${L}" data-from="${f}" data-to="${t}" data-fc="${v.fc}" data-tc="${v.tc}" data-i18n="${esc(JSON.stringify(i18n))}" data-aff="${esc(JSON.stringify(aff))}" data-logos="${esc(JSON.stringify(logos))}">
<div class="live-head"><span class="dot"></span><b>${esc(Z.live)}</b><label><span>${esc(Z.amount)}</span><input type="number" inputmode="decimal" min="1" value="${DEFAULT_AMOUNT[v.fc] || 1000}"><em>${v.fc}</em></label><span class="mid"></span></div>
<div class="live-rows" aria-live="polite"><p class="muted">${esc(Z.loading)}</p></div>
<p class="src">${esc(Z.src)}</p></section>`;
}

function corridorPage(L, f, t) {
  const S = T[L];
  const list = providersFor(f, t);
  const v = vars(L, f, t, { n: list.length });
  const pathOf = l => corridorPath(l, f, t);
  const faq = [1, 2, 3].map(i => [fill(S["q" + i], v), fill(S["a" + i], v)]);
  const others = CODES.filter(c => c !== f && c !== t).sort((a, b) => providersFor(f, b).length - providersFor(f, a).length).slice(0, 12);
  const body = `<section class="hero small"><div class="wrap">
<nav class="crumbs"><a href="/${L}/">${S.home}</a> / <a href="${hubPath(L, f)}">${esc(names[L][f].name)}</a> / <span>${esc(names[L][t].name)}</span></nav>
<h1><span class="flags">${flag(f)}<i>→</i>${flag(t)}</span>${esc(fill(S.h1, v))}</h1>
<p class="lead">${esc(list.length ? fill(S.lead, v) : fill(S.none, v))}</p>
<div class="chips"><span>${v.fc} · ${esc(v.fcn)}</span><span>${v.tc} · ${esc(v.tcn)}</span></div>
${searchForm(L, f, t)}</div></section>
<section class="wrap list">
${list.length ? liveBox(L, f, t, v) : ""}
<aside class="notice" role="note"><strong>ⓘ</strong><p>${esc(fill(S.notice, v))}</p></aside>
<p class="alt">${esc(fill(S.alt, v))}</p>
${list.map((p, i) => providerCard(L, p, f, t, i)).join("")}
<p class="rank">${esc(S.rank)} <a href="${legalPath(L)}">${esc(S.legal)} →</a></p></section>
${rateBlock(L, f, t, v)}
<section class="wrap faq"><h2>${S.faq}</h2>${faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}</section>
<section class="wrap links"><h2>${esc(fill(S.allDest, v))}</h2><div class="grid">
<a href="${corridorHref(L, t, f)}">${flag(t)} → ${flag(f)} ${esc(names[L][t].name)} → ${esc(names[L][f].name)}</a>
${others.map(c => `<a href="${corridorHref(L, f, c)}">${flag(c)} ${esc(names[L][c].name)}</a>`).join("")}</div></section>`;
  const jsonld = [
    { "@context": "https://schema.org", "@type": "WebPage", name: fill(S.title, v), inLanguage: L, dateModified: TODAY, url: cfg.domain + pathOf(L) },
    ...(list.length ? [{ "@context": "https://schema.org", "@type": "ItemList", name: fill(S.h1, v), itemListElement: list.map((p, i) => ({ "@type": "ListItem", position: i + 1, name: p.name, url: p.site })) }] : []),
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: S.home, item: cfg.domain + `/${L}/` },
      { "@type": "ListItem", position: 2, name: names[L][f].name, item: cfg.domain + hubPath(L, f) },
      { "@type": "ListItem", position: 3, name: names[L][t].name, item: cfg.domain + pathOf(L) }] }
  ];
  return layout({ L, title: fill(S.title, v), desc: fill(S.desc, v), pathOf, alt: langsFor(f, t), body, jsonld });
}

function hubPage(L, f) {
  const S = T[L], v = vars(L, f);
  const dests = CODES.filter(c => c !== f).sort((a, b) => names[L][a].name.localeCompare(names[L][b].name, L));
  const body = `<section class="hero small"><div class="wrap">
<nav class="crumbs"><a href="/${L}/">${S.home}</a> / <span>${esc(names[L][f].name)}</span></nav>
<h1><span class="flags">${flag(f)}</span>${esc(fill(S.hubH1, v))}</h1><p class="lead">${esc(fill(S.hubLead, v))}</p>${searchForm(L, f)}</div></section>
<section class="wrap links"><div class="grid">${dests.map(c => `<a href="${corridorHref(L, f, c)}">${flag(c)} ${esc(names[L][c].name)} <b>${providersFor(f, c).length}</b></a>`).join("")}</div></section>`;
  return layout({ L, title: fill(S.hubTitle, v), desc: fill(S.hubLead, v), pathOf: l => hubPath(l, f), body });
}

function homePage(L) {
  const S = T[L];
  // Bu dilin kendi ülkelerinden çıkan güzergâhlar önce gelir
  const own = CODES.filter(c => (CL[c] || []).includes(L));
  const local = own.flatMap(f => CODES.filter(t => t !== f).sort((a, b) => providersFor(f, b).length - providersFor(f, a).length).slice(0, 8).map(t => [f, t]));
  const routes = [...local, ...cfg.popular].filter((r, i, a) => a.findIndex(x => x[0] === r[0] && x[1] === r[1]) === i).slice(0, 24);
  const body = `<section class="hero"><div class="wrap">
<h1>${fill(S.homeH1, {})}</h1><p class="lead">${esc(S.homeLead)}</p>${searchForm(L, own[0] || "")}</div></section>
<section class="wrap list"><aside class="notice" role="note"><strong>ⓘ</strong><p>${esc(fill(S.notice, { brand: BRAND }))}</p></aside></section>
<section class="wrap links"><h2>${S.popular}</h2><div class="grid">${routes.map(([f, t]) =>
    `<a href="${corridorHref(L, f, t)}">${flag(f)} → ${flag(t)} ${esc(names[L][f].name)} → ${esc(names[L][t].name)}</a>`).join("")}</div></section>
<section class="wrap links"><h2>${S.from}</h2><div class="grid">${[...CODES].sort((a, b) => names[L][a].name.localeCompare(names[L][b].name, L))
    .map(c => `<a href="${hubPath(L, c)}">${flag(c)} ${esc(names[L][c].name)}</a>`).join("")}</div></section>`;
  return layout({ L, title: fill(S.homeTitle, { brand: BRAND }), desc: S.homeLead, pathOf: l => `/${l}/`, body,
    jsonld: [{ "@context": "https://schema.org", "@type": "WebSite", name: BRAND, url: cfg.domain + `/${L}/`, inLanguage: L },
      { "@context": "https://schema.org", "@type": "Organization", name: BRAND, url: cfg.domain, logo: cfg.domain + "/assets/logo.svg" }] });
}

function legalPage(L) {
  const S = T[L];
  const own = !!LEGAL[L];
  const full0 = LEGAL[L] || LEGAL.en;
  const opMissing = Object.values(cfg.operator).some(x => /^\[/.test(x));
  // Şirket bilgisi girilmediyse künye bölümü gösterilmez; kalan bölümler 1'den numaralanır
  const full = { ...full0, sections: opMissing ? full0.sections.slice(1) : full0.sections };
  const v = { brand: BRAND, updated: TODAY, ...cfg.operator };
  if (/^\[/.test(v.email)) v.email = "info@" + new URL(cfg.domain).hostname;
  const body = `<section class="hero small"><div class="wrap"><nav class="crumbs"><a href="/${L}/">${S.home}</a> / <span>${esc(S.legal)}</span></nav>
<h1>${esc(S.legal)}</h1></div></section>
<section class="wrap legal"><aside class="notice" role="note"><strong>ⓘ</strong><p>${esc(fill(S.notice, v))}</p></aside>
<p><b>${esc(S.rank)}</b></p><p>${esc(S.priv)}</p><p>${esc(fill(S.disclosure, v))}</p>
<h2 lang="${own ? L : "en"}" dir="ltr">${esc(full.title)}${own ? "" : " (English)"}</h2>
<div lang="${own ? L : "en"}" dir="ltr">${full.sections.map(([h, p], i) => `<h3>${esc(h.replace(/^\d+\.\s*/, `${i + 1}. `))}</h3><p>${esc(fill(p, v))}</p>`).join("")}</div></section>`;
  return layout({ L, title: `${S.legal} – ${BRAND}`, desc: fill(S.notice, v).slice(0, 155), pathOf: legalPath, body });
}

// Yönlendirme sayfası: sağlayıcının ortaklık bağlantısına gider (indekslenmez)
function goPage(p) {
  const base = p.aff ? p.affiliateUrl.replace("{AFF}", encodeURIComponent(p.aff)) : p.site;
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(p.name)}</title><meta name="theme-color" content="#FFFFFF"><link rel="icon" href="/assets/icons/favicon.svg" type="image/svg+xml">${STYLES}</head>
<body class="go"><div class="go-box"><img src="/assets/logo.svg" alt="" width="40" height="40"><p id="m">→ ${esc(p.name)}</p><a id="l" class="cta" href="${esc(base)}" rel="sponsored nofollow">${esc(p.name)}</a><small id="n"></small></div>
<script>(function(){var q=new URLSearchParams(location.search),u=new URL(${JSON.stringify(base)});
"${cfg.utm}".split("&").forEach(function(kv){var a=kv.split("=");u.searchParams.set(a[0],a[1]);});
u.searchParams.set("utm_campaign",(q.get("from")||"").replace(/[^A-Z]/g,"")+"-"+(q.get("to")||"").replace(/[^A-Z]/g,""));
var R=${JSON.stringify(Object.fromEntries(LANGS.map(l => [l, [T[l].redirecting, fill(T[l].notice, { brand: BRAND })]])))},r=R[q.get("lang")]||R.en;
document.getElementById("m").textContent=r[0].replace("{p}",${JSON.stringify(p.name)});document.getElementById("n").textContent=r[1];
document.getElementById("l").href=u.toString();setTimeout(function(){location.replace(u.toString());},1500);})();</script></body></html>`;
}

// ---------- kurlar (derleme anında; sayfaya özgü güncel içerik) ----------
async function loadRates() {
  const cache = path.join(ROOT, "data/rates.json");
  try {
    const r = await fetch("https://open.er-api.com/v6/latest/USD");
    const j = await r.json();
    if (j.result !== "success") throw new Error(j.result);
    const out = { date: new Date(j.time_last_update_unix * 1000).toISOString().slice(0, 10), usd: j.rates };
    fs.writeFileSync(cache, JSON.stringify(out));
    return out;
  } catch (e) {
    console.warn("Kur çekilemedi, önbellek kullanılıyor:", e.message);
    return fs.existsSync(cache) ? JSON.parse(fs.readFileSync(cache, "utf8")) : null;
  }
}
let RATES = null;
const cross = (fc, tc) => RATES && RATES.usd[fc] && RATES.usd[tc] ? RATES.usd[tc] / RATES.usd[fc] : null;
const nice = x => { const e = Math.pow(10, Math.floor(Math.log10(x))); return Math.round(x / e) * e; };

function rateBlock(L, f, t, v) {
  const Q = SEO[L] || SEO.en, r = cross(v.fc, v.tc);
  const methods = PAYOUT[t];
  let html = "";
  if (r) {
    const base = DEFAULT_AMOUNT[v.fc] || 1000;
    const amounts = [...new Set([1, nice(base / 10), nice(base / 2), base, base * 5].filter(a => a > 0))];
    const n = (x, c) => new Intl.NumberFormat(L, { maximumFractionDigits: x >= 100 ? 0 : x >= 1 ? 2 : 4 }).format(x) + " " + c;
    const date = new Intl.DateTimeFormat(L, { dateStyle: "long" }).format(new Date(RATES.date));
    html += `<h2>${esc(fill(Q.rateTitle, v))}</h2><p class="bigrate">1 ${v.fc} = <b>${n(r, v.tc)}</b></p>
<table class="conv"><tbody>${amounts.map(a => `<tr><td>${n(a, v.fc)}</td><td>${n(a * r, v.tc)}</td></tr>`).join("")}</tbody></table>
<p class="src">${esc(fill(Q.asOf, { date }))}</p>`;
  }
  if (methods) html += `<p class="payout">${esc(fill(Q.payout, { ...v, methods: methods.join(", ") }))}</p>`;
  return html ? `<section class="wrap rates">${html}</section>` : "";
}

// ---------- üretim ----------
(async () => {
RATES = await loadRates();
fs.rmSync(OUT, { recursive: true, force: true });
// assets/tasarim/ Pantheon tasarım teslim klasörüdür (arşivler, iç notlar): yayına gitmez
fs.cpSync(path.join(ROOT, "assets"), path.join(OUT, "assets"), { recursive: true, filter: src => !src.startsWith(path.join(ROOT, "assets", "tasarim")) });
fs.copyFileSync(path.join(ROOT, "assets/icons/favicon.ico"), path.join(OUT, "favicon.ico"));
// Arama formu için yönlendirme verisi (sayfalara gömülmez, bir kez indirilir)
write("/assets/routes.json", JSON.stringify({
  def: DEF, countryLangs: CL,
  langs: Object.fromEntries(LANGS.map(L => [L, { pattern: T[L].corridorSlug, slugs: Object.fromEntries(CODES.map(c => [c, cslug(L, c)])) }]))
}));
const sitemaps = [];
let count = 0;
for (const L of LANGS) {
  const urls = [];
  const add = (p, html) => { write(p + "index.html", html); urls.push(cfg.domain + p); count++; };
  add(`/${L}/`, homePage(L));
  add(legalPath(L), legalPage(L));
  for (const f of CODES) {
    add(hubPath(L, f), hubPage(L, f));
    for (const t of CODES) if (f !== t && hasCorridor(L, f, t)) add(corridorPath(L, f, t), corridorPage(L, f, t));
  }
  write(`/sitemap-${L}.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(u => `<url><loc>${u}</loc><lastmod>${TODAY}</lastmod></url>`).join("")}</urlset>`);
  sitemaps.push(`${cfg.domain}/sitemap-${L}.xml`);
}
for (const p of PROVIDERS) write(`/go/${p.id}/index.html`, goPage(p));
write("/sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${sitemaps.map(s => `<sitemap><loc>${s}</loc></sitemap>`).join("")}</sitemapindex>`);
write("/robots.txt", `User-agent: *\nAllow: /\nDisallow: /go/\nSitemap: ${cfg.domain}/sitemap.xml\n`);
// Kök: tarayıcı diline göre yönlendir
write("/index.html", `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${BRAND}</title><link rel="canonical" href="${cfg.domain}/${DEF}/">
${LANGS.map(l => `<link rel="alternate" hreflang="${l}" href="${cfg.domain}/${l}/">`).join("")}<link rel="alternate" hreflang="x-default" href="${cfg.domain}/${DEF}/">
<script>var L=${JSON.stringify(LANGS)},n=(navigator.language||"en").toLowerCase(),m={no:"nb",tl:"fil"},c=n.split("-")[0];c=m[c]||c;location.replace("/"+(L.indexOf(c)>-1?c:"${DEF}")+"/");</script></head>
<body>${LANGS.map(l => `<a href="/${l}/">${T[l].label}</a>`).join(" · ")}</body></html>`);
// 404: GitHub Pages bilinmeyen her adreste bunu gösterir; dil yoldan ya da tarayıcıdan seçilir
write("/404.html", `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Page not found – ${BRAND}</title><meta name="theme-color" content="#FFFFFF"><link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" href="/assets/icons/favicon.svg" type="image/svg+xml">${STYLES}</head>
<body class="go"><div class="go-box"><a href="/${DEF}/"><img src="/assets/brand/ebankamatik-logo-renkli-acik-zemin.svg" alt="${BRAND}" width="160" height="30"></a>
<h1>404</h1><p>Page not found.</p><a id="h" class="cta" href="/${DEF}/">${esc(T[DEF].home || "Home")}</a>
<small>${LANGS.map(l => `<a href="/${l}/" hreflang="${l}" lang="${l}">${T[l].label}</a>`).join(" · ")}</small></div>
<script>(function(){var L=${JSON.stringify(LANGS)},m={no:"nb",tl:"fil"},s=location.pathname.split("/")[1],n=(navigator.language||"en").toLowerCase().split("-")[0];n=m[n]||n;
var c=L.indexOf(s)>-1?s:(L.indexOf(n)>-1?n:"${DEF}"),H=${JSON.stringify(Object.fromEntries(LANGS.map(l => [l, T[l].home || T[DEF].home || "Home"])))},h=document.getElementById("h");h.href="/"+c+"/";h.textContent=H[c];h.lang=c;})();</script></body></html>`);
write("/CNAME", new URL(cfg.domain).hostname + "\n");
write("/.nojekyll", "");
write(`/${cfg.indexNowKey}.txt`, cfg.indexNowKey);
write("/llms.txt", `# ${BRAND}\n\n> Independent, free comparison of international money transfer providers for ${CODES.length} countries in ${LANGS.length} languages. Not a bank; never holds money. Live prices from Wise comparison data; mid-market rates updated daily.\n\n- Sitemap: ${cfg.domain}/sitemap.xml\n- Legal & ranking method: ${cfg.domain}/en/legal/\n`);
console.log(`${count} sayfa, ${LANGS.length} dil → ${OUT}`);
})();
