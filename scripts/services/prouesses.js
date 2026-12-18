/**
 * Service : nombre de Prouesses sur les attaques SWADE Tools (ancien module st-prouesses 1.0.2).
 *
 * Ajoute « ×N » à côté de « Prouesse » sur chaque cible d'une attaque faite avec une arme (ni les pouvoirs,
 * ni les jets de dégâts). Actif seulement si SWADE Tools l'est dans le monde ET si le réglage est coché.
 *
 * Compatibilité avec les futures versions de SWADE Tools :
 *  - aucun fichier de SWADE Tools n'est modifié ;
 *  - on enveloppe RollControl.prototype.attackTarget (sans libWrapper : la sonde doit rappeler la
 *    fonction d'origine elle-même, sans repasser par d'autres enveloppes) ;
 *  - le seuil de touche n'est pas recalculé ici : on rejoue la fonction d'origine avec un total abaissé
 *    de 4, 8… et on compte tant qu'elle répond « Prouesse ». Tous les modificateurs de SWADE Tools
 *    (Parade, portée, couverture, gang-up…) sont donc pris en compte, même s'ils changent ;
 *  - si la structure attendue a changé, la fonction se désactive seule avec un message (le reste du module
 *    n'est pas touché).
 * Le réglage est lu à chaque jet : le cocher ou le décocher agit tout de suite, sans recharger.
 */
import { MODULE_ID } from "../constants.js";
import {
  ST_ID, ROLLCONTROL_PATH, isRaisePrint, countRaises, shouldShowCount, badgeHtml, insertBadge
} from "../rules/prouesses.js";

/** Marque posée sur l'enveloppe ; identique à celle de st-prouesses pour ne jamais envelopper deux fois. */
const WRAP_MARK = "__stProuesses";

let disabled = false;
let called = false;

const isSwadeToolsActive = () => Boolean(game.modules.get(ST_ID)?.active);
const isEnabled = () => isSwadeToolsActive() && Boolean(game.settings.get(MODULE_ID, "prouesses"));

/** Réglages du monde, proposés seulement si SWADE Tools est actif (hook init). */
export function registerProuessesSettings() {
  const available = isSwadeToolsActive();
  game.settings.register(MODULE_ID, "prouesses", {
    name: "SWADE Tools : afficher le nombre de Prouesses",
    hint: "Ajoute « ×N » à côté de « Prouesse » sur chaque cible d'une attaque faite avec une arme (pas les pouvoirs). Aucun fichier de SWADE Tools n'est modifié.",
    scope: "world", config: available, type: Boolean, default: true
  });
  game.settings.register(MODULE_ID, "prouessesMin", {
    name: "SWADE Tools : afficher le nombre à partir de",
    hint: "1 : toujours afficher le nombre (×1, ×2…). 2 : seulement à partir de deux Prouesses.",
    scope: "world", config: available, type: Number, default: 1, choices: { 1: "1", 2: "2" }
  });
}

function disable(reason) {
  if (disabled) return;
  disabled = true;
  console.warn(`${MODULE_ID} | Prouesses désactivées : ${reason}`);
  if (game.user?.isGM) {
    ui.notifications?.warn("SWADE Arnok's Tweaks : cette version de SWADE Tools n'est pas reconnue, l'affichage du nombre de Prouesses est désactivé (rien d'autre n'est touché).");
  }
}

/** Rejoue attackTarget sans laisser de trace et dit si le total donne une Prouesse. */
function probeIsRaise(original, ctx, target, total, rofnumb) {
  const prints = ctx.targetPrint;
  const before = prints.length;
  try {
    original.call(ctx, target, total, rofnumb);
    return prints.length > before && isRaisePrint(prints[prints.length - 1]?.print);
  } finally {
    prints.length = before; // on retire ce que la sonde a ajouté
  }
}

/** Attaque = arme uniquement (les pouvoirs sont exclus). */
function isAttack(ctx) {
  try {
    const itemId = ctx.chat?.flags?.[ST_ID]?.itemroll;
    return ctx.getItemOwner?.()?.items?.get(itemId)?.type === "weapon";
  } catch {
    return false;
  }
}

function addCount(entry, raises) {
  if (!shouldShowCount(raises, game.settings.get(MODULE_ID, "prouessesMin"))) return;
  const badge = badgeHtml(raises, `${raises} Prouesse(s)`);
  const print = insertBadge(entry.print, badge);
  if (print === null) return disable("libellé de cible introuvable");
  entry.print = print;
}

function attackTargetWrapper(original, target, total, rofnumb, ...rest) {
  const result = original.call(this, target, total, rofnumb, ...rest);
  called = true;
  if (disabled || !isEnabled()) return result;
  try {
    const prints = this.targetPrint;
    if (!Array.isArray(prints)) return disable("targetPrint absent"), result;
    const entry = prints[prints.length - 1];
    if (!entry || typeof entry.print !== "string") return disable("format de targetPrint inattendu"), result;
    if (!isRaisePrint(entry.print)) return result; // échec, touche simple ou cadence de tir
    if (!isAttack(this)) return result;            // uniquement les attaques
    addCount(entry, countRaises((k) => probeIsRaise(original, this, target, total - 4 * k, rofnumb)));
  } catch (err) {
    console.error(`${MODULE_ID} |`, err);
  }
  return result;
}

/** Enveloppe attackTarget de la classe donnée ; renvoie false si elle n'est pas reconnue ou déjà enveloppée. */
export function wrapRollControl(RollControl) {
  const original = RollControl?.prototype?.attackTarget;
  if (typeof original !== "function") { disable("RollControl.attackTarget introuvable"); return false; }
  if (original[WRAP_MARK]) return false;
  const wrapped = function (...args) { return attackTargetWrapper.call(this, original, ...args); };
  wrapped[WRAP_MARK] = true;
  RollControl.prototype.attackTarget = wrapped;
  return true;
}

/** Hook setup : charge la classe de SWADE Tools (même URL que lui, donc même instance) et l'enveloppe. */
export async function installProuesses() {
  if (!isSwadeToolsActive()) return false;
  let RollControl;
  try {
    RollControl = (await import(foundry.utils.getRoute(ROLLCONTROL_PATH))).default;
  } catch (err) {
    disable(`import de RollControl impossible (${err.message})`);
    return false;
  }
  const done = wrapRollControl(RollControl);
  if (done) console.log(`${MODULE_ID} | attackTarget enveloppé (SWADE Tools ${game.modules.get(ST_ID).version})`);
  return done;
}

/**
 * Contrôle (hook renderChatMessageHTML) : si SWADE Tools affiche une Prouesse sans que l'enveloppe soit
 * passée, la classe chargée n'est plus la même (chemin changé dans une future version).
 */
export function checkWrapperCalled(message, html) {
  if (disabled || called || !isEnabled()) return;
  setTimeout(() => {
    if (!called && html.querySelector?.(".swadetools-term-raise")) disable("enveloppe non appelée (chemin de RollControl changé ?)");
  }, 1000);
}
