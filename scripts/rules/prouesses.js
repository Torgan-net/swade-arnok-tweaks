/**
 * Règles pures : nombre de Prouesses affiché à côté de « Prouesse » dans les attaques SWADE Tools
 * (ancien module st-prouesses). Aucune référence à Foundry.
 */

export const ST_ID = "swade-tools";

/** Garde-fou : nombre maximal de Prouesses comptées. */
export const MAX_RAISES = 20;

/** Chemin de la classe de SWADE Tools dont on enveloppe attackTarget. */
export const ROLLCONTROL_PATH = "modules/swade-tools/scripts/class/RollControl.js";

/** Classe CSS (et attribut) du badge : conservés tels quels, les anciens messages du chat les utilisent. */
export const BADGE_CLASS = "st-prouesses-count";

const RAISE_RE = /swadetools-term-raise\b/;
const TARGET_RE = /(<div class="swadetools-targetname">)([\s\S]*?)(<\/div>)/;

/** Le fragment HTML d'une cible de SWADE Tools affiche-t-il une Prouesse ? */
export const isRaisePrint = (print) => typeof print === "string" && RAISE_RE.test(print);

/**
 * Nombre de Prouesses, sachant qu'il y en a au moins une.
 * @param {(k: number) => boolean} isRaiseAfter  vrai si le total abaissé de 4 × k donne encore une Prouesse
 */
export function countRaises(isRaiseAfter, max = MAX_RAISES) {
  let raises = 1;
  while (raises < max && isRaiseAfter(raises)) raises++;
  return raises;
}

/** Faut-il afficher le nombre ? (réglage « à partir de », 1 ou 2) */
export const shouldShowCount = (raises, min) => raises >= Number(min || 1);

export function badgeHtml(raises, title) {
  return ` <span class="${BADGE_CLASS}" data-st-prouesses="${raises}" title="${title}">×${raises}</span>`;
}

/** Insère le badge dans le premier .swadetools-targetname ; renvoie null si le libellé est introuvable. */
export function insertBadge(print, badge) {
  if (!TARGET_RE.test(print)) return null;
  return print.replace(TARGET_RE, (m, a, b, c) => `${a}${b}${badge}${c}`);
}
