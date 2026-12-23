# SkyCrave — version Netlify

Cette version est préparée pour un site public Netlify avec une base de données partagée. Elle n’est pas encore publiée : aucun projet Netlify n’a été connecté pendant sa préparation. Le site ChatGPT existant reste inchangé.

Dépôt GitHub : [gheinrich/SkyCrave](https://github.com/gheinrich/SkyCrave). Les sources de ce projet sont placées à la racine du dépôt. Le dossier `public/` est généré par `npm run build` et exclu de Git.

## Jouer avec son compte

1. La première fois, choisir **Créer un compte** et un pseudo libre.
2. Télécharger ou recopier le **code personnel**, puis confirmer la création.
3. Sur un autre ordinateur, ouvrir la même adresse du jeu, choisir **Retrouver mon compte**, entrer le pseudo et le code.

Le code donne accès au compte. Il n’est pas envoyé dans une URL ni conservé dans le stockage local du navigateur. Le serveur en conserve une empreinte ; le navigateur reçoit un cookie de session protégé pendant 30 jours. Il n’y a pas de récupération par email : garder le code est nécessaire si toutes les sessions sont perdues. La déconnexion concerne l’ordinateur utilisé.

Les pseudos sont uniques après normalisation des majuscules et des espaces. La carte affiche le nom, le statut et les tournois gagnés. Pièces, personnages, améliorations et tournoi en cours sont partagés entre les ordinateurs ; le menu se synchronise toutes les 15 secondes et à son retour au premier plan. Actualiser la page charge la dernière version publiée.

## Publier sur Netlify

Ce projet contient un serveur et une base de données. Le dépôt d’un simple fichier HTML dans Netlify Drop ne suffit pas pour les comptes partagés.

1. Utiliser les sources du dépôt GitHub, sans `node_modules`, `public`, `.local-data`, `.netlify`, `.env` ni `admin-key.txt`. Le fichier `.gitignore` les exclut.
2. Dans Netlify, importer ce dépôt comme projet. Si le jeu est dans un sous-dossier, définir ce sous-dossier comme **Base directory**. La configuration `netlify.toml` prévoit **Build command : `npm run build`**, **Publish directory : `public`**, **Functions directory : `netlify/functions`** et Node 22.
3. Le paquet `@netlify/database` permet à Netlify de provisionner sa base PostgreSQL. Vérifier la disponibilité de **Database** dans **Data & Storage** du projet. Les migrations SQL du dossier `netlify/database/migrations` sont appliquées automatiquement au déploiement. Si cette fonction n’est pas disponible pour le compte, la base devra être configurée avant que le jeu puisse créer des comptes.
4. Pour activer l’admin, suivre la section suivante et définir `SKYBOUND_ADMIN_SECRET` dans les variables d’environnement **secrètes des Functions**, pour le contexte de production, puis déployer.
5. Attendre la réussite du build et des migrations. Ouvrir l’adresse HTTPS de production indiquée par Netlify, créer un joueur d’essai, puis vérifier sa récupération sur un autre navigateur. Partager cette adresse de production avec les amis.

Ne pas partager les adresses de prévisualisation : leurs bases peuvent être séparées de la production. Vérifier les conditions et les limites de l’offre Netlify choisie ; ce projet ne souscrit aucun service payant à votre place.

Documentation officielle : [Functions](https://docs.netlify.com/build/functions/api/), [Netlify Database](https://docs.netlify.com/build/data-and-storage/netlify-database/getting-started/), [migrations automatiques](https://docs.netlify.com/build/data-and-storage/netlify-database/migrations/), [connexion PostgreSQL](https://docs.netlify.com/build/data-and-storage/netlify-database/tooling/).

## Activer dark silver une seule fois

1. Sur votre ordinateur, dans le dossier du projet, exécuter `npm run admin-key`. Le fichier privé `admin-key.txt` est créé. La clé n’est pas affichée dans le terminal. Ne pas publier ce fichier.
2. Copier sa valeur dans la variable secrète Netlify **`SKYBOUND_ADMIN_SECRET`**, accessible aux Functions en production. Redéployer pour la rendre disponible.
3. Sur le jeu, choisir **Première activation admin**, puis saisir cette clé. Le nom est fixé à **dark silver**. Conserver le **nouveau code personnel** affiché et confirmer la création.
4. Désormais, utiliser **Retrouver mon compte**, le pseudo **dark silver** et son code personnel. Le compte déjà activé ne peut pas être réattribué avec un autre code, même avec la clé d’activation.

Le nom dark silver reste réservé même avant son activation. Les droits sont enregistrés et vérifiés par le serveur ; changer son pseudo, le HTML ou les données du navigateur ne donne pas les droits admin. L’admin achète gratuitement et recherche les joueurs pour leur donner ou retirer des pièces. Un retrait ne peut pas dépasser le solde du joueur ; il ne verse pas les pièces à l’admin. Sans configuration de la clé, la création de l’admin est refusée.

La clé d’activation peut être retirée de Netlify après l’activation. Les connexions avec le code personnel continueront de fonctionner. La préparation du projet n’a créé aucun compte admin réel et n’a inclus aucune clé de production.

## Commandes et contenu conservés

- **Q / D** ou **flèches gauche / droite** : bouger.
- **Espace**, **Z** ou **flèche haut** : sauter, jusqu’à trois sauts ; maintenir la direction du mur et sauter pour remonter.
- **J** : attaque légère. **K** : pouvoir après 25 % de dégâts infligés avec les attaques légères, 50 % pour Lord Voldemort ou 75 % pour All Might.
- **L / Maj** : esquive. **S / flèche bas** : descendre ; avec Mira, **S + K** vise le sol.
- **Échap / P** : pause. Commandes tactiles disponibles.

Quatorze personnages : Dog Dark, Mira et Slad gratuits ; Stormtrooper (700 pièces), Batman (1 500), Jedi de la lumière (2 000), All Might (4 500 en promotion), Dobby (7 500), Lord Voldemort (700 000) et les cinq personnages de Noël : Santa Claus (60 000), Casse-Noisette (1 800), Le Renne (6 000), Lutin farceur (4 500) et Astro (600). La carte enneigée, les mouvements, les pouvoirs et le triple saut sont conservés. Une musique de Noël originale accompagne les combats.

Vingt niveaux de CPU sont disponibles en duel libre. Les niveaux 11 à 20 renforcent les réactions, les esquives, les retours sur le terrain et le placement des pouvoirs. Lord Voldemort inflige 10 % par coup normal ; son sort vert gagne le duel entier à l’impact. Il consomme une charge de 50 % de dégâts infligés et peut être esquivé ou bloqué par le terrain. All Might demande 75 % ; les autres personnages conservent leur charge de 25 %.

Le tournoi comporte cinq combats de difficulté CPU 2, 3, 12, 14 et 17. Les défaites rapportent respectivement 0, 20, 50, 150 et 500 pièces ; le champion gagne 1 000 pièces et une victoire au classement. Revenir au menu conserve le tournoi ; **Abandonner et encaisser** le termine et verse la récompense du tour courant. Les résultats, dons et achats utilisent des identifiants d’opération pour éviter un double paiement lors d’une nouvelle tentative.

## Développement et améliorations

Avec Node.js 22 ou plus récent :

```sh
npm ci
npm run build
npm run dev
```

L’aperçu est disponible à `http://127.0.0.1:4180` sur cet ordinateur uniquement. Sa base de développement PGlite est sauvegardée dans `.local-data/db` et ne contient pas les comptes de production. `npm run admin-key` permet aussi d’activer un admin dans cet aperçu, avec des données séparées. Fermer le serveur avec Ctrl+C.

- `src/game-base.html` : base du jeu et moteur de combat.
- `src/community.js` et `src/account.html` : comptes, boutique, tournoi, dons, classement.
- `src/liquid-glass.css` et `src/liquid-glass.js` : surfaces en verre, reflets arc-en-ciel, réactions au clic et ouvertures animées ; les mouvements réduits du système sont respectés.
- `server/api.mjs` : règles et accès vérifiés côté serveur.
- `server/database.mjs` : connexion PostgreSQL en production.
- `netlify/functions/game.mjs` : entrée de la Function.
- `scripts/build.mjs` : assemble la page et crée un numéro de version.

Les modifications sont faites dans ces sources, puis le site est reconstruit et redéployé. Avec un dépôt Git connecté, les mises à jour peuvent être publiées par Netlify lors d’un nouveau commit. Ne pas modifier seulement `public/index.html`, car le prochain build le régénère.

## Vérifications et limites connues

`npm test` lance huit suites : API, cadeau de Noël, rôles/cartes, cartes exclusives, quêtes, compteurs de parties, promotions et bonus. Elles contiennent 77 tests au total (groupes compris). Si l’environnement n’affiche que les noms des fichiers, exécuter `for test_file in tests/*.test.mjs; do node "$test_file" || exit; done` pour vérifier tous les scénarios. Les résultats détaillés sont conservés dans `VERIFICATION.md`.

Les essais Chrome avec plusieurs contextes isolés couvrent aussi la création/récupération, le don entre comptes, les achats, un duel, cinq tours, la reprise après une coupure, la conservation après actualisation et un écran de 320 pixels. Pour les reproduire : lancer `node tests/browser-server.mjs`, lancer un Chrome de test isolé avec le port de débogage 9334, puis `node tests/browser.mjs`. La base et la clé de ces essais sont temporaires ; ne pas utiliser ce serveur pour publier.

- Le build et les tests locaux sont vérifiés. **Le déploiement réel Netlify et ses migrations restent à vérifier une fois le projet connecté.**
- Les anciens profils enregistrés uniquement dans un navigateur ne sont pas importés automatiquement. Cette version crée une nouvelle base commune ; recopier des soldes fournis par le navigateur permettrait de fabriquer des pièces.
- Les combats CPU restent simulés dans le navigateur. Le serveur contrôle les tours, les récompenses, les droits et les achats, mais il ne prouve pas qu’un combat a réellement été gagné. Une personne modifiant le client peut falsifier des résultats. Un classement résistant à ce type de triche demanderait une simulation des combats sur le serveur.
- Le duel privé WebRTC existant est conservé. Son fonctionnement entre réseaux Internet différents n’a pas été vérifié ici ; certains réseaux nécessitent un relais TURN qui n’est pas configuré dans ce projet.
- Le site demandé est public : une personne à qui le lien est retransmis peut également l’ouvrir. Le fichier `robots.txt` demande de ne pas l’indexer, mais ne constitue pas un contrôle d’accès.


### Voix K.O.

Chaque éjection déclenche une voix d’annonceur grave « K.O. ! », intégrée à la page et utilisable hors ligne. Les annonces simultanées passent à la suite. La musique baisse pendant l’annonce ; le bouton de son la coupe aussi. Le duel privé annonce les pertes de vie chez les deux joueurs. Le personnage est nommé **Lord Voldemort**, avec le même identifiant et les mêmes achats sauvegardés.

### Historique — musique arcade

Une composition originale de 16 mesures à 148 BPM remplace le morceau techno-metal : mélodie rétro, basse rebondissante, cuivres synthétiques et percussions. Un jingle original de 2,4 secondes accompagne le début de chaque combat, revanche, tour du tournoi et duel privé ; la boucle démarre après le compte à rebours. Web Audio synthétise les morceaux sans fichier externe ni service distant.

Le bouton **Musique arcade** contrôle la boucle. **Son actif** contrôle également le jingle et la voix K.O. La pause interrompt le son et reprend l’intro à sa position. La réception répétée des états du duel privé ne redémarre pas le jingle.


### Dobby et protection pendant la paralysie

Dobby coûte 7 500 pièces en promotion (au lieu de 10 000) : J donne un coup de poing à 7 % de dégâts de base ; K le téléporte derrière l’adversaire, sans dégâts et avec la charge habituelle de 25 %. Une destination bloquée ou dangereuse annule la téléportation et rend la charge. Les sauts restants sont conservés en l’air.

Les cinq tours deviennent accessibles avec les CPU 2/3/12/14/17 et les mêmes récompenses. Lord Voldemort reste jouable mais ne fait plus partie des adversaires du tournoi, y compris les anciens tirages repris.

Aucun coup ou pouvoir ne peut toucher un combattant paralysé, même un projectile déjà en vol ou le sort fatal. L’attaque qui déclenche la paralysie conserve ses dégâts normaux.

Le bouton **Retirer les pièces** utilise `POST /api/admin/remove` : rôle admin vérifié côté serveur, montant entier positif, contrôle du solde sous verrou de transaction, et identifiant d’opération pour éviter un double retrait lors d’une nouvelle tentative. Le résultat est visible sur les autres ordinateurs à la prochaine synchronisation ou actualisation.


## Noël, All Might et messages de l’admin

All Might est dessiné et animé dans le canvas : cheveux blonds, costume bleu/rouge/or, poings et muscles. J inflige 9 % de dégâts de base. K lance un projectile de six abdos stylisés : 50 % de dégâts de base, charge de 75 % de dégâts infligés par les coups légers. Le projectile respecte le terrain, l’esquive et la protection pendant la paralysie. Son prix de base est 5 000 pièces. La charge de Voldemort reste à 50 % et celle des autres personnages à 25 %.

La promotion de Noël est active jusqu’à une prochaine modification du jeu, sans date de fin automatique : All Might 4 500 (−10 %), Dobby 7 500 (−25 %), Voldemort 700 000 (−30 %). Les dix niveaux d’amélioration coûtent 90/180/270/360/450/540/630/720/810/900 pièces par personnage (−10 %). L’admin garde ses achats gratuits. Les personnages déjà achetés restent débloqués ; il n’y a pas de remboursement rétroactif.

L’interface conserve le verre translucide et les réactions irisées, avec neige animée, cadeaux aux coins, touches vert sapin, rouge et or. La neige est discrète en combat, n’intercepte aucun clic et s’arrête lorsque le système demande des animations réduites.

Une composition de Noël originale en valse (16 mesures, 132 BPM, 21,818 secondes) remplace la musique arcade pendant les combats. Elle est synthétisée localement puis jouée en boucle. Le jingle de départ et l’annonce K.O. restent disponibles. **It’s the Most Wonderful Time of the Year n’est pas incluse.** Dans Pause → Ta chanson en boucle, le joueur peut sélectionner son propre fichier autorisé (20 Mo maximum, entre 1 seconde et 10 minutes). Le fichier reste sur l’appareil, n’est pas téléversé et n’est conservé que pendant cette session. Le bouton de retour restaure la musique originale.

Les dons et retraits non lus sont indiqués séparément sous la carte de combat : « dark silver t’a donné… » et « dark silver t’a retiré… ». Ils persistent jusqu’à « J’ai compris ». Une confirmation ancienne ne masque pas une nouvelle modification arrivée entre-temps. Plusieurs dons ou retraits non lus sont regroupés par type.

`POST /api/notices/ack` confirme uniquement les compteurs vus du joueur connecté. Les champs `adminCredits`, `adminDebits`, `adminCreditsSeen`, `adminDebitsSeen` se trouvent dans le JSON du profil ; les anciens comptes utilisent zéro par défaut, sans migration SQL. Dons, retraits et confirmations sont transactionnels et idempotents. Les compteurs de notifications sont distincts du solde : un achat ne masque aucun message. Les montants des promotions sont calculés côté serveur.


## Carte enneigée

La map elle-même est désormais enneigée : quatre plateformes couvertes de neige, falaises givrées, petits glaçons et collines blanches en arrière-plan. `map-winter.png` est intégré au HTML pour conserver le jeu hors ligne. Les plateformes de collision et les règles de déplacement sont inchangées. Le décor provient d’une transformation du visuel d’origine avec l’outil intégré de génération d’images ; la neige tombante et les menus de Noël existants restent présents.


## Deux joueurs, rubans de promotion et survie extrême

« À deux sur cet ordinateur » ouvre une sélection séparée parmi les héros débloqués sur le compte. J1 : Q/D (ou A/D), Espace/Z/W, J/K/L ; J2 : gauche/droite, haut, U/I/O (ou pavé numérique 1/2/3). S et bas descendent des plateformes. Esc met le combat en pause. Les deux combattants gardent trois vies, le triple saut et les sauts muraux. Aucun CPU, aucune amélioration de compte et aucune récompense dans ce duel local. La revanche conserve les deux personnages.

Les cartes d’accueil affichent un ruban en haut à droite : All Might −10 %, Dobby −25 %, Voldemort −30 % et les cinq personnages de Noël −40 %. Les prix et promotions restent ceux de Noël.

« Survie extrême » oppose le joueur à Dog Dark CPU 20 : vitesse ×1,20, impulsion ×1,05, dégâts ×1,35 et projections reçues ×0,75. Son pouvoir est chargé au départ et après chaque K.-O. Le CPU revient indéfiniment ; le joueur a une seule vie et la partie s’arrête dès son premier K.-O. Les améliorations du joueur s’appliquent en survie. Même un sort fatal n’élimine le boss que jusqu’à son retour.

Chaque tranche complète de dix secondes de combat ajoute 100 pièces. Le compte à rebours, la pause, les commandes ouvertes, les onglets masqués et la fin de partie ne comptent pas. Les animations de choc et les réapparitions font partie du combat. Un compteur indique le prochain palier, les gains confirmés et les sauvegardes en attente. Les gains sont conservés à la défaite et au retour au menu. Une fraction de palier ne rapporte rien. La survie ne modifie pas le classement des tournois.

Validation : 33 vérifications ciblées du moteur dans Chrome, 25 tests PostgreSQL (24 scénarios et le groupe), 15 parcours navigateur de la version serveur. Deux touches physiques simultanées sont testées. Un vrai intervalle de survie est payé, sa réponse est volontairement perdue, puis la page est rechargée : un seul crédit de 100 pièces subsiste et apparaît sur l’autre navigateur. Captures vérifiées sur ordinateur et écran de 390 pixels. Les tests utilisent DevTools sans ajouter de point d’accès au jeu livré.

Les récompenses de survie sont calculées et enregistrées par le serveur sous verrou de profil. Chaque palier est cumulatif et les répétitions utilisent un identifiant stable. Le temps écoulé côté serveur empêche un versement trop tôt ; le navigateur mesure le temps de combat actif. Comme les résultats de tournoi, cette simulation reste exécutée côté client : ce n’est pas une validation antitriche complète. Les paliers non confirmés sont conservés dans le stockage de session et réessayés après actualisation ou reconnexion.

## Cadeau de Noël — 24 et 25 décembre 2026

Le cadeau près de « À toi l’arène » offre 25 000 pièces une seule fois par compte, du 24 décembre 2026 à 10 h inclus au 25 décembre à 10 h exclu, heure de Paris. L’API `christmas/claim` contrôle l’heure serveur et enregistre le solde et le marqueur `christmasGift2026` dans une même transaction verrouillée. Répéter une requête, changer d’appareil ou de session ne redonne pas le cadeau. L’interface se synchronise sur l’heure serveur, avec quatre états automatiques et une confirmation du versement. All Might passe à 4 500 pièces (−10 %). Aucun changement de schéma n’est nécessaire : le marqueur est ajouté au profil JSON existant. Cette version doit toujours être déployée et configurée sur Netlify pour partager les comptes.

## Santa Claus et menu inspiré d’iOS — 21 décembre 2026

Quatorze combattants. Santa Claus coûte 60 000 pièces en promotion (au lieu de 100 000) (gratuit pour l’admin), avec un portrait et un corps animés dans le canvas : bonnet rouge, barbe blanche, manteau rouge, ceinture et bottes. J lance un cadeau à distance qui inflige 5 % de dégâts de base et charge le pouvoir sur un impact réussi. K consomme 25 % de charge puis fait tomber un traîneau sur la position ciblée : 15 % de dégâts de base, paralysie d’une seconde. La zone est annoncée avant la chute et peut être évitée ; une cible paralysée reste protégée. Les plateformes et murs arrêtent les cadeaux. Les snapshots du duel privé distinguent les cadeaux du traîneau.

L’accueil, la boutique et les fenêtres utilisent un thème clair inspiré d’iOS : surfaces translucides, typographie système, grandes cartes arrondies, boutons bleus et commandes regroupées. Le décor de Noël, la neige, le cadeau de 25 000 pièces et les promotions sont conservés. Mobile vérifié à 320 et 390 px.

## Casse-Noisette

Casse-Noisette coûte 1 800 pièces en promotion (au lieu de 3 000) (gratuit pour l’admin). Son coup de bâton J inflige 4 % de dégâts de base. K le téléporte derrière l’adversaire, sans dégâts, avec une charge de 25 %, comme Dobby. Une destination bloquée ou dangereuse rend la charge. L’interdiction d’attaquer un adversaire paralysé est conservée. Son corps et son sceptre sont animés dans le canvas ; il est disponible dans les sélections solo, duo local et duel privé après achat.

## Trio de Noël et collections

Le Renne coûte 6 000 pièces en promotion (au lieu de 10 000) : J donne un coup de bois à 8 % ; K lance une véritable charge à 50 %. L’adversaire est immobilisé pendant cette charge seulement ; l’impact, un obstacle, la fin de portée ou l’interruption du Renne le libèrent. La charge ne peut pas toucher un adversaire déjà paralysé.

Le Lutin farceur coûte 4 500 pièces en promotion (au lieu de 7 500) : J frappe à 3 % ; K se téléporte derrière l’adversaire comme Dobby, sans dégâts. Astro coûte 600 pièces en promotion (au lieu de 1 000) : J lance un cadeau à 3 % ; K lance son chapeau à 25 %. Ces trois pouvoirs demandent 25 % de dégâts infligés pour être chargés. Les dégâts indiqués sont les valeurs de base, avant les améliorations. Les cadeaux et chapeaux s’arrêtent sur les obstacles. Les achats sont gratuits pour l’admin.

« Ton combattant » n’affiche que les héros possédés par le compte actif, y compris les trois héros gratuits. L’achat fait apparaître immédiatement le nouveau combattant. La boutique regroupe Astro, le Lutin farceur, le Renne, Casse-Noisette et Santa Claus dans la Collection Noël ; Dobby et Lord Voldemort dans la Collection Harry Potter. Les autres héros et améliorations restent disponibles.

## Collections et améliorations individuelles — 21 décembre 2026

La Collection Harry Potter possède un éclair décoratif en arrière-plan. La Collection Noël affiche « jusqu’au 10 janvier 2027 inclus ». Il s’agit d’une annonce ; une prochaine mise à jour retirera la collection de la boutique, sans supprimer les personnages achetés.

Toute la Collection Noël bénéficie de −40 % : Astro 600 (au lieu de 1 000), Lutin farceur 4 500 (7 500), Le Renne 6 000 (10 000), Casse-Noisette 1 800 (3 000), Santa Claus 60 000 (100 000). Les promotions des autres personnages restent identiques. Les achats admin sont gratuits et aucun remboursement rétroactif n’est appliqué.

Dans « Améliore un combattant », choisir un personnage possédé puis acheter l’agilité, la robustesse ou les dégâts. Chaque bonus possède 10 niveaux par personnage ; un achat ne bénéficie qu’au personnage choisi. Les dix prix successifs sont 90, 180, 270, 360, 450, 540, 630, 720, 810 et 900 pièces (promotion améliorations de −10 % conservée). Les bonus s’appliquent en solo, tournoi et survie ; les duels local et privé gardent leurs statistiques de base.

Les anciens niveaux globaux sont copiés une seule fois vers tous les personnages déjà possédés. Les personnages achetés ensuite commencent au niveau zéro. Le profil utilise `upgradeVersion: 2` et `heroUpgrades[hero]` ; la migration borne les valeurs et préserve les sauvegardes. La version serveur vérifie la propriété du personnage, le niveau maximal et le prix, et évite les paiements répétés après une réponse perdue.

## Carte de combat : pièces et gains cumulés — 21 décembre 2026

La carte affiche le solde de pièces disponibles, les pièces gagnées en survie et celles gagnées en tournoi. Les deux compteurs de gains sont cumulés par compte et ne diminuent pas lors des achats ou des retraits admin. Les dons et le cadeau de Noël affectent uniquement le solde, pas les gains de combat. Seules les pièces effectivement créditées sont ajoutées aux compteurs, y compris au plafond du solde.

Les anciens profils conservent leurs pièces et leurs victoires. Leurs nouveaux compteurs commencent à zéro, avec une indication visible : les gains antérieurs à cette mise à jour ne sont pas inclus. Les nouveaux profils comptent leurs gains dès leur création. Les champs `coinStatsVersion`, `survivalCoinsEarned`, `tournamentCoinsEarned` et `coinStatsPartial` sont enregistrés avec le profil. Le serveur enregistre chaque récompense et son compteur dans la même transaction, sans double comptage après une nouvelle tentative.

## Cartes de combat à débloquer — 21 décembre 2026

Le thème de la carte est calculé automatiquement depuis les tournois gagnés du compte : classique de 0 à 9, Glace de 10 à 19, Pro de 20 à 199, Volcan à partir de 200 en mode automatique. Les cartes déjà débloquées restent sélectionnables. Le palier le plus élevé est appliqué sans achat et les victoires déjà enregistrées comptent. Le passage de seuil est visible dès l’enregistrement de la victoire. Changer de compte, actualiser ou récupérer son compte restaure le thème approprié sans transférer celui d’un autre joueur.

Le volcan utilise la capture fournie. Les cartes Glace et Pro sont des adaptations horizontales des deux autres références, réalisées avec le générateur d’images intégré. Les fichiers PNG sont dans `battle-cards` à côté des sources du jeu ; le build les incorpore au HTML pour conserver le fonctionnement hors ligne. Les noms, statuts, victoires et compteurs de pièces restent des éléments HTML lisibles. Aucun bonus de combat ou changement des récompenses n’est associé à ces thèmes.

## Interface glacée et nouveaux prix

Les panneaux et fenêtres ont un fond translucide bleuté et un flou de 13 px, comme une plaque de glace. Les boutons conservent une légère transparence. Ouvrir une fenêtre masque le menu derrière elle ; fermer la fenêtre le réaffiche. Les visuels des cartes de combat débloquées restent conservés. Voldemort bénéficie de −30 % : 700 000 pièces au lieu de 1 000 000. Astro coûte 1 000 pièces hors promotion, soit 600 avec la réduction de Noël de −40 %. Les achats administrateur restent gratuits.


## Sous-admin et cartes de combat

xX_Shadowfall_Xx est sous-admin : la carte Sous-admin et les cartes de victoire sont au choix, et tous les achats de personnages et améliorations sont gratuits, sauf ceux de Voldemort. Le sous-admin peut rechercher un joueur et lui donner des pièces. Il ne peut pas retirer de pièces, offrir une carte ni promouvoir un joueur. Le statut apparaît sur sa carte de combat. Les autres comptes peuvent obtenir un rang par promotion d’un admin.

Sous la carte de combat, « Choisir ma carte de combat » permet de choisir Classique, Glace, Pro, Volcan ou le mode automatique selon les victoires. Les Seniors peuvent sélectionner toutes les cartes de victoire ; les joueurs choisissent parmi les cartes gagnées ou offertes. Admin et Sous-admin choisissent leur propre carte de statut ou une carte de victoire ; la carte de l’autre statut reste inaccessible. Le choix reste sauvegardé sans changer les statistiques.

L’admin peut ouvrir « Gérer les joueurs », sélectionner un joueur, choisir une carte et cliquer sur « Offrir cette carte ». La carte de victoire est débloquée chez le destinataire, et sélectionnée. Le destinataire peut ensuite reprendre sa propre carte de statut s’il est Admin ou Sous-admin. Ces deux cartes réservées ne peuvent jamais être offertes. Aucun changement de pièces ou de tournois.

Collection Noël −40 % : Astro 600, Lutin farceur 4 500, Le Renne 6 000, Casse-Noisette 1 800, Santa Claus 60 000 pièces. Le cadeau du 24 donne 25 000 pièces ; ses horaires du 24 à 10 h au 25 à 10 h, heure de Paris, ne changent pas.

Les panneaux de glace sont légèrement plus transparents : opacité du dégradé de 48 % à 30 %, avec le même flou de 13 px. Les bordures sont inchangées.


Parties jouées et collection Star Wars — 21 décembre 2026

La carte affiche « Parties de survie jouées » et « Tournois joués ». Chaque nouvelle partie de survie compte dès son lancement, même sans récompense. Un tournoi compte une seule fois, à son premier lancement (ou à sa première reprise après cette mise à jour pour un tournoi déjà en cours). Les cinq tours, égalités, actualisations, abandons et reprises ne le comptent pas à nouveau. Les anciennes participations non enregistrées ne sont pas reconstituées ; une note apparaît sur les anciens profils. Les compteurs sont séparés des victoires et des gains.

Les champs matchStatsVersion, survivalGamesPlayed, tournamentsPlayed et matchStatsPartial sont sauvegardés par compte. La version serveur applique les incréments et leur identifiant de requête dans une même transaction.

Collection Star Wars : Jedi de la lumière et Stormtrooper, avec leurs prix et attaques inchangés. Lord Voldemort : −30 %, soit 700 000 pièces. Pro est débloquée à 20 victoires.


## Compte à rebours et promotions de joueurs — 21 décembre 2026

Le cadeau affiche une capsule de verre sombre avec les heures totales, minutes et secondes restantes. Le compteur se met à jour chaque seconde : il vise le 24 décembre à 10 h (Paris), puis le 25 décembre à 10 h pendant la période d’ouverture. Il disparaît après récupération ou fermeture. Le cadeau reste à 25 000 pièces par compte.

Dans **Administration**, sélectionner un joueur, choisir **Joueur**, **Senior**, **Sous-admin** ou **Admin**, puis cliquer sur **Changer le statut**. Les montées et baisses de statut sont possibles ; le compte fondateur dark silver reste Admin. Les promotions conservent les pièces, personnages, statistiques et achats existants.

- **Senior** : toutes les cartes de combat au choix, personnages gratuits si leur prix actuel après remise est strictement inférieur à 3 000 pièces, et niveaux 1 à 4 gratuits pour chaque amélioration de chaque personnage possédé. Le niveau 5 redevient payant. Les personnages gratuits se débloquent dans la boutique ; ils ne sont pas ajoutés automatiquement.
- **Sous-admin** : carte Sous-admin ou carte de victoire au choix, et tous les achats gratuits, sauf Voldemort et ses améliorations. Dons de pièces autorisés ; aucun retrait, cadeau de carte ni promotion de joueur.
- **Admin** : toute la boutique gratuite, carte Admin ou carte de victoire au choix, dons/retraits de pièces, cartes offertes et promotions. Les admins promus ont les mêmes droits de jeu que dark silver. Le nom dark silver reste protégé.

Avec les remises actuelles, Senior peut débloquer gratuitement Stormtrooper, Batman, Jedi de la lumière, Astro et Casse-Noisette. Un personnage à exactement 3 000 pièces reste payant.

La version Netlify préparée enregistre le rôle dans PostgreSQL. `POST /api/admin/promote` vérifie le rôle admin, verrouille le compte cible et applique la promotion dans une transaction idempotente. Le rôle n’est jamais accepté depuis un profil client. Les droits, les prix après remise et le plafond des quatre niveaux gratuits sont recalculés côté serveur. Les promotions sont retrouvées à l’actualisation, à la synchronisation du menu et après récupération du compte sur un autre navigateur.

La nouvelle migration additive `netlify/database/migrations/20261222_player_roles/migration.sql` doit être appliquée après `20261221_accounts/migration.sql`, y compris pour un déploiement existant. Elle étend les rangs et autorise plusieurs admins tout en conservant dark silver comme admin. L’aperçu local applique les deux migrations. Les anciennes migrations ne sont pas modifiées. Ce paquet reste préparé, sans publication Netlify effectuée ici.


## Bonus à ramasser — 21 décembre 2026

En survie et dans chaque combat de tournoi, un bonus apparaît toutes les 20 secondes de combat actif, à un emplacement aléatoire sur l’une des quatre plateformes. Touche-le pour le ramasser. Le CPU ne peut pas le prendre. Un bonus non ramassé est remplacé au palier suivant.

| Bonus | Effet et durée | Survie | Tournoi |
| --- | --- | --- | --- |
| Invisible au CPU | Le CPU ne suit plus le joueur et cesse de l’attaquer pendant 10 s ; les projectiles déjà lancés restent dangereux | Très rare · 8,333… % | Très rare · 8,25 % |
| Intouchable | Aucun dégât, recul, paralysie ou immobilisation par une attaque pendant 10 s ; les chutes restent mortelles | Rare · 8,333… % | Rare · 8,25 % |
| Vitesse | +50 % de vitesse horizontale pendant 7 s | Rare · 8,333… % | Rare · 8,25 % |
| Dégâts CPU ÷2 | Le CPU inflige deux fois moins de dégâts pendant 10 s | Commun · 75 % | Commun · 37,125 % |
| Dégâts +50 % | Les coups et pouvoirs infligent 50 % de dégâts supplémentaires pendant 5 s | — | Commun · 37,125 % |
| Victoire du tournoi | Gagne immédiatement le tournoi entier, avec 1 victoire et la récompense de 1 000 pièces (dans la limite du solde maximal) | — | Légendaire · 1 % |

Le panneau de combat affiche l’arrivée du prochain bonus, celui à ramasser et les effets actifs avec leur durée restante. Des bonus différents peuvent coexister ; ramasser à nouveau le même renouvelle sa durée sans multiplier sa puissance. Les temps sont figés en pause et quand l’onglet est masqué. Une chute retire les effets actifs ; un nouveau combat ou le retour au menu réinitialise tous les bonus. Aucun bonus en duel libre, duel local ou duel privé. Les 100 pièces par tranche de 10 secondes de survie restent inchangées.

Dans cette version préparée, le serveur tire chaque bonus du tournoi avec `POST /api/tournament/bonus`, à raison d’un tirage par palier de 20 secondes après le compte à rebours. Rejouer une requête ne change pas le tirage. Le bonus est lié au compte, au tournoi, au tour et à l’instance de combat. Un redémarrage de combat réinitialise ses paliers ; un ancien bonus ou un bonus remplacé est refusé pour la victoire. La victoire immédiate est envoyée au résultat du tournoi avec l’identifiant du bonus : le serveur vérifie son type, verse la récompense et clôture le tournoi dans une transaction. Après une réponse perdue, le même résultat est récupéré sans deuxième versement. Aucune migration SQL supplémentaire : l’état est dans le JSON du tournoi. Les déplacements et ramassages restent simulés côté navigateur, comme les résultats des combats existants ; le serveur n’est pas une simulation antitriche complète.

Boutique : Santa Claus vaut 100 000 pièces hors promotion, soit 60 000 avec la remise Noël de 40 %. Un clic à l’extérieur du panneau ferme la boutique et ramène à l’accueil. Les clics à l’intérieur et les glissements commencés dans le panneau ne le ferment pas.

Les poids de rareté sont commun 90, rare 20, très rare 10. Un seul bonus apparaît toutes les 20 secondes ; les bonus d’une même rareté ont la même chance. En tournoi, 1 % reste réservé à la victoire automatique et les 99 % restants suivent ces poids. Quart de finale : CPU 12 ; demi-finale : CPU 14 ; finale : CPU 17.

Santa Claus : les cadeaux normaux sont lancés au maximum toutes les 0,6 s (contre 0,32 s auparavant). Le lancer démarre après 0,12 s et son animation dure 0,45 s. Dégâts de base : 5 %.


## Extension du 22 décembre 2026

Les trois quêtes du jour sont accessibles depuis le bouton en haut de l’accueil. Elles changent à minuit, heure de Paris ; les objectifs sont communs aux joueurs, mais la progression et les récompenses sont propres à chaque compte. Cliquer sur « Récupérer » après avoir terminé une quête. Une récompense ne peut être versée qu’une fois par jour. Les premières quêtes, le 22 décembre, sont celles demandées :

| Objectif | Récompense |
| --- | ---: |
| Réussir 10 attaques contre le CPU | 100 pièces |
| Gagner un combat du tournoi CPU avec Slad | 500 pièces |
| Survivre 50 secondes dans une même partie de survie | 300 pièces |
| Réussir 3 K.-O. contre le CPU | 180 pièces |
| Toucher avec 3 pouvoirs | 150 pièces |
| Gagner 2 combats contre le CPU | 250 pièces |
| Faire 20 sauts en combat | 100 pièces |
| Infliger 200 % de dégâts | 200 pièces |

Le roulement choisit exactement trois objectifs différents parmi ces huit. Les attaques, dégâts, sauts et pouvoirs du joueur 1 en solo, tournoi CPU, survie et boss peuvent faire avancer les objectifs correspondants. Entraînement, duels locaux et duels privés ne comptent pas. « Avec Slad » signifie une victoire dans un combat du tournoi, sans devoir remporter le tournoi entier. Les 50 secondes de survie doivent être atteintes dans une seule partie. Les pièces de quête s’ajoutent au solde ; elles ne gonflent pas les compteurs des gains de survie ou de tournoi.

Les huit améliorations :

- **Entraînement** : un mannequin, compteur d’impacts/dégâts et meilleur enchaînement. Pouvoirs toujours chargés, réinitialisation libre, aucune perte de pièce ni de vie. Quitter avec le bouton du mode ou Échap puis Menu.
- **Quêtes quotidiennes** : trois objectifs, barre de progression, récompenses à récupérer et renouvellement à minuit à Paris.
- **Boss à deux** : deux alliés sur le même clavier contre le Colosse, 500 PV, trois attaques annoncées et une seconde phase à mi-vie. Une onde de choc, des météores et un projectile. Les alliés ne se blessent pas. La partie continue tant que l’un des deux conserve des vies. Pas de récompense monétaire fixe supplémentaire pour ce mode.
- **Quatre arènes gratuites** : îles enneigées, château hanté, cœur du volcan et station orbitale. Plateformes différentes, murs escaladables. Le choix de l’hôte est transmis dans le duel privé.
- **Vestiaire et effets** dans la boutique : achat, équipement et retour au style original. Aucun bonus de puissance. Tenue Aurore 800, tenue Minuit 1 500, tenue Royale 2 500 ; impacts de glace 400, de feu 700, arc-en-ciel 1 200 ; confettis de victoire 600, feu d’artifice 1 500. Un style est utilisable avec les personnages du compte. Les droits gratuits existants s’appliquent aux cosmétiques (tous coûtent moins de 3 000).
- **Coups directionnels** : maintenir haut ou bas pendant l’attaque normale ; sans direction verticale, coup latéral. Les coups hauts soulèvent la cible, les coups bas la rabattent. Santa et Astro orientent aussi leur cadeau normal. Dégâts de base inchangés.
- **Tournoi entre amis** : tableau de 4 à 8 pseudos, exemptions automatiques, duels à deux sur le même ordinateur et champion. Le tableau est conservé dans ce navigateur pour le compte actif. Il utilise les personnages possédés sur ce compte. Ce tournoi local ne verse pas les récompenses ni les victoires du tournoi CPU.
- **Ralenti du dernier K.-O.** : les dernières secondes du combat sont rejouées à 40 % de vitesse, avec bouton Passer, puis le résultat et l’animation de victoire équipée. Disponible en solo, tournoi CPU, survie, duel local et boss ; pas de ralenti dans le duel réseau.

**Commandes à deux** : J1 se déplace avec Q/D (ou A/D), saute avec Espace/Z/W, attaque avec J, utilise le pouvoir avec K et esquive avec L. J2 utilise les flèches, attaque avec U, utilise le pouvoir avec I et esquive avec O. Pour un coup haut, maintenir Z/W pour J1 ou flèche haut pour J2 ; pour un coup bas, maintenir S ou flèche bas. Les sauts sont déclenchés à l’appui, la direction d’attaque peut être maintenue. Échap met en pause.

L’interface de Noël, les promotions et les attaques existantes sont conservées. Les niveaux du tournoi CPU restent 2 / 3 / 12 / 14 / 17 ; Santa Claus lance au maximum un cadeau toutes les 0,6 seconde.

Le Site actuel et le fichier autonome sauvegardent encore les comptes dans ce navigateur. La version Netlify inclut les actions serveur de progression, récompense et vestiaire, leurs transactions et leur récupération depuis un autre ordinateur, mais le paquet Netlify n’est pas déployé. Le tournoi entre amis reste local, y compris dans cette version.

## Pattenrond — 22 décembre 2026

Pattenrond rejoint la collection Harry Potter à 15 000 pièces, sans remise. Son attaque normale (J) est une griffure qui inflige 12 % de dégâts de base. Son pouvoir (K), chargé avec 25 % de dégâts infligés, le téléporte derrière l’adversaire sans dégâts supplémentaires. Si la destination est bloquée, au-dessus du vide ou la cible paralysée, la charge est conservée. Le chat roux possède une démarche à quatre pattes, une queue animée et trois traînées de griffes. Une fois acheté, il est disponible dans les sélections et pour les améliorations.

## Tenues détaillées — 22 décembre 2026

Le vestiaire comprend 45 tenues personnalisées : trois créations complètes pour chacun des 15 combattants. Mira porte des équipements d’archère, Slad des redingotes de vampire, le Renne des harnais et ornements de bois, Pattenrond de petites capes et accessoires de chat. Les autres personnages ont également leurs vêtements, armes et matières propres. Les illustrations détaillées ont été créées avec l’outil d’images intégré, puis animées en 2D dans le jeu.

Dans Boutique → Vestiaire & effets, choisis ton personnage : le modèle, le nom et la description de chaque tenue changent avec lui. Les boutons Repos, Course et Attaque permettent l’essai gratuit avant achat. Les achats existants sont conservés : Aurore 800, Minuit 1 500, Royale 2 500 pièces, chaque style comprenant une création distincte par personnage. L’option Tenue originale restaure le dessin de base. Les dégâts, pouvoirs, collisions et récompenses restent identiques. Toutes les illustrations sont intégrées au site, au fichier autonome et au paquet Netlify.

## Cartes de statut et animations rigides — 22 décembre 2026

Les images ADMIN et SOUS ADMIN fournies sont intégrées sans modification. Un compte Admin peut choisir la carte Admin ou une carte de victoire ; un compte Sous-admin peut choisir la carte Sous-admin ou une carte de victoire. Aucun des deux ne peut choisir la carte de l’autre statut. Le rôle, et non un achat ou un cadeau, détermine cet accès. Un changement de statut remplace ou retire immédiatement cette carte. Les statistiques et cadeaux de cartes de victoire sont conservés. Les cartes de statut ne sont jamais transmissibles.

Le serveur applique ces règles à la lecture, à la sélection et à chaque changement de rôle. Les anciennes sélections incompatibles sont normalisées. Une attribution explicite du rôle Joueur reste prioritaire sur l’ancien statut par défaut de Shadowfall. Le propriétaire dark silver conserve son statut Admin conformément à la réservation initiale du compte.

Le maillage qui déformait les images est supprimé dans tous les états : repos, déplacement, saut, mur, attaque, choc et esquive. Les images utilisent des couches rigides avec rotation ; les torses natifs gardent une forme fixe et les membres leurs longueurs. Les déplacements des personnages illustrés sont volontairement sobres pour préserver leur silhouette.


## Station orbitale, coups de poing et promotions — 22 décembre 2026

Le bloc central de la Station orbitale est supprimé, y compris sa collision. La plateforme principale et les trois plateformes hautes sont conservées. Les bras des combattants pivotent à partir de l’épaule avec des longueurs fixes. Les coups de poing sont désormais articulés à l’épaule et au coude, avec poing fermé et retour en garde ; les griffes et armes gardent leur geste propre.

Prix actuels, remises incluses :
- Lord Voldemort : −10 %, **900 000 pièces** (base : 1 000 000).
- Pattenrond : −15 %, **12 750 pièces** (base : 15 000).
- Collection Noël : **−60 %** : Astro 400, Lutin farceur 3 000, Le Renne 4 000, Casse-Noisette 1 200, Santa Claus 40 000 pièces.

Les autres remises sont inchangées. Ces remises remplacent les précédentes, sans s’additionner. Les avantages des rôles et les achats existants sont conservés. Le statut Senior exige toujours un prix strictement inférieur à 3 000 pièces : Lutin farceur reste payant pour ce statut. Les prix de l’interface et du serveur sont identiques.


COUPS DE POING, SURVIE ET CHOIX DES CARTES — 22 décembre 2026
Les coups de poing d’All Might, Dobby, Batman et du Lutin farceur partent d’une garde, se déplient depuis l’épaule et le coude, puis se replient. Le poing est fermé et le poignet reste dans l’axe. Les couches illustrées tournent sans étirement ; les tenues sont conservées.
Le CPU de survie est plus agile : vitesse de course 1,4 au lieu de 1,2, saut 1,12 au lieu de 1,05, accélération et contrôle aérien renforcés de 35 %, réactions plus rapides et freinage anticipé sur les plateformes. Les dégâts, la vie du joueur et les récompenses ne changent pas. Les autres modes gardent leur difficulté.
Dans « Choisir ma carte de combat », Admin et Sous-admin disposent gratuitement des cartes Classique, Glace, Pro, Volcan et du mode automatique, en plus de leur propre carte de statut. Le choix reste sauvegardé après actualisation. La carte de l’autre statut est interdite. Un changement vers Admin ou Sous-admin sélectionne d’abord sa nouvelle carte de statut ; la perte du statut retire la carte réservée sans supprimer les statistiques ni les cartes de victoire offertes.


MAIN D’ALL MIGHT ET COMPTEUR — 22 décembre 2026
Le poing d’All Might est redessiné avec quatre doigts repliés, un pouce distinct et un poignet raccordé à l’avant-bras. Les quatre tenues conservent leurs couleurs. Le total de combattants est désormais calculé depuis le catalogue : 15 actuellement.


## Bras d’All Might et marche articulée — 22 décembre 2026

Le bras avant d’All Might utilise un haut de bras, un coude compact, un avant-bras et un poing distincts. La garde se replie moins ; le coude reste du même côté pendant l’extension et le retour, dans les trois directions d’attaque. Les textures et couleurs des quatre tenues restent présentes, sans étirement.

Les neuf silhouettes bipèdes illustrées marchent avec des couches rigides pour les cuisses, mollets et pieds : alternance des appuis, flexion du genou, mouvement de cheville et balancement des bras libres en opposition aux jambes. Les personnages dessinés directement dans Canvas utilisent aussi le nouveau cycle de pas et de bras. Les objets portés gardent leur prise. Les longueurs des membres sont constantes ; la cadence est plafonnée à 2,15 cycles par seconde. Les chats et rennes conservent leur silhouette animale. Les couches sont préparées pendant le compte à rebours pour éviter le coût de préparation au premier pas.

Les déplacements physiques, attaques, dégâts, achats et droits des comptes ne sont pas modifiés. Les anciens passages indiquant que les personnages illustrés marchent par un simple balancement du corps sont remplacés par cette animation articulée.


## Poing détaillé, proportions de Voldemort et Santa Claus — 22 décembre 2026

- All Might : nouveau poing illustré avec articulations, pouce replié et texture de peau ; gant de cuir noir pour Minuit, gant doré gravé pour Royale. L’atlas transparent est généré avec l’outil intégré image_gen ; source PNG, WebP et consigne complète dans `web/assets/realism/allmight-fists*`. La main pivote au poignet avec un rapport largeur/hauteur fixe. Le coude et la marche articulée sont conservés ; un dessin local sert de secours pendant le chargement de l’image.
- Voldemort : tête réduite uniformément à 68 % de sa taille précédente, autour du menton pour conserver le raccord au cou et au col, sur ses quatre apparences.
- Santa Claus remplace Father Christmas dans la sélection, la boutique, les descriptions, les libellés accessibles et le duel en ligne. L’identifiant `santa`, les achats, les prix et les attaques sont conservés.


## Cou de Voldemort et taille de tête d’origine — 22 décembre 2026

La tête retrouve sa taille antérieure à la réduction de 32 %. Elle est relevée de 10 unités pour dégager un cou dessiné avec une forme évasée vers les épaules, des ombres sous le menton et un raccord sous le col. Même rendu pour la base, Aurore, Minuit et Royale. Les animations, la marche, les attaques et les autres personnages sont inchangés.


## Vidéos d’arène — 22 décembre 2026

- Station spatiale : une vraie vidéo WebM de 5,2 secondes montre le décollage d’une fusée à chaque nouveau combat, en arrière-plan pendant le compte à rebours puis le début du duel. Les combattants restent jouables.
- Volcan : une vidéo WebM de 6 secondes fait jaillir la lave après chaque combat, victoire ou défaite, après le ralenti du dernier K.-O. Le résultat et ses récompenses sont enregistrés avant la vidéo. « Passer la vidéo », Échap, Entrée ou Espace révèlent aussitôt le résultat.
- La pause, le retour au menu et les préférences de mouvements réduits sont respectés. Le duel privé démarre une séquence par manche, même si plusieurs états réseau identiques arrivent. Un rendu Canvas identique sert de secours si WebM est indisponible.
- Vidéos 1 280 × 720, 30 images/seconde, intégrées au fichier HTML pour fonctionner hors ligne. Sources : `web/arena-cinematic-scene.js`, `web/assets/cinematics/`. Fusée créée avec l’outil intégré image_gen ; consigne dans `rocket-prompt.json`. Les fichiers vidéo sont muets ; le jeu ajoute un grondement respectant le bouton de son.
- La nouvelle génération de Voldemort a été refusée par l’outil d’images. Son apparence actuelle, son cou et ses tenues ont été conservés.


## Décollage plein écran et cinq personnages — 22 décembre 2026

- Le film réel du décollage Artemis I (NASA/Sam Lott) remplit l’écran avant le combat spatial. L’arène est masquée, les personnages et les chronomètres restent figés. Le bouton permet de passer la séquence. La fin est synchronisée en duel privé.
- Les apparences de base de Stormtrooper, Jedi de la lumière, Batman, Dobby et Lord Voldemort utilisent les nouvelles références fournies. Le Jedi dispose de poses de marche et d’attaque ; les autres silhouettes conservent des membres entiers à proportions fixes. Les costumes achetés gardent leur apparence précédente.
- Les nouvelles poses de plusieurs personnages ont été refusées par image_gen : les images du joueur ont été intégrées directement. L’animation de ces silhouettes reste une animation 2D limitée, sans étirement de membres.


## Personnages de référence pendant les combats

Stormtrooper, Jedi de la lumière, Batman, Dobby et Lord Voldemort utilisent systématiquement les références fournies pendant les parties et sur l’accueil, même avec une ancienne tenue équipée. Les tenues achetées restent dans la collection et leurs aperçus restent disponibles en boutique.


## Marche articulée et mises à jour

- Hanches, genoux et chevilles animés séparément pour les nouvelles références, sans changement de longueur des jambes. Les pieds se lèvent en alternance ; la cadence suit le déplacement réel.
- Arrêt de la marche au repos, en saut, pendant une paralysie ou un choc. Les photos fournies restent utilisées même si une ancienne tenue est équipée.
- Contrôle automatique de 1 936 poses dans la préparation du jeu et les constructions Site et Netlify. Test navigateur réussi avant et après rechargement sans cache.


## Jambes de Voldemort plus épaisses

Les cuisses et mollets visibles pendant la marche sont plus larges, avec un pantalon ombré qui se resserre aux chevilles. Les pieds de la référence gardent leurs proportions ; les articulations et la longueur des jambes sont inchangées.


## Nouveau décollage Ariane 6

La vidéo Instagram fournie (Science & Vie, crédit ESA) remplace le décollage NASA. Le clip de 7,43 secondes est intégré au jeu, sans connexion à Instagram nécessaire à la lecture. Son format vertical et son filigrane sont conservés, avec des marges sur écran large. L’arène est masquée et le combat suspendu pendant le film ; le bouton Passer reste disponible.


## Son du décollage et raccord des genoux

Le décollage Ariane 6 conserve maintenant sa piste sonore originale. Le bouton « Couper le son / Activer le son » fonctionne pendant la vidéo et respecte la préférence de son du jeu. Si le navigateur exige un clic pour autoriser le son, la vidéo continue et le bouton permet de l’activer. La pause et le passage arrêtent aussi la piste sonore.

Voldemort a des cuisses et mollets encore plus épais ; un raccord rond et plein ferme les genoux pendant leur flexion. Les pieds et les longueurs des jambes restent inchangés.


## Son automatique et jambes plus larges

La vidéo de décollage démarre avec son son original à chaque partie, indépendamment d’un ancien réglage « son coupé ». Son bouton coupe uniquement la vidéo en cours et ne modifie pas les préférences sonores du jeu. La prochaine vidéo repart avec le son.

Les cuisses, mollets et genoux de Voldemort sont élargis d’environ 38 % supplémentaires pendant la marche, avec raccord plein des genoux et pieds à proportions fixes.


## Attaques et raccords des personnages — 23 décembre

- Stormtrooper : coup de crosse animé, avec le blaster retourné, les deux mains sur l’arme et les bras à longueur constante.
- Batman : bassin continu entre le torse et les jambes pendant la marche.
- Jedi : regard dans le sens du déplacement et de l’attaque.
- Voldemort : épaule couverte et bras raccordé pendant l’attaque.

Les contrôles de construction vérifient 1 936 poses de marche et 121 poses de frappe. Le rendu et la marche ont également été vérifiés dans le navigateur, y compris après un rechargement sans cache.


## Entraînement amélioré — nuit du 23 décembre

Dans Entraînement, ouvre « Réglages et commandes » pour choisir ton combattant parmi ceux possédés et n’importe quel adversaire d’essai. Le mannequin peut rester immobile, marcher ou sauter, sans attaquer. Le ralenti × 0,5 permet d’observer les animations. Les statistiques affichent le dernier coup et les dégâts cumulés.

La touche R replace les combattants et remet à zéro les attaques, paralysies, vies et statistiques. Échap ferme les réglages. Le bouton Reprendre fonctionne au clavier. L’entraînement conserve les pouvoirs libres et ne modifie ni les pièces ni les quêtes.


## Compteurs de combat sur petit écran — nuit du 23 décembre

Le chronomètre et le nom du mode passent au-dessus des deux cartes sur les petits écrans. Les noms longs, les dégâts et la charge du pouvoir restent dans leur carte. Les gains de survie et la jauge du boss suivent la disposition des cartes sans les recouvrir. Les couleurs des noms et des dégâts sont plus lisibles sur le verre givré ; la jauge du boss conserve un texte clair.


## Effets de combat plus lisibles — nuit du 23 décembre

Un indicateur distinct affiche la paralysie et la protection, avec le temps restant, ainsi que les bonus de dégâts de Batman et Dog Dark. La charge du pouvoir reste visible en même temps. Un pouvoir chargé pendant une immobilisation est indiqué « CHARGÉ » ; « PRÊT » revient quand le combattant peut agir. Le délai de retour et l’élimination sont également indiqués. Les compteurs suivent la pause et le ralenti de l’entraînement.


## Personnages d’essai visibles en entraînement — nuit du 23 décembre

Le choix de l’adversaire d’essai affiche maintenant le vrai personnage, avec le même rendu et les mêmes articulations que dans les combats. Le mannequin en bois ne remplace plus systématiquement tous les personnages. Marche, saut, remise à zéro et retour après K.-O. conservent le personnage choisi. Le repère au-dessus de l’adversaire indique « ESSAI ». Les contrôles et les règles de l’entraînement sont conservés.


## Commandes clavier des menus — nuit du 23 décembre

Les raccourcis Ctrl, Alt et ⌘ du navigateur ne déclenchent plus de déplacement, d’esquive ou de pause dans le jeu. Les touches de jeu en cours sont relâchées lorsqu’on utilise ces raccourcis. Espace et Entrée activent les boutons du bandeau et les réglages sans provoquer un saut. Dans l’arène, Espace conserve le saut et Maj l’esquive. L’aide explique la navigation des menus avec Tab.

L’aide s’ouvre désormais au début, avec les commandes principales visibles, sans défiler automatiquement jusqu’au bouton de fermeture. Les 18 contrôles de fonctionnement de l’entraînement passent aussi.


## Combats en paysage sur petit écran — nuit du 23 décembre

Le bandeau et les compteurs occupent moins de hauteur en paysage : dégâts et vies côte à côte, chronomètre et compteurs de mode au centre. Les charges et les effets restent visibles. Les boutons du bandeau gardent une cible d’au moins 44 pixels. En entraînement, un bouton Réglages déplie les statistiques et les commandes ; Reprendre ou Échap le referme. Le mode portrait conserve son affichage complet.


## Dégâts visibles à chaque impact — nuit du 23 décembre

Un compteur bref apparaît à côté du personnage touché : il indique les dégâts réellement ajoutés, y compris les bonus et réductions, avec une virgule pour les décimales. Il n’apparaît pas sur les coups bloqués, sans dégâts ou sur le sort fatal. Les chiffres restent lisibles sur petit écran ; les effets doux gardent le compteur fixe. Pause et ralenti s’appliquent aussi à sa durée. Les compteurs sont transmis dans les duels privés et conservés dans le ralenti de fin.


## Compteurs plus légers à actualiser — nuit du 23 décembre

Les compteurs de dégâts et les badges de bonus réutilisent maintenant leurs éléments pendant le combat. Ils ne reconstruisent plus le même affichage à chaque actualisation : les dégâts changent à leur seuil d’affichage, les secondes des bonus se mettent à jour et seuls les bonus expirés sont retirés. Leur apparence et toutes les règles de jeu sont conservées.


### 23 décembre — tir du Stormtrooper

Le projectile et son flash partent désormais de l’extrémité du canon visible, à gauche comme à droite, au sol et en l’air. La traînée grandit à partir du canon au lieu de traverser le corps. Le coup de crosse, les 14 % de dégâts et les 2 secondes de paralysie sont conservés.


### 23 décembre — tenues fournies et bras du Stormtrooper

Les images fournies remplacent Voldemort normal et ses tenues Aurore, Minuit et Royale, ainsi que les trois tenues du Stormtrooper. Elles sont visibles au vestiaire, à l’accueil et en combat lorsqu’elles sont équipées, avec les achats existants. Le coup de crosse dessine la main entière et conserve un raccord continu à l’épaule, au coude et au poignet. Les découpes des bottes ont été ajustées pour les nouvelles tenues ; le canon de chaque pistolet possède son propre point de tir. Les tenues sont annoncées au partenaire lors de la connexion en duel privé. Prix et mécaniques de combat inchangés.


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


## Dobby — nouvelles références du 23 décembre, 14 h 26

Les quatre images fournies remplacent Dobby en tenue normale, Aurore, Minuit et Royale, dans le menu, le vestiaire et les combats. Les bras ouverts sont animés autour de leurs épaules, avec des raccords de pixels superposés ; le col, les attaches de tunique et les épaulettes restent sur le torse. Les jambes gardent leurs articulations pendant la marche. Les marges noires et le fond blanc des captures sont retirés à l’affichage ; les images sources restent intactes.

Les achats, prix, pouvoirs, dégâts, comptes et décors restent conservés.


## 23 décembre — Logo d’ouverture et verre plus transparent

Le nouveau logo fourni apparaît en plein écran à l’ouverture, puis laisse place à l’accueil après environ deux secondes. Le bouton Passer, Entrée, Espace ou Échap permettent d’accéder tout de suite au jeu. L’introduction est raccourcie et sans animation si la réduction des mouvements est activée. Le logo reste dans l’en-tête.

Les panneaux Verre et leur voile sont plus transparents ; le décor est plus visible. La bascule vers Classique reste disponible et conserve la progression. Les compteurs gardent un contraste suffisant sur la neige.


## 23 décembre — Animation de Dobby refaite

Les bras et les épaules de Dobby utilisent désormais une surface continue : suppression des découpes de bras et des pastilles d’épaule qui formaient des cassures pendant les coups. Les jambes se plient avec une transition continue aux genoux et aux chevilles ; leur haut passe sous la tunique conservée entière. Hanches et foulée recalées pour la marche. Les quatre tenues fournies sont conservées.

Vérifié en marche et pendant les frappes, à droite comme à gauche. Le contrôle des futures versions vérifie que le jeu conserve ce rendu de Dobby.


## 23 décembre — Nouvelle pièce SkyCrave

L’image dorée fournie remplace le symbole des pièces dans le solde, les prix de la boutique, les récompenses de quêtes, de tournoi et de survie, le cadeau de Noël et les statistiques de gains. La pièce est détourée à l’affichage et fonctionne dans les interfaces Verre et Classique ainsi que hors ligne. Les prix, les achats et les montants restent identiques.


## 23 décembre — Icône des quêtes

Le médaillon doré avec la liste violette fourni remplace l’icône des quêtes : bouton de mode, raccourci et titre de la fenêtre. Compatible Verre, Classique, mobile et jeu hors ligne. Objectifs, progression et récompenses inchangés.


## 23 décembre — Icônes des modes de jeu

Les cinq images fournies sont utilisées pour Boss à deux (couronne rouge), Tournoi entre amis (tableau bleu), Entraînement (cible verte), Survie extrême (éclair orange) et Duel libre (épées bleues). Médaillons détourés à l’affichage dans Verre et Classique ; icône du tournoi également affichée dans sa fenêtre. Disponible hors ligne. Règles des modes, comptes, achats et récompenses inchangés.


## 23 décembre — Icône du jeu à deux

Le médaillon aux deux silhouettes bleues fourni est affiché sur « À deux sur cet ordinateur », dans Verre et Classique. Image originale intacte, cadrage adapté à sa résolution. Les autres icônes de modes préparées sont conservées.


## 23 décembre — Icône du tournoi CPU

Le trophée doré avec son énergie bleue fourni est affiché sur le bouton Tournoi CPU et dans la fenêtre du tournoi. Compatible Verre, Classique, mobile et jeu hors ligne. Le bouton de reprise conserve aussi ce trophée.
