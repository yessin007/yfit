# YFit

Carnet d’entraînement personnel pour le club de Bobigny Cœur de Ville. Django sert l’interface et enregistre le programme, les séries et les séances sur tapis dans PostgreSQL. Pas de connexion aux machines.

## Utilisation locale

Avec Python 3 et Docker Compose installés, lancer les commandes suivantes à la racine du dossier.

```sh
python3 setup_local.py
docker compose up --build -d
docker compose exec -T web python manage.py test
```

Ouvrir [YFit](http://127.0.0.1:8088/). Le script crée les secrets locaux dans `.env` au premier démarrage. Le serveur local n’exige aucun mot de passe et écoute uniquement sur l’adresse de boucle locale. Ne pas exposer ce mode sur Internet. La base du projet utilise le volume Docker `yfit_yfit_data`. Pour arrêter les services en conservant les données, utiliser `docker compose down`.

## Personnalisation

Sur téléphone, le calendrier présente une semaine. Les flèches permettent de passer à la semaine précédente ou suivante. Toucher le nom du mois pour afficher toutes les dates et la légende. Pendant une séance, la flèche de retour donne accès au calendrier sans arrêter le chrono.

En séance, le bouton « Mes exercices » sous la validation indique le nombre d’exercices terminés. Il permet de changer de machine en gardant les valeurs en cours de saisie tant que la page reste ouverte. Après trois séries ou une saisie cardio, le bouton principal propose le prochain exercice incomplet ou la fin de la séance. On peut toujours ajouter une série. Pendant le repos, « +15 s » prolonge le chrono et « Passer » redonne accès à la validation.

Le soleil et la lune permettent de changer de thème. Le menu FR, TN ou EN choisit le français, le tounsi en Arabizi ou l’anglais. Ces préférences restent sur l’appareil.

« Ma salle » regroupe 37 fiches identifiées à partir des photos de Bobigny. Une même station peut servir à plusieurs exercices, comme Pectoral et Reverse Fly. Chaque séance préétablie contient cinq exercices. Les programmes à deux groupes placent trois exercices du groupe principal avant deux du groupe complémentaire. Le jour de repos reste vide. Le programme hebdomadaire et les 25 séances de musculation utilisent uniquement cette sélection. Les choix déjà enregistrés pour une date restent prioritaires.

La semaine de musculation prévoit, du lundi au dimanche : Pecs & épaules, Dos & biceps, Jambes, Épaules & abdos, repos, course à suivre sur Strava et repos. Le jour Strava s'affiche dans le calendrier sans enregistrer de données dans YFit. Sur la page d'aujourd'hui, « Passer aujourd’hui » remplace seulement ce jour par du repos ; « Reprendre le programme » annule ce choix.

Les JPEG de `tsawer/` servent uniquement à identifier les appareils présents dans la salle. L’application montre les visuels propres du catalogue, y compris dans « Ma salle » et le journal. Les JPEG restent exclus de Git, de Docker et du cache hors connexion. Le fichier `training/gym.py` conserve la correspondance avec ces références et définit les cinq exercices ajoutés.

« Tout le catalogue » donne accès aux 221 références dont 28 de cardio. La recherche combine les mots du nom, de la gamme et du groupe musculaire. Un cœur sur la fiche place la machine dans les favoris. « Mes réglages » garde une note par appareil, par exemple la position du siège.

Dans Machines, + sur téléphone ou « Ajouter une machine » sur ordinateur ouvre un formulaire avec photo, nom et muscle. Choisir Cardio pour utiliser le chrono et la distance sur cette machine. Les photos personnelles sont redimensionnées, réencodées en WebP et conservées dans PostgreSQL. Les fiches ajoutées sont accessibles dans la gamme Perso. Les données, préférences de machine et photos appartiennent au seul compte YFit.

## Plan, progression et export

Dans le profil, « Ma semaine » affiche une proposition selon l’objectif et les jours cochés. On peut la vérifier avant de l’appliquer. La sélection démarre le jour même et laisse la priorité aux dates déjà personnalisées. Ce sont des modèles modifiables.

« Machine occupée ? » affiche les appareils du même groupe musculaire de « Ma salle », en privilégiant les favoris et les variantes du même nom. « Tout le catalogue » élargit la recherche. Choisir un remplacement modifie la séance de la date sélectionnée. L’historique des séries déjà faites est conservé.

L’onglet Progrès montre les 15 dernières dates par machine et le meilleur résultat de tout le journal. Chaque point représente la charge maximale ou la distance cumulée de la journée. Les badges se calculent à partir des entrées réellement enregistrées. Le bouton CSV exporte les séries, les routines et les entrées cardio, sans les notes ni le suivi corporel.

## Profil et bilans corporels

Dans le profil, choisir « Modifier » pour saisir la taille en centimètres et les valeurs datées. Le poids et la masse musculaire se saisissent en kg, la masse grasse en %. Les valeurs de composition corporelle sont facultatives et proviennent des relevés saisis. YFit ne déduit pas le muscle du poids. Supprimer une mesure conserve la taille du profil.

Ouvrir « Mes bilans » ou « Progrès → Corps & photos » pour choisir 15 jours, 30 jours ou un mois civil. Les courbes affichent toutes les mesures disponibles sur la période, sans inventer de relevé manquant. La variation compare la première et la dernière valeur disponibles. La masse grasse évolue en points de pourcentage. Le bilan mensuel intègre la dernière mesure disponible du mois précédent si le mois choisi contient une valeur pour cet indicateur. Les séances, le volume soulevé et le cardio concernent uniquement la période choisie.

Un rappel apparaît dans l’application après 15 et 30 jours à partir de la première mesure, puis chaque mois. Le calendrier donne accès au bilan du mois précédent si des mesures y ont été enregistrées. Aucun message ni notification système n’est envoyé. [Voir un exemple sur données fictives](design/bilan-demo.png).

Dans « Corps & photos », on peut ajouter une photo par date et comparer deux dates. Les photos sont redimensionnées et réencodées sur le serveur. Les originaux ne sont pas conservés. La base PostgreSQL contient les mesures et les photos. En mode local, toute personne qui utilise la session de l’ordinateur peut accéder à cette instance.

## Corriger le journal

En ligne, « Ajouter au journal » permet de saisir une série ou un passage cardio à une date passée ou aujourd’hui, sans démarrer le chrono. Le crayon corrige une saisie et la corbeille la supprime après confirmation.

« Modifier la séance » permet de changer le programme ou les exercices prévus et de corriger la durée totale séparément. La suppression d’une séance terminée efface les saisies et la durée de cette date, en conservant le programme. Dans « Modifier le programme », revenir au programme hebdomadaire retire les choix personnalisés de cette date sans effacer le journal.

## Démonstrations 3D et historique

[Aperçu animé du Shoulder Press et du Low Row](design/machines-3d.webp) · [Exemple d’historique sur données de test](design/historique-exercice.png)

Dans la fiche d’une machine ou pendant la séance, le mannequin joue un mouvement en boucle. Faire glisser le doigt horizontalement pour tourner autour du modèle. Les boutons permettent de mettre en pause, de changer de point de vue, d’agrandir la vue ou de revenir à la photo. Si la réduction des animations est activée sur l’appareil, appuyer sur lecture. Si WebGL est indisponible, un mannequin simplifié reprend la même animation et les mêmes commandes avec Canvas.

Les 221 références partagent des mouvements et des modèles d’appareils par famille. Les poignées, leviers et appuis suivent le mannequin. Une boucle de musculation dure 2,56 s, contre 1,32 s pour le cardio hors rameur. Ces durées concernent uniquement l’animation. Le bouton de vitesse permet de choisir 1×, 1,25×, 1,5× ou 0,75× sans changer les chronos. Le rouge indique les zones ciblées à titre illustratif. Les postes polyvalents et les machines personnelles montrent un exemple selon leur nom et leur catégorie. La géométrie des appareils et les réglages de siège restent schématiques. Les étapes guidées d’échauffement et de stretching ont également leur propre démonstration.

Sous les commandes, l’historique regroupe les séries par date. Le graphique compare les 15 dernières dates d’activité sur cet appareil. Pour la musculation, choisir la charge maximale ou la somme des produits charge × répétitions. Pour le cardio, choisir la distance totale ou le temps cumulé. Le record porte sur toutes les dates. Les données proviennent du journal.

Le modèle sportif est adapté des [ressources MakeHuman sous CC0](static/athlete-LICENSE.txt). Il est intégré à l’application sous la forme d’un seul maillage animé, partagé par les démos. Le fichier `static/athlete.bin` est déjà généré. Pour le reconstruire, exécuter `python3 tools/athlete.py /tmp/yfit-mesh` depuis la racine du dépôt. Le script télécharge les fichiers sources manquants de la révision indiquée et reconstruit le maillage, les chaussures et les poids d’articulation. Les couleurs des muscles sont calculées dans `static/surface.js`.

Le rendu utilise Three.js 0.160.1, distribué localement sous [licence MIT](static/vendor/three-LICENSE.txt). Depuis la racine du dépôt, exécuter `node --test tests/*.test.mjs` avec Node 22.12+ et Python 3 pour vérifier les boucles et les mesures de progression.

## Filtrer les machines par muscle

Dans Machines, toucher « Tous les muscles » et sélectionner les zones de face ou de dos, ou utiliser la liste. Une machine correspond si son groupe principal fait partie de la sélection. Le nombre sur « Appliquer » tient aussi compte de la recherche, des favoris et de la gamme. « Jambes » désigne les machines classées dans cette catégorie générale. Pour inclure tous les groupes des jambes, sélectionner toute la rubrique « Bas du corps ».

## Bibliothèque de séances

« Workouts » ouvre [six familles](design/workouts.png) de cinq séances. Les 25 séances de musculation couvrent les pectoraux et triceps, le dos et les biceps, les jambes, les épaules et abdos, et le corps entier. Chaque [fiche](design/workout-pecs.png) présente les muscles principaux, les machines dans l’ordre et des repères de séries et de repos. Toucher une ligne pour voir le mouvement. Les valeurs de saisie reprennent la dernière série lorsqu’elle existe.

Choisir une date puis « Planifier » pour remplacer le programme du jour en conservant les séries et la semaine type. Cette opération nécessite une connexion. « Démarrer la séance » applique aussi le programme. Les cinq routines de stretching ciblent le bas du corps et se lancent directement ou après une séance.

La [carte du jour](design/accueil-echauffement.png) donne accès à [« Échauffement »](design/echauffement-epaules.png) et « Exercices 3D » sur ordinateur et téléphone. Les démonstrations sont consultables sans lancer le chrono. L’échauffement de départ tient compte des muscles des exercices sélectionnés, y compris après une modification manuelle. Par exemple, « Épaules & abdos » propose des cercles d’épaules et de bras, des élévations de bras et deux mouvements du buste. Il est possible de le passer. Après chaque décompte, appuyer sur « Suivant » quand on est prêt. Fermer la fenêtre annule la routine en cours. Terminer enregistre le temps effectué hors pauses, séparément des séries, dans le journal et le CSV.

Les mouvements s’inspirent des fiches du NHS sur [l’échauffement](https://www.nhs.uk/live-well/exercise/how-to-warm-up-before-exercising/) et [les étirements](https://www.nhs.uk/live-well/exercise/how-to-stretch-after-exercising/).

## Pendant la séance

- « Organiser » puis « Groupes » change le groupe musculaire, pour cette date ou chaque semaine à compter de cette date. Une modification ponctuelle a priorité sur le cycle hebdomadaire.
- Le bouton Modifier dans Au programme permet de choisir les machines du jour. Le calendrier affiche une coche après la première saisie. Les groupes et objectifs de départ sont des exemples modifiables.
- La fiche d’une machine dans le catalogue montre la photo, les dernières séries et les actions pour l’ajouter ou démarrer. Les charges débutent à zéro et reprennent les dernières valeurs enregistrées.
- Valider une série sauvegarde le poids et les répétitions puis lance le repos. Le compte à rebours continue à partir de l’heure de fin enregistrée. L’écran verrouillé ne déclenche pas d’alerte système.
- Sur le tapis, choisir une durée ou lancer le chrono. Si la distance reste vide, YFit la calcule à vitesse constante. Terminer enregistre le temps écoulé. Plusieurs passages le même jour sont regroupés.
- Les dates suivent le fuseau de Paris.

## Saisie hors connexion

Depuis le profil, choisir « Hors ligne », puis « Activer sur cet appareil » en étant connecté. Cette option enregistre une copie locale du journal et du catalogue sur le navigateur de cet appareil, séparée par compte. Cette copie est lisible sur le profil du navigateur. Les notes personnelles, les mesures corporelles et les photos personnelles en sont exclues. Les vignettes publiques déjà chargées restent en cache. Les fonctions hors ligne nécessitent HTTPS ou localhost.

Le lancement, les séries, les temps de repos, le cardio et la fin de séance fonctionnent hors connexion. Garder YFit ouvert ou le rouvrir au retour du réseau pour synchroniser. La bannière affiche les actions en attente. Un appui relance la synchronisation. Chaque action possède un identifiant unique pour éviter de répéter une saisie si une réponse se perd. Attendre la fin de la synchronisation avant de changer d’appareil ou de vider les données du navigateur. Éviter les modifications simultanées depuis plusieurs onglets ou appareils.

Le programme, les réglages, les favoris, les photos et le suivi corporel nécessitent une connexion pour être modifiés. On peut désactiver la copie depuis le profil une fois la synchronisation terminée.

## Comptes privés et hébergement avec Render Free et Neon Free

Chaque personne crée son compte depuis « Créer un compte » sur l'écran de connexion. Son programme, son journal, ses mesures, ses photos et ses machines personnelles sont liés à son compte. Le compte Yessin existant conserve ses données lors de la migration. Déconnecte-toi avant de laisser un autre utilisateur employer le même appareil ; la copie hors ligne du compte est alors effacée.

Yessin trouve « Gestion des comptes » dans son profil. Il peut définir un nouveau mot de passe pour un autre utilisateur ou supprimer son compte avec toutes ses données après avoir saisi son identifiant. Les autres comptes n'ont pas accès à ce tableau de bord. Le mot de passe de Yessin reste géré par `YFIT_PASSWORD` sur Render.

Le [Blueprint](render.yaml) utilise uniquement un service web Docker Render Free à Francfort. PostgreSQL est hébergé séparément chez Neon. La configuration locale Docker reste indépendante.

1. Dans [Neon](https://console.neon.tech/), créer un projet dédié à YFit dans une organisation Free, de préférence en Europe à Francfort. Choisir PostgreSQL 17 et garder la base par défaut du projet. Dans Connect, prendre la chaîne de connexion PostgreSQL directe avec SSL. Les migrations et le serveur utilisent cette même chaîne.
2. Dans [Render](https://dashboard.render.com/), créer un Blueprint à partir de la branche `main` de `yessin007/yfit`. Autoriser Render à lire ce dépôt privé et vérifier que le seul service proposé est un Web Service Free.
3. Dans les champs secrets Render, renseigner `DATABASE_URL` avec la chaîne complète de Neon et `YFIT_PASSWORD` avec un mot de passe unique de 12 caractères ou plus. La clé `DJANGO_SECRET_KEY` est générée par le Blueprint. Ne jamais copier ces trois valeurs dans Git. Laisser `YFIT_LOCAL` désactivé.
4. Le démarrage applique les migrations, copie le journal historique dans le compte Yessin et synchronise son mot de passe depuis `YFIT_PASSWORD`. Vérifier la réponse de `/health/`, puis se connecter pour confirmer que le journal est accessible. Les nouveaux utilisateurs créent leur propre compte. Les sondes de disponibilité ne sollicitent pas Neon. Aucun transfert des données locales n’est effectué.
5. Ouvrir l’URL HTTPS du service dans Safari sur iPhone, puis choisir Partager, Sur l’écran d’accueil et Ouvrir comme app web.

Après une période d’inactivité, le premier démarrage peut être plus lent. Consulter les limites actuelles de [Render Free](https://render.com/docs/free) et de [Neon Free](https://neon.com/pricing). Les photos personnelles utilisent l’espace de stockage PostgreSQL.

## Images et polices

Le catalogue initial contient 135 références Technogym, 77 Hammer Strength et 4 Life Fitness. Les cinq fiches supplémentaires utilisent des vignettes du mannequin 3D de YFit. Les visuels de démonstration sont issus des catalogues [Pedan](https://www.pedan.dk/product-line/selection/) et [Life Fitness](https://www.lifefitness.com/en-us/catalog/strength-training/plate-loaded), de [Northern Fitness](https://www.northernfitness.ca/cdn/shop/files/excite-live-run-color-versions-meteor-black.jpg?v=1762441212) et d’[Unsplash](https://images.unsplash.com/photo-1645364630310-aca018b495cc). Avant publication, valider les droits de réutilisation ou remplacer les images par des photos personnelles. Les photos WebP sont dans `static/machines/` et leurs identifiants dans `training/catalog.py` et `training/equipment.json`. Ce dernier répertorie les pages sources des références ajoutées. Voir [la liste des améliorations](TODO.md). Les polices DM Sans et Barlow Condensed sont fournies avec leurs licences dans `static/fonts/`.
