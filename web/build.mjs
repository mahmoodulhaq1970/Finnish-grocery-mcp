// Builds the web app into docs/ (served by GitHub Pages): one index.html with
// the bundled script inlined, plus manifest, service worker and icons.
// src/api.ts is bundled as-is; its Node HTTP layer is swapped for web/src/http.ts.
import { build } from "esbuild";
import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const out = path.join(root, "docs");

const browserHttp = {
  name: "browser-http",
  setup(b) {
    b.onResolve({ filter: /^\.\/http\.js$/ }, (args) =>
      args.importer.endsWith(path.join("src", "api.ts"))
        ? { path: path.join(root, "web/src/http.ts") }
        : undefined,
    );
    b.onResolve({ filter: /\.js$/ }, (args) => {
      if (!args.path.startsWith(".")) return undefined;
      return { path: path.resolve(path.dirname(args.importer), args.path.replace(/\.js$/, ".ts")) };
    });
  },
};

const res = await build({
  entryPoints: [path.join(root, "web/src/main.ts")],
  bundle: true,
  minify: true,
  format: "iife",
  target: ["es2020", "chrome100", "safari15", "firefox100", "edge100"],
  write: false,
  plugins: [browserHttp],
  legalComments: "none",
});
const js = res.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
const html = (await readFile(path.join(root, "web/index.html"), "utf8")).replace(
  "<!--APP-->",
  `<script>${js}</script>`,
);
await mkdir(out, { recursive: true });
await writeFile(path.join(out, "index.html"), html);
for (const f of [
  "manifest.webmanifest",
  "sw.js",
  "icon-180.png",
  "icon-192.png",
  "icon-512.png",
  "favicon.svg",
  "favicon.ico",
  "favicon-32.png",
  ".nojekyll",
]) {
  await copyFile(path.join(root, "web/static", f), path.join(out, f));
}
console.log(`docs/index.html ${(html.length / 1024).toFixed(0)} KB`);

// Standalone single file: icons inlined, no manifest or service worker
// (neither works from a file opened straight from disk).
const icon = `data:image/webp;base64,${(await readFile(path.join(root, "web/static/icon-256.webp"))).toString("base64")}`;
const favicon = `data:image/svg+xml;base64,${(await readFile(path.join(root, "web/static/favicon.svg"))).toString("base64")}`;
const single = html
  .replace(/<link rel="manifest"[^>]*>\n?/, "")
  .replace(/<link rel="(icon|alternate icon|apple-touch-icon)"[^>]*>\n?/g, "")
  .replace("<title>", `<link rel="icon" type="image/svg+xml" href="${favicon}">\n<title>`)
  .replaceAll('src="icon-192.png"', `src="${icon}"`)
  .replace(/src=\\?"icon-512\.png\\?"/g, (m) => m.replace("icon-512.png", icon));
await writeFile(path.join(root, "dist-web", "Bargain-Troll.html"), single).catch(async () => {
  await mkdir(path.join(root, "dist-web"), { recursive: true });
  await writeFile(path.join(root, "dist-web", "Bargain-Troll.html"), single);
});
console.log(`dist-web/Bargain-Troll.html ${(single.length / 1024).toFixed(0)} KB (single file)`);
