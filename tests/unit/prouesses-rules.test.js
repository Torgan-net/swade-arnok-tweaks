import { test } from "node:test";
import assert from "node:assert/strict";
import { isRaisePrint, countRaises, shouldShowCount, badgeHtml, insertBadge, MAX_RAISES } from "../../scripts/rules/prouesses.js";

test("isRaisePrint : reconnaît le terme Prouesse de SWADE Tools", () => {
  assert.equal(isRaisePrint('<span class="swadetools-term-raise">Prouesse</span>'), true);
  assert.equal(isRaisePrint('<span class="swadetools-term-success">Touché</span>'), false);
  assert.equal(isRaisePrint(undefined), false);
});

test("countRaises : compte tant que la sonde répond Prouesse, plafonné", () => {
  assert.equal(countRaises(() => false), 1);
  assert.equal(countRaises((k) => k < 3), 3);
  assert.equal(countRaises(() => true), MAX_RAISES);
  assert.equal(countRaises(() => true, 5), 5);
});

test("shouldShowCount : seuil d'affichage 1 ou 2", () => {
  assert.equal(shouldShowCount(1, 1), true);
  assert.equal(shouldShowCount(1, 2), false);
  assert.equal(shouldShowCount(2, "2"), true);
  assert.equal(shouldShowCount(1, undefined), true);
});

test("insertBadge : badge ajouté dans le premier nom de cible, null si introuvable", () => {
  const print = '<div class="swadetools-targetname">Orc <span class="swadetools-term-raise">Prouesse</span></div><div>x</div>';
  const out = insertBadge(print, badgeHtml(2, "2 Prouesse(s)"));
  assert.match(out, /Prouesse<\/span> <span class="st-prouesses-count" data-st-prouesses="2" title="2 Prouesse\(s\)">×2<\/span><\/div><div>x<\/div>/);
  assert.equal(insertBadge("<p>autre</p>", "x"), null);
});
