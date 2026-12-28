/**
 * Service : relances gratuites.
 *  - déclaration sur un objet (Atout, Handicap, capacité, équipement) par le menu « ⋮ » de sa fiche ;
 *  - traits concernés en vert sur les fiches d'acteur ;
 *  - bouton « Relance gratuite » (SWADE et SWADE Tools) en vert sur leurs jets.
 *
 * Le trait d'un jet est noté au moment du jet :
 *  - jets SWADE : dans les options du jet (hooks swadePreRollAttribute / swadePreRollSkill), que SWADE
 *    conserve dans le message et dans les relances ;
 *  - jets SWADE Tools : dans les drapeaux « swade-tools » du message, que SWADE Tools recopie dans ses relances.
 */
import { MODULE_ID } from "../constants.js";
import { ATTRIBUTES, cleanDeclaration, isEmptyDeclaration, splitSkills, findSources } from "../rules/free-reroll.js";
import { ST_ID } from "../rules/prouesses.js";

export const FLAG = "freeReroll";
export const TRAIT_KEY = "arnokTrait";
export const CHARROLL_PATH = "modules/swade-tools/scripts/class/CharRoll.js";

const CLASS = `${MODULE_ID}--free-reroll`;
const NOTE_CLASS = `${MODULE_ID}--free-reroll-note`;
const WRAP_MARK = "__arnokFreeReroll";

export const readDeclaration = (item) => cleanDeclaration(item?.flags?.[MODULE_ID]?.[FLAG]);

/** Noms des objets donnant à cet acteur une relance gratuite sur ce trait. */
export const freeRerollSources = (actor, trait) => findSources(actor?.items, trait, readDeclaration);

const skillTrait = (skill, name = skill?.name) => ({ type: "skill", name, swid: skill?.system?.swid ?? null });

/* ---------- Noter le trait au moment du jet ---------- */

export function tagAttributeRoll(actor, attribute, roll) {
  if (roll?.options) roll.options[TRAIT_KEY] = { type: "attribute", key: attribute };
}

export function tagSkillRoll(actor, skill, roll) {
  if (roll?.options && skill) roll.options[TRAIT_KEY] = skillTrait(skill);
}

/** preCreateChatMessage : recopie le trait là où les relances de SWADE Tools le conservent. */
export function tagMessage(message) {
  if (!game.modules.get(ST_ID)?.active) return;
  const trait = message.rolls?.[0]?.options?.[TRAIT_KEY];
  if (trait) message.updateSource({ [`flags.${ST_ID}.${TRAIT_KEY}`]: trait });
}

/** Enveloppe les jets construits par SWADE Tools lui-même (attaques, jets simplifiés, encaissement…). */
export function wrapCharRoll(CharRoll) {
  const proto = CharRoll?.prototype;
  const traits = {
    rollAtt: (ctx, key) => ({ type: "attribute", key }),
    rollSkill: (ctx, name) => skillTrait(Array.from(ctx.actor?.items ?? []).find((i) => i.type === "skill" && i.name === name), name)
  };
  if (Object.keys(traits).some((m) => typeof proto?.[m] !== "function")) return false;
  for (const [method, traitOf] of Object.entries(traits)) {
    const original = proto[method];
    if (original[WRAP_MARK]) continue;
    proto[method] = function (value, ...rest) {
      this.addFlag?.(TRAIT_KEY, traitOf(this, value));
      return original.call(this, value, ...rest);
    };
    proto[method][WRAP_MARK] = true;
  }
  return true;
}

/** Hook setup : sans effet si SWADE Tools est inactif. */
export async function installFreeReroll() {
  if (!game.modules.get(ST_ID)?.active) return false;
  try {
    const done = wrapCharRoll((await import(foundry.utils.getRoute(CHARROLL_PATH))).default);
    if (!done) console.warn(`${MODULE_ID} | CharRoll de SWADE Tools non reconnu : relances gratuites non signalées sur ses jets`);
    return done;
  } catch (err) {
    console.warn(`${MODULE_ID} | import de CharRoll impossible`, err);
    return false;
  }
}

/* ---------- Chat ---------- */

/** Un échec critique ne se relance pas (sauf règle « Dumb Luck »). */
function isLockedCritfail(message, actor) {
  return Boolean(actor.isWildcard && message.rolls?.[0]?.isCritfail && !game.settings.get("swade", "dumbLuck"));
}

/** renderChatMessageHTML : la classe posée sur le message colore les boutons, même ajoutés après coup. */
export function decorateMessage(message, html) {
  if (!message.isContentVisible) return;
  const trait = message.rolls?.map((r) => r.options?.[TRAIT_KEY]).find(Boolean) ?? message.flags?.[ST_ID]?.[TRAIT_KEY];
  if (!trait) return;
  const actor = ChatMessage.getSpeakerActor(message.speaker);
  if (!actor || isLockedCritfail(message, actor)) return;
  const sources = freeRerollSources(actor, trait);
  if (!sources.length) return;
  html.classList.add(CLASS);
  if (html.querySelector(`.${NOTE_CLASS}`)) return;
  const note = document.createElement("div");
  note.className = NOTE_CLASS;
  note.textContent = `Relance gratuite : ${sources.join(", ")}`;
  (html.querySelector(".message-content") ?? html).append(note);
}

/* ---------- Fiches d'acteur ---------- */

function mark(element, label, sources) {
  if (!element || !sources.length) return;
  element.classList.add(CLASS);
  if (label) label.title = `Relance gratuite : ${sources.join(", ")}`;
}

/** renderActorSheetV2 : attributs et compétences en vert. */
export function decorateActorSheet(app, html) {
  const actor = app?.actor ?? app?.document;
  if (!actor?.items) return;
  for (const el of html.querySelectorAll(`.${CLASS}`)) el.classList.remove(CLASS);
  for (const button of html.querySelectorAll(".attribute [data-attribute]")) {
    const box = button.closest(".attribute");
    const sources = freeRerollSources(actor, { type: "attribute", key: button.dataset.attribute });
    mark(box, box?.querySelector(".attribute-label"), sources);
  }
  for (const row of html.querySelectorAll("li.skill[data-item-id]")) {
    const item = actor.items.get(row.dataset.itemId);
    if (!item) continue;
    mark(row, row.querySelector(".skill-name") ?? row.querySelector("a"), freeRerollSources(actor, skillTrait(item)));
  }
}

/* ---------- Déclaration sur les objets ---------- */

const attributeLabel = (key) => game.i18n.localize(CONFIG.SWADE.attributes[key].long);

/** Compétences connues : acteur, monde et compendiums. */
async function skillNames(item) {
  const names = new Set();
  const add = (list) => {
    for (const entry of list ?? []) if (entry.type === "skill") names.add(entry.name);
  };
  add(item.actor?.items);
  add(game.items);
  for (const pack of game.packs ?? []) {
    if (pack.documentName === "Item") add(await pack.getIndex());
  }
  return names;
}

const escape = (text) => foundry.utils.escapeHTML(String(text));

export async function openDeclarationDialog(item) {
  const current = readDeclaration(item);
  const names = await skillNames(item);
  for (const s of current.skills) names.add(s);
  const boxes = ATTRIBUTES.map((a) => `<label class="checkbox"><input type="checkbox" name="attributes" value="${a}"
    ${current.attributes.includes(a) ? "checked" : ""}> ${escape(attributeLabel(a))}</label>`).join("");
  const options = [...names].sort((a, b) => a.localeCompare(b, game.i18n.lang))
    .map((n) => `<option value="${escape(n)}" ${current.skills.includes(n) ? "selected" : ""}>${escape(n)}</option>`).join("");
  const content = `
    <fieldset class="${MODULE_ID}--attributes"><legend>Attributs</legend>${boxes}</fieldset>
    <div class="form-group stacked"><label>Compétences</label><multi-select name="skills">${options}</multi-select></div>
    <div class="form-group stacked"><label>Autres compétences (séparées par des virgules)</label>
      <input type="text" name="extra"></div>`;

  return foundry.applications.api.DialogV2.prompt({
    window: { title: `Relance gratuite : ${item.name}` },
    position: { width: 460 },
    content,
    ok: {
      label: "Enregistrer",
      callback: (event, button) => {
        const form = button.form;
        const declaration = cleanDeclaration({
          attributes: [...form.querySelectorAll('[name="attributes"]:checked')].map((i) => i.value),
          skills: [...form.querySelector("multi-select").value, ...splitSkills(form.elements.extra.value)]
        });
        return isEmptyDeclaration(declaration)
          ? item.unsetFlag(MODULE_ID, FLAG)
          : item.setFlag(MODULE_ID, FLAG, declaration);
      }
    },
    rejectClose: false
  });
}

/** getHeaderControlsSwadeItemSheetV2 : entrée du menu « ⋮ » de la fiche d'objet. */
export function addItemHeaderControl(app, controls) {
  const item = app.document;
  if (!item?.isOwner || !app.isEditable || item.type === "skill") return;
  controls.push({
    action: `${MODULE_ID}.freeReroll`,
    icon: "fa-solid fa-rotate-right",
    label: "Relance gratuite…",
    onClick: () => openDeclarationDialog(item)
  });
}

/** renderSwadeItemSheetV2 : rappel en tête de fiche de ce que l'objet accorde. */
export function decorateItemSheet(app, html) {
  html.querySelector(`.${NOTE_CLASS}`)?.remove();
  const { attributes, skills } = readDeclaration(app.document);
  if (!attributes.length && !skills.length) return;
  const note = document.createElement("div");
  note.className = NOTE_CLASS;
  note.textContent = `Relance gratuite : ${[...attributes.map(attributeLabel), ...skills].join(", ")}`;
  html.querySelector(".window-content")?.prepend(note);
}
