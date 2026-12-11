// Kaynak dosyaları git kullanmadan GitHub API (gh) ile depoya TEK commit olarak yükler.
// Siteyi GitHub Actions derler, test eder ve GitHub Pages'e (ebankamatik.com) yayınlar.
//
// Kullanım (gh oturumu açık olmalı: gh auth status):
//   node src/yukle.js --dene           gidecek dosyaları listeler, hiçbir şey göndermez
//   node src/yukle.js                  değişen dosyaları tek commit'te gönderir, yayın bitene kadar izler
//   node src/yukle.js --mesaj "..."    commit mesajını sen ver
//   node src/yukle.js --beklemeden     gönderir, Actions'ı izlemez
//
// Gitmeyenler: yonetim/ (yerel sağlayıcı paneli), dist/ (Actions yeniden üretir),
// assets/tasarim/ (Pantheon tasarım teslim klasörü), PANTHEON-AGENT-BRIEF.md, yayinla.sh.
// Uzakta olup yerelde olmayan dosya silinmez, yalnız uyarı verilir.
const { execFile } = require("child_process");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const REPO = "mehmetgulebak/ebankamatik";
const BRANCH = "main";
const ROOTS = ["config.json", "data", "i18n", "src", "assets", "ORTAKLIKLAR.md", "YASAL.md", ".github/workflows/yayin.yml"];
const SKIP = [/^assets\/tasarim(\/|$)/, /(^|\/)\.DS_Store$/, /(^|\/)\._/, /(^|\/)Thumbs\.db$/];
const MAX = 50 * 1024 * 1024; // GitHub dosya sınırı 100 MB; yanlışlıkla büyük dosya gitmesin

const arg = process.argv.slice(2);
const DENE = arg.includes("--dene");
const BEKLE = !arg.includes("--beklemeden");
const MESAJ = arg.includes("--mesaj") ? arg[arg.indexOf("--mesaj") + 1] : null;

const skip = rel => SKIP.some(r => r.test(rel));
function walk(rel) {
  const abs = path.join(ROOT, rel);
  if (!fs.existsSync(abs) || skip(rel)) return [];
  if (fs.statSync(abs).isFile()) return [rel];
  return fs.readdirSync(abs).sort().flatMap(n => walk(rel + "/" + n));
}
const blobSha = buf => crypto.createHash("sha1").update(`blob ${buf.length}\0`).update(buf).digest("hex");
const kb = n => (n / 1024).toFixed(n < 10240 ? 1 : 0) + " KB";
const sleep = ms => new Promise(r => setTimeout(r, ms));

function gh(args, body) {
  return new Promise((resolve, reject) => {
    const p = execFile("gh", ["api", ...args, ...(body ? ["--input", "-"] : [])], { maxBuffer: 64 << 20 }, (err, out, errOut) => {
      if (err) return reject(new Error(`gh api ${args.join(" ")}: ${(errOut || err.message).trim()}`));
      resolve(out ? JSON.parse(out) : null);
    });
    if (body) p.stdin.end(JSON.stringify(body));
  });
}

(async () => {
  // 1. Yerel dosyalar
  const local = ROOTS.flatMap(walk).map(rel => {
    const buf = fs.readFileSync(path.join(ROOT, rel));
    if (buf.length > MAX) throw new Error(`${rel} çok büyük (${kb(buf.length)})`);
    return { rel, buf, sha: blobSha(buf) };
  });

  // 2. Uzak dalın son hâli
  const head = (await gh([`repos/${REPO}/git/ref/heads/${BRANCH}`])).object.sha;
  const headCommit = await gh([`repos/${REPO}/git/commits/${head}`]);
  const tree = await gh([`repos/${REPO}/git/trees/${headCommit.tree.sha}?recursive=1`]);
  if (tree.truncated) throw new Error("Uzak ağaç kesik döndü; dosya sayısı çok fazla.");
  const remote = new Map(tree.tree.filter(e => e.type === "blob").map(e => [e.path, e.sha]));

  // 3. Fark
  const yeni = local.filter(f => !remote.has(f.rel));
  const degisen = local.filter(f => remote.has(f.rel) && remote.get(f.rel) !== f.sha);
  const gidecek = [...yeni, ...degisen];
  const yerelSet = new Set(local.map(f => f.rel));
  const yonetilen = p => ROOTS.some(r => p === r || p.startsWith(r + "/"));
  const fazla = [...remote.keys()].filter(p => yonetilen(p) && !yerelSet.has(p) && !skip(p));

  console.log(`Depo ${REPO} (${BRANCH} @ ${head.slice(0, 7)}, ${headCommit.committer.date})`);
  console.log(`Yerel ${local.length} dosya: ${yeni.length} yeni, ${degisen.length} değişmiş, ${local.length - gidecek.length} aynı.`);
  for (const f of yeni) console.log(`  + ${f.rel}  ${kb(f.buf.length)}`);
  for (const f of degisen) console.log(`  ~ ${f.rel}  ${kb(f.buf.length)}`);
  if (fazla.length) {
    console.log(`Uzakta olup yerelde olmayan ${fazla.length} dosya (silinmez, yerinde kalır):`);
    for (const p of fazla) console.log(`  ? ${p}`);
  }
  const toplam = gidecek.reduce((s, f) => s + f.buf.length, 0);
  if (!gidecek.length) { console.log("Gönderilecek değişiklik yok."); return; }
  console.log(`Gidecek: ${gidecek.length} dosya, ${kb(toplam)}.`);
  if (DENE) { console.log("--dene: hiçbir şey gönderilmedi."); return; }

  // 4. Blob'lar
  const entries = [];
  let i = 0;
  for (const f of gidecek) {
    const b = await gh([`repos/${REPO}/git/blobs`], { content: f.buf.toString("base64"), encoding: "base64" });
    if (b.sha !== f.sha) throw new Error(`${f.rel}: GitHub farklı özet döndü (${b.sha} ≠ ${f.sha})`);
    entries.push({ path: f.rel, mode: "100644", type: "blob", sha: b.sha });
    process.stdout.write(`\r  yükleniyor ${++i}/${gidecek.length}`);
  }
  process.stdout.write("\n");

  // 5. Ağaç, commit, dal (tek commit → tek derleme)
  const newTree = await gh([`repos/${REPO}/git/trees`], { base_tree: headCommit.tree.sha, tree: entries });
  const message = MESAJ || `Yayın ${new Date().toISOString().slice(0, 16).replace("T", " ")}: ${yeni.length} yeni, ${degisen.length} değişen dosya`;
  const commit = await gh([`repos/${REPO}/git/commits`], { message, tree: newTree.sha, parents: [head] });
  try {
    await gh(["-X", "PATCH", `repos/${REPO}/git/refs/heads/${BRANCH}`], { sha: commit.sha, force: false });
  } catch (e) {
    throw new Error(`Dal güncellenemedi; bu arada depoya başka bir şey gönderilmiş olabilir. Yeniden çalıştır.\n${e.message}`);
  }
  console.log(`Gönderildi: ${commit.html_url}`);

  // 6. GitHub Actions: derle → test → yayınla
  if (!BEKLE) { console.log(`Yayın durumu: https://github.com/${REPO}/actions`); return; }
  console.log("GitHub Actions derliyor (genelde 3–6 dk)…");
  let run, son = "";
  for (let t = 0; t < 120; t++) { // en çok ~20 dk
    await sleep(10000);
    const runs = await gh([`repos/${REPO}/actions/runs?head_sha=${commit.sha}&per_page=5`]).catch(() => null);
    run = runs && runs.workflow_runs && runs.workflow_runs[0];
    if (!run) continue;
    const durum = `${run.status}${run.conclusion ? " / " + run.conclusion : ""}`;
    if (durum !== son) { console.log(`  ${durum}`); son = durum; }
    if (run.status === "completed") break;
  }
  if (!run) { console.log(`İş akışı başlamadı görünüyor: https://github.com/${REPO}/actions`); process.exitCode = 1; return; }
  if (run.status !== "completed") { console.log(`Hâlâ sürüyor: ${run.html_url}`); return; }
  if (run.conclusion === "success") console.log(`Yayında. ${run.html_url}`);
  else { console.log(`Yayın başarısız (${run.conclusion}). Ayrıntı: ${run.html_url}\nSite önceki sürümde kalır.`); process.exitCode = 1; }
})().catch(e => { console.error("HATA:", e.message); process.exit(1); });
