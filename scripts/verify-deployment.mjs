import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { pages } from "../src/details/pages.mjs";

const [site, expectedCommit] = process.argv.slice(2);
assert(
  site && expectedCommit,
  "Usage: node scripts/verify-deployment.mjs <site URL> <commit SHA>",
);
const base = new URL(site.endsWith("/") ? site : `${site}/`);
assert(
  ["http:", "https:"].includes(base.protocol),
  "Expected an HTTP site URL",
);

async function request(path) {
  const url = new URL(path, base);
  url.searchParams.set("verify", expectedCommit);
  const response = await fetch(url, {
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  assert(response.ok, `${url.pathname} returned ${response.status}`);
  return response;
}

// Custom-domain proxies may serve an older version briefly after Pages deploys.
for (let attempt = 1; ; attempt += 1) {
  try {
    const version = await (await request("version.json")).json();
    assert.equal(
      version.commit,
      expectedCommit,
      "The domain is serving a different commit",
    );
    assert.equal(
      version.dirty,
      false,
      "The deployed build contains uncommitted changes",
    );
    break;
  } catch (error) {
    if (attempt === 12) throw error;
    console.log(`Waiting for deployed version (${attempt}/12)`);
    await delay(10000);
  }
}

const home = await (await request("")).text();
assert(home.includes('<div id="root"></div>'), "Homepage entry is missing");
for (const [, asset] of home.matchAll(/(?:src|href)="(\.\/assets\/[^"#?]+)"/g))
  await request(asset);
for (const [key, page] of Object.entries(pages)) {
  const html = await (await request(`landing-pages/${key}.html`)).text();
  assert(
    html.includes(`<h1 id="title">${page.title}</h1>`),
    `Missing ${key} page content`,
  );
  for (const [, asset] of html.matchAll(/(?:src|href)="(details\/[^"#?]+)"/g))
    await request(`landing-pages/${asset}`);
}
const legacy = await (
  await request("landing-pages/portfolio-detail.html?page=contact")
).text();
assert(legacy.includes("legacy-entry."), "Legacy URL entry is missing");
const pdf = Buffer.from(
  await (
    await request("landing-pages/assets/wang-xianghui-resume.pdf")
  ).arrayBuffer(),
);
assert.equal(pdf.subarray(0, 5).toString(), "%PDF-");
console.log(
  `PASS deployed version, homepage, four detail pages, legacy entry and PDF at ${base.href}`,
);
