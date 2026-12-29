# CardApp

Application web de fidélité pour petits commerces. React et Vite côté navigateur, Express et SQLite côté serveur. Les deux parties sont servies par le même processus Node.js. Langue de l’interface : français.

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

## Essayer la fidélité de bout en bout

1. Un navigateur sans session ouvre une démonstration isolée « Maison Moka ». Cette session dure 24 h. Utiliser uniquement des données fictives. Pour un espace persistant, ouvrir **Maison Moka → Créer mon espace**. L’inscription crée un espace vide.
2. Ouvrir **Mes cartes → Créer une carte**. Choisir un modèle, le logo, la couleur, le programme et la récompense. Définir deux tampons pour un test rapide. Le barème est verrouillé dès la première inscription.
3. Cliquer sur **Partager → Ouvrir la page client** ou scanner le QR d’inscription depuis un autre appareil ayant accès au serveur. On peut enregistrer le QR en SVG et l’imprimer.
4. Inscrire un nom ou un pseudo. L’e-mail est facultatif. Enregistrer le lien de la carte dans les favoris du téléphone. Son QR personnel contient un code distinct du lien privé.
5. Côté commerce, utiliser **Scanner** pour lire le QR personnel ou saisir le code manuellement. Confirmer le crédit. Après deux visites, cliquer sur **Récompenser** puis confirmer. Les points excédentaires restent acquis.
6. **Campagnes** publie des annonces temporaires sur les cartes web. Le ciblage par inactivité repose sur la dernière visite ou, à défaut, la date d’inscription. Les messages ne sont transmis ni par e-mail, ni par SMS, ni en notification push.
7. Le tableau de bord compare des périodes glissantes de 7, 30 ou 90 jours. Les statistiques concernent toutes les cartes du commerce. **Clients** permet de filtrer les inactifs et d’exporter les résultats au format CSV. Les réglages du commerce permettent de lier le menu, la réservation et les avis.

## Utilisation sur téléphone

L’adresse utilisée pour ouvrir le tableau de bord détermine les liens d’inscription. Pour l’usage multiappareil, utiliser une origine HTTPS accessible sur les téléphones. Le navigateur demande l’accès à la caméra uniquement dans le scanner. Les images sont analysées localement. Un environnement de développement sur la même machine peut utiliser localhost.

Le lien individuel donne accès à la carte, à l’historique et à la suppression. Le traiter comme un secret. Le commerçant peut le retrouver dans la fiche client et doit vérifier l’identité du demandeur avant tout partage. La suppression de la carte supprime les événements associés, y compris dans les statistiques. L’adresse e-mail n’est pas vérifiée et ne constitue pas un justificatif d’identité.

## Intégrations Wallet optionnelles

Les boutons d’ajout apparaissent si les variables du portefeuille sont définies. Utiliser des secrets serveur et des chemins absolus situés hors du dépôt et du répertoire public. Les clés ne doivent jamais être exposées dans le navigateur ou dans des variables VITE_.

- `PUBLIC_URL` définit l’origine HTTPS publique de l’application et active le cookie sécurisé. Ouvrir le tableau de bord sur cette même origine.
- Apple Wallet requiert `APPLE_PASS_ID`, `APPLE_TEAM_ID`, `APPLE_WWDR` (certificat intermédiaire PEM), `APPLE_CERT` (certificat Pass Type ID PEM), `APPLE_KEY` (clé privée PEM) et éventuellement `APPLE_KEY_PASSWORD`. Le serveur génère le fichier pkpass à la demande.
- Google Wallet requiert `GOOGLE_WALLET_ACCOUNT` (chemin du JSON de compte de service autorisé) et `GOOGLE_WALLET_CLASS_ID` (identifiant complet d’une classe générique déjà créée et autorisée par l’émetteur). Le serveur signe le lien d’ajout.

Ces passes contiennent un identifiant scannable et un lien vers la carte web. Le solde en direct est sur la carte web. Aucune synchronisation du solde ni révocation à distance du pass natif n’est prévue. Après suppression, un ancien QR ne retrouve plus le membre. Valider chaque intégration avec de vrais comptes émetteurs avant diffusion.

## Exploitation

Cette première version vise un pilote sur une seule instance. Elle ne contient pas de facturation, de connexion automatique aux caisses, de comptes employés distincts ou de récupération de mot de passe par e-mail. Les données de démonstration expirées sont purgées à la création d’autres sessions. Le navigateur commerçant reçoit l’historique complet de son commerce. Prévoir des agrégats et une pagination côté serveur avant de grandes volumétries.

Pour publier, servir uniquement la version compilée derrière HTTPS. Prévoir un volume persistant pour SQLite, une sauvegarde cohérente en mode WAL et une politique de conservation. Ne pas journaliser les URL privées des membres. Les sessions commerçants utilisent des cookies HTTP-only et les mots de passe sont dérivés avec scrypt. Les écritures de solde vérifient la version et le propriétaire dans une transaction. Vérifier les limites de requêtes derrière le proxy choisi, la protection des inscriptions et les règles de confidentialité du commerce avant utilisation avec des données personnelles.
