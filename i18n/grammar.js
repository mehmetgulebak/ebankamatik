// Ülke adlarının artikelli/edatlı biçimleri (pt, fr, de, it). Ülke kodu → cinsiyet/sayı.
// m: eril, f: dişil, mp/fp: çoğul, 0: artikelsiz
const G = {
  pt: { US:"mp",GB:"m",DE:"f",FR:"f",ES:"f",IT:"f",NL:"mp",BE:"f",CH:"f",AT:"f",SE:"f",NO:"f",PL:"f",PT:"0",IE:"f",TR:"f",RU:"f",UA:"f",AE:"mp",SA:"f",QA:"m",IN:"f",PK:"m",BD:"m",PH:"fp",CN:"f",JP:"m",KR:"f",SG:"0",ID:"f",VN:"m",TH:"f",MY:"f",AU:"f",NZ:"f",CA:"m",MX:"m",BR:"m",AR:"f",CO:"f",NG:"f",EG:"m",MA:"m",ZA:"f",KE:"m",GH:"m" },
  fr: { US:"mp",GB:"m",DE:"f",FR:"f",ES:"f",IT:"f",NL:"mp",BE:"f",CH:"f",AT:"f",SE:"f",NO:"f",PL:"f",PT:"m",IE:"f",TR:"f",RU:"f",UA:"f",AE:"mp",SA:"f",QA:"m",IN:"f",PK:"m",BD:"m",PH:"fp",CN:"f",JP:"m",KR:"f",SG:"0",ID:"f",VN:"m",TH:"f",MY:"f",AU:"f",NZ:"f",CA:"m",MX:"m",BR:"m",AR:"f",CO:"f",NG:"m",EG:"f",MA:"m",ZA:"f",KE:"m",GH:"m" },
  it: { US:"mp",GB:"m",DE:"f",FR:"f",ES:"f",IT:"f",NL:"mp",BE:"m",CH:"f",AT:"f",SE:"f",NO:"f",PL:"f",PT:"m",IE:"f",TR:"f",RU:"f",UA:"f",AE:"mp",SA:"f",QA:"m",IN:"f",PK:"m",BD:"m",PH:"fp",CN:"f",JP:"m",KR:"f",SG:"0",ID:"f",VN:"m",TH:"f",MY:"f",AU:"f",NZ:"f",CA:"m",MX:"m",BR:"m",AR:"f",CO:"f",NG:"f",EG:"m",MA:"m",ZA:"m",KE:"m",GH:"m" },
  // Almanca: çoğu ülke artikelsiz; istisnalar
  de: { US:"pl",NL:"pl",PH:"pl",AE:"pl",TR:"f",CH:"f",UA:"f" }
};
const DE_DAT_PL = { US: "den Vereinigten Staaten", NL: "den Niederlanden", PH: "den Philippinen", AE: "den Vereinigten Arabischen Emiraten" };
const vowel = s => /^[aeiouhàâäéèêëîïôöùûüœæAEIOUHÀÂÄÉÈÊËÎÏÔÖÙÛÜŒÆ]/.test(s);

module.exports = function grammar(L, code, name) {
  if (L === "pt") {
    const g = G.pt[code] || "0";
    const art = { m: "o", f: "a", mp: "os", fp: "as", "0": "" }[g];
    return { de: g === "0" ? `de ${name}` : `d${art} ${name}`, para: g === "0" ? `para ${name}` : `para ${art} ${name}` };
  }
  if (L === "fr") {
    const g = G.fr[code] || "0", v = vowel(name);
    const de = g === "0" ? (v ? `d'${name}` : `de ${name}`) : g.endsWith("p") ? `des ${name}` : g === "f" || v ? (v ? `d'${name}` : `de ${name}`) : `du ${name}`;
    const en = g === "0" ? `à ${name}` : g.endsWith("p") ? `aux ${name}` : g === "f" || v ? `en ${name}` : `au ${name}`;
    const le = g === "0" ? name : g.endsWith("p") ? `les ${name}` : v ? `l'${name}` : g === "f" ? `la ${name}` : `le ${name}`;
    return { de, en, le };
  }
  if (L === "it") {
    const g = G.it[code] || "0", v = vowel(name);
    // dal Brasile / dall'India / dalla Germania / dagli Stati Uniti / dai Paesi Bassi / dalle Filippine
    const mp = /^(st|sp|sc|z|gn|ps|x|y)/i.test(name) || v ? "gli " : "i ";
    const art = { m: v ? "ll'" : "l ", f: v ? "ll'" : "lla ", mp, fp: "lle " };
    if (g === "0") return { da: `da ${name}`, a: `a ${name}` };
    return { da: `da${art[g]}${name}`, a: `a${art[g]}${name}` };
  }
  if (L === "de") {
    const g = G.de[code];
    if (g === "pl") return { aus: `aus ${DE_DAT_PL[code]}`, nach: `in die ${name}` };
    if (g === "f") return { aus: `aus der ${name}`, nach: `in die ${name}` };
    return { aus: `aus ${name}`, nach: `nach ${name}` };
  }
  return null;
};
