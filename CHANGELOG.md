# Changelog

## 1.8.0

### Ajouté
- Réglage du monde **« Relances gratuites : mise en évidence »** (coché par défaut). Décoché : plus de vert sur les fiches ni sur les jets, et le bloc « Relance gratuite » des objets est masqué. Les déclarations sont conservées. Pris en compte tout de suite, sans recharger.

## 1.7.1

### Changé
- La déclaration des relances gratuites se fait dans l'onglet **Propriétés** de la fiche de l'objet (bloc « Relance gratuite », enregistré à chaque changement), au lieu du menu « ⋮ ».

### Corrigé
- Chat : les jets n'étaient jamais reconnus, le bouton « Relance gratuite » (SWADE Tools compris) restait classique.
- Fiches : le dé d'un trait à relance gratuite est vert, au lieu d'être entouré d'un cadre.

## 1.7.0

### Ajouté
- **Relances gratuites** : sur un Atout (ou Handicap, capacité, équipement), menu « ⋮ » de la fiche → « Relance gratuite… » pour désigner les attributs et compétences concernés.
  - Sur les fiches des personnages qui possèdent l'objet, ces traits sont en vert.
  - Sur leurs jets, le bouton « Relance gratuite » de SWADE et de SWADE Tools passe au vert, avec le nom de l'objet source.
  - Un équipement rangé ou seulement transporté ne compte pas.
- API : `freeRerollSources(actor, trait)`.

## 1.6.0

### Ajouté
- **Nombre de Prouesses** (SWADE Tools) : reprise de l'ancien module `st-prouesses` 1.0.2. « ×N » s'affiche à côté de « Prouesse » sur chaque cible d'une attaque faite avec une arme (pas les pouvoirs ni les dégâts).
  - Réglages du **monde**, **proposés seulement si SWADE Tools est actif** : « SWADE Tools : afficher le nombre de Prouesses » (coché par défaut) et « afficher le nombre à partir de » (1 ou 2). Pris en compte tout de suite, sans recharger.
  - Sans SWADE Tools actif, rien n'est chargé ni enveloppé. Aucun fichier de SWADE Tools n'est modifié ; si sa version n'est plus reconnue, la fonction se désactive seule avec un message au MJ.
  - Code : `rules/prouesses.js` (pur) et `services/prouesses.js`. 13 tests Node.
- Manifeste : SWADE Tools recommandé (4.1.4 minimum) ; `st-prouesses` déclaré en conflit (à désactiver : le même badge serait compté deux fois sinon).

### Migration depuis st-prouesses
- Désactiver `st-prouesses`, activer la fonction dans les réglages du module. Son réglage « afficher à partir de » n'est pas repris (à ressaisir). Les anciens messages du chat gardent leur badge : la classe CSS `st-prouesses-count` est conservée.

## 1.5.0

### Publication
- Module publié sur GitHub (`Torgan-net/swade-arnok-tweaks`) : Foundry propose les mises à jour via le manifeste `releases/latest/download/module.json`. Chaque tag `v*` construit une release par `.github/workflows/release.yml` (tag = version du manifeste, tests, contrôle de syntaxe, `module.zip`).
- Dépendances déclarées : système SWADE 6.0 minimum (vérifié 6.0.4) ; Monk's Little Details **recommandé**, pas requis. Aucun module requis. Quench reste facultatif : ses lots (`tests/quench`) sont livrés dans l'archive, car `main.js` les charge quand Quench est actif.
- Licence MIT.

### Changé (incompatible)
- Identifiant `swade-tweaks` → `swade-arnok-tweaks`, titre « SWADE Arnok's Tweaks ». Tout ce qui portait l'ancien identifiant suit : API `game.modules.get("swade-arnok-tweaks").api`, hook `swade-arnok-tweaks.ready`, options d'update `swade-arnok-tweaks.write` / `.leaderSnapshot` / `.defeatSnapshot`, classes et variables CSS `swade-arnok-tweaks--*`, feuille `styles/swade-arnok-tweaks.css`.
- Migration : désinstaller l'ancien module, installer le nouveau par son manifeste, l'activer dans chaque monde. Les réglages d'affichage par joueur reviennent à leur valeur par défaut (cochés). Le module ne stocke aucune donnée de combat : rien d'autre à reprendre.

## 1.4.1

### Corrigé
- Changement de meneur à la main : la carte du groupe était encore perdue. SWADE 6.0.4 efface la carte de l'ancien meneur et l'initiative du groupe **avant** de changer le meneur, si bien que l'instantané de la 1.4.0 arrivait trop tard. Chaque client mémorise désormais la dernière carte du meneur de chaque groupe ; quand SWADE l'efface, elle est mise de côté 3 s et passe au nouveau meneur s'il change dans ce délai (sinon, effacement normal de fin de round : rien n'est fait).
- Le nouveau meneur reçoit aussi l'initiative du combattant ; à défaut d'initiative connue, `lastInitiative` du groupe est utilisée.
- L'ancien meneur déjà vidé par SWADE n'est plus réécrit.
- Mémoire initialisée au chargement du monde, pour un combat déjà en cours.

## 1.4.0

### Ajouté
- **Meneur hors combat** : le membre suivant du groupe encore en combat (ordre du suivi) devient meneur et **reprend la carte du groupe**. Le nom et l'image du groupe suivent le nouveau meneur.
- **Changement de meneur à la main** : la carte du groupe (valeur, couleur, Joker, texte) passe au nouveau meneur et l'initiative du groupe est rétablie. SWADE 6.0.4 effaçait la carte de l'ancien meneur et l'initiative du groupe.
- **Groupe entièrement caché** : retiré du suivi pour les joueurs ; le MJ le voit toujours, grisé par SWADE.
- **Groupe entièrement hors combat** : en-tête barré, atténué, image en niveaux de gris.
- Règles pures `rules/group-state.js`, service `services/group-state.js`, tests Node et lot Quench « SWADE Tweaks : groupes (meneur, carte) ».
- API : `promoteNextLeader`, `rules.nextLeaderId`, `rules.computeCardTransfer`.

### Écritures nouvelles (MJ actif uniquement, marquées `swade-tweaks.write`)
- `system.leader` du groupe (promotion), `initiative` du groupe (rétablie).
- Champs de carte du combattant : `suitValue`, `cardValue`, `hasJoker`, `cardString`, `jokerBenniesGiven` (et `roundHeld` s'il existe) sur le nouveau meneur ; remis à vide sur l'ancien s'il reste dans le groupe.

## 1.3.0

### Ajouté
- Corrections d'affichage des icônes d'état, chacune activable **par joueur** (réglages client, cochés par défaut) :
  - **Avec Monk's Little Details** (réglages masqués si le module est inactif) :
    - HUD des états : cadre à la hauteur du contenu (les dernières lignes ne débordent plus sous le cadre) ;
    - HUD des états : noms lisibles (pleine opacité, sombres en thème clair) ;
    - HUD des états : icônes nettes, état actif en case orange et nom en gras, sans filtre sépia.
  - **Dans tous les cas** :
    - icônes d'état aux couleurs d'origine en thème clair, HUD et suivi de combat (le crâne blanc de Foundry reste inversé) ;
    - suivi de combat : icônes d'état opaques (plus de voile à 30 %) ;
    - HUD des états toujours dans l'écran : décalé s'il dépasse en bas, à droite (barre latérale comprise), à gauche ou en haut.
- Cocher ou décocher un réglage prend effet immédiatement, sans recharger.
- Règles pures `rules/hud-clamp.js` et `rules/hud-fixes.js`, service `services/hud-fixes.js`, tests Node et lot Quench « SWADE Tweaks : affichage ».
- API : `rules.computePaletteShift`.

## 1.2.1

### Corrigé
- L'entrée « Définir comme combattant actif » n'apparaissait pas : les hooks de menu supposés ne sont pas appelés par le suivi de SWADE. Les méthodes de menu de la classe du suivi (`CONFIG.ui.combat`) sont maintenant enveloppées au hook `setup` ; les hooks restent en secours, sans doublon.

## 1.2.0

### Ajouté
- Suivi de combat, clic droit sur un combattant ou un en-tête de groupe : « Définir comme combattant actif » (MJ, combat lancé). Sur un groupe, le curseur va au meneur.
- API : `canSetActive`, `setActiveCombatant`, `rules.computeTurnChange`.
- Tests Node et lot Quench « SWADE Tweaks : curseur ».

## 1.1.0

### Refactorisation
- Découpage : `scripts/rules/` (règles pures), `scripts/services/` (accès Foundry), `scripts/main.js` (hooks), `scripts/api.js`.
- Tests Node (`npm test`) : règles, services avec faux objets Foundry, test de fumée de `main.js`. Tests Quench d'intégration.
- API publique `game.modules.get("swade-tweaks").api`, annoncée par le hook `swade-tweaks.ready` (voir API.md).
- CSS déplacé dans `styles/swade-tweaks.css`, variables préfixées `--swade-tweaks-*`.

### Changements de comportement
- Les tokens vidéo (webm, mp4) sont écartés : le groupe prend alors l'image suivante (token, puis portrait), sinon l'icône SWADE.
- Le MJ actif est déterminé par `game.users.activeGM?.isSelf`.
- Les écritures du module sont marquées et ignorées par ses propres hooks.
- Version affichée en console au démarrage.

### Retiré
- Variable globale de test `swadeTweaksSync` : utiliser `api.syncGroup`.

## 1.0.0
- Nom « Groupe de/d' + meneur » et image du meneur sur les groupes du Combat Tracker.
- Icône de groupe ronde, bordure, halo et badge.
