# Rabii Khlifi — Coaching sportif

Site local au design sombre et orange, en français par défaut, avec anglais et arabe (de droite à gauche). Le site public ne contient aucun lien vers l’administration.

## Ouvrir le projet

Double-cliquez sur `Start-Coach.cmd`, ou exécutez `npm start`. Gardez le serveur ouvert pendant l’utilisation.

- Site : http://127.0.0.1:4178/
- Administration : http://127.0.0.1:4178/admin

Node.js 24 est nécessaire. Exécutez `npm ci` après avoir récupéré le projet. Le serveur local écoute uniquement sur l’interface `127.0.0.1`.

## Premier accès à l’administration

Au premier démarrage, le serveur crée un lien personnel dans `.local-data/admin-setup-link.txt`. Ouvrez ce lien pour choisir votre mot de passe (12 à 128 caractères). Le lien fonctionne une seule fois, puis est supprimé. Ensuite, utilisez simplement `/admin` et votre mot de passe.

Le mot de passe est enregistré sous forme d’une empreinte salée avec la fonction scrypt de Node.js. Les données privées, les fichiers d’authentification et les sauvegardes ne sont pas servis par le site. Les sessions administrateur utilisent un cookie HttpOnly et expirent après huit heures. La déconnexion supprime le cookie ; le serveur local invalide aussi sa session en mémoire. Les écritures exigent une session et une protection contre les requêtes provenant d’un autre site. Le nombre de tentatives de connexion est limité.

## Ce que vous pouvez modifier

- Nom, présentation, qualifications, format de coaching et description de l’approche.
- Textes séparés en français, anglais et arabe : la langue de l’interface et la langue du contenu à modifier sont deux choix distincts.
- Portrait et seconde photo, avec un cadrage haut, centre ou bas. Images JPG, PNG ou WebP jusqu’à 20 Mo, optimisées automatiquement en JPEG (1 600 pixels maximum sur le côté long, 1 Mo maximum).
- Trois programmes : titre, description, tarif facultatif.
- Numéro WhatsApp international, texte du bouton et message préparé dans chaque langue.
- Questions et réponses, et visibilité des différentes sections.

Le numéro initial fourni est `+216 27 403 004`. Les boutons WhatsApp préparent un message ; le visiteur décide de l’envoyer dans WhatsApp. Aucune mesure saisie dans les calculateurs n’est ajoutée au message.

La sélection d’une photo l’enregistre et l’affiche automatiquement sur le site. Elle ne publie pas les textes encore en cours de modification. Pour les textes, le cadrage et les autres réglages, cliquez sur **Enregistrer**. **Voir le site** ouvre le contenu enregistré. L’aperçu du profil dans l’éditeur reflète le texte en cours de saisie. Une modification simultanée dans un autre onglet est signalée pour éviter d’écraser une version plus récente.

Les images par défaut sont des illustrations originales. Elles ne prétendent pas représenter le vrai visage de Rabii. Remplacez-les par ses photos autorisées.

## Où sont mes données ?

Tout le contenu modifiable est conservé dans `.local-data/content.json`. Les images importées sont dans `.local-data/uploads/`. Une copie du contenu précédent est créée dans `.local-data/backups/` avant chaque enregistrement. Les anciennes images sont conservées pour que les sauvegardes gardent leurs références.

Pour sauvegarder l’ensemble de votre configuration, de vos images et de votre accès administrateur, copiez le dossier `.local-data` dans un emplacement personnel. Ce dossier est exclu de Git. Il ne faut pas le partager publiquement.

Seule la langue choisie est mémorisée dans le navigateur. Les mesures des visiteurs restent dans la mémoire de la page : elles ne sont ni envoyées au serveur, ni enregistrées. Les polices Google Fonts sont facultatives ; des polices système prennent le relais hors connexion.

## Bilan forme et calories

Le bilan utilise le poids, la taille et l’âge, avec un contexte de musculation. Il affiche l’IMC, sa catégorie, un repère visuel, une explication et une prochaine étape. L’âge et la musculature apportent du contexte sans modifier le calcul. Une note spécifique est donnée à partir de 65 ans. L’IMC classe le poids par rapport à la taille ; il ne permet pas de dire si une personne est en bonne forme physique ou en bonne santé globale.

Poids accepté : 20–400 kg. Taille : 100–250 cm. Âge : 20–100 ans. Ces outils sont réservés aux adultes hors grossesse ; l’estimation calorique exclut aussi l’allaitement. Les virgules françaises, points décimaux, chiffres arabes et persans sont acceptés. Les catégories sont calculées avant l’arrondi, avec une explication près des seuils.

Les calories de maintien utilisent la formule simplifiée de Mifflin–St Jeor avec un coefficient d’activité approximatif (1,2 ; 1,375 ; 1,55 ; 1,725), puis un arrondi à 10 kcal. Il n’y a pas de prescription de régime ou de diagnostic automatique.

Références : [Catégories IMC du CDC](https://www.cdc.gov/bmi/adult-calculator/bmi-categories.html), [interprétation et limites de l’IMC](https://www.cdc.gov/bmi/about/index.html), [Mifflin–St Jeor](https://pubmed.ncbi.nlm.nih.gov/2305711/).

## Aperçu des liens partagés

La page d’accueil contient des métadonnées Open Graph et Twitter dans sa réponse HTML, lisibles sans JavaScript. Le titre et la description suivent le contenu français enregistré. Le portrait fixe dist/assets/rabii.png sert de photo principale et d’image de partage.

Messenger et Facebook conservent parfois un ancien aperçu en cache. Le [Sharing Debugger de Meta](https://developers.facebook.com/tools/debug/) permet de demander une nouvelle lecture du lien. Aucun message n’est envoyé automatiquement pour tester le partage.

## Exercices en 3D

La page des exercices existe en trois langues : `/exercices/`, `/en/exercises/` et `/ar/exercises/`. Son code est dans `exercises/`, et le résultat, prêt à servir, dans `dist/`. Netlify ne reconstruit pas cette partie : après un changement, exécutez `npm ci`, `npm run check` puis `npm run build` dans `exercises/`, et enregistrez aussi les fichiers produits dans `dist/`.

- Séances, séries et répétitions : `exercises/src/session.mjs`. Chaque place d’une séance a plusieurs exercices possibles, séparés par « / » ; le site en choisit un à chaque nouvelle séance
- Mouvements : `exercises/src/moves.mjs`, `gym.mjs`, `more.mjs` et `extra.mjs` ; matériel : `gear.mjs`. `node check.mjs` mesure chaque mouvement
- Noms, muscles et ordre des exercices : `exercises/src/catalog.mjs`
- Textes en français, anglais et arabe : `exercises/src/words.mjs`

Reconstruisez aussi ces pages si l’en-tête ou le pied de page de l’accueil change. Les réponses du visiteur restent dans l’adresse de la page. Les séances qu’il enregistre, avec leurs dates, restent dans son navigateur (`localStorage`, clé `rk-workouts`, code dans `exercises/src/saved.mjs`) ; rien n’est envoyé au serveur.

## Installer le site comme une application

Les pages `/installer/`, `/en/install/` et `/ar/install/` expliquent comment ajouter le site à l’écran d’accueil. Il n’y a pas de service worker : une connexion reste nécessaire.

- Textes : `install/words.mjs`
- Page et manifestes : `install/render.mjs`
- Comportement et style : `dist/installer/`

Après un changement dans `install/`, du logo, de l’en-tête ou du pied de page de l’accueil, exécutez `npm run build:install` et enregistrez les fichiers produits dans `dist/`.

## Vérifications et développement

`npm test` exécute les tests des calculs, des traductions, du contrôle d’accès, des sauvegardes, des images, de la persistance et des conflits de version. La vérification navigateur a couvert les trois langues sur ordinateur et téléphone, ainsi que l’importation d’une photo et la sauvegarde de descriptions, du contact et de la visibilité des sections dans une copie temporaire.

## Déploiement Netlify

Le dépôt contient `netlify.toml` : commande `npm run build`, répertoire public `dist`, et deux fonctions dans `netlify/functions`. Il faut déployer le projet complet ; publier uniquement `dist` ne suffit pas pour l’administration.

Sur Netlify, les textes, photos et sauvegardes sont conservés dans un stockage privé Netlify Blobs. Le contenu courant survit aux nouveaux déploiements. Les aperçus utilisent un espace séparé de la production. Les modifications du site local et du site en ligne sont indépendantes.

Les fonctions nécessitent deux variables privées définies dans Netlify, jamais dans Git ni dans `netlify.toml` :

- `RK_SESSION_SECRET` : une valeur aléatoire privée d’au moins 32 caractères.
- `RK_ADMIN_PASSWORD_RECORD` : l’objet JSON `{salt,hash}` du mot de passe administrateur existant, ou, pour une nouvelle installation, `RK_ADMIN_SETUP_TOKEN` : un jeton privé à usage unique. L’installation se fait alors par `/admin?setup=JETON`.

Utilisez des variables marquées secrètes et limitées aux fonctions lorsque le forfait le permet. Ne donnez jamais ces valeurs au code public, aux journaux ou à un dépôt. Les cookies de la version hébergée sont aussi `Secure`. Les sessions signées fonctionnent entre plusieurs instances ; se déconnecter efface le cookie du navigateur, sans liste centrale de révocation. Changer `RK_SESSION_SECRET` invalide toutes les sessions existantes.

Le fichier `content/initial.json` contient uniquement le contenu public initial. `npm run export:content` exporte le contenu local et les photos utilisées, sans lire les mots de passe ou les sauvegardes. Ce contenu sert seulement à initialiser un nouvel espace de stockage ; les prochains déploiements préservent les modifications enregistrées dans l’admin en ligne.

`npm run build` génère des ressources privées dans `.netlify/`, intégrées aux fonctions, sans les placer dans `dist`. `.netlify/`, `.local-data/`, les fichiers `.env` et l’ancien dossier `.openai/` sont exclus du dépôt. `npx netlify build --offline` vérifie aussi le conditionnement des fonctions.
