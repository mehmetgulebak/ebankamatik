// Yerel önizleme sunucusu: node src/serve.js [port]
const http = require("http"), fs = require("fs"), path = require("path");
const DIST = path.join(__dirname, "..", "dist"), PORT = +process.argv[2] || 8767;
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".xml": "application/xml", ".txt": "text/plain", ".json": "application/json", ".webmanifest": "application/manifest+json", ".woff2": "font/woff2", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".ico": "image/x-icon" };
http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  let f = path.join(DIST, p);
  if (!f.startsWith(DIST)) { res.writeHead(403); return res.end(); }
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html");
  fs.readFile(f, (e, d) => {
    if (e) { // GitHub Pages gibi: bulunamayan adreste /404.html
      res.writeHead(404, { "content-type": TYPES[".html"] });
      return fs.readFile(path.join(DIST, "404.html"), (e2, d2) => res.end(e2 ? "404" : d2));
    }
    res.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }); res.end(d);
  });
}).listen(PORT, "127.0.0.1", () => console.log("http://127.0.0.1:" + PORT));
