# Bonus de survie et de tournoi — 21 décembre 2026

Versions : Site/HTML `2026-12-21.3c55234cf4f3` ; Netlify préparé `2026-12-21.b160bcc44ea5`.

- 30 vérifications Chromium du moteur : probabilités exactes, 1 000 positions hors des rochers sur les quatre plateformes, réductions et augmentations de dégâts, bouclier contre coups/paralysie/sort fatal/charge, CPU sans ciblage pendant l’invisibilité, vitesse et expirations, pause/onglet masqué, ramassage uniquement joueur et pendant un déplacement rapide, renouvellement sans cumul de puissance, chute, exclusion des autres modes, victoire complète dès le premier tour sans double paiement, apparition à 10 s et remplacement à 20 s, réinitialisation et mobile.
- 6 tests API spécifiques réussis : répartition 1 % exacte, temps minimum, palier entier, une seule chance par palier, compte et combat ciblés, résultat automatique dès le premier tour, répétition et restauration, refus des bonus falsifiés/ordinaires/remplacés/anciens, égalité, conservation du tournoi classique.
- Régressions : 33 tests API existants et 6 tests de statistiques de parties réussis, exécutés directement avec Node sur PGlite.
- 4 parcours navigateur serveur : vraie attente de 10 secondes actives, ramassage du bonus serveur, réponse simulée perdue après paiement, nouvelle tentative sans doublon, résultat conservé après actualisation et récupération du compte dans un autre navigateur.
- Rendus ordinateur et mobile inspectés. Scripts des deux HTML analysés sans erreur, builds réussis. Les simulations de CPU immobile et tirage contrôlé sont uniquement dans les tests ; le serveur de test à tirage contrôlé reste sous `.local-data`, exclu du paquet. Aucun accès de test livré.
- Le Site conserve les profils locaux. Netlify reste un paquet préparé, sans nouveau déploiement Netlify. Pas de nouvel essai du duel entre deux réseaux Internet.

# Compte à rebours et promotions de joueurs — 21 décembre 2026

Versions : Site/HTML `2026-12-21.649452e9d864` ; Netlify préparé `2026-12-21.2947a0faedf8`.

- 13 vérifications Chromium de la version locale : heures totales et zéros initiaux, bornes d’ouverture et fermeture, cadeau déjà récupéré, horloge inconnue, promotions Senior/Sous-admin/Admin, avantages, niveau 4 gratuit et niveau 5 payant, absence de rétrogradation, persistance, largeurs 320/390 px. Aucune exception JavaScript. Le propriétaire admin est simulé uniquement dans la page de test isolée.
- 6 tests d’intégration de promotions (5 scénarios et le groupe) exécutés directement avec Node sur PGlite : migration, contrôle des droits, refus d’un rôle injecté dans un profil, répétition idempotente, récupération du compte, cartes, prix réduits et limite exacte de 3 000 pièces, quatre niveaux gratuits puis paiement, délégation admin et protection du nom dark silver.
- 53 tests de régression réussis, exécutés directement : 33 API, 7 cadeau de Noël, 7 rôles/cartes et 6 compteurs de parties.
- 5 parcours navigateur de la version serveur : promotion reçue sur un autre navigateur, achats et améliorations Senior, Sous-admin puis Admin, récupération du rôle avec le code personnel, compteur actualisé avec l’heure serveur.
- Contraste du compteur ajusté après inspection des captures ordinateur et mobile. Builds Site/HTML et Netlify réussis. Aucun accès de test livré. Netlify reste préparé, non déployé ; le Site actuel conserve ses profils locaux.

# Cartes de combat par palier — 21 décembre 2026

Versions : Site/HTML `2026-12-21.3212b17283d1` ; Netlify préparé `2026-12-21.0d0ff4ff53ca`.

- 19 vérifications Chromium réussies : seuils 0/9/10/99/100/199/200/201, grandes valeurs et valeurs invalides, dixième victoire réellement encaissée par le moteur, conservation des pièces, actualisation, changement de compte, décodage des trois fonds intégrés et largeurs 320/390 px.
- 4 parcours de la version serveur réussis : neuf tournois enregistrés, dixième tournoi terminé via l’écran de combat, carte attribuée immédiatement, rang et 10 000 pièces conservés après actualisation et récupération du compte dans un second navigateur.
- Rendus Volcan, Glace et Pro inspectés sur ordinateur et Pro sur mobile ; contraste du solde ajusté. Les fonctions de test restent hors des pages livrées.
- Builds Site/HTML et Netlify réussis. Aucune modification du serveur économique ou des récompenses. Netlify reste un paquet préparé, non déployé.

# Carte de combat et compteurs de pièces — 21 décembre 2026

Versions : Site/HTML `2026-12-21.318f463730d4` ; Netlify préparé `2026-12-21.071e6e526039`.

- 13 vérifications Chromium ciblées réussies : ancien compte conservé, compteur de victoire/défaite/abandon, survie cumulée, répétition sans doublon, retour arrière en cas de sauvegarde impossible, montant réellement crédité au plafond, valeurs invalides, nouveau compte, achat sans baisse des gains, persistance après actualisation et rendu mobile à 320/390 px. Captures inspectées ; aucune exception JavaScript.
- 33 tests API et 7 tests cadeau de Noël réussis, exécutés directement avec Node : gains isolés du solde, exclusion des dons/retraits/achats et du cadeau de Noël, migration une fois, plafonds, refus de compteurs fournis par le client et opérations répétées.
- 16 parcours navigateur de la version serveur réussis, dont une vraie survie de dix secondes avec réponse perdue puis nouvelle tentative. Les deux navigateurs affichent le même solde, 100 pièces gagnées en survie et 1 000 en tournoi.
- Versions Site/HTML et Netlify construites. Netlify reste préparé, non déployé. Aucun historique de gains n’est reconstitué avant cette mise à jour ; les anciens soldes et victoires restent intacts.

# Collections et améliorations individuelles — 21 décembre 2026

Versions : Site/HTML `2026-12-21.65be883d24e8` ; Netlify préparé `2026-12-21.57f7ee06d82f`.

- 17 vérifications Chromium ciblées réussies : remises des cinq héros, date de l’annonce, éclair, migration des bonus sur tous les héros déjà possédés, nouveaux achats à zéro, dix niveaux indépendants, prix successifs, plafond, persistance, statistiques de combat individuelles et duels sans bonus. Aucune exception JavaScript. Captures inspectées sur ordinateur et à 390 px ; débordements vérifiés à 320 et 390 px.
- 31 tests API réussis (30 scénarios et le groupe) : migration serveur, propriété du personnage, dix niveaux, choix obligatoire, prix Noël, gratuité admin, récupération sur un autre navigateur et protection contre les paiements répétés. Tests avec moteur PostgreSQL en mémoire.
- 15 parcours navigateur serveur réussis : création/récupération des comptes, administration, dons/retraits et notifications, achats et amélioration individuelle après réponse 503, tournoi, duo local, survie et persistance après actualisation.
- Les versions Site/HTML et Netlify ont été construites. Netlify reste un paquet préparé, non déployé. L’annonce de fin de collection ne programme pas sa suppression automatique. Aucun nouvel essai WebRTC entre deux réseaux.

# Trio de Noël et collections — 21 décembre 2026

- 34 vérifications de jeu dans Chromium : trois achats et persistance, filtrage par compte, compositions des collections, menu mobile 320/390 px, dégâts 8/50/3/3/25, charge 25 %, immobilisation limitée à la charge, obstacles, portée, éjection, protection des cibles paralysées, téléportation dans les deux orientations et états du duel privé. Régressions Dobby et cadeaux de Santa Claus vérifiées.
- 30 tests API PostgreSQL réussis (29 scénarios et le groupe) : dont les trois prix imposés côté serveur, fonds insuffisants, répétition d’un achat, récupération sur un autre navigateur et achat admin gratuit.
- 15 parcours navigateur de la version serveur réussis : création/récupération des comptes, administration, dons/retraits et notifications, personnages possédés, achats, tournoi, duo local, survie et sauvegarde après coupure.
- Collections inspectées sur ordinateur et mobile. Pas de connexion WebRTC réelle entre deux réseaux dans cette vérification ; les nouveaux états transmis et reçus sont vérifiés dans le moteur.
- Les versions Site/HTML et Netlify ont été construites. Netlify reste un paquet préparé, sans publication Netlify depuis cette tâche.

# Vérification du Casse-Noisette — 21 décembre 2026

- 24 vérifications Chromium réussies : achat à 3 000 pièces et persistance, sélection locale à deux, menu à 320/390 px, dégâts 4 %, charge 25 %, téléportation dans les deux orientations, murs de glace et vide, protection des cibles paralysées, régression Dobby et réception des états du duel privé. Aucun test de connexion WebRTC réelle entre deux réseaux n’a été ajouté.
- 27 tests API PostgreSQL réussis (26 scénarios et le groupe), dont prix serveur 3 000, fonds insuffisants, répétition d’un achat, récupération sur un autre client et gratuité admin.
- Apparence du menu et de la boutique inspectée dans Chrome. Versions Site/HTML et Netlify préparées avec succès. Netlify reste un paquet préparé, sans publication Netlify depuis cette tâche.

# Santa Claus et interface iOS — 21 décembre 2026

- 26 tests PostgreSQL réussis, dont prix serveur 2 500, refus à 2 499, reprise du compte sur un autre navigateur et achat admin gratuit.
- 33 vérifications de régression réussies : duel local, commandes, promotions et survie à une vie.
- 21 vérifications Chromium réussies : achat/persistance, dix héros, mobile 320/390 px, dégâts 5/15, charge 25, paralysie une seconde, cible paralysée protégée, trajectoires, mur de glace, traîneau évitable et réception des cadeaux dans le duel privé.
- Captures ordinateur/boutique/mobile inspectées ; thème clair et contrastes corrigés face aux styles Noël précédents. Aucun hook de test livré.
- Netlify reste une archive prête à déployer, aucun déploiement Netlify effectué.

# Vérification du cadeau de Noël — 21 décembre 2026

- 25 tests comptes/économie réussis, avec All Might à 4 500 pièces.
- 7 tests cadeau/PostgreSQL réussis : bornes temporelles exactes Paris/UTC, double demande et deux sessions, relance serveur, admin, compte ancien, plafond sans versement partiel, achat au nouveau prix.
- 7 parcours Chromium réussis : blocage avant/après, double clic, actualisation, achat, largeur 320/390 px, heure serveur indépendante de l’horloge du PC, coupure de réponse après versement puis nouvelle tentative. Aucune exception JavaScript.
- Deux versions HTML : scripts analysés sans erreur. Aperçu visuel vérifié sur ordinateur et mobile.
- Netlify reste une archive prête à déployer, aucun déploiement Netlify effectué.

# Survie à une seule vie — 21 décembre 2026

Versions : Site/autonome `2026-12-21.2390dd018ccb` ; Netlify préparé `2026-12-21.14d3f4df7d31`.

La survie commence avec une seule vie, affichée comme un seul point dans le HUD et annoncée dans les commandes. Le premier K.-O. termine la partie. Les pièces des paliers atteints restent acquises. Une nouvelle tentative redonne une vie ; les duels et tournois conservent leurs trois vies. Les 33 contrôles ciblés du moteur sont adaptés à cette règle, dont le passage réel du premier K.-O. à l’écran de résultat. Syntaxe des deux versions vérifiée. Le serveur économique n’est pas modifié.

# Duel local, promotions et survie — 21 décembre 2026

Versions : Site/autonome `2026-12-21.850feb6310d1` ; Netlify préparé `2026-12-21.ce0a99673ef9`.

- 33 vérifications Chrome du moteur : deux entrées clavier indépendantes, trois vies et sauts, sélection, égalité des statistiques, victoires et revanche, promotions, CPU 20 renforcé, temps rémunéré et exclusion des pauses/onglets masqués, conservation des gains à la défaite et à l’actualisation.
- 25 tests PostgreSQL réussis (24 scénarios et le groupe) : comptes, admin, achats, tournois et nouvelles récompenses de survie. Paliers cumulatifs, contrôle du temps serveur, répétitions et concurrence, propriété du compte, plafond du solde et récupération d’une ancienne partie.
- 15 parcours navigateur réussis : trois sessions, achats et tournois existants, nouveau duel local et un vrai palier de survie. Réponse de paiement remplacée par une erreur 503 après crédit serveur, puis actualisation et récupération du résultat sans double crédit ; solde identique sur l’autre navigateur.
- Aucun accès de test inclus dans les pages livrées. Rendu ordinateur et accueil à 390 pixels inspectés. Scripts des deux builds vérifiés syntaxiquement.

Le Site existant conserve ses profils locaux. La version serveur Netlify reste préparée, non déployée. Le moteur de combat tourne dans le navigateur ; le serveur contrôle prix, propriété, montants, temps minimum et répétitions, sans simulation antitriche complète. Aucun nouvel essai du duel entre deux réseaux Internet.

# Carte enneigée — 21 décembre 2026

Versions : Site/autonome `2026-12-21.6daeb5b1beb3` ; Netlify préparé `2026-12-21.5383708f7040`.

Changement visuel du décor uniquement : visuel généré de 1562 × 1007, neige déposée sur les quatre plateformes et les terres du fond, falaises givrées. Builds des deux variantes réussis. Image intégrée et décodée dans Chrome, positions des personnages sur les plateformes inspectées, aucune exception JavaScript. Les données de collision sont identiques à la version précédente. Aucun changement de compte, prix, pouvoir ou musique. Le Site existant reste privé ; Netlify reste une version préparée non déployée.

---

# Version Noël — vérification locale du 21 décembre 2026

Versions finales : Netlify préparé `2026-12-21.86f73a35d3c2` ; Site/autonome `2026-12-21.c1bf883ff5a7`.

- Builds des deux variantes réussis. Aucun point d’accès de test intégré à la livraison.
- 23 tests PostgreSQL réussis (22 scénarios et leur groupe) : comptes, admin, remises au prix serveur, All Might à 4 750, Dobby à 7 500, Voldemort à 850 000, cinq prix d’amélioration, dons/retraits et notifications persistantes. Une confirmation ancienne ne masque pas un nouveau don ; une répétition d’opération ne double pas les compteurs.
- 13 parcours Chrome avec trois contextes isolés : comptes, reprise du compte, don/retrait sur un autre navigateur, notification conservée après actualisation et lecture partagée, achats et promotions, gratuité admin, réponse perdue après achat, tournoi complet et coupure réseau, classement, écran de 320 pixels.
- 42 contrôles Chrome du moteur réel et des profils locaux : neuf coups à 9 %, charge 75 %, pouvoir à 50 % pour les deux combattants, protection contre la paralysie, esquive et mur de glace, sérialisation des états du duel, prix et achats, message non lu après actualisation, animations réduites et largeur mobile. Portrait, menus, offres et lisibilité inspectés visuellement.
- 30 vérifications audio : valse de Noël originale stéréo de 21,818 s, pic 0,80, raccord adouci, lecture en boucle, jingle, volume, pause/reprise et voix K.O. ; sélection d’un fichier audio local, boucle et retour à la musique originale.

Les victoires et situations précises sont pilotées par DevTools dans des contextes de test ; aucune donnée de production n’est utilisée. Le Site existant conserve ses profils locaux. La version Netlify avec profils PostgreSQL est préparée mais non déployée. Le duel entre deux réseaux Internet n’est pas couvert par ces essais ; ses états ont été vérifiés localement. La chanson commerciale demandée n’est pas fournie.

Les sections suivantes conservent les résultats des anciennes versions et leurs anciens prix/règles.

---

# Historique des vérifications — 21 décembre 2026

Version Netlify préparée : `2026-12-21.0dabc96bc5b5`. Copie autonome et Site : `2026-12-21.ab8e64d653bf`.

- Build et syntaxe client/serveur : réussis.
- PostgreSQL PGlite : 17 scénarios, 18 tests avec le groupe principal, tous réussis. Prix Batman 1 500, Lord Voldemort 1 000 000, achat admin gratuit, refus du prix transmis par le client et du solde insuffisant ; sauvegarde CPU 20 et refus de 0, 21 et niveaux fractionnaires.
- Chrome avec trois contextes isolés : 11 parcours de comptes, dons, achats, reprise, tournoi complet et classement commun. Réponse 503 après achat et coupure réseau pendant un résultat : nouvelles tentatives sans double paiement.
- Gameplay dans Chrome sur la copie autonome : 32 assertions. Les cinq matchs démarrent aux CPU 11/13/17/19/20. Chaque CPU a des paramètres distincts et bornés. Coup normal du nouveau héros à 10 %, charge à 25 %, victoire de duel par impact du sort pour les deux combattants, fin réelle du match, esquive et blocage par un mur, tir manqué sans remboursement, sérialisation réseau, triple saut, rebond mural, achat local et persistance après actualisation.
- Copie autonome hors ligne : 7 vérifications réussies (profil, boutique, duel, tournoi, actualisation, protection du nom admin et absence de requêtes externes).
- Interface : 6 parcours Chrome, boutique à quatre cartes, onde irisée, reflets, animations nettoyées, clavier, mouvements réduits et écran de 320 pixels sans débordement horizontal. Captures inspectées sur ordinateur et mobile.

Les victoires de test sont simulées par DevTools ; le jeu livré ne contient aucun accès de test. Aucune base ni aucun compte de production n’ont été créés. Le déploiement Netlify, les migrations en production et le duel entre deux réseaux Internet restent à vérifier une fois l’hébergement disponible.


## Renommage et voix K.O.

Versions : Netlify `2026-12-21.fa0f2b175342`, Site/autonome `2026-12-21.cd5dc1fcafc1`. Syntaxe des deux pages vérifiée. Le PCM intégré dure 1,49 seconde, sans saturation (pic 0,83). 22 vérifications Chrome réussies ciblent le vrai moteur audio et les pertes de vie : annonce locale et distante, dernière vie, sort fatal, absence de doublons, file des annonces simultanées, son coupé/réactivé, pause, menu, nouvelle manche et persistance du personnage renommé. Le protocole invité est testé avec des états simulés ; aucun test entre deux réseaux Internet n’a été ajouté.

## Musique arcade et jingle de départ

Versions : Netlify `2026-12-21.78b00e434da1`, Site/autonome `2026-12-21.d058f538ff4a`. Les deux builds et la syntaxe des scripts intégrés réussissent. Les anciennes références à la musique techno-metal ont été retirées de l’interface et du moteur.

28 vérifications ciblées dans Chrome réussissent, sans exception JavaScript : premier départ par l’interface, revanche, tournoi, synchronisation invitée, absence de sources superposées, passage du jingle à la boucle, pause et reprise, retour au menu, fin de combat, réglages de son et de volume, et compatibilité avec la voix K.O. Le moteur de jeu réel est inspecté via DevTools ; les états distants sont simulés, sans ajouter de points d’accès de test à la page livrée. Aucun nouvel essai entre deux réseaux Internet n’a été effectué.

Les tampons audio effectivement rendus ont été exportés en WAV : musique stéréo de 25,946 secondes, pic 0,86 ; jingle stéréo de 2,4 secondes, pic 0,82. Aucun écrêtage, raccord de boucle adouci. Les sources de musique restent intégrées au HTML et ne demandent aucun téléchargement audio.


## Dobby, retraits et tournoi accessible

Versions : Netlify `2026-12-21.263ab708d5a8`, Site/autonome `2026-12-21.4a96f5810067`. Builds et syntaxe des deux pages réussis.

- 20 tests PostgreSQL réussis (19 scénarios + groupe) : Dobby au prix serveur de 10 000, admin gratuit, sauvegarde, retraits réservés à l’admin, montant validé, solde insuffisant refusé, répétition idempotente et concurrence avec un achat.
- 12 parcours navigateur sur le serveur local : bouton de retrait, refus de dépasser le solde, retrait visible sur un autre navigateur, achat de Dobby et persistance, tournoi complet aux niveaux 2/3/4/5/7 et récompense de 1 000 pièces.
- 52 vérifications Chrome du vrai moteur : quatre coups à 7 %, charge et téléportation, cible tournée de chaque côté, terrain et glace, bord de plateforme, téléportation aérienne sans saut supplémentaire, second combattant et sérialisation réseau ; paralysie protégée contre toutes les familles de coups, y compris les pouvoirs déjà lancés ; reprises du tournoi et achats locaux.
- Retraits locaux testés avec identité admin simulée dans DevTools : ledger de débit séparé, sauvegarde et absence de double application, solde nul, refus au joueur ordinaire. Le mécanisme d’identité de production n’a pas été modifié.
- Portrait et boutique inspectés sur ordinateur et à 320 pixels. Aucun débordement horizontal ni exception JavaScript. Aucun point d’accès de test intégré à la livraison.

Le duel entre réseaux Internet et le déploiement Netlify ne sont pas vérifiés par ces essais locaux. Le Site existant conserve ses comptes locaux et son audience ; les tests multi-compte concernent la version Netlify préparée.


## Charge du sort fatal à 50 %

Versions : Netlify `2026-12-21.b01a75456d4d`, Site/autonome `2026-12-21.81d491b4630b`. Builds et syntaxe des deux pages réussis. 22 vérifications ciblées dans Chrome : cinq coups à 10 % pour atteindre le seuil, refus à 25 % et juste avant 50 %, plafond à 50 %, consommation de la charge, sort fatal conservé, jauge à moitié pleine à 25 %, descriptions, même seuil pour le CPU et sérialisation réseau. Les sept autres personnages restent à 25 %. Aucune exception JavaScript.

## 21 décembre — Transparence et nouveaux tarifs

- Tests API exécutés directement : 33 réussis ; tests Noël : 7 réussis. Achat de Voldemort à 750 000, Astro à 800 et gratuité admin vérifiés côté serveur.
- Navigateur local : 6 contrôles réussis, avec débits exacts, promotions visibles, fonds transparents sans flou, ouverture/fermeture de la boutique sans textes superposés et affichage à 320/390 px.
- Captures accueil, boutique et mobile inspectées.
- Parcours navigateur serveur : 16 réussis, avec prix promotionnels actualisés, comptes sur deux navigateurs, achats, dons/retraits, tournoi et survie.

## 21 décembre — Glace, sous-admin, cartes et Noël

- API existante : 33 tests réussis. Cadeau de 25 000 pièces : 7 tests réussis, avec horaires Paris, unicité et reprises.
- Rôles et cartes : 7 tests réussis. Compte xX_Shadowfall_Xx reconnu après migration et reconnexion, boutique gratuite sauf Voldemort, améliorations, refus des dons/retraits et des cadeaux pour le sous-admin, choix des cartes, envoi admin, répétitions sûres, statistiques conservées. Statut cohérent dans la session, la recherche et le classement.
- Navigateur serveur : 20 parcours réussis. Nouveau rôle et achat gratuits, sélection persistante, carte offerte reçue sur un autre navigateur, cadeau et cinq promotions affichés.
- Navigateur local : 4 scénarios sous-admin et stockage des cartes réussis. Cartes de tournoi : 19 contrôles réussis, plus couleurs des noms et libellés, seuils et affichage mobile.
- Captures accueil glacé, boutique et cartes inspectées. Fonds bleutés translucides, flou 13 px sur les panneaux, texte clair sur les cartes illustrées.

## 21 décembre — Nouvel ordre des cartes et transparence légère

Versions : Site/autonome `2026-12-21.c8134a2ae09e`, Netlify `2026-12-21.9606944ef995`.

- Rôles et cartes : 7 tests API réussis, avec limites 0/9/10/99/100/199/200/201 victoires, cartes offertes et droits admin/sous-admin.
- Navigateur local : 20 contrôles réussis. Glace disponible à 10, Volcan automatique à 200, Pro sélectionnable à 200 ; statistiques conservées, texte lisible et affichage mobile.
- Navigateur serveur : 4 contrôles réussis. Dixième victoire réelle dans le jeu, Glace immédiate, actualisation et reprise du compte dans un second navigateur.
- Capture Volcan inspectée. Opacité des panneaux légèrement réduite, flou 13 px et bordures conservés. Builds et vérification des différences réussis.

## 21 décembre — Pro à 20, participations et Star Wars

Versions : Site/autonome `2026-12-21.493ae4b63a0f`, Netlify `2026-12-21.1803184382e9`.

- API exécutée directement : 33 tests existants, 7 Noël, 7 rôles/cartes et 6 participations réussis. Prix Voldemort 700 000, Pro à 20, droits conservés, migration des compteurs, reprises et abandon sans doublons, cinq tours pour une participation, compte retrouvé et champs client ignorés.
- Navigateur local : 21 contrôles de paliers et 6 parcours de statistiques/boutique réussis. Deux survies sans récompense, nouveaux tournois, reprise, actualisation, achat Voldemort, collection Star Wars sans doublons et disposition à 320/390 px.
- Navigateur serveur : 6 parcours réussis. Vingtième tournoi terminé via le moteur, Pro immédiate, compteurs identiques dans deux navigateurs ; réponse 503 simulée après sauvegarde du départ de survie, nouvelle tentative avec le même identifiant et une seule partie comptée.
- Carte de combat et collection Star Wars inspectées sur ordinateur et mobile après les animations. Transparence du dégradé 48 % à 30 %, flou 13 px.

Les profils antérieurs ne possèdent pas l’historique des participations ; les nouveaux compteurs commencent avec cette mise à jour et une note l’indique. Les tests ne créent aucun compte de production. La version Netlify reste un export préparé, non déployé.

## Prix de Santa Claus et fermeture de la boutique — 21 décembre 2026

- Prix de base : 100 000 pièces ; remise Noël 40 % : 60 000. Prix identique côté client et API.
- 8 vérifications Chromium réussies : prix, remise, clic intérieur, glissement intérieur-vers-extérieur, clic extérieur et focus, achat et persistance, Senior, petit écran.
- Suites API (33), rôles/cartes (7) et promotions (6) réussies. Les achats admin et sous-admin restent gratuits ; le nouveau prix exclut Santa Claus des achats gratuits Senior.

## Poids des bonus et niveaux de tournoi — 21 décembre 2026

- Poids par rareté : commun 90, rare 20, très rare 10, répartis également entre les bonus d’une même rareté. Un seul objet apparaît ; le tournoi conserve exactement 1 % de victoire automatique.
- Survie : commun 75 %, rare 16,666… %, très rare 8,333… %. Tournoi : commun 74,25 %, rare 16,5 %, très rare 8,25 %, victoire 1 %.
- Tournoi CPU 2/3/4/12/15 : affichage et démarrage des cinq manches vérifiés dans Chrome. 40 contrôles du moteur réussis ; 6 tests API réussis. Concordance client/API vérifiée sur 8 000 tirages dans chacune des deux versions HTML.

## Tournoi et cadence de Santa Claus — 21 décembre 2026

- CPU du tournoi : 2/3/12/14/17. Les cinq affichages et les niveaux réellement utilisés ont été vérifiés dans Chrome.
- Attaque normale de Santa Claus : délai minimal 0,6 s, préparation 0,12 s, animation 0,45 s. Dégâts 5 % et traîneau conservés. Cadence vérifiée pour les deux combattants ; appuis répétés sans lancer supplémentaire ; autres personnages et états réseau préservés.
- 26 contrôles ciblés du moteur réussis, aucune exception JavaScript. Builds Site et Netlify préparés.


## Validation de l’extension du 22 décembre 2026

- 31 contrôles du moteur dans Chrome : quêtes, Paris, entraînement, coopération, maps, coups directionnels, tableaux à 4/7/8 amis, achats et ralenti.
- 26 contrôles de régression de la cadence de Santa Claus, des attaques et des niveaux du tournoi.
- Sept fichiers de tests de l’API passent, dont les tests des quêtes, des achats et du passage à minuit. Base PostgreSQL éphémère via PGlite.
- Cinq vérifications du parcours navigateur avec serveur : progression, récupération de 100 et 500 pièces, achat d’un effet, actualisation et restauration dans une autre session.
- Fenêtres des quêtes, tournoi et vestiaire inspectées, ainsi que les quatre maps ; affichage à 1440 px et 390 px.
- Pas de nouvel essai de connexion WebRTC de bout en bout ; carte et direction des attaques sont présentes dans les paquets du duel privé.
- Tests locaux uniquement : le paquet Netlify reste non déployé. Aucun compte de test ni point d’accès de débogage n’est livré.

## Bonus toutes les 20 secondes — 22 décembre 2026

La première apparition a lieu après 20 secondes de combat actif, puis à 40 secondes, en survie comme en tournoi. Le compteur, l’aide et la limite côté serveur utilisent ce délai. Les durées des effets, les poids de tirage et les récompenses de survie restent inchangés. Validation : 42 contrôles dans Chromium, dont les seuils 20/40 secondes dans les deux modes, et les 7 fichiers de tests serveur réussis.

## Pattenrond — 22 décembre 2026

25 contrôles dans Chromium réussis : trois griffures à 12 %, charge de 25 %, téléportation dans les deux orientations et en l’air, refus derrière un mur ou dans le vide, protection des cibles paralysées, achat à 15 000 pièces, sélection locale/privée, améliorations et conservation après actualisation. Boutique vérifiée à 1440 et 390 px, sans exception JavaScript. Les 7 fichiers de tests serveur passent, dont achat de Pattenrond, solde insuffisant, prix serveur, récupération du compte et gratuité admin.

## Tenues détaillées — 22 décembre 2026

60 contrôles Chromium réussis pour le vestiaire personnalisé : trois tenues visibles sur chacun des 15 personnages, 30 illustrations transparentes et 15 tenues dessinées par Canvas, mouvements de course et d’attaque, prix conservés, essai gratuit, noms adaptés au personnage, achat/équipement, actualisation, retour au style original et affichage mobile à 390 px. Les 45 apparences ont été inspectées sur cinq planches de comparaison ; les fragments de silhouettes voisines dans les atlas sont écartés au chargement. Aucun changement des définitions de combat. Les 7 fichiers de tests serveur passent. Les 10 fichiers WebP conservent leur alpha et totalisent 2 681 150 octets. Source Site : 2026-12-22.306d87144a93 ; paquet Netlify : 2026-12-22.cc683e7e74c6.

## 22 décembre — Volcan net et dons des sous-admins

- Sept suites serveur réussies. Tests de don sous-admin, répétition idempotente, notification et récupération du solde sur une autre session. Retraits, montants négatifs, cadeaux de cartes et promotions refusés au sous-admin. Joueurs et seniors ne peuvent pas accéder aux dons. Retrait admin conservé.
- Quinze contrôles Chromium sur la version locale : recherche, don via formulaire, refus des appels directs non autorisés, absence de double crédit du million, notification, actualisation et largeur 390 px.
- Sept contrôles Chromium sur la version Netlify avec une base PGlite isolée en mémoire : formulaire, protection serveur et don retrouvé dans un second contexte navigateur.
- Trois contrôles de rendu : volcan 1 672 × 941 chargé, quatre plateformes inchangées, aucune exception JavaScript. Le visuel a été inspecté à la résolution de jeu 1 280 × 720.
- Le paquet Netlify est prêt à être déployé ; ces tests locaux ne constituent pas un déploiement Netlify.

## 22 décembre — Jambes de Voldemort et attaques rigides

- 1 440 poses rendues dans Chromium : 15 héros × 4 tenues × 2 attaques × 3 directions × 4 phases. Le test interdit tout appel au maillage déformable pendant ces attaques. Aucune exception JavaScript.
- Bras et jambes du modèle articulé gardent des longueurs fixes ; erreur numérique maximale 1,43 × 10⁻¹⁴. Les textures d’attaque conservent leur rapport largeur/hauteur. Le buste des modèles natifs garde ses dimensions.
- Jambes et bottes vérifiées pour les quatre tenues de Voldemort. Planches de poses rendues et inspectées pour les personnages et les tenues.
- Le rendu de deux combattants en attaque prend environ 0,4 ms en moyenne après préparation des textures, hors physique et décor, dans ce navigateur de test.
- Marche, dégâts, pouvoirs, collisions, achats et permissions conservés. Version Netlify reconstruite, sans nouveau déploiement Netlify.


## Cartes exclusives et animations rigides — 22 décembre 2026

- Huit suites serveur réussies, dont les seize transitions entre quatre rôles, les anciennes sélections, les dons de cartes réservées refusés et la rétrogradation persistante de Shadowfall.
- Deux navigateurs isolés : carte Admin / Sous-admin automatique, synchronisation des changements, fermeture de l’administration après perte du rôle, révocation après actualisation (11 contrôles).
- Version locale : 21 contrôles, dont choix unique du statut, perte et attribution des cartes, droits de dons et conservation des pièces.
- Rendu : 1 440 poses d’attaque et 1 920 autres poses ; absence de maillage déformable, proportions fixes et longueurs des membres conservées. Images de contrôle des quinze héros et quatre tenues, cartes sur bureau et mobile.
- Aucun profil réel utilisé : données locales isolées et base serveur en mémoire.


## Station orbitale, épaules et promotions — 22 décembre 2026

Huit suites serveur réussies. 66 contrôles navigateur réussis : suppression du mur central et collision absente dans les deux sens, pivots d’épaule et rotations du bras entier, prix et achats locaux corrects, rubans et annonce de remise. Les 24 parcours CPU réussissent sur les quatre cartes. Rendu de 3 360 poses sans changement des proportions ni longueurs des membres. Les données de test restent isolées des comptes réels.


## Coups articulés, agilité et cartes au choix — 22 décembre 2026

- Les huit suites serveur passent, dont les sélections de cartes classiques par Admin/Sous-admin, sauvegarde et récupération dans une seconde session, rejet de la carte de l’autre statut et transitions de rôle. Les anciennes règles imposant la carte unique sont remplacées.
- 21 contrôles dans la version locale et 33 contrôles dans deux contextes Chromium indépendants avec serveur mémoire : sélection, rechargement, rôle modifié à distance et révocation. Aucune erreur JavaScript.
- 30 vérifications de mouvement : garde et retour continus dans les trois directions, coude déplié à l’impact, vitesse et accélération en survie, contrôle aérien, réactions, mêmes dégâts et une vie pour le joueur. Les 12 parcours vers les plateformes hautes réussissent avec le CPU de survie ; les 24 parcours du duel standard restent réussis.
- Les planches des différentes tenues d’All Might, Dobby, Batman et du Lutin sont inspectées. Rotations rigides de l’épaule et du coude, poings fermés, proportions constantes. Les petits fragments détachés lors de la séparation des couches de bras sont retirés.
- Aucun compte réel modifié. Le paquet Netlify reste une version préparée ; publication sur le Site existant sans modifier son audience.


## Main d’All Might et total des combattants — 22 décembre 2026
Les quatre tenues sont rendues dans cinq phases du coup de poing et inspectées. Pouce, doigts et poignet sont distincts. Chromium confirme 15 combattants, puis 16 lors d’un ajout temporaire au catalogue de test et 15 après retrait. Le compteur et la description de la page suivent le catalogue ; aucune exception JavaScript. Builds du Site et du paquet Netlify réussis. Aucun compte réel modifié.


## Marche articulée et coude d’All Might — 22 décembre 2026

- Treize personnages bipèdes, leurs tenues de base et leurs trois variantes inspectés sur huit phases de marche ; All Might également inspecté en cinq phases du coup de poing et dans l’arène à la résolution de jeu.
- 2 640 articulations de jambes illustrées contrôlées : longueurs fixes, erreur numérique maximale de 1,43 × 10⁻¹⁴ ; hauteur du point d’appui stable pendant la phase au sol. Le cycle conserve au moins un pied en appui.
- Coude d’All Might échantillonné dans les trois directions : différence des angles entre 0,22 et 2,18 radians, jamais de pli inversé. Début et retour continus. Les couches de costume tournent sans changer leur rapport largeur/hauteur.
- Test de rendu de 1 440 poses d’attaque et 1 920 autres poses ; aucune exception JavaScript. Les petits fragments déconnectés sont éliminés lors de la préparation des couches, une seule fois par apparence.
- Dans le navigateur de test, préparation d’une silhouette : environ 43 ms ; rendu de deux combattants en marche après préparation : environ 0,1 ms, hors décor et physique. Ces mesures locales ne garantissent pas la même cadence sur chaque ordinateur.
- Vérifications isolées des comptes réels ; version Netlify reconstruite, sans nouveau déploiement Netlify.


## Main réaliste, visage proportionné et Santa Claus — 22 décembre 2026

Inspection navigateur de cinq poses d’All Might et de Voldemort pour les quatre apparences. Atlas de main chargé et trois matières contrôlées ; tête réduite uniformément, menton fixé au col. Nom Santa Claus vérifié dans le catalogue et absence de l’ancien nom dans le HTML livré. Prix de base 100 000 pièces, attaque normale 5 %, cadence 0,6 s et identifiant `santa` inchangés. Aucun étirement ni erreur JavaScript dans les 1 440 poses d’attaque et 1 920 autres poses de la suite de rendu existante. Les 34 tests de la suite API, dont achat et restauration de Santa Claus, réussissent. Builds Site, autonome et Netlify préparés ; aucun compte réel utilisé.


## Cou de Voldemort — 22 décembre 2026

Inspection dans Chromium de la garde, préparation, extension, repli et retour pour chacune des quatre apparences. Tête à sa taille d’origine, cou visible, crâne entier et col raccordé. Aucune exception JavaScript. Builds du Site et du paquet Netlify réussis ; aucun compte réel utilisé.


## Cinématiques d’arène — 22 décembre 2026

29 contrôles navigateur réussis : décodage WebM effectif, nouvelle partie et revanche, pause/reprise, menu, victoire et défaite, fin automatique et passage clavier, focus, résultat intact, succession ralenti/éruption, absence sur les autres cartes, repli Canvas, mouvements réduits et états réseau simulés avec répétitions. Captures inspectées dans l’arène. Aucune exception JavaScript. Les récompenses sont traitées par le chemin habituel avant le masquage temporaire du résultat ; aucun nouvel appel serveur n’est ajouté. Contrôles effectués sur des profils isolés.


## Film plein écran et nouvelles références — 22 décembre 2026

16 contrôles navigateur réussis : couverture du viewport, décodage vidéo, arrêt du CPU et des chronomètres, pause et reprise, passage, retour au menu, fin automatique, éruption conservée, synchronisation simulée invité/hôte, mouvements réduits, disposition mobile et absence d’exception JavaScript. Captures inspectées pour les cinq personnages au repos, en marche et en attaque ; les jambes photographiées restent entières pour éviter une rupture aux articulations. Les tests utilisent uniquement un profil isolé.


## Marche articulée et mises à jour

- Hanches, genoux et chevilles animés séparément pour les nouvelles références, sans changement de longueur des jambes. Les pieds se lèvent en alternance ; la cadence suit le déplacement réel.
- Arrêt de la marche au repos, en saut, pendant une paralysie ou un choc. Les photos fournies restent utilisées même si une ancienne tenue est équipée.
- Contrôle automatique de 1 936 poses dans la préparation du jeu et les constructions Site et Netlify. Test navigateur réussi avant et après rechargement sans cache.


## Jambes de Voldemort plus épaisses

Les cuisses et mollets visibles pendant la marche sont plus larges, avec un pantalon ombré qui se resserre aux chevilles. Les pieds de la référence gardent leurs proportions ; les articulations et la longueur des jambes sont inchangées.

Cycle complet inspecté dans Chromium, aucune erreur JavaScript. Les 1 936 contrôles de poses passent lors de la construction.


## Clip Ariane 6

Les 16 contrôles de cinématique passent avec le nouveau clip : lecture effective, plein écran, gel du combat, pause/reprise, passage, fin automatique et synchronisation simulée. Capture inspectée : vidéo verticale complète, crédit et bouton visibles. Aucune exception JavaScript.


## Son du décollage et raccord des genoux

Le décollage Ariane 6 conserve maintenant sa piste sonore originale. Le bouton « Couper le son / Activer le son » fonctionne pendant la vidéo et respecte la préférence de son du jeu. Si le navigateur exige un clic pour autoriser le son, la vidéo continue et le bouton permet de l’activer. La pause et le passage arrêtent aussi la piste sonore.

Voldemort a des cuisses et mollets encore plus épais ; un raccord rond et plein ferme les genoux pendant leur flexion. Les pieds et les longueurs des jambes restent inchangés.

26 contrôles navigateur réussis : piste audio décodée, coupure/réactivation clavier, préférence de son, refus de lecture sonore automatique simulé, repli MP4, pause et passage, gel du combat et fin automatique. 242 poses et 438 504 pixels des genoux vérifiés, sans trou ; captures inspectées. Aucune exception JavaScript.


## Démarrage sonore automatique et jambes élargies

28 contrôles navigateur réussis. Un vrai clic sur Jouer lance la vidéo avec une piste audio décodée, active et non muette, même avec la préférence générale enregistrée sur off. La coupure ne vaut que pour la vidéo en cours. Les genoux restent opaques dans 242 poses et 867 328 pixels contrôlés. Capture de marche inspectée ; aucune exception JavaScript.


## Attaques et raccords des personnages — 23 décembre

- Stormtrooper : coup de crosse animé, avec le blaster retourné, les deux mains sur l’arme et les bras à longueur constante.
- Batman : bassin continu entre le torse et les jambes pendant la marche.
- Jedi : regard dans le sens du déplacement et de l’attaque.
- Voldemort : épaule couverte et bras raccordé pendant l’attaque.

Les contrôles de construction vérifient 1 936 poses de marche et 121 poses de frappe. Le rendu et la marche ont également été vérifiés dans le navigateur, y compris après un rechargement sans cache.

Contrôle des raccords : 484 poses et 180 532 pixels vérifiés, aucun trou dans les zones du bassin de Batman et de l’épaule de Voldemort. Le déplacement, l’arrêt, le saut et la paralysie restent fonctionnels ; les références restent utilisées en solo, duel local et survie avec les anciennes tenues. Aucune exception JavaScript. Captures des attaques dans les deux sens inspectées.


## Entraînement amélioré — nuit du 23 décembre

Dans Entraînement, ouvre « Réglages et commandes » pour choisir ton combattant parmi ceux possédés et n’importe quel adversaire d’essai. Le mannequin peut rester immobile, marcher ou sauter, sans attaquer. Le ralenti × 0,5 permet d’observer les animations. Les statistiques affichent le dernier coup et les dégâts cumulés.

La touche R replace les combattants et remet à zéro les attaques, paralysies, vies et statistiques. Échap ferme les réglages. Le bouton Reprendre fonctionne au clavier. L’entraînement conserve les pouvoirs libres et ne modifie ni les pièces ni les quêtes.

18 contrôles navigateur réussis : sélection, marche, saut, ralenti, dernier coup, respawn du mannequin, remise à zéro, clavier, absence de changements économiques, retour au menu et vitesse du duel normal. Affichage inspecté à 1440 × 1040 et 390 × 844. Aucune exception JavaScript.


## Compteurs de combat sur petit écran — nuit du 23 décembre

Le chronomètre et le nom du mode passent au-dessus des deux cartes sur les petits écrans. Les noms longs, les dégâts et la charge du pouvoir restent dans leur carte. Les gains de survie et la jauge du boss suivent la disposition des cartes sans les recouvrir. Les couleurs des noms et des dégâts sont plus lisibles sur le verre givré ; la jauge du boss conserve un texte clair.

210 contrôles navigateur réussis sur neuf dimensions (320 à 1440 px, portrait et paysage) en duel, entraînement, survie, duel local et boss. Vérification des noms longs, des libellés de tournoi, des débordements, des chevauchements, du compteur de survie, des contrastes du boss, de la pause et du retour au menu. Aucune exception JavaScript. Captures inspectées.


## Effets de combat plus lisibles — nuit du 23 décembre

Un indicateur distinct affiche la paralysie et la protection, avec le temps restant, ainsi que les bonus de dégâts de Batman et Dog Dark. La charge du pouvoir reste visible en même temps. Un pouvoir chargé pendant une immobilisation est indiqué « CHARGÉ » ; « PRÊT » revient quand le combattant peut agir. Le délai de retour et l’élimination sont également indiqués. Les compteurs suivent la pause et le ralenti de l’entraînement.

29 contrôles des états de combat réussis : dégâts inchangés, interdiction de frapper un adversaire paralysé, pause, expiration, ralenti, charge à 25 / 50 / 75 %, priorité des états, affichage sans mutation du jeu ou du compte, remise à zéro, cinq tailles d’écran. Les 210 contrôles de disposition du HUD passent aussi. Aucune exception JavaScript. Captures inspectées à 390 et 1440 px.


## Personnages d’essai visibles en entraînement — nuit du 23 décembre

Le choix de l’adversaire d’essai affiche maintenant le vrai personnage, avec le même rendu et les mêmes articulations que dans les combats. Le mannequin en bois ne remplace plus systématiquement tous les personnages. Marche, saut, remise à zéro et retour après K.-O. conservent le personnage choisi. Le repère au-dessus de l’adversaire indique « ESSAI ». Les contrôles et les règles de l’entraînement sont conservés.

43 contrôles du rendu de l’entraînement réussis : les quinze personnages passent dans le moteur de rendu ; les cinq personnages de référence ont exactement les mêmes pixels que le rendu de combat ; leurs poses de marche sont distinctes ; déplacement, saut, reset, K.-O. et rechargement sans cache vérifiés. Les 18 contrôles de fonctionnement de l’entraînement passent aussi. Aucune exception JavaScript. Captures inspectées sur ordinateur et petit écran. Aucun achat ni gain ajouté.


## Commandes clavier des menus — nuit du 23 décembre

Les raccourcis Ctrl, Alt et ⌘ du navigateur ne déclenchent plus de déplacement, d’esquive ou de pause dans le jeu. Les touches de jeu en cours sont relâchées lorsqu’on utilise ces raccourcis. Espace et Entrée activent les boutons du bandeau et les réglages sans provoquer un saut. Dans l’arène, Espace conserve le saut et Maj l’esquive. L’aide explique la navigation des menus avec Tab.

60 contrôles clavier réussis en solo, duel local et entraînement : raccourcis du navigateur, relâchement des touches, mouvement, saut et esquive, activation native des boutons avec Espace/Entrée, Tab, commandes, pause/reprise et perte de focus. Défaut reproduit avant correction : Ctrl+L déclenchait une esquive et Espace sur Musique sautait sans activer le bouton. Aucune exception JavaScript.

L’aide s’ouvre désormais au début, avec les commandes principales visibles, sans défiler automatiquement jusqu’au bouton de fermeture. Les 18 contrôles de fonctionnement de l’entraînement passent aussi.


## Combats en paysage sur petit écran — nuit du 23 décembre

Le bandeau et les compteurs occupent moins de hauteur en paysage : dégâts et vies côte à côte, chronomètre et compteurs de mode au centre. Les charges et les effets restent visibles. Les boutons du bandeau gardent une cible d’au moins 44 pixels. En entraînement, un bouton Réglages déplie les statistiques et les commandes ; Reprendre ou Échap le referme. Le mode portrait conserve son affichage complet.

Vérifications : 235 contrôles de disposition sur sept formats paysage, 38 contrôles tactiles (ouverture, défilement, fermeture, effets et rotation), 210 contrôles des formats existants et 18 contrôles de fonctionnement de l’entraînement. Aucune exception JavaScript. Captures inspectées à 568 × 320 et 844 × 390. Avant correction, les compteurs descendaient à 377 px sur un écran de 320 px de haut ; ils restent désormais sous 205 px dans les scénarios testés.


## Dégâts visibles à chaque impact — nuit du 23 décembre

Un compteur bref apparaît à côté du personnage touché : il indique les dégâts réellement ajoutés, y compris les bonus et réductions, avec une virgule pour les décimales. Il n’apparaît pas sur les coups bloqués, sans dégâts ou sur le sort fatal. Les chiffres restent lisibles sur petit écran ; les effets doux gardent le compteur fixe. Pause et ralenti s’appliquent aussi à sa durée. Les compteurs sont transmis dans les duels privés et conservés dans le ralenti de fin.

43 contrôles des compteurs réussis : quinze personnages, arrondi des dégâts, coups protégés, bonus de défense et de dégâts, pause, ralenti, capture de replay, sérialisation/réception d’un état de duel privé sans son de choc parasite, sort fatal, rendu sans mutation et limite de huit effets. Taille des chiffres et bornes vérifiées de 320 à 1 440 px dans les deux sens. Les 18 contrôles de l’entraînement et les 29 contrôles des statuts passent aussi. Aucune exception JavaScript. Captures inspectées sur ordinateur et en paysage. La transmission a été testée dans le navigateur par un aller-retour du protocole, sans ouvrir de duel réel entre deux personnes.


## Compteurs plus légers à actualiser — nuit du 23 décembre

Les compteurs de dégâts et les badges de bonus réutilisent maintenant leurs éléments pendant le combat. Ils ne reconstruisent plus le même affichage à chaque actualisation : les dégâts changent à leur seuil d’affichage, les secondes des bonus se mettent à jour et seuls les bonus expirés sont retirés. Leur apparence et toutes les règles de jeu sont conservées.

22 contrôles ciblés réussis. Mesure par MutationObserver sur les deux nombres de dégâts et le conteneur des bonus : 100 actualisations identiques produisaient 500 mutations et retiraient 600 nœuds avant correction ; elles produisent maintenant zéro mutation dans ces trois éléments. Cette mesure ne constitue pas un gain mesuré de fréquence d’images. Seuils, couleurs, création/expiration des bonus, changement de mode, conservation des nœuds et de la progression vérifiés. Capture finale inspectée dans une vraie partie de survie d’un compte local isolé. Les 29 contrôles des statuts et 18 contrôles de l’entraînement passent aussi. Aucune exception JavaScript.


### 23 décembre — origine du blaster

92 contrôles navigateur : alignement au canon dessiné (tolérance 0,001 pixel), flash et particules, deux directions, arrêt, marche, saut et direction d’attaque opposée au déplacement ; une émission par attaque ; traînée hors du corps ; collision, dégâts (14 %) et paralysie (2 s) inchangés ; origine des autres projectiles et rendu de secours vérifiés. Aucune erreur JavaScript. Régression : 1 936 poses de marche, 121 coups de crosse et 484 poses de raccords Batman/Voldemort sans trou.


### 23 décembre — tenues fournies et raccords du bras

- Sept fichiers source copiés à l’identique ; aucune nouvelle image générée. Le moteur détoure les photos et anime les parties avec des rotations rigides.
- 35 contrôles de rendu et de sélection : 484 poses de frappe, 25 410 points sur les raccords du bras intégralement opaques ; longueur des os constante. Tenues en combat, accueil et vestiaire, marche, sauvegarde et rechargement complet vérifiés.
- 356 contrôles du blaster sur 32 poses : quatre apparences, deux directions, arrêt, marche, saut et direction opposée. Origines, traînées, flash, collisions, dégâts et paralysie vérifiés.
- Messages de duel simulés : apparence du partenaire reçue et utilisée pour son canon ; valeurs inconnues remplacées par la tenue normale. Pas de duel réel entre deux personnes pour cette vérification.
- Régression : 1 936 poses de marche et 121 coups de crosse ; 484 poses des raccords Batman/Voldemort sans trou sur 180 532 pixels. Aucune erreur JavaScript. Compte de test local isolé, sans modification d’un compte réel.


## 23 décembre — Batman et All Might

- Batman : les quatre images fournies sont utilisées pour la tenue normale, Aurore, Minuit et Royale, en combat comme au vestiaire.
- Torse et bassin continus ; cape derrière les jambes articulées, suppression des fragments de jambes immobiles pendant la marche.
- All Might : bras de frappe plus épais, mêmes longueurs et mêmes points d’attache.
- Vérification navigateur : 976 poses de Batman et 488 poses du bras d’All Might, 151 280 points de raccord sans transparence ; 47 contrôles d’intégration réussis, avec rechargement de la tenue équipée.
- Contrôle de marche inclus dans chaque build : 3 388 poses, plus 121 frappes de crosse. Prix, comptes, achats et règles de combat conservés.


## 23 décembre — Les quatre Dobby

- Images fournies intégrées pour Dobby normal, Aurore, Minuit et Royale, en combat, au menu et au vestiaire.
- Épaules et jambes articulées avec raccords continus ; tunique et accessoires conservés. Le raccord des jambes est également assuré au début de l’attaque.
- 976 poses de Dobby vérifiées dans les deux directions : 130 784 points de raccord sans transparence, longueur des membres constante.
- 59 contrôles d’intégration réussis, avec tenue conservée au rechargement. Contrôle de build : 3 872 poses de marche et 121 frappes de crosse.
- Prix, achats, comptes et règles de combat conservés.


## 23 décembre — Interface Verre / Classique et raccord de Dobby

- Nouvelle interface inspirée du centre de contrôle fourni : cartes sombres en verre flouté, angles arrondis, icônes de modes et textes clairs.
- Sélecteur Verre / Classique à l’accueil et bouton de bascule dans la barre du haut. Le choix reste enregistré après actualisation ; les deux styles utilisent les mêmes comptes, achats, mises à jour et règles de combat.
- Dobby : côté de la tunique conservé sous le bras mobile, tissu masqué par la main reconstitué, cape Royale raccordée ; aucun morceau de l’ancienne main ne reste sur le torse.
- Vérifications : 976 poses Dobby, 135 664 points de raccord opaques, membres de longueur constante ; 62 contrôles de changement d’interface, sauvegardes, clavier et menus ; 210 contrôles de disposition des combats sur neuf formats et cinq modes, avec contraste du compteur Boss.
- Contrôle de build : 3 872 poses de marche et 121 frappes de crosse. Aucun changement de prix, de dégâts ou d’accès.


## 23 décembre — Décors d’hiver et verre plus transparent

- Interface Verre plus transparente, avec flou doux et textes clairs ; bascule vers Classique toujours disponible.
- Château et station orbitale enneigés : nouveaux décors détaillés, neige et petits glaçons sur les plateformes, cadeaux décoratifs sur les côtés.
- Images créées avec l’outil image_gen.imagegen à partir des décors existants ; originaux conservés. Sources et consignes : web/assets/realism/winter-briefs.json dans le projet Sites.
- Vérification visuelle dans le navigateur, affichages normal et de secours ; plateformes et collisions identiques. 8 contrôles d’hiver, 62 contrôles d’interface et 210 contrôles des compteurs réussis, sans erreur JavaScript.
- Builds : 3 872 poses de marche et 121 frappes de crosse vérifiées. Comptes, prix, achats, dégâts, droits et cinématiques conservés.


## 23 décembre — Raccord du bras de Dobby

- Contours du bras et de la main ajustés aux quatre tenues ; intérieur de manche et tunique conservés sur le corps.
- Épaule issue de la référence, avec bord fondu sous le bras mobile ; suppression du raccord circulaire visible. Les couches se recouvrent légèrement pour supprimer le trait transparent dû à leur lissage.
- 2 184 poses testées (marche, attaque et pouvoir, deux directions, quatre tenues) : 476 112 points de raccord opaques. Aucun pixel manquant dans la zone de l’épaule comparée à la référence au début du coup. Gros plans et combat examinés dans le navigateur.
- Contrôles complémentaires : 976 poses du torse et des jambes ; 59 contrôles d’intégration des tenues, du combat, du vestiaire et du rechargement. Source des images, dégâts, prix, comptes et achats conservés.


# Nouvelles références Dobby — 23 décembre, après-midi

Versions : Site/HTML `2026-12-23.30064d28c3a7` ; Netlify préparé `2026-12-23.ccfc2c79dc80`.

- Quatre PNG utilisateur conservés à l’identique, bonne correspondance normale/Aurore/Minuit/Royale ; nouveau rig dobbyOpen et deux bras rigides autour des épaules.
- 2 184 poses dans Chromium (quatre tenues, deux directions, marche/attaque/pouvoir), 4 368 connexions main-torse et 952 770 pixels intérieurs contrôlés, alpha minimum 255. Longueurs des bras constantes ; aucun pixel opaque manquant au début de la frappe par rapport à la source.
- 59 contrôles d’intégration : menu, vestiaire, combat, équipement et rechargement. Régression Stormtrooper : 484 poses, 25 410 pixels opaques, longueurs conservées. Aucune exception JavaScript.
- Build : 3 872 poses de marche et 121 coups de crosse. Captures agrandies, jeu et boutique inspectés.
- Comptes réels et économie inchangés. Netlify reste un paquet préparé, non déployé. Aucun duel réel entre deux personnes pour cette vérification.


23 décembre — Logo et transparence : 30 contrôles navigateur du démarrage, du passage automatique et manuel (souris/clavier), des formats ordinateur/mobile/paysage, de la réduction des animations, de la conservation des données et de la reprise après erreur d’image/navigation. 62 contrôles d’interface et 210 contrôles des compteurs ; contraste Boss corrigé après détection d’un contraste insuffisant sur fond blanc. Aucune exception JavaScript. Captures inspectées sur 1 440, 390, 320 et 844 px de largeur. Build : 3 872 poses de marche et 121 frappes de crosse. La construction du logo est idempotente et conserve le PNG source intact.


23 décembre — Dobby continu : 1 464 poses des quatre tenues dans les deux orientations ; 2 471 964 points intérieurs et bords de triangles examinés, alpha minimum 255, aucun triangle inversé. Temps médian de dessin observé dans le navigateur isolé : 1 ms (95e percentile 2,4 ms ; mesure locale). Captures des épaules, des jambes et des frappes inspectées. Build : 3 872 poses de marche et 121 coups de crosse ; garde ajoutée contre le retour de l’ancienne découpe des bras.


23 décembre — Pièce fournie : 33 contrôles dans Chromium, image embarquée chargée hors ligne, interface Verre et Classique, absence de débordement à 390 et 320 px, solde et achats conservés, prix Stormtrooper de 700 pièces inchangé, actualisation du solde après achat local isolé et retrait de l’icône de prix après achat d’une tenue. Aucune exception JavaScript. Captures inspectées. Image source intacte et intégration idempotente ; mêmes règles de marche conservées à la construction.


23 décembre — Icône des quêtes : 27 contrôles navigateur, image embarquée chargée hors ligne, deux interfaces à 1 440 et 320 px, ouverture via les deux boutons, trois objectifs conservés, progression et solde inchangés, aucun débordement horizontal ni exception JavaScript. Captures inspectées. Image source intacte et intégration idempotente.


23 décembre — Icônes des cinq modes : 54 contrôles navigateur. Images embarquées chargées hors ligne, correspondance des cinq boutons dans Verre et Classique à 1 440, 390 et 320 px ; absence de débordement horizontal. Tournoi entre amis ouvert, configuration et lancement du Boss à deux, démarrage de l’entraînement, de la survie et du duel libre vérifiés dans un compte local isolé. Aucune exception JavaScript. Captures inspectées. Cinq PNG sources inchangés et intégration idempotente.


23 décembre — Icône du jeu à deux : 65 contrôles navigateur. Six icônes chargées hors ligne, affectations dans Verre et Classique à 1 440, 390 et 320 px ; lancement du duel local et du Boss à deux, entraînement, survie, duel libre et ouverture du tournoi entre amis. Aucune exception JavaScript. Captures inspectées. Image source intacte. Limite des variables CSS rencontrée avec le grand PNG : corrigée par une déclaration de fond directe, sans modifier l’image. Intégration idempotente.


23 décembre — Icône du tournoi CPU : 36 contrôles navigateur. Image embarquée chargée hors ligne, bouton et titre dans les deux interfaces à 1 440, 390 et 320 px ; absence de débordement horizontal. Lancement puis rechargement et reprise du tournoi vérifiés dans un compte local isolé. Aucune exception JavaScript. Captures inspectées. Image source intacte.
## 23 décembre — Préparation du dépôt public SkyCrave

- Construction Netlify réussie : `2026-12-23.86984315f3b7`.
- `npm test` réussit ; exécution directe des huit suites : 77 tests réussis, aucun échec ni test ignoré (groupes compris).
- 44 fichiers sources prévus pour le dépôt ; recherche de motifs de clés privées et de jetons sans résultat. Les dépendances installées, sorties `public/`, données locales, fichiers d’environnement et clés admin sont exclus par `.gitignore`.
- Le déploiement Netlify et la création de sa base restent à effectuer.

## 23 décembre — Correction du premier déploiement Netlify

- Le journal Netlify confirme la création de la base, la réussite du build et l’empaquetage des fonctions. La publication a échoué avant l’application des migrations : les deux dossiers utilisaient le numéro `20261221`.
- Migration des rôles renommée en `20261222_player_roles` ; références de l’aperçu local, des huit suites de tests et de la documentation mises à jour. Le SQL reste identique.
- Noms et numéros des migrations vérifiés ; les deux migrations s’appliquent dans l’ordre, dans une seule transaction sur une base PGlite neuve. Les quatre tables attendues sont présentes.
- Build réussi ; 77 tests réussis, aucun échec. La réussite du prochain déploiement Netlify reste à confirmer.
