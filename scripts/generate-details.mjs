import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { pages } from "../src/details/pages.mjs";

const source = new URL("../src/details/", import.meta.url);
const output = new URL("../public/landing-pages/", import.meta.url);
const assetOutput = new URL("details/", output);
const names = [
  "detail.css",
  "navigation.js",
  "vine-game.js",
  "vine-rules.mjs",
  "round-scheduler.mjs",
  "legacy-entry.js",
];
const assets = await Promise.all(
  names.map(async (name) => [
    name,
    await readFile(new URL(name, source), "utf8"),
  ]),
);
const version = createHash("sha256")
  .update(assets.map(([name, text]) => name + text).join(""))
  .digest("hex")
  .slice(0, 12);
const filename = (name) => name.replace(/(\.[^.]+)$/, `.${version}$1`);
await mkdir(assetOutput, { recursive: true });
for (const name of await readdir(assetOutput))
  await rm(new URL(name, assetOutput));
for (const [name, text] of assets) {
  const contents = text.replace(
    /from ["'](\.\/[^"']+)["']/g,
    (_, path) => `from './${filename(path.slice(2))}'`,
  );
  await writeFile(new URL(filename(name), assetOutput), contents);
}

const escape = (text) =>
  text
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
const template = await readFile(new URL("template.html", source), "utf8");
const labels = {
  about: "关于我",
  resume: "个人简历",
  ai: "AI 应用",
  contact: "联系我",
};
for (const [key, page] of Object.entries(pages)) {
  const [index, label] = page.eyebrow.split(" · ");
  const navigation =
    '<a href="../index.html">首页</a>' +
    Object.entries(labels)
      .map(
        ([id, text]) =>
          `<a data-page="${id}" href="${id}.html"${id === key ? ' aria-current="page"' : ""}>${text}</a>`,
      )
      .join("");
  const preloads =
    key === "contact"
      ? [
          "moss-hex-tile-320.webp",
          "vine-wreath-360.png",
          "cat-player-360.webp",
          "vine-board-background-900.webp",
        ]
          .map(
            (name) =>
              `<link rel="preload" as="image" href="portfolio-book/${name}">`,
          )
          .join("\n")
      : "";
  const values = {
    key,
    version,
    index,
    label,
    navigation,
    preloads,
    navLabel: labels[key],
    title: escape(page.title),
    deck: escape(page.deck),
    content: await readFile(new URL(`content/${key}.html`, source), "utf8"),
    gameScript:
      key === "contact"
        ? `<script type="module" src="details/${filename("vine-game.js")}"></script>`
        : "",
  };
  const html = template.replace(/\{\{(\w+)\}\}/g, (_, name) => values[name]);
  await writeFile(new URL(`${key}.html`, output), html);
}

// Keep old shared/bookmarked URLs working, including ?game and section anchors.
await writeFile(
  new URL("portfolio-detail.html", output),
  `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>王祥辉 — 作品集</title></head>
<body><nav aria-label="作品集导航">${Object.entries(labels)
    .map(([key, label]) => `<a href="${key}.html">${label}</a>`)
    .join(" · ")}</nav>
<script src="details/${filename("legacy-entry.js")}" defer></script></body></html>\n`,
);
console.log("Generated four static detail pages and the legacy URL entry");
