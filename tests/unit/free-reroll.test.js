import { test } from "node:test";
import assert from "node:assert/strict";
import { installFoundryStubs } from "../helpers/foundry-stubs.js";
import { cleanDeclaration, declarationMatches, findSources, splitSkills } from "../../scripts/rules/free-reroll.js";
import { tagSkillRoll, tagAttributeRoll, tagMessage, wrapCharRoll } from "../../scripts/services/free-reroll.js";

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

test("jets SWADE : trait noté dans les options, recopié pour SWADE Tools", () => {
  installFoundryStubs({ activeModules: ["swade-tools"] });
  const roll = { options: {} };
  tagSkillRoll(null, { name: "Tir", system: { swid: "shooting" } }, roll);
  assert.deepEqual(roll.options.arnokTrait, { type: "skill", name: "Tir", swid: "shooting" });
  tagAttributeRoll(null, "vigor", roll);
  const written = [];
  tagMessage({ rolls: [roll], updateSource: (c) => written.push(c) });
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
