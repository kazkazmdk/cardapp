# CardApp

Application web de fidélité pour petits commerces. React et Vite côté navigateur, Express et SQLite côté serveur. Les deux parties sont servies par le même processus Node.js. L’interface est en français.

## Démarrage

Avec Node.js 24 et npm, depuis le dossier contenant ce fichier, exécuter

```sh
npm ci
npm test
npm run dev
```

Le serveur utilise le port 3000 par défaut. Le développement utilise le rechargement à chaud pour l’interface. Redémarrer le serveur pour les changements dans `server/`. Pour utiliser la version compilée, arrêter le serveur de développement et exécuter

```sh
npm run build
npm start
```

Une base est créée dans `data/cardapp.sqlite`. Les variables `PORT` et `DB_FILE` permettent de changer le port et le chemin. Les variables de configuration sont lues dans l’environnement du processus serveur. Aucun service externe n’est nécessaire pour les cartes web.

## Site et référencement

La page d’accueil est sur `/`. Les 500 pages publiques sont rendues en HTML par Express. Elles sont répertoriées dans `/sitemap.xml` et reliées depuis l’accueil. Les quatre premières rubriques et leurs pages de détail, l’accueil, les tarifs, les fonctionnalités et l’aide constituent les 100 pages initiales. L’observatoire ajoute 400 pages, index de rubrique compris.

| Rubrique | Pages détaillées | Utilisation |
| --- | ---: | --- |
| `/metiers` | 36 | Choisir le programme de départ de sa carte |
| `/guides` | 32 | Organiser les passages, les avantages et le suivi |
| `/campagnes` | 20 | Préremplir un message, le ciblage et la durée |
| `/outils` | 4 | Estimer le coût, la rentabilité, le taux de retour et le délai avant récompense |
| `/observatoire` | 399 | Accéder aux 290 communes, aux 100 départements, aux sept études d’activité, au comparateur et à la méthode |

Le [guide des données](OBSERVATOIRE.md) décrit les extractions Insee et les calculs, dont les exclusions géographiques. Le [rapport de sécurité](AUDIT.md) récapitule les changements et les contrôles à effectuer sur l’hébergement. Définir `PUBLIC_URL` avec l’origine HTTPS publique pour obtenir un sitemap sur le domaine final. Sans cette variable, l’application utilise une origine locale.

Les modèles et articles sont dans `server/content/`. Le site et les éditeurs partagent le même catalogue. Les modèles choisis avant l’inscription ou la connexion sont transmis à l’espace du commerçant. La démo, les comptes et les liens privés restent hors du sitemap. `npm test` contrôle les liens, le nombre de pages, la cohérence des adresses canoniques et les métadonnées uniques. Une fois le domaine définitif configuré dans `PUBLIC_URL`, vérifier les adresses du sitemap et soumettre le fichier au moteur de recherche. L’indexation dépend du moteur.

## Essayer la fidélité de bout en bout

1. Ouvrir `/demo` dans un navigateur sans compte pour essayer « Maison Moka ». Cette démo privée dure 24 h. Utiliser uniquement des données fictives. Pour gérer son propre commerce, ouvrir `/inscription`. Conserver le code de secours affiché à la création. Utiliser `/connexion` pour accéder à `/app` ou `/recuperation` pour réinitialiser le mot de passe avec le code. Voir [Accès au compte](ACCOUNT.md).
2. Utiliser l’éditeur affiché à l’inscription ou ouvrir **Mes cartes → Créer une carte**. Choisir un modèle, le logo, la couleur, le programme et la récompense. Définir deux tampons pour un test rapide. Le barème est verrouillé dès la première inscription.
3. Cliquer sur **Partager → Ouvrir la page client** ou scanner le QR d’inscription depuis un autre appareil ayant accès au serveur. Le QR se télécharge au format SVG. **Imprimer l’affiche** prépare une page A4 avec le nom de la carte, l’offre et le QR. Vérifier l’adresse publique avant de diffuser l’affiche.
4. Inscrire un nom ou un pseudo. L’e-mail est facultatif. Enregistrer le lien de la carte dans les favoris du téléphone. La mémorisation dans ce navigateur est facultative. Pour la retirer, ouvrir **Conserver ma carte sur ce téléphone → Oublier sur cet appareil**. Son QR personnel contient un code distinct du lien privé.
5. Côté commerce, utiliser **Scanner** pour lire le QR personnel ou saisir le code manuellement. Confirmer le crédit. Après deux visites, cliquer sur **Récompenser** puis confirmer. Les points excédentaires restent acquis.
6. **Campagnes** publie des annonces temporaires sur les cartes web. Le ciblage par inactivité repose sur la dernière visite ou, à défaut, la date d’inscription. Les messages ne sont transmis ni par e-mail, ni par SMS, ni en notification push.
7. Le tableau de bord compare des périodes glissantes de 7, 30 ou 90 jours. Les statistiques concernent toutes les cartes du commerce. **Clients** permet de filtrer les inactifs et d’exporter les résultats au format CSV. Les réglages du commerce permettent de lier le menu, la réservation et les avis.

## Utilisation sur téléphone

L’adresse utilisée pour ouvrir le tableau de bord détermine les liens d’inscription. Pour l’usage multiappareil, utiliser une origine HTTPS accessible sur les téléphones. Le navigateur demande l’accès à la caméra uniquement dans le scanner. Les images sont analysées localement. Un environnement de développement sur la même machine peut utiliser localhost.

Le lien individuel donne accès à la carte, à l’historique et à la suppression. Le traiter comme un secret. Le commerçant peut le retrouver dans la fiche client et doit vérifier l’identité du demandeur avant tout partage. La suppression de la carte supprime les événements associés, y compris dans les statistiques. L’adresse e-mail n’est pas vérifiée et ne constitue pas un justificatif d’identité.

## Facturation

Par défaut, tous les programmes sont accessibles sans paiement. Avec une configuration Stripe complète, la page `/tarifs` présente Découverte et Pro, et **Paramètres** propose le paiement et la gestion du contrat. Le tarif Pro proposé dans le code est de 19 € HT par mois. La démo reste gratuite. Voir [Configuration de Stripe et tests](BILLING.md).

## Intégrations Wallet optionnelles

Les boutons d’ajout apparaissent si les variables du portefeuille sont définies. Utiliser des secrets serveur et des chemins absolus situés hors du dépôt et du répertoire public. Les clés ne doivent jamais être exposées dans le navigateur ou dans des variables VITE_.

- `PUBLIC_URL` définit l’origine HTTPS publique de l’application et active le cookie sécurisé. Ouvrir le tableau de bord sur cette même origine.
- Apple Wallet requiert `APPLE_PASS_ID`, `APPLE_TEAM_ID`, `APPLE_WWDR` (certificat intermédiaire PEM), `APPLE_CERT` (certificat Pass Type ID PEM), `APPLE_KEY` (clé privée PEM) et éventuellement `APPLE_KEY_PASSWORD`. Le serveur génère le fichier pkpass à la demande.
- Google Wallet requiert `GOOGLE_WALLET_ACCOUNT` (chemin du JSON de compte de service autorisé) et `GOOGLE_WALLET_CLASS_ID` (identifiant complet d’une classe générique déjà créée et autorisée par l’émetteur). Le serveur signe le lien d’ajout.

Ces passes contiennent un identifiant scannable et un lien vers la carte web. Le solde en direct est sur la carte web. Aucune synchronisation du solde ni révocation à distance du pass natif n’est prévue. Après suppression, un ancien QR ne retrouve plus le membre. Valider chaque intégration avec de vrais comptes émetteurs avant diffusion.

## Exploitation

Utiliser un processus serveur et un volume SQLite persistant. Chaque commerce dispose d’un accès administrateur unique. Les visites sont validées manuellement par le commerce, sans connexion automatique à la caisse. Les données de démonstration expirées sont purgées au démarrage et lors des requêtes API. Le navigateur commerçant reçoit l’historique complet de son commerce. Prévoir des agrégats et une pagination côté serveur avant de grandes volumétries.

Pour publier, servir uniquement la version compilée derrière HTTPS. Renseigner les mentions légales et les coordonnées réelles de l’éditeur, adapter la notice de confidentialité et valider les conditions commerciales avant publication. Prévoir un volume persistant pour SQLite, une sauvegarde cohérente en mode WAL et une politique de conservation. Ne pas journaliser les URL privées des membres. Les sessions commerçants utilisent des cookies HTTP-only et les mots de passe sont dérivés avec scrypt. Les écritures de solde vérifient la version et le propriétaire dans une transaction. Vérifier les limites de requêtes derrière le proxy choisi, la protection des inscriptions et les règles de confidentialité du commerce avant utilisation avec des données personnelles.
