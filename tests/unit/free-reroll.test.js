import { test } from "node:test";
import assert from "node:assert/strict";
import { installFoundryStubs } from "../helpers/foundry-stubs.js";
import { cleanDeclaration, declarationMatches, findSources, splitSkills } from "../../scripts/rules/free-reroll.js";
import { traitFromRoll, tagMessage, wrapCharRoll } from "../../scripts/services/free-reroll.js";

const edge = (name, declaration, system = {}) => ({ name, system, declaration });
const read = (item) => item.declaration;

test("déclaration : attributs inconnus et doublons retirés", () => {
  assert.deepEqual(cleanDeclaration({ attributes: ["vigor", "luck"], skills: ["Tir", " tir ", ""] }),
    { attributes: ["vigor"], skills: ["Tir"] });
  assert.deepEqual(splitSkills("Persuasion, Combat ; Tir"), ["Persuasion", "Combat", "Tir"]);
});

test("correspondance : nom ou swid, sans casse ni accents", () => {
  const d = { skills: ["Détection", "common knowledge"] };
  assert.ok(declarationMatches(d, { type: "skill", name: "detection" }));
  assert.ok(declarationMatches(d, { type: "skill", name: "Culture générale", swid: "common-knowledge" }));
  assert.ok(!declarationMatches(d, { type: "skill", name: "Tir", swid: "shooting" }));
});

test("un attribut déclaré ne couvre pas les compétences", () => {
  const d = { attributes: ["agility"] };
  assert.ok(declarationMatches(d, { type: "attribute", key: "agility" }));
  assert.ok(!declarationMatches(d, { type: "skill", name: "Agilité" }));
});

test("sources : équipement rangé ignoré, Atout compté", () => {
  const d = { attributes: ["vigor"] };
  const items = [edge("Atout", d), edge("Rangé", d, { equipStatus: 1 }), edge("Porté", d, { equipStatus: 3 })];
  assert.deepEqual(findSources(items, { type: "attribute", key: "vigor" }, read), ["Atout", "Porté"]);
});

// Forme d'un jet enregistré par SWADE 6.0.4 : seul le nom du dé identifie le trait
const swadeRoll = (flavor, rollType = "trait") => ({
  options: { rollType, modifiers: [], rerollable: true },
  terms: [{ rolls: [{ terms: [{ options: { flavor } }] }, { terms: [{ options: { flavor: "Dé joker" } }] }] }]
});
const actor = { items: [{ type: "skill", name: "Athlétisme", system: { swid: "athletics" } }] };

function stubs() {
  installFoundryStubs({ activeModules: ["swade-tools"] });
  const labels = { "A.vigor": "Vigueur" };
  game.i18n = { localize: (k) => labels[k] ?? k };
  CONFIG.SWADE.attributes = Object.fromEntries(
    ["agility", "smarts", "spirit", "strength", "vigor"].map((a) => [a, { long: `A.${a}` }]));
  globalThis.ChatMessage = { getSpeakerActor: () => actor };
}

test("jets SWADE : trait lu sur le dé", () => {
  stubs();
  assert.deepEqual(traitFromRoll(swadeRoll("Athlétisme"), actor), { type: "skill", name: "Athlétisme", swid: "athletics" });
  assert.deepEqual(traitFromRoll(swadeRoll("Vigueur"), actor), { type: "attribute", key: "vigor" });
  assert.equal(traitFromRoll(swadeRoll("Athlétisme", "damage"), actor), null);
});

test("jets SWADE : trait noté dans les drapeaux de SWADE Tools", () => {
  stubs();
  const written = [];
  tagMessage({ rolls: [swadeRoll("Vigueur")], speaker: {}, updateSource: (c) => written.push(c) });
  assert.deepEqual(written, [{ "flags.swade-tools.arnokTrait": { type: "attribute", key: "vigor" } }]);
});

test("jets SWADE Tools : drapeau posé, enveloppe unique", () => {
  class CharRoll {
    constructor() { this.flags = []; this.actor = { items: [{ type: "skill", name: "Tir", system: { swid: "shooting" } }] }; }
    addFlag(k, v) { this.flags.push([k, v]); }
    rollAtt(a) { return a; }
    rollSkill(n, rof) { return `${n}:${rof}`; }
  }
  assert.ok(wrapCharRoll(CharRoll));
  assert.ok(wrapCharRoll(CharRoll));
  const cr = new CharRoll();
  assert.equal(cr.rollSkill("Tir", 2), "Tir:2");
  cr.rollAtt("spirit");
  assert.deepEqual(cr.flags, [
    ["arnokTrait", { type: "skill", name: "Tir", swid: "shooting" }],
    ["arnokTrait", { type: "attribute", key: "spirit" }]
  ]);
  assert.equal(wrapCharRoll(class {}), false);
});
