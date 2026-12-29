# Déployer CardApp

## Architecture et limites

Le Worker Cloudflare sert la page d’accueil, les 500 URL indexables, trois pages juridiques hors sitemap, les ressources et l’interface React. Les routes `/api/*` et les comparaisons personnalisées passent par la liaison privée `API` de Workers VPC. Les deux parties utilisent une seule origine HTTPS.

Le conteneur Node.js 24 et le connecteur Cloudflare Tunnel nécessitent une machine avec Docker Compose, un disque persistant et des sauvegardes. Workers ne conserve pas le fichier SQLite. Il n’y a aucun port public sur le conteneur. Un seul processus API doit écrire dans le volume. Une deuxième instance demanderait de partager les limites, la vérification des codes et le stockage transactionnel.

## Paramètres à préparer

Le dépôt ne configure aucun compte externe. Utiliser [.env.example](.env.example) comme inventaire. Garder les fichiers locaux en mode 600 et en dehors des artefacts publics. Ne jamais mettre une clé dans une variable `VITE_`. Ne pas activer les traces contenant les URL, corps, cookies ou en-têtes privés.

1. Définir les valeurs publiques dans `.env.public` et les reprendre à l’identique dans `.env.production`. Renseigner `PUBLIC_URL` avec le domaine HTTPS final, sans chemin. Vérifier la dénomination et la forme juridique, le siège, l’immatriculation et le capital le cas échéant, la direction de publication, le téléphone et le contact. Dans `HOST_DETAILS`, donner les coordonnées légales de Cloudflare et de l’hébergeur de l’API. Ne pas attribuer automatiquement le domaine du site de l’éditeur à CardApp.
2. Relire `/mentions-legales`, `/conditions` et `/confidentialite` en local avec ces variables. Adapter les textes aux responsabilités, contrats de sous-traitance, transferts, bases légales, obligations commerciales et durées retenues. Après validation, passer `LEGAL_APPROVED` à `yes`. Ce drapeau enregistre une décision de l’exploitant et ne certifie pas la conformité.
3. Dans `.env.production` seulement, ajouter `DB_FILE`, `BACKUP_DIR`, une adresse `MAIL_FROM` vérifiée chez Resend et `RESEND_API_KEY` avec le seul droit d’envoi nécessaire. Le code à huit chiffres est valable dix minutes pour une seule finalité. Il expire après cinq erreurs ou un redémarrage. Vérifier la délivrabilité et les DNS de l’expéditeur. Voir [Accès au compte](ACCOUNT.md).
4. Générer 32 octets aléatoires en hexadécimal pour `GATEWAY_SECRET` dans un gestionnaire de secrets. Installer cette valeur côté API et comme secret du Worker. La conserver hors des commandes, du dépôt et du navigateur.
5. Conserver Stripe et les portefeuilles désactivés tant que leurs comptes ne sont pas validés. Pour Stripe, suivre [BILLING.md](BILLING.md), tester paiement, annulation et signature du webhook, puis configurer les clés réelles et `STRIPE_TESTED=yes` côté API. Seulement alors utiliser `STRIPE_TESTED=yes` et `CARDAPP_STATIC_BILLING=yes` dans `.env.public` pour afficher le même tarif. Les fichiers Apple et Google sont à monter en lecture seule hors du dossier public. Après essai sur appareil, renseigner `APPLE_TESTED=yes` ou `GOOGLE_TESTED=yes`. Les intégrations partielles bloquent le démarrage.

## Mise en service

1. Dans Cloudflare, créer un tunnel géré à distance et enregistrer seulement `TUNNEL_TOKEN` dans `.env.tunnel`. Créer un service Workers VPC relié à ce tunnel pour la destination privée HTTP `api:3000`, résolue par le connecteur Docker. Mettre son identifiant dans `VPC_SERVICE_ID` dans `.env.public`. Ne pas créer de route publique vers l’API. Vérifier la disponibilité de Workers VPC sur le compte.
2. Vérifier les fichiers, compiler le site puis démarrer les conteneurs. Les commandes de compilation utilisent Node.js 24. Les volumes persistants sont `database` et `snapshots`. Pour la production, épingler les images validées par empreinte et prévoir leurs mises à jour.

```sh
npm ci
npm test
npm run preflight
npm run cloudflare:build
docker compose config --quiet
docker compose up -d --build
docker compose ps
docker compose exec api node scripts/storage.js backup
```

3. Vérifier la santé de l’API et du connecteur. `/healthz` est accessible sur le réseau interne. Le serveur refuse les routes applicatives dépourvues du secret et de l’adresse client valides. Le Worker ignore les en-têtes de proxy du navigateur et lit `CF-Connecting-IP`. Éviter la réécriture des adresses en pseudo-IPv4. Configurer les limites en périphérie et vérifier que deux visiteurs n’utilisent pas le même quota.
4. `npm run cloudflare:build` prépare une configuration avec domaine personnalisé dans `.cloudflare/release/wrangler.json` et lance un essai à blanc. Vérifier le domaine, la zone, la liaison et les tarifs. Laisser les journaux de requêtes et traces désactivés. Exclure les URL privées des outils d’analyse et de Logpush. Laisser `workers.dev` et les URL de prévisualisation désactivés. Activer HTTPS et exclure `/api/*`, `/carte/*`, `/rejoindre/*` et les écrans de compte de toute mise en cache forcée.
5. Pour une publication autorisée, se connecter à Cloudflare, créer le secret du Worker par saisie sécurisée, puis publier le paquet validé. Protéger l’accès pendant les essais. L’ajout d’un secret sur un Worker existant peut créer une nouvelle version. Coordonner sa rotation avec le serveur.

```sh
npx wrangler secret put GATEWAY_SECRET --config .cloudflare/release/wrangler.json
npx wrangler deploy --config .cloudflare/release/wrangler.json
```

6. Avant ouverture, tester le certificat, les redirections, les 500 URL du sitemap, une démonstration isolée, la réception du code, l’inscription, l’accès employé, la caméra d’un téléphone, le remplacement d’un lien, l’effacement et la restauration. Contrôler le non-stockage des URL privées et vérifier le retour 503 en cas d’absence du service privé en préproduction. Vérifier la facturation et chaque option activée. La CI n’effectue aucune publication.

## Sauvegarde et reprise

Le serveur vérifie les permissions des répertoires, effectue un instantané au démarrage puis toutes les 24 heures avec l’API de sauvegarde SQLite compatible WAL. Il vérifie l’intégrité et les clés étrangères avant publication en mode 600. Chaque sauvegarde réussie purge les instantanés de plus de sept jours. Une erreur quotidienne fait échouer la sonde de santé. Alerter sur cet état et sur l’espace disque. Une copie non chiffrée sur le même hôte ne protège pas contre la perte de la machine. Chiffrer les volumes et exporter quotidiennement une copie chiffrée hors site avec la même rétention et des accès restreints. Tester une restauration isolée avant l’ouverture et à intervalles réguliers.

Pour restaurer, fermer l’accès, conserver un instantané de l’état courant, arrêter l’API et restaurer le fichier choisi vers un nouveau nom. Dans l’exemple ci-dessous, remplacer `FICHIER` par le nom de la sauvegarde. La commande refuse d’écraser une base. Ne jamais copier uniquement le fichier principal d’une base ouverte en mode WAL.

```sh
docker compose stop tunnel api
docker compose run --rm --no-deps api node scripts/storage.js restore /var/lib/cardapp/backups/FICHIER /var/lib/cardapp/db/restauration.sqlite
```

La restauration invalide les sessions, les invitations non consommées et les codes e-mail. Avant réouverture, réappliquer les effacements et les révocations postérieurs à l’instantané, rapprocher la facturation, vérifier les soldes et remplacer les accès compromis. Les commerces doivent aussi purger les exports concernés. Mettre à jour `DB_FILE` dans le service Compose pour viser le nouveau fichier, puis recréer les services. Pour un retour arrière logiciel, conserver la version précédente du Worker, l’image Docker et un instantané pris avant migration. Revenir aux versions compatibles, vérifier le schéma et rejouer les contrôles avant réouverture.
