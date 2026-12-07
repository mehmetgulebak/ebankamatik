// Kaynak dosyaları git kullanmadan GitHub API (gh) ile depoya yükler; siteyi GitHub Actions derler.
// Kullanım: node src/yukle.js   (gh oturumu açık olmalı)
const { execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..");
const REPO = "mehmetgulebak/ebankamatik";
const FILES = [
  "config.json", "data/countries.json", "data/providers.json", "data/payout.json", "data/rates.json",
  "i18n/strings.js", "i18n/more.js", "i18n/extra.js", "i18n/legal.js", "i18n/grammar.js", "i18n/canli.js", "i18n/seo.js",
  "assets/style.css", "assets/app.js", "assets/canli.js", "assets/logo.svg", "src/build.js", "src/serve.js", "src/yukle.js", "src/test.js",
  "ORTAKLIKLAR.md", "YASAL.md", ".github/workflows/yayin.yml" // iş akışı en sonda: tek derleme tetiklensin
];
const gh = (args, input) => execFileSync("gh", args, { input, encoding: "utf8", stdio: ["pipe", "pipe", "pipe"] });
for (const f of FILES) {
  const content = fs.readFileSync(path.join(ROOT, f)).toString("base64");
  let sha;
  try { sha = JSON.parse(gh(["api", `repos/${REPO}/contents/${f}`])).sha; } catch (e) { /* yeni dosya */ }
  const cur = sha && Buffer.from(JSON.parse(gh(["api", `repos/${REPO}/contents/${f}`])).content, "base64").toString("base64");
  if (cur === content) { console.log("aynı  ", f); continue; }
  gh(["api", "-X", "PUT", `repos/${REPO}/contents/${f}`, "--input", "-"], JSON.stringify({ message: `Güncelle ${f}`, content, ...(sha ? { sha } : {}) }));
  console.log("yüklendi", f);
}
