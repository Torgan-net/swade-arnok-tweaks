import { API_VERSION } from "./constants.js";
import { getLeader, groupOf, syncGroup, syncAllGroups } from "./services/groups.js";
import { canSetActive, setActiveCombatant } from "./services/turns.js";
import { freeRerollSources } from "./services/free-reroll.js";
import { computeTurnChange } from "./rules/turn-order.js";
import { computePaletteShift } from "./rules/hud-clamp.js";
import { nextLeaderId, computeCardTransfer } from "./rules/group-state.js";
import { promoteNextLeader } from "./services/group-state.js";
import { groupLabel, isAutoName, computeGroupUpdates } from "./rules/group-label.js";

/** API publique : game.modules.get("swade-arnok-tweaks").api (voir API.md) */
export function buildApi() {
  return Object.freeze({
    version: API_VERSION,
    getLeader,
    groupOf,
    syncGroup,
    syncAllGroups,
    canSetActive,
    promoteNextLeader,
    setActiveCombatant,
    freeRerollSources,
    rules: Object.freeze({ groupLabel, isAutoName, computeGroupUpdates, computeTurnChange, computePaletteShift, nextLeaderId, computeCardTransfer })
  });
}
