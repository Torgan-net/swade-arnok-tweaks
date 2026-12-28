# SWADE Arnok's Tweaks

Petites améliorations du **suivi de combat** et de l'**affichage des états** pour le système **SWADE** sous Foundry VTT v14.

Le module ne crée aucune fenêtre et n'ajoute aucune macro : il corrige ou complète ce que l'on voit déjà en jeu.

## Installation

1. Dans Foundry : **Modules complémentaires → Installer un module**.
2. Coller l'adresse du manifeste :
   `https://github.com/Torgan-net/swade-arnok-tweaks/releases/latest/download/module.json`
3. Activer **SWADE Arnok's Tweaks** dans le monde.

**Prérequis** : Foundry VTT v14, système SWADE 6.0 ou plus récent.
**Recommandé** : [Monk's Little Details](https://foundryvtt.com/packages/monks-little-details) (trois des corrections d'affichage ne concernent que lui) et **SWADE Tools** 4.1.4 ou plus (nombre de Prouesses). Aucun n'est obligatoire.

> Ce module s'appelait `swade-tweaks` jusqu'à la version 1.4.1. Pour passer à la nouvelle version, désinstallez l'ancien module, installez celui-ci par le manifeste, puis activez-le dans chaque monde.

## Groupes du suivi de combat

SWADE permet de réunir plusieurs combattants dans un **groupe** mené par un **meneur**, qui tire la carte d'initiative pour tous. Le module rend ces groupes plus lisibles et plus robustes.

### Nom et image du groupe

- Le groupe prend automatiquement le nom de son meneur : « Groupe de Brann », « Groupe d'Elharn ». L'apostrophe est mise devant une voyelle, mais pas devant un h (impossible de savoir s'il est muet).
- Le groupe prend aussi l'image du meneur (image du combattant, sinon du jeton, sinon de l'acteur ; les vidéos sont ignorées). Sans meneur, il reprend l'icône SWADE par défaut.
- Le nom et l'image suivent le meneur quand il change.
- **Un nom saisi à la main est conservé** : le module ne réécrit que les noms automatiques.

### Icône distinctive

Dans le suivi de combat, l'image d'un groupe est ronde, cerclée d'un liseré laiton avec un léger halo. Un petit badge « personnes » permet de distinguer d'un coup d'œil un groupe d'un combattant seul.

### Meneur hors combat

Quand le meneur d'un groupe est mis **hors combat** :

- le membre suivant du groupe encore debout (dans l'ordre du suivi) devient meneur ;
- il **reprend la carte du groupe** (valeur, couleur, Joker) et son initiative : le groupe ne perd pas sa place dans le round ;
- le nom et l'image du groupe passent au nouveau meneur.

### Changement de meneur à la main

Si le MJ choisit un autre meneur pour un groupe pendant le round, la carte du groupe passe au nouveau meneur. Sans le module, SWADE efface cette carte et le groupe perd son tour.

### Groupes cachés ou vaincus

- **Groupe entièrement caché** : les joueurs ne le voient plus dans le suivi ; le MJ le voit toujours, grisé.
- **Groupe entièrement hors combat** : son en-tête est barré et atténué, son image passe en niveaux de gris.

## Nombre de Prouesses (SWADE Tools)

Quand **SWADE Tools** est actif dans le monde, chaque cible d'une attaque faite avec une arme affiche « ×N » à côté de « Prouesse » (×2, ×3…). Les pouvoirs et les jets de dégâts ne sont pas concernés.

Deux réglages du monde, **proposés seulement si SWADE Tools est actif** : activer ou non la fonction (activée par défaut), et le seuil d'affichage (dès une Prouesse, ou à partir de deux). Ils agissent tout de suite. Aucun fichier de SWADE Tools n'est modifié ; si une version future n'est plus reconnue, la fonction se désactive seule avec un message au MJ.

> Remplace l'ancien module `st-prouesses` : désactivez-le, sans quoi le nombre serait compté deux fois.

## Relances gratuites

SWADE et SWADE Tools proposent « Relance gratuite » sur tous les jets. Le module signale en **vert** ceux qui y ont réellement droit.

**Déclarer** : ouvrir la fiche d'un Atout (ou d'un Handicap, d'une capacité, d'un équipement), onglet **Propriétés**, bloc **Relance gratuite** : cocher les attributs et choisir les compétences. C'est enregistré aussitôt.

**En jeu**, pour tout personnage qui possède l'objet :

- l'attribut ou la compétence apparaît en vert sur sa fiche (le survol du nom indique la source) ;
- sur le jet, le bouton « Relance gratuite » est vert et le message nomme l'objet.

Un équipement ne compte que s'il est en main ou porté. Déclarer un attribut ne couvre pas les compétences qui lui sont liées. Les conditions particulières d'un Atout (« seulement contre… ») ne sont pas vérifiées : c'est à la table d'en juger. Un Atout déjà présent sur plusieurs personnages doit être déclaré sur chacun de ses exemplaires : déclarez-le de préférence sur l'Atout du monde ou du compendium avant de le glisser sur les fiches.

Le MJ peut couper la fonction dans les réglages du module (**Relances gratuites : mise en évidence**, coché par défaut). Les déclarations faites sur les objets sont conservées.

## Définir le combattant actif

Pendant un combat lancé, le MJ peut faire un **clic droit** sur un combattant du suivi et choisir **« Définir comme combattant actif »**. Le tour passe directement à ce combattant, sans faire défiler tous les tours intermédiaires.

Sur l'en-tête d'un groupe, le tour va à son meneur. L'entrée n'apparaît pas pour les joueurs, ni sur le combattant déjà actif.

## Corrections d'affichage des icônes d'état

Chaque joueur choisit ses corrections dans **Paramètres → Configurer les paramètres → SWADE Arnok's Tweaks**. Elles sont toutes cochées par défaut et s'appliquent tout de suite, sans recharger la page.

| Réglage | Effet |
|---|---|
| **Icônes d'état : couleurs d'origine** | En thème clair, Foundry inverse les couleurs des icônes d'état. Les icônes SWADE gardent leurs vraies couleurs, dans le HUD du jeton et dans le suivi de combat. Le crâne blanc de Foundry reste inversé pour rester visible. |
| **Suivi de combat : icônes d'état opaques** | Retire le voile à 30 % qui rend les icônes d'état difficiles à lire dans le suivi de combat. |
| **HUD des états : toujours dans l'écran** | Si le panneau des états d'un jeton dépasse du bord de l'écran (ou passe sous la barre latérale), il est décalé pour rester entièrement visible. |

Réglages proposés **seulement si Monk's Little Details est actif** :

| Réglage | Effet |
|---|---|
| **HUD des états : cadre à la bonne hauteur** | Avec beaucoup d'états, les dernières lignes ne débordent plus sous le cadre du panneau. |
| **HUD des états : noms lisibles** | Les noms des états sont en pleine opacité, et en sombre sur le thème clair. |
| **HUD des états : icônes nettes et état actif en surbrillance** | Icônes sans voile ni filtre sépia ; un état actif est signalé par une case orange et un nom en gras. |

## Ce que le module modifie dans le monde

- La déclaration d'une relance gratuite est enregistrée sur l'objet, par quiconque peut le modifier.
- Pour le reste, seul le **MJ connecté** écrit dans le monde : nom, image et meneur des groupes, carte et initiative lors d'un changement de meneur, combattant actif.
- Les corrections d'affichage ne touchent à aucune donnée : elles sont propres à chaque joueur.
- Désactiver le module ne casse rien : les groupes gardent leur nom et leur image actuels.

## Pour aller plus loin

- [CHANGELOG.md](CHANGELOG.md) : nouveautés de chaque version.
- [API.md](API.md) : fonctions disponibles pour les macros et les autres modules.
- Signaler un problème : [issues GitHub](https://github.com/Torgan-net/swade-arnok-tweaks/issues).

Licence MIT.
