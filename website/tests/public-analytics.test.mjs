import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";
const read = name => readFile(new URL("../" + name, import.meta.url), "utf8");
const script = await read("public/public-measure.js");
const site = JSON.parse(script.match(/const site=(\{[\s\S]*?\n\});/)[1]);

test("the existing public pages offer choices without embedding Google in markup", async () => {
  assert.equal(site.host, "sunofriend.com");
  assert.deepEqual(site.actions, ["open_demo", "view_source"]);
  for (const path of Object.keys(site.pages)) {
    const page = await read("app" + path + "page.tsx");
    assert.match(page, /data-site-privacy/);
    assert.match(page, /defer src="\/public-measure.js"/);
    assert.doesNotMatch(page, /googletagmanager\.com|google-analytics\.com/);
  }
  assert.match(await read("app/privacy/page.tsx"), /Optional analytics/);
});

test("a local preview, copied page or arbitrary domain cannot start collection", () => {
  for (const href of ["http://localhost/", "https://preview.invalid/", "file:///index.html"]) {
    const location = new URL(href);
    const win = { location };
    win.self = win.top = win.parent = win;
    vm.runInNewContext(script, { location, URL, URLSearchParams, window: win, self: win, top: win });
    assert.equal(win.dataLayer, undefined);
  }
});
