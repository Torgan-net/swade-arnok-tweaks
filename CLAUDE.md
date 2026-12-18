# CLAUDE.md — SWADE Arnok's Tweaks

Module Foundry VTT **v14** pour le système **SWADE 6.x** : groupes du suivi de combat, curseur actif, corrections d'affichage des icônes d'état, nombre de Prouesses des attaques SWADE Tools (ancien `st-prouesses`, intégré en 1.6.0).

- Identifiant : `swade-arnok-tweaks` (`swade-tweaks` jusqu'à la 1.4.1) · dépôt : `Torgan-net/swade-arnok-tweaks`.
- Dépendances : système `swade` (requis) ; `monks-little-details` et `swade-tools` recommandés ; aucun module requis. Le nombre de Prouesses n'agit que si SWADE Tools est actif ET le réglage `prouesses` coché ; il enveloppe `RollControl.prototype.attackTarget` au `setup` (voir `services/prouesses.js`), sans libWrapper. Quench facultatif (lots dans `tests/quench`, chargés par `main.js`, donc livrés dans le zip).
- Langue de travail : français.

## Livrer une version

1. Incrémenter la version **partout** : `module.json` (`version` et `download`), `scripts/constants.js`, test de version de `tests/unit/main-smoke.test.js` ; entrée dans `CHANGELOG.md`.
2. `npm test` et `npm run check` (`tests/unit/manifest.test.js` vérifie liens, id, version et dépendances).
3. Publier :

```bash
git add -A && git commit -m "1.x.y : …"
git push
git tag v1.x.y && git push origin v1.x.y
```

Le workflow `.github/workflows/release.yml` vérifie tag = version, lance les tests, zippe `module.json LICENSE scripts styles tests/quench API.md CHANGELOG.md` à la racine de l'archive et publie `module.json` + `module.zip`. Côté Foundry : redémarrage complet du serveur, puis Ctrl+F5 chez les joueurs.
