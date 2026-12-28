/**
 * Service : relances gratuites.
 *  - déclaration sur un objet (Atout, Handicap, capacité, équipement) dans l'onglet Propriétés de sa fiche ;
 *  - traits concernés en vert sur les fiches d'acteur ;
 *  - bouton « Relance gratuite » (SWADE et SWADE Tools) en vert sur leurs jets.
 *
 * Trait d'un jet :
 *  - jets SWADE : lu sur le dé de trait. La fenêtre de jet de SWADE reconstruit le jet, les options
 *    ajoutées avant elle sont perdues ; le nom du dé reste dans le message et dans les relances ;
 *  - jets SWADE Tools : drapeaux « swade-tools » du message, que SWADE Tools recopie dans ses relances.
 */
import { MODULE_ID } from "../constants.js";
import { ATTRIBUTES, cleanDeclaration, isEmptyDeclaration, splitSkills, findSources } from "../rules/free-reroll.js";
import { ST_ID } from "../rules/prouesses.js";

export const FLAG = "freeReroll";
export const TRAIT_KEY = "arnokTrait";
export const CHARROLL_PATH = "modules/swade-tools/scripts/class/CharRoll.js";

const CLASS = `${MODULE_ID}--free-reroll`;
const NOTE_CLASS = `${MODULE_ID}--free-reroll-note`;
const BOX_CLASS = `${MODULE_ID}--free-reroll-box`;
const WRAP_MARK = "__arnokFreeReroll";

const isEnabled = () => Boolean(game.settings.get(MODULE_ID, FLAG));

/** Applique le réglage à ce qui est déjà affiché : messages du chat et fiches ouvertes. */
function refresh() {
  for (const element of document.querySelectorAll(".chat-message[data-message-id]")) {
    element.classList.remove(CLASS);
    element.querySelector(`.${NOTE_CLASS}`)?.remove();
    const message = game.messages.get(element.dataset.messageId);
    if (message) decorateMessage(message, element);
  }
  for (const app of foundry.applications.instances.values()) {
    if (["Actor", "Item"].includes(app.document?.documentName)) app.render();
  }
}

/** Réglage du monde (hook init). */
export function registerFreeRerollSettings() {
  game.settings.register(MODULE_ID, FLAG, {
    name: "Relances gratuites : mise en évidence",
    hint: "Signale en vert, sur les fiches et les jets, les traits à relance gratuite déclarés sur les Atouts et autres objets. Décoché, le bloc « Relance gratuite » des objets est masqué ; les déclarations sont conservées.",
    scope: "world", config: true, type: Boolean, default: true, onChange: refresh
  });
}

export const readDeclaration = (item) => cleanDeclaration(item?.flags?.[MODULE_ID]?.[FLAG]);

/** Noms des objets donnant à cet acteur une relance gratuite sur ce trait. */
export const freeRerollSources = (actor, trait) => findSources(actor?.items, trait, readDeclaration);

const skillTrait = (skill, name = skill?.name) => ({ type: "skill", name, swid: skill?.system?.swid ?? null });

/* ---------- Reconnaître le trait d'un jet ---------- */

/** Trait d'un jet SWADE, d'après le nom porté par son dé de trait (« 1d8x[Athlétisme] »). */
export function traitFromRoll(roll, actor) {
  if (roll?.options?.rollType !== "trait") return null;
  const term = roll.terms?.[0];
  const name = (term?.rolls?.[0]?.terms?.[0] ?? term)?.options?.flavor;
  if (!name) return null;
  const skill = Array.from(actor?.items ?? []).find((i) => i.type === "skill" && i.name === name);
  if (skill) return skillTrait(skill);
  const key = ATTRIBUTES.find((a) => attributeLabel(a) === name);
  return key ? { type: "attribute", key } : skillTrait(null, name);
}

/** Trait d'un message : dé des jets SWADE, sinon drapeau posé sur les jets de SWADE Tools. */
function traitFromMessage(message, actor) {
  const flagged = message.flags?.[ST_ID]?.[TRAIT_KEY];
  if (flagged) return flagged;
  return message.rolls?.map((r) => traitFromRoll(r, actor)).find(Boolean) ?? null;
}

/** preCreateChatMessage : note le trait là où les relances de SWADE Tools le conservent. */
export function tagMessage(message) {
  if (!game.modules.get(ST_ID)?.active || !message.rolls?.length) return;
  const trait = traitFromMessage(message, ChatMessage.getSpeakerActor(message.speaker));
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
  if (!isEnabled() || !message.isContentVisible) return;
  if (!message.rolls?.length) return;
  const actor = ChatMessage.getSpeakerActor(message.speaker);
  if (!actor || isLockedCritfail(message, actor)) return;
  const trait = traitFromMessage(message, actor);
  if (!trait) return;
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
  if (!isEnabled()) return;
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

function saveDeclaration(item, box) {
  const declaration = cleanDeclaration({
    attributes: [...box.querySelectorAll("input[data-attribute-key]:checked")].map((i) => i.dataset.attributeKey),
    skills: [...box.querySelector("multi-select").value, ...splitSkills(box.querySelector("input[data-extra]").value)]
  });
  return isEmptyDeclaration(declaration)
    ? item.unsetFlag(MODULE_ID, FLAG)
    : item.setFlag(MODULE_ID, FLAG, declaration);
}

/**
 * renderSwadeItemSheetV2 : bloc « Relance gratuite » de l'onglet Propriétés, enregistré à chaque changement.
 * Les champs n'ont pas d'attribut name, et leurs événements ne remontent pas au formulaire de SWADE.
 */
export async function decorateItemSheet(app, html) {
  const item = app.document;
  const tab = html.querySelector('[data-tab="properties"][data-group]:not(a)');
  if (!tab || item.type === "skill") return;
  if (!isEnabled()) return tab.querySelector(`.${BOX_CLASS}`)?.remove();
  const current = readDeclaration(item);
  const editable = Boolean(item.isOwner && app.isEditable);
  if (!editable && isEmptyDeclaration(current)) return tab.querySelector(`.${BOX_CLASS}`)?.remove();

  const names = editable ? await skillNames(item) : new Set();
  for (const s of current.skills) names.add(s);
  const disabled = editable ? "" : "disabled";
  const boxes = ATTRIBUTES.map((a) => `<label class="checkbox"><input type="checkbox" data-attribute-key="${a}"
    ${current.attributes.includes(a) ? "checked" : ""} ${disabled}> ${escape(attributeLabel(a))}</label>`).join("");
  const options = [...names].sort((a, b) => a.localeCompare(b, game.i18n.lang))
    .map((n) => `<option value="${escape(n)}" ${current.skills.includes(n) ? "selected" : ""}>${escape(n)}</option>`).join("");

  const box = document.createElement("fieldset");
  box.className = BOX_CLASS;
  box.innerHTML = `<legend>Relance gratuite</legend>
    <div class="${MODULE_ID}--attributes">${boxes}</div>
    <div class="form-group stacked"><label>Compétences</label><multi-select ${disabled}>${options}</multi-select></div>
    <div class="form-group stacked"><label>Autres compétences (séparées par des virgules)</label>
      <input type="text" data-extra ${disabled}></div>`;
  box.addEventListener("change", (event) => {
    event.stopPropagation();
    if (editable) saveDeclaration(item, box);
  });
  // Après l'attente : un rendu concurrent a pu déjà poser le bloc
  tab.querySelector(`.${BOX_CLASS}`)?.remove();
  tab.append(box);
}
