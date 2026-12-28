/**
 * Règles pures : relances gratuites déclarées sur les Atouts et autres objets d'un acteur.
 * Déclaration (flag d'objet) : { attributes: ["vigor"], skills: ["Persuasion"] }.
 * Trait d'un jet : { type: "attribute", key } ou { type: "skill", name, swid }.
 * Aucune référence à Foundry.
 */

export const ATTRIBUTES = Object.freeze(["agility", "smarts", "spirit", "strength", "vigor"]);

/** SWADE : à partir de cette valeur d'equipStatus, un objet est en main ou porté. */
export const MIN_EQUIP_STATUS = 2;

/** Comparaison sans casse, accents ni espaces superflus ; les traits d'union valent des espaces (swid). */
export const normalize = (text) => String(text ?? "")
  .normalize("NFD").replace(/\p{M}/gu, "")
  .toLowerCase().replace(/[-\s]+/g, " ").trim();

/** « Persuasion, Combat ; Tir » → ["Persuasion", "Combat", "Tir"] */
export const splitSkills = (text) => String(text ?? "").split(/[,;\n]/).map((s) => s.trim()).filter(Boolean);

/** Nettoie une déclaration : attributs connus, compétences sans doublon. */
export function cleanDeclaration(raw) {
  const attributes = ATTRIBUTES.filter((a) => Array.from(raw?.attributes ?? []).includes(a));
  const seen = new Set();
  const skills = [];
  for (const name of Array.from(raw?.skills ?? [])) {
    const key = normalize(name);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    skills.push(String(name).trim());
  }
  return { attributes, skills };
}

export const isEmptyDeclaration = ({ attributes, skills }) => !attributes.length && !skills.length;

export function declarationMatches(declaration, trait) {
  const { attributes, skills } = cleanDeclaration(declaration);
  if (trait?.type === "attribute") return attributes.includes(trait.key);
  if (trait?.type !== "skill") return false;
  const keys = [normalize(trait.name), normalize(trait.swid)].filter(Boolean);
  return skills.some((s) => keys.includes(normalize(s)));
}

/** Un objet rangé ou seulement transporté ne donne rien ; les Atouts n'ont pas d'equipStatus. */
export function isGranting(item) {
  const status = item?.system?.equipStatus;
  return typeof status !== "number" || status >= MIN_EQUIP_STATUS;
}

/**
 * Noms des objets qui donnent une relance gratuite sur ce trait.
 * @param {Iterable<object>} items          objets de l'acteur
 * @param {(item: object) => object} read   déclaration portée par un objet
 */
export function findSources(items, trait, read) {
  if (!trait) return [];
  return Array.from(items ?? [])
    .filter((item) => isGranting(item) && declarationMatches(read(item), trait))
    .map((item) => item.name);
}
