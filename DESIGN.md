# DESIGN.md : refonte du portfolio de Joh Tandou

Statut : les cinq lots sont livrés. Lot 5 : continuité entre les trajets, démarrage des scènes, clavier, code mort, retrait de l'enseigne « Six projets ».

## 1. Brief

| | |
|---|---|
| Sujet | Joh Tandou, Software Engineer Java et full-stack, Île-de-France |
| Public | Recruteur (3 secondes pour comprendre), puis tech lead (vient vérifier que la forme suit le fond) |
| Objectif | Un message envoyé via le formulaire, ou un clic vers l'email ou LinkedIn |
| Langue | Français, vouvoiement du visiteur |
| Pile | Next.js 15, React 19, Tailwind 4 (existants), GSAP, Lenis, OGL. Pas de R3F |
| Intouchable | Palette, 10 images dans leur section, thème, 4 polices, faits, SEO, redirections, CSP, API, Konami, musique coupée par défaut |

### Ce que montrent les images

Constat fait sur les fichiers, qui structure toute la refonte :

1. **Leurs murs alternent parfaitement.** Zone sombre à droite, à gauche, à droite, à gauche, sur les dix. Mises bout à bout, les zones sombres fusionnent deux à deux en un seul mur, et les villes se rejoignent deux à deux. Les dix images forment déjà un travelling continu.
2. **Elles racontent dehors, dedans, dehors.** Toit sous la pluie (hero), six intérieurs où la pluie reste derrière la vitre, puis rue, passerelle et toit de nouveau sous la pluie.
3. **La même silhouette ouvre et ferme.** Hero et goals ont presque le même cadrage.

### Mesures (build de production, `shoot.mjs` et `audit.mjs`)

| Mesure | Avant | Cible | Lot 1 | Lot 2 | Lot 3 | Lot 4 | Lot 5 (final) |
|---|---|---|---|---|---|---|---|
| LCP mobile bridé | 1 808 ms | < 2 500 ms | 1 936 ms | 2 008 ms | 2 020 ms | 1 952 ms (404 : 1 936 ms) | **1 940 ms** (404 : 1 940 ms) |
| CLS mobile | 0,037 | < 0,05 | 0,006 | 0 : la place du bouton de charge est réservée dès le premier affichage | 0 | 0 | **0,003** |
| Fluidité, téléphone bridé ×4 | non mesurée | 60 i/s | non mesurée | non mesurée | non mesurée | 46 i/s, pire à-coup 433 ms | **59 i/s, pire à-coup 117 ms** |
| Fluidité, ordinateur | non mesurée | 60 i/s | non mesurée | non mesurée | non mesurée | 54 i/s, pire à-coup 417 ms | **58 i/s, pire à-coup 133 ms** |
| Arrêts au clavier | non mesurés | formulaire vite atteint | non mesurés | non mesurés | non mesurés | 95 | **50**, formulaire au 40e |
| Premier écran stable, mobile | 10,7 s | < 4 s hors pluie ambiante | non mesurable : la pluie ne s'arrête jamais. Allumage plafonné à 2,6 s, testé | inchangé | inchangé | inchangé | inchangé |
| Vidéo préchargée sans être affichée | 7,8 Mo | 0 | 0 | 0 | 0 | 0 | 0 |
| JS (gzip) | 213 Ko | ≤ 230 Ko, dont WebGL différé | **267 Ko** : framer-motion cohabite avec GSAP jusqu'au lot 5 | **281 Ko** : scène du trajet et GSAP Flip en plus, framer-motion sort au lot 5 | **286 Ko** : second trajet, câblage, jeux et batterie en plus, framer-motion sort au lot 5 | **285 Ko** : react-hook-form retiré, dernier trajet ajouté, framer-motion sort au lot 5 | **234 Ko** comptés par l'audit, 195 Ko pour un navigateur actuel (38,5 Ko de compatibilité ne lui sont jamais envoyés). framer-motion sorti, GSAP Flip différé |
| Violations axe sérieuses | 1 (carrousel inaccessible au clavier) | 0 | 0 | 0 | 0 | 0 | 0 |
| Nœuds de contraste à vérifier | 185 | tous vérifiés | 361, texte sur image, lus sur captures pour le hero et la navigation | 240, texte sur image. Trois dossiers sur six mesurés au pixel : au moins 4,7:1 | Textes des quatre sections mesurés au pixel sur ordinateur, téléphone et mouvement réduit : aucun sous le seuil AA | Objectifs, contact, pied de page et 404 mesurés au pixel sur ordinateur, téléphone et mouvement réduit : aucun sous le seuil AA | Page entière mesurée au pixel sur ordinateur, téléphone et mouvement réduit : aucun texte sous le seuil AA, après correction de huit textes posés sur des lumières |
| Textes cachés en mouvement réduit | 14 | 0 | 0 | 0 | 0 | 0 | 0 |
| Cibles tactiles trop petites | 7, dont des points de 8 px | 0 | carrousels et liens de missions, refaits au lot 2 | 0 | 0 | 0 | 0 |
| Tests unitaires | 316 / 316 | au vert | 332 / 332 | 333 / 333 | 357 / 357 | 379 / 379 | 355 / 355 (les tests de dix composants supprimés sont partis avec eux, leurs garanties sont reprises dans `rig.test.ts`, le test Konami et les e2e) |
| E2E chromium (ordinateur + mobile) | 32 / 32 | au vert | 54 / 54 | 66 / 66 | 82 / 82 | 100 / 100 | **100 / 100** sur la version de production. Sur le serveur de développement : 99 / 100, un délai de 30 s dépassé, machine saturée par d'autres travaux |
| Critique externe | non notée | ≥ 8 partout | **7,7** à la 3e et dernière passe (7,0 puis 6,7 avant). Cible non atteinte ; les corrections qui ont suivi ne sont pas renotées | **7,0** à la 3e et dernière passe (6,7 puis 7,0 avant). Cible non atteinte ; les corrections qui ont suivi ne sont pas renotées | **7,3** à la 3e et dernière passe (7,3 puis 7,0 avant). Équipe 6, outils 8, langues 8, intérêts 7. Cible non atteinte ; les corrections qui ont suivi ne sont pas renotées | **7,2** à la 3e et dernière passe (7,1 puis 7,0 avant). Objectifs 8, contact 8, 404 8, pied de page 7. Cible non atteinte | **7,4** à la 3e et dernière passe (6,9 puis 7,6 avant). Design 8, utilisabilité 7, créativité 7, contenu 7. Cible de 8 partout non atteinte. Le nom manquant au retour de la 404 a été corrigé après, sans nouvelle note |
| E2E webkit | non mesuré, navigateur absent | au vert | non mesuré, navigateur absent | non mesuré, navigateur absent | non mesuré, navigateur absent | non mesuré, navigateur absent | non mesuré : la version présente ne convient pas à Playwright 1.65.1 |
| Lint | non configuré : `next lint` pose une question interactive | configuré et au vert | 0 erreur, 3 avertissements | 0 erreur | 0 erreur, 2 avertissements | 0 erreur, 2 avertissements | 0 erreur, 1 avertissement, dans un test |

Seule erreur console : le script Vercel Analytics, absent hors Vercel. À isoler en local, pas à masquer.

---

## 2. Trois concepts

| | A. Plan-séquence | B. Un million de fenêtres | **C. Au sec** |
|---|---|---|---|
| Territoire | Système formel | Matière du métier | Façon de travailler |
| Idée | Une seule nuit, une seule caméra : les 10 images sont un travelling sans coupe | Chaque fenêtre allumée de la ville est une ligne de données, que l'on filtre | **Il pleut sur toute la ville, et ce que Joh construit reste au sec** |
| Ancrage | L'alternance des murs dans les images | Le rendu de fichiers de 1M+ lignes chez Talan R&D, 7 filtres | « Des applications qui résistent au réel » ; tests de charge et de robustesse en conditions dégradées chez Hardis ; validateurs, JUnit, Pytest |
| Mise en page | Texte sur les murs | Grille de fenêtres | Le texte vit sous abri |
| Verbe | glisser | s'allumer | tomber, puis tenir |
| Signature | Le mur qui passe | Un filtre éteint la ville sauf les fenêtres « Java » | La pluie percute le nom ; le visiteur monte la charge, le nom tient |
| Image partagée | Un fondu de mur | La ville filtrée | Un déluge qui éclate sur JOH TANDOU |
| Originalité | 3 | 4 | **5** |
| Justesse | 3 | 4 | **5** |
| Faisabilité | 4 | 3 | **4, prouvée par prototype** |
| Portabilité (bas = mieux) | 4 | 2 | **1** |

**Choix : C.** C'est le seul qui *démontre* la qualité d'ingénieur au lieu de la décorer.

**Verdict sur la piste « une seule nuit, une seule caméra ».** Elle décrit une façon de filmer, pas une idée sur Joh : elle marcherait pour un photographe. Mais c'est la bonne structure. Elle devient donc le **décor** de C, renforcée par l'alternance des murs. B donne une seule chose : le tableau de brassage des compétences.

### Concept Card

```
Idée :        Il pleut sur toute la ville, et ce que Joh construit reste au sec.
Métaphore :   L'abri. La pluie, c'est le réel : charge, cas limites, utilisateurs.
Signature :   « Monter la charge ». Une vraie pluie simulée percute les lettres du nom, puis un éclair la fige en plein vol : on se déplace entre les gouttes.
              Le visiteur la fait passer de 1 200 à 120 000 gouttes. Le nom tient,
              le texte dessous reste lisible, le compteur affiche les chiffres mesurés.
Émotion :     Du calme au milieu d'un déluge.
Verbe :       Tomber, puis tenir. Chute rapide, arrêt net, aucun rebond.
Capture :     Le nom immense glissé derrière l'homme au manteau, la pluie qui éclate dessus.
```

### Décisions qui en découlent

- **Composition.** Le nom et les titres sont des toits, le texte se place dessous.
- **Récit.** Dehors, dedans, dehors : on entre à l'abri avec Joh, on ressort avec lui.
- **Mouvement.** Tout arrive par le haut et s'arrête net. Rien ne monte en fondu.
- **Formulaire.** Une fois le message envoyé, la pluie s'arrête.
- **404.** Coupure de courant : le seul lieu que personne n'a abrité.
- **Honnêteté.** Chaque chiffre à l'écran est un fait du CV ou une mesure en direct. Aucun faux relevé HUD.

### Preuve de faisabilité

Prototype jetable, hors dépôt, sur Apple M1 : 120 000 gouttes à 60 images/s en 1440 × 900 (densité 2), et 30 000 à 60 images/s en 390 × 844 (densité 3). **Le mobile a été simulé sur le M1 : un vrai téléphone reste à mesurer.** D'où le palier adaptatif de la section 6.

### Test de banalité

| Réponse attendue d'un générateur | Remplacée par |
|---|---|
| Pluie décorative en surimpression | Une pluie qui a une physique et respecte les textes |
| Coordonnées, `SYS.OK`, faux relevés | Gouttes et images/s réellement mesurées |
| Sections en fondu vers le haut | Un travelling latéral calé sur les murs des images |
| Titres `EXPERIENCE_LOG` | Des phrases en français qui disent ce qu'on va lire |
| Cartes de verre | Le texte posé dans le noir des images, sans carte |
| Barres de compétences | Des câbles entre chaque outil et les projets où il a servi |

---

## 3. Système

### Couleurs (valeurs de `globals.css`, inchangées)

| Rôle | Valeur | Usage |
|---|---|---|
| Fond | `#0A0E14` | Page, murs |
| Fond élevé | `#111820` | Dossier de mission, menu |
| Encre | `#E6E6E6` | Titres, texte principal |
| Encre douce | `#9CA3AF` | Texte courant |
| Encre sourde | `#6B7280` | Grands caractères et filets seulement : trop peu contrasté pour du petit texte |
| Signature | `#3ECFB2` | Action, lien, position, impact des gouttes |
| Mesure | `#E8A838` | Uniquement ce qui est chiffré en direct ou en cours, et les erreurs |
| Ombres des accents | `#2AA88F`, `#C47020` | États pressés, dégradés de lumière |

Une couleur, un sens : **teal = agir, ambre = mesurer.** Le cyan `rgba(0,240,255)`, le jaune, le violet et le `green-400` restants disparaissent.

### Typographie

| Voix | Police | Emploi |
|---|---|---|
| Affiche | Rajdhani 700 | Nom et titres. Interlettrage -0,035em, interligne 0,8 à 0,95 |
| Contraste | Rajdhani 300 | Grandes phrases, années, clients |
| Texte | Satoshi 400 / 500 | Lecture, 16 à 18 px, interligne 1,55, 62 caractères maximum |
| Données | JetBrains Mono 400 | Dates, piles techniques |
| Terminal | VT323 | Allumage, envoi du message, console Konami. Nulle part ailleurs |

```
--t-nom    clamp(6.8rem, 14.9vw, 18rem)    mobile : 29.6vw sur deux lignes
--t-xl     clamp(2.75rem, 1.2rem + 5.6vw, 7rem)
--t-l      clamp(1.75rem, 1.2rem + 2.2vw, 3.25rem)
--t-m      clamp(1.25rem, 1.1rem + .6vw, 1.625rem)
--t-corps  clamp(1rem, .95rem + .2vw, 1.125rem)
--t-s      .875rem                          plancher : 13 px
```

Majuscules réservées au nom. Titres en casse de phrase, aucun surtitre au-dessus des titres.

### Grille, forme, matière

- 12 colonnes, gouttière `clamp(1.25rem, 3.2vw, 3.5rem)`. Mobile : 4 colonnes, marge 20 px.
- **Le texte s'aligne sur l'arête du mur de chaque image**, exposée en variable `--arete` par section.
- Rayon : 0. Seules les gouttes sont rondes.
- Profondeur par la lumière des images et des voiles, pas par des ombres portées. `backdrop-filter` : nulle part.

| Section | Côté du mur | Arête (% de la largeur) | Pluie |
|---|---|---|---|
| hero | droite | 58 | tombe |
| about | gauche | 28 | sur la vitre |
| professional-experience | droite | 56 | sur la vitre |
| achievements | gauche | 35 | sur la vitre, au fond |
| soft-skills | droite | 53 | sur la vitre |
| technical-skills | gauche | 40 | ruisselle au sol |
| languages | droite | 61 | sur la vitre |
| interests | gauche | 35 | tombe |
| goals | droite | 50 | tombe |
| contact | gauche | 41 | tombe, puis s'arrête |

---

## 4. Récit et ordre

Seul changement d'ordre : **les missions remontent juste après l'expérience**, pour que TopSeeker arrive tôt. L'alternance des murs est conservée.

| # | Section (id conservé) | Titre proposé | Famille de composition |
|---|---|---|---|
| 1 | hero | JOH TANDOU | Affiche en profondeur |
| 2 | identity | De la conception au support, je reste jusqu'au bout. | Portrait et déclaration |
| 3 | experience | Cinq missions, du fret ferroviaire aux chauffeurs VTC. | Récit collant en perspective |
| 4 | missions | TopSeeker, puis cinq autres projets. | Pièce maîtresse et index |
| 5 | human-protocols | Autour de la table. | Tour de parole décalé |
| 6 | tech-arsenal | Chaque outil, et là où il a servi. | Tableau de brassage |
| 7 | languages | La même phrase, trois langues. | Trois lignes géantes |
| 8 | interests | Ce qui nourrit mon regard. | Trois cadrages |
| 9 | roadmap | La suite, de près puis de loin. | Point de fuite |
| 10 | contact | Dites-moi ce qui doit tenir. | Émetteur et formulaire |
| | footer | | Reflet au sol |

---

## 5. Plan de composition

Légende : `▓` mur sombre, `░` image, `│` arête.

### Navigation

```
┌──────────────────────────────────────────────────────────────────────────┐
│ Joh Tandou     Missions  ▏▕▏▕▎█▕▏▕▏▕         Son coupé   Plan  [Contacter]│
└──────────────────────────────────────────────────────────────────────────┘
                 lieu       position dans la bande
```

- Le nom du lieu et sa position sont toujours lisibles. Contact toujours visible, en teal.
- **« Plan » ouvre la bande entière** : les 10 images bout à bout, sans couture. On clique sur un lieu, la caméra y va. C'est le menu et la preuve du travelling.
- Mobile : nom et son en haut ; lieu, Plan et Contacter en barre basse, sous le pouce. Le plan devient une liste verticale de bandeaux.
- Les dix graduations sont des liens sur ordinateur. Sur téléphone elles informent seulement : trop fines pour le doigt.
- Clavier : focus piégé, Échap ferme, focus rendu au bouton.

### 1. Hero

```
┌──────────────────────────────────────────────────────────┐
│ ░░ │ │ │ │ │░░░ │ │░░tour░│ │ │ │ │ │▓▓▓ │ │ │ │ │ │ │ │  │
│ ░░░░░░▟██▙░░░░░░░░░░░░░░░░░░░░░░░░░░░▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓ │
│ ░░░░░▟████▙░· ··· ·· ··· · ·· ··· ·· · ··· · ·· ··· ··   │ impacts
│ ░░░░░██████ JOH TANDOU ────────────────────────────────▶ │ derrière l'épaule
│ ░░░░░██████░                                             │
│ ░░░░░█████░░ Software Engineer,     [Contacter Joh]      │ au sec
│ ░░░░░█████░░ Java & Full-Stack       Monter la charge    │
│ ░░░░░▐█▌▐█▌░ phrase, pile, preuves   1 200 gouttes, 60 i/s│
└──────────────────────────────────────────────────────────┘
```

Contenu conservé : intitulé, phrase d'expérience, pile, accroche, preuves Talan (SNCF et R&D) et TopSeeker, contact. Mobile : homme et ville sur 58 % de la hauteur, nom sur deux lignes **devant** le manteau, texte dessous, bouton de charge au pouce.

**Écarts constatés à la fabrication (lot 1).**

- Le nom était un aplat gris et la charge « plus de pluie » : jugé trop sage. Le nom est devenu un miroir (`app/scene/name.ts`, le `<h1>` reste le vrai texte dessous) et la charge se termine par la pluie figée. Deux rendus rejetés en route : un métal à biseau épais, trop « effet de texte », et des gouttes rondes de taille unique, qui faisaient des bulles.
- Le hero mesure 170svh sur grand écran et le lieu suivant remonte de 70svh : sans ce recouvrement, le travelling traversait un écran de mur vide. Les textes ont quitté la scène avant qu'il n'arrive.
- L'eau s'écoule du bout du nom, même au repos : l'idée d'abri se lit sans cliquer.
- Pendant le hero, la barre ne répète ni le nom ni le bouton plein. Le logo et le bouton plein arrivent quand le grand nom s'en va.
- Téléphone couché : composition propre, silhouette à gauche, nom et accroche à droite, une seule barre.
- La silhouette reste solidaire de la ville, puisqu'elle y est peinte. Lui donner sa propre vitesse la dédoublait.
- Sous 1 200 px, les preuves passent sous l'accroche et l'abri s'assombrit derrière le texte.

### 2. Identité

```
│▓▓▓▓▓▓▓▓│░░░░░░░░░░░ ville ░░░░│░░▟█▙░░│
│▓┌────┐▓│░░░ gouttes sur la vitre ░███░│
│▓│photo│▓│░░lampe░░░░░░░░░░░░░░│░░███░░│
│▓│ 3:4 │▓│▁▁▁▁▁▁bureau▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁│
│▓└────┘▓ De la conception au support,    │  Rajdhani 300, 9 colonnes
│          je reste jusqu'au bout.         │
│ Île-de-France  3 ans   EFREI   Paris Cité│
```

La photo garde ses vraies couleurs : un recruteur doit reconnaître Joh. La lampe du bureau n'éclaire que le tranchant droit du cadre, jamais le visage.

### 3. Expérience

```
│░░░╲ ville ╱░░░░░░░░░│▓ SNCF              06/2024 │
│░░░░╲░░░░░╱░░░░░░░░░░│▓ Talan, Java/Swing  en cours│
│░░lampe░░lampe░▫░░░░░│▓ 200+ utilisateurs          │  chiffre mis en avant
│░░1 ░░░2░░3 4 5 ░░░░░│▓ mission, réalisations, pile│
```

Section collante. La caméra **avance** dans le couloir et marque un arrêt devant chaque mission : une lampe par mission, celle qu'on lit s'allume. Le chiffre à retenir (200+, 1M+, 20, 64, 6) vient du fond, se dresse sur le sol mouillé avec son reflet, puis passe près de nous. Chaque chiffre est déjà écrit dans les faits de la mission, un test le vérifie ; leurs places et leurs tailles diffèrent, pour que cinq missions ne soient pas cinq fois la même image. Tout le contenu est dans le HTML, y compris sans JavaScript. Mobile : bandeau d'image collant en haut, missions en flux dessous, le chiffre dans le bandeau.

**Passage vers les missions.** Les deux murs sombres se rejoignent. L'enseigne « Six projets » qui les traversait a été retirée au lot 5, comme effet le plus faible : ses lettres sortaient coupées et doublaient le « 6 » de Digit-R.

### 4. Missions

```
│▓ TopSeeker          │░░░░░░░ bras robot ░░░░░░░░│
│▓ SaaS de coaching   │░░░░░ plan au trait ░░░░░░░│  schéma projeté
│▓ carrière par IA    │░░░░░░ sur la table ░░░░░░░│
│▓ 100+ utilisateurs  │░░░░░░░░░░░░░░░░░░░░░░░░░░░│
│▓ [Ouvrir le dossier]                            │
├─────────────────────────────────────────────────┤
│ Agent Swarm      9 agents, 5 routes      05/2026 │  index
│ Scriptura        étude assistée par IA   03/2026 │
│ UseFood · Strategy AI · Puck Collector            │
```

Aucune capture des projets n'est fournie, et il n'y en aura pas de fausse. Chaque projet reçoit un **plan au trait** tiré de ses faits : le réseau de 9 agents et 5 routes de Swarm, le parcours du robot de Puck Collector. Survoler ou cibler une ligne change le plan projeté sur la table.

**Dossier.** Le plan quitte la table, grandit et devient l'ouverture plein écran (GSAP Flip) ; le nom fait le même trajet. On reste dans l'atelier, dans la pénombre. Contexte, chiffre à retenir quand les faits en donnent un (100+ utilisateurs, 9 agents), réalisations, pile, liens, mission suivante. Adresse partageable `#mission-topseeker`, bouton retour du navigateur, Échap, focus rendu.

### 5. Soft skills

```
│░░░ constellation ░░░│▓ Adaptation                 │
│░░▟▙░░▟▙░░░▟▙░░▟▙░░░░│▓   phrase et preuves        │
│░░▔▔ table lumineuse░│▓        Sens du terrain     │  paroles décalées,
│░░░░░░░░░░░░░░░░░░░░░│▓          phrase et preuves │  largeurs inégales
```

Cinq prises de parole : une phrase qui affirme, une phrase qui prouve. Pendant chacune, une personne différente prend la lumière dans la salle. La caméra s'approche d'un orateur à l'autre, puis recule pour la constellation : un plan par prise de parole. L'arête du mur, elle, ne bouge pas, car le texte est posé juste après ; la ville s'y reflète et s'éteint. Les lieux cités (Hardis, SNCF, R&D) sont soulignés et renvoient à la mission qui les prouve.

### 6. Compétences

```
│ Java        ●━━━━━━┓                    ┏━━● SNCF           │
│ React       ●━━┓   ┗━━━━━━━━━━━━━━━━━━━━┛ ┏● Hardis, suivi   │
│ FastAPI     ●━━╋━━━━━━━━━━━━━━━━━━━━━━━━━━┻● TopSeeker       │
│ Claude Code ○  outillage quotidien                           │
```

Les câbles sont **calculés** à partir des piles d'`experience.ts` et de `missions.ts`. Choisir un outil allume ses câbles et ses projets, et l'inverse. Un outil sans projet dans les données n'a pas de câble : aucun lien inventé, et la page le dit en toutes lettres. Les trois catégories restent. Les câbles pendent, se tendent quand on choisit un outil et vibrent quand le curseur les traverse ; une onde de lumière part alors du fond de la salle. Mobile : liste d'outils, chacun suivi de ses projets en toutes lettres.

### 7. Langues

```
│░░ hall, voyageurs ░░░│▓                              │
│ Je construis des applications qui résistent au réel. │  natif
│ I build applications that hold up in the real world. │  C1, TOEIC 840/990
│ Construyo aplicaciones que resisten la realidad.     │  B1
```

La phrase traduite prouve mieux qu'une jauge. En regard de chaque ligne : niveau, certificat, année. Attributs `lang` posés. **L'épaisseur des lettres suit le niveau** (700, 500, 300) et les morceaux qui se répondent s'éclairent ensemble. Traductions validées par Joh.

### 8. Centres d'intérêt

```
│▓ Ce qui nourrit  ┌────────┐░░░░░░░┌──────────────┐│
│▓ mon regard.     │ 3:4    │░░░░░░░│ 21:9         ││
│▓                 └────────┘░┌───┐░└──────────────┘│
│▓                 Tennis     │1:1│  Photo, montage │
```

Trois viseurs découpés dans **la même image** : « cadrer le réel, le couper, le ré-assembler ». Chacun porte le tracé de sa discipline : trajectoire de balle, grille de 16 pas, règle des tiers. Chacun est un geste à essayer : déplacer le cadre photo (souris ou flèches), renvoyer une balle qui part sans prévenir et lire son vrai temps de réaction, monter une boucle de seize pas. Hors des viseurs, la rue est floue et la pluie passe ; dedans, l'image est nette et sèche. Le son est synthétisé sur place, seulement après un clic. Mobile : défilement horizontal natif, cadre photo fixe.

**Deux trajets, un seul plan (lot 3).** Un cadre collant unique pour sept sections aurait gardé neuf grandes images en mémoire. Un second trajet prend donc le relais du premier sur la même image, au pixel près : un test compare les deux cadres.

### 9. Objectifs

```
│░░░░░ ville ░░░░░░░░│▓ Aujourd'hui             │  grand
│░░░░░░▟█▙░░░░░░░░░░░│▓ manifeste               │
│░lampe░███░lampe·  ·│▓ Ensuite                 │  moyen
│░░░░░░███░░░░░░░░░░░│▓ Plus loin               │  petit
```

Même cadrage que le hero : la boucle se ferme. Les titres rétrécissent avec la distance, les textes restent à taille de lecture. Sans modale.

**Livré (lot 4) : une vraie mise au point.** Au défilement, l'image fait le point sur la silhouette, puis sur les lampes de la passerelle, puis sur la ville. Le flou est calculé dans le shader, et les trois mots passent du net au flou avec l'image. Ces mots forment une bague : survol ou focus pour essayer une distance, clic pour y aller. Sur téléphone, en petite hauteur et en mouvement réduit, les trois échéances se suivent en clair.

### 10. Contact et pied de page

```
│▓ Dites-moi ce qui │░░░░░░░░ ║ ░░░░░░░░│
│▓ doit tenir.      │░░░░░ ═══╬═══ ░░░░░│  anneau 3 : message
│▓ Nom ____________ │░░░░░ ═══╬═══ ░░░░░│  anneau 2 : sujet
│▓ Email __________ │░░░░░ ═══╬═══ ░░░░░│  anneau 1 : email
│▓ [Transmettre]    │░░░░░░▟███▙░░░░░░░░│  socle : nom
├────────────── sol mouillé ─────────────┤
│   JOH TANDOU  (et son reflet)          │
│   Email   LinkedIn   GitHub            │
```

L'antenne a trois anneaux et un socle, le formulaire quatre champs obligatoires : **chaque champ valide en allume un.** À l'envoi réussi, le faisceau part et **la pluie s'arrête**. En cas d'erreur, le message dit quoi faire et la saisie est conservée. Champs, schéma de validation et API inchangés.

**Livré (lot 4).** Chaque réponse valide agrandit aussi un abri autour de l'antenne : la pluie y éclate au lieu de tomber. L'envoi l'étend à toute la ville. Une erreur n'apparaît qu'après avoir quitté le champ ou à l'envoi, et le focus va au premier champ à corriger. Le schéma zod ne se charge qu'au premier focus.

Pied de page : la caméra s'abaisse vers le toit mouillé, le nom s'y reflète, et le curseur y laisse des ondes. Retirés : la ligne de version et le point « Easter egg », un bouton qui ne faisait rien. Konami est intact.

### 404

Image du hero, ville éteinte. « Secteur non trouvé. Le courant est coupé ici. » Le bouton « Rallumer et revenir » rallume la ville avant de revenir à l'accueil. Statut HTTP 404 réel.

**Livré (lot 4).** Une lampe suit le curseur et révèle la ville ; sans souris, elle balaie seule. La barre de navigation affiche « Hors du plan ».

---

## 6. Mouvement

**Verbe : tomber, puis tenir.** Deux courbes : `chute` = `CustomEase("M0,0 C0.55,0 0.1,1 1,1")` pour ce qui arrive, `power3.out` pour les réponses. Aucun rebond.

| Rôle | Traitement |
|---|---|
| Titres | Lignes masquées qui tombent en place, 0,9 s, décalage 70 ms |
| Boutons | Une nappe descend du bord haut (`clip-path`) et s'écoule par le bas en sortie |
| Liens, navigation | Le trait part du haut du mot, tombe et tient sous la ligne de base |
| Lignes d'index | La ligne visée s'abrite : ses voisines s'assombrissent, son plan se projette |
| Pression | Descente de 2 px, 100 ms |
| Focus | Anneau teal de 2 px, décalé de 3 px, plus le traitement de survol |

### Storyboard

| Moment | Durée | Ce qui se passe |
|---|---|---|
| Allumage | 2,2 s, plafond 2,6 s | Le nom est déjà là, en HTML, sur la ville éteinte. Les fenêtres s'allument, des plus vives aux plus sombres, au rythme du vrai chargement |
| Passage au hero | dans les 2,2 s | La première goutte frappe le T. Le compteur d'allumage **devient** le compteur de gouttes. Clic, touche ou défilement passent tout. Une seule fois (`visited` conservé) |
| Repos | continu | Pluie calme, néons qui respirent à ±4 %, reflets lents. En pause hors écran et onglet masqué |
| Monter la charge | 3 s, puis arrêt | 1 200 à 120 000 gouttes (300 à 30 000 sur téléphone). Au sommet, un seul éclair, la pluie s'arrête en plein vol et la mise au point passe de la ville aux gouttes. Le regard s'y déplace, le curseur les écarte. Second clic, « Relâcher la pluie » : tout retombe d'un coup |
| Le nom | continu | Miroir découpé en lettres : il renvoie la ville inversée, l'eau y ruisselle. Curseur, phares lointains et éclair l'éclairent |
| Raccord par le mur | 80 % d'écran | Caméra latérale : le mur traverse, le texte suivant est déjà posé dessus |
| Raccord par la vitre | 80 % d'écran | Un montant passe, les gouttes de la vitre réfractent le lieu suivant |
| Entrée à l'abri | raccord 1 vers 2 | La pluie cesse de tomber et coule sur la vitre |
| Sortie | raccord 7 vers 8 | Elle retombe, et percute les titres des lieux extérieurs |
| Mise au point | trois paliers de défilement | Silhouette, passerelle, ville : l'image et les mots passent du net au flou ensemble |
| Fin | envoi réussi, 2 s | Le faisceau part, l'abri s'étend à la ville, la pluie s'arrête |

### Architecture

```
app/engine/
  clock.ts      ticker GSAP -> Lenis -> ScrollTrigger -> scène (une seule horloge)
  journey.ts    pilote : lieu (0 à 9), exposition, charge, anneaux
  easing.ts     chute, réponse
  ride.ts       la conduite d'un trajet : cadre collant, caméra, relais, scène à la demande
  strip.ts      la bande des lieux : calcul pur, commun au DOM et au shader
  beacon.ts     l'antenne du contact : étages, abri, faisceau
  reflex.ts, drums.ts   verdict du réflexe, boucle synthétisée
  fall.ts       chute des textes, partagée par toutes les sections
app/scene/      chargé en différé, après le premier rendu du hero
  stage.ts      canvas OGL unique, logé dans le lieu affiché ; densité 2 / 1,5
  plates.ts     deux images à la fois, relief, sol, néons, allumage
  rain.ts       gouttes, collision avec les textes, arrêt en plein vol
  name.ts       le nom en miroir de la ville ; nameField.ts prépare ses arêtes
  pace.ts       palier adaptatif
  rig.ts        le canvas unique, prêté au lieu qui occupe l'écran
  trip.ts       ce que les trois trajets partagent ; envoie une image par affichage
  voyage.ts     premier trajet : identité, expérience, missions
  passage.ts    second trajet : équipe, outils, langues, intérêts ; shader dans district.ts
  finale.ts     troisième trajet : objectifs, contact, pied de page ; shader dans rooftop.ts
  chunks.ts     morceaux de shader communs, dont la lumière de chaque lieu
  glass.ts      gouttes et réfraction sur vitre, sol mouillé, lampes
  obstacles.ts  carte des impacts tirée des textes réels, refaite au redimensionnement
app/lib/wiring.ts   câblage outils, projets, calculé depuis les piles
public/depth/   masques dérivés, dans de nouveaux fichiers
```

- **Trajet.** Un cadre collant pour trois ou quatre sections. On défile vers le bas, la caméra file sur le côté. La scène WebGL dessine d'abord les images exactement à leur place, puis leur rend la vie : l'échange avec les `<img>` ne se voit pas.
- Aucun `overflow` sur la page quand un calque s'ouvre : il décroche les cadres collants.
- Les gouttes sont calculées dans le shader de sommets ; le CPU n'écrit que des uniforms.
- **Palier adaptatif** (`pace.ts`). Au-delà de 20 ms par image pendant 0,7 s, on baisse la densité, puis les gouttes. Avant d'effacer la scène, on tente encore la qualité plancher. Un sacrifice inutile est rendu : un appareil bridé à 30 images par seconde garde toute sa qualité. Le compteur affiche le nombre réel de gouttes ; la cadence ne s'affiche qu'à partir de 50 images par seconde.
- Les gouttes sont dessinées en un seul tracé, sans instances : sans carte graphique, on passe d'environ 10 à 60 images par seconde.
- Images de la scène : variantes `/_next/image`, même origine, donc CSP inchangée.
- Chaque section garde son `<img>`. Secours sans WebGL, économie de données ou contexte perdu : cette image, cadrée et voilée.
- **Une lumière par lieu** (`LIGHTING` dans `chunks.ts`). Les dix images ont presque les mêmes teintes. La scène donne à chacune la sienne, à luminosité égale : ambre pour l'atelier, la salle de réunion et la rue, teal franc pour les outils, argent pour les langues. Les fichiers d'origine ne changent pas.
- **Démarrage des scènes.** Images décodées hors du fil principal, shader compilé en avance par la carte graphique, préparation pendant une pause de lecture. Un trajet lointain ne se recalcule plus.
- GSAP Flip se charge à l'approche des missions ; sans lui, un dossier s'ouvre sans vol.
- framer-motion est sorti du projet au lot 5, `three`, `fiber`, `drei` au lot 1. GSAP est le seul moteur.

### Mouvement réduit

Version conçue exprès : ville allumée, pluie figée dans l'image d'origine, aucun canvas, aucun défilement piloté, aucun allumage. L'expérience devient une liste, tous les contenus sont ouverts, les câbles sont tracés. Le bouton de charge est remplacé par la phrase qu'il démontre.

---

## 7. Qualité et risques

| Risque | Parade |
|---|---|
| La pluie gêne la lecture | Le texte est sous abri, voile sous chaque bloc, contraste mesuré au pire moment |
| Raccords qui donnent le tournis | Un seul axe, vitesse plafonnée, caméra immobile pendant la lecture |
| Téléphone moyen trop lent | Palier adaptatif, densité 1,5, départ à 300 gouttes, mesure bridée ×4 |
| Safari | **Reste ouvert** : jamais mesuré, faute de navigateur de test compatible. À vérifier à la main avant la mise en ligne |
| Détourage visible | Masque du manteau repris à pleine résolution, bord adouci |
| Le plan-séquence vole la vedette | Il reste lent et muet. Une seule chose est spectaculaire : la charge |

**Tests.** Restent tels quels : H1 « JOH TANDOU » sous la navigation, 308 de `/1`, SEO, middleware, API. Les tests liés à l'ancienne pluie par section et aux carrousels seront réécrits avec la même intention : pluie présente, sans interaction, coupée en mouvement réduit, en pause hors écran, contenus complets.

## 8. Demandes

Réglées avant le lot 3 : traductions anglaise et espagnole de la section Langues.

Réglées au lot 1 : navigateurs de test (Playwright 1.65.1 utilise le Chromium déjà présent, WebKit reste non mesuré), Satoshi servie par le site, configuration ESLint.

En attente :

1. **Facultatif.** Des captures réelles de TopSeeker feraient plus pour la note de contenu que n'importe quel effet.

## Clavier : un groupe, un arrêt

La batterie et les deux colonnes d'outils ne prennent qu'un arrêt de tabulation chacune (`useRovingFocus`). On y circule aux flèches, Début et Fin ; une étiquette le dit au focus. La page passe de 95 à 50 arrêts, le formulaire arrive au 40e, et « Contacter » reste atteignable dès la navigation.
