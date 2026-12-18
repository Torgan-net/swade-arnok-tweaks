import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { installFoundryStubs } from "../helpers/foundry-stubs.js";

const RAISE = '<div class="swadetools-targetname">Orc <span class="swadetools-term-raise">Prouesse</span></div>';
const HIT = '<div class="swadetools-targetname">Orc <span class="swadetools-term-success">Touché</span></div>';

/** Faux RollControl : touché dès 4, Prouesse dès 8 (comme le seuil de SWADE Tools avec une Parade de 4). */
function makeRollControl() {
  return class RollControl {
    attackTarget(target, total) {
      this.targetPrint.push({ print: total >= 8 ? RAISE : total >= 4 ? HIT : "<div>raté</div>" });
    }
  };
}
function makeCtx(RollControl, type = "weapon") {
  const ctx = new RollControl();
  ctx.targetPrint = [];
  ctx.chat = { flags: { "swade-tools": { itemroll: "w1" } } };
  ctx.getItemOwner = () => ({ items: new Map([["w1", { type }]]) });
  return ctx;
}

let warnings;
beforeEach(() => {
  warnings = [];
  globalThis.ui = { notifications: { warn: (m) => warnings.push(m) } };
});

const load = () => import("../../scripts/services/prouesses.js");

test("réglages : proposés seulement si SWADE Tools est actif", async () => {
  const { registerProuessesSettings } = await load();
  installFoundryStubs();
  registerProuessesSettings();
  assert.equal(game.settings.registered.get("swade-arnok-tweaks.prouesses").config, false);
  assert.equal(game.settings.registered.get("swade-arnok-tweaks.prouessesMin").config, false);

  installFoundryStubs({ activeModules: ["swade-tools"] });
  registerProuessesSettings();
  const def = game.settings.registered.get("swade-arnok-tweaks.prouesses");
  assert.equal(def.config, true);
  assert.equal(def.scope, "world");
  assert.equal(def.default, true);
});

test("attaque à l'arme : le nombre de Prouesses est ajouté à la cible", async () => {
  const { registerProuessesSettings, wrapRollControl } = await load();
  installFoundryStubs({ activeModules: ["swade-tools"] });
  registerProuessesSettings();
  const RollControl = makeRollControl();
  assert.equal(wrapRollControl(RollControl), true);
  assert.equal(wrapRollControl(RollControl), false, "pas de double enveloppe");

  const ctx = makeCtx(RollControl);
  ctx.attackTarget({}, 16, 1);
  assert.equal(ctx.targetPrint.length, 1, "la sonde ne laisse pas de trace");
  assert.match(ctx.targetPrint[0].print, /data-st-prouesses="3"[^>]*>×3</);

  const hit = makeCtx(RollControl); hit.attackTarget({}, 5, 1);
  assert.doesNotMatch(hit.targetPrint[0].print, /st-prouesses-count/, "simple touche : rien");
  const power = makeCtx(RollControl, "power"); power.attackTarget({}, 16, 1);
  assert.doesNotMatch(power.targetPrint[0].print, /st-prouesses-count/, "pouvoir : rien");
});

test("réglage décoché ou seuil à 2 : rien n'est ajouté, sans recharger", async () => {
  const { registerProuessesSettings, wrapRollControl } = await load();
  installFoundryStubs({ activeModules: ["swade-tools"] });
  registerProuessesSettings();
  const RollControl = makeRollControl();
  wrapRollControl(RollControl);

  await game.settings.set("swade-arnok-tweaks", "prouesses", false);
  const off = makeCtx(RollControl); off.attackTarget({}, 16, 1);
  assert.doesNotMatch(off.targetPrint[0].print, /st-prouesses-count/);

  await game.settings.set("swade-arnok-tweaks", "prouesses", true);
  await game.settings.set("swade-arnok-tweaks", "prouessesMin", 2);
  const one = makeCtx(RollControl); one.attackTarget({}, 8, 1);
  assert.doesNotMatch(one.targetPrint[0].print, /st-prouesses-count/, "une seule Prouesse sous le seuil");
  const two = makeCtx(RollControl); two.attackTarget({}, 12, 1);
  assert.match(two.targetPrint[0].print, /×2</);
});

test("SWADE Tools absent du monde : rien n'est enveloppé", async () => {
  const { installProuesses } = await load();
  installFoundryStubs();
  assert.equal(await installProuesses(), false);
});

test("classe non reconnue : désactivation avec un message, sans planter", async () => {
  const { wrapRollControl } = await load();
  installFoundryStubs({ activeModules: ["swade-tools"] });
  assert.equal(wrapRollControl({ prototype: {} }), false);
  assert.equal(warnings.length, 1);
});
