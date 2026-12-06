// Serves the docs site (docs/) at /docs/ next to Spark Studio, so the Menu's
// "Docs" and "Design system" links work in `npm run dev` and on Cloudflare.
// The docs are plain HTML/CSS/JS with no build step: dev serves the files as
// they are, and `npm run build` copies them into dist/docs/.
// Left out: docs/redesign/ (working notes) and home.html (a parked draft).

import fs from "node:fs";
import path from "node:path";

const SKIP = new Set(["redesign", "home.html"]);
const TYPES = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8", ".md": "text/markdown; charset=utf-8",
  ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png",
  ".jpg": "image/jpeg", ".json": "application/json", ".stl": "model/stl",
};

function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    if (SKIP.has(entry.name) || entry.name.startsWith(".")) continue;
    const src = path.join(from, entry.name);
    const dest = path.join(to, entry.name);
    if (entry.isDirectory()) copyDir(src, dest);
    else fs.copyFileSync(src, dest);
  }
}

export function docsSite() {
  let docsDir, outDir;
  return {
    name: "spark-docs-site",
    configResolved(config) {
      docsDir = path.resolve(config.root, "..", "docs");
      outDir = path.resolve(config.root, config.build.outDir);
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = new URL(req.url, "http://localhost");
        if (url.pathname === "/docs") { res.writeHead(301, { Location: "/docs/" }); return res.end(); }
        if (!url.pathname.startsWith("/docs/")) return next();
        let rel = decodeURIComponent(url.pathname.slice("/docs/".length));
        if (rel === "" || rel.endsWith("/")) rel += "index.html";
        const file = path.resolve(docsDir, rel);
        if (!file.startsWith(docsDir + path.sep) || SKIP.has(rel.split("/")[0])) return next();
        if (!fs.existsSync(file) || !fs.statSync(file).isFile()) return next();
        res.setHeader("Content-Type", TYPES[path.extname(file)] || "application/octet-stream");
        fs.createReadStream(file).pipe(res);
      });
    },
    closeBundle() {
      copyDir(docsDir, path.join(outDir, "docs"));
    },
  };
}
