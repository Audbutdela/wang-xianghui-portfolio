import assert from "node:assert/strict";
import { access, readFile, readdir } from "node:fs/promises";
import { pages } from "../src/details/pages.mjs";

const root = new URL("../dist/", import.meta.url);
const localURL = (href, file) => new URL(href, new URL(file, root));
for (const [key, page] of Object.entries(pages)) {
  const file = `landing-pages/${key}.html`;
  const html = await readFile(new URL(file, root), "utf8");
  assert(
    html.includes(`<h1 id="title">${page.title}</h1>`),
    `${key} must contain a static title`,
  );
  assert(
    html.includes('class="section"'),
    `${key} must contain static content`,
  );
  assert(!html.includes("{{"), `${key} has an unresolved template placeholder`);
  assert.equal((html.match(/aria-current="page"/g) || []).length, 1);
  assert.equal(html.includes('src="details/vine-game.'), key === "contact");
  for (const [, href] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    if (/^(?:[a-z]+:|#|\/\/)/i.test(href)) continue;
    await access(localURL(href, file));
  }
}

const assets = new URL("landing-pages/details/", root);
for (const name of await readdir(assets)) {
  const text = await readFile(new URL(name, assets), "utf8");
  const references = name.endsWith(".css")
    ? [...text.matchAll(/url\(["']?([^\s"')]+)["']?\)/g)]
    : [...text.matchAll(/from ["'](\.\/[^"']+)["']/g)];
  for (const [, reference] of references)
    await access(new URL(reference, assets));
}
const pdf = await readFile(
  new URL("landing-pages/assets/wang-xianghui-resume.pdf", root),
);
assert.equal(pdf.subarray(0, 5).toString(), "%PDF-");
const version = JSON.parse(
  await readFile(new URL("version.json", root), "utf8"),
);
assert.match(version.commit, /^[a-f0-9]{40}$/);
console.log(
  "PASS static detail pages, navigation, scripts, styles, images, PDF and build version",
);
