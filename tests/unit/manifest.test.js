import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { MODULE_ID, VERSION } from "../../scripts/constants.js";

const root = new URL("../../", import.meta.url);
const m = JSON.parse(readFileSync(new URL("module.json", root), "utf8"));
const REPO = "https://github.com/Torgan-net/swade-arnok-tweaks";

test("manifeste : liens de mise à jour Foundry cohérents avec la version", () => {
  assert.equal(m.url, REPO);
  assert.equal(m.bugs, `${REPO}/issues`);
  assert.equal(m.manifest, `${REPO}/releases/latest/download/module.json`);
  assert.equal(m.download, `${REPO}/releases/download/v${m.version}/module.zip`);
});

test("manifeste : identifiant et version alignés sur le code", () => {
  assert.equal(m.id, MODULE_ID);
  assert.equal(m.version, VERSION);
});

test("manifeste : fichiers déclarés présents", () => {
  for (const f of [...m.esmodules, ...m.styles]) assert.ok(existsSync(new URL(f, root)), f);
});

test("manifeste : dépendances", () => {
  assert.deepEqual(m.relationships.systems.map((s) => s.id), ["swade"]);
  assert.equal(m.relationships.requires, undefined, "aucun module requis");
  assert.deepEqual(m.relationships.recommends.map((r) => r.id), ["monks-little-details", "swade-tools"]);
  assert.deepEqual(m.relationships.conflicts.map((c) => c.id), ["st-prouesses"]);
});
