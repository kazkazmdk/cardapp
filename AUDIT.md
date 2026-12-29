# CardApp · Audit de sécurité et de confidentialité

**Bilan de la version à 500 pages.** Le contrôle porte sur le code local, ses dépendances et une instance compilée avec des données de test. L’application fonctionne en local. L’ouverture aux données réelles reste conditionnée à la vérification de l’hébergement, des accès et de la conservation des données.

## Correctifs intégrés

| Sujet | Constat | Mesure appliquée | Vérification |
| --- | --- | --- | --- |
| Données des membres | La réponse client transportait notamment l’e-mail et des champs techniques inutiles à l’affichage. | Liste explicite des champs de la carte, du membre et des offres. Les informations de ciblage restent sur le serveur. | Test des réponses d’inscription, de solde et de campagne. |
| Appareil partagé | Le navigateur enregistrait automatiquement un identifiant privé lors de l’inscription. | Enregistrement facultatif, case décochée par défaut. L’option « Oublier sur cet appareil » retire le raccourci local. | Essais en navigateur avec et sans mémorisation, puis retrait et nouvelle lecture du lien. |
| Mise en cache | Les pages privées et certaines réponses d’erreur ne bénéficiaient pas d’une règle homogène. | `Cache-Control: private, no-store` et `X-Robots-Tag: noindex, nofollow` pour les routes privées et l’API dès le début du traitement. | Contrôle HTTP des pages auth, carte et adhésion, des réponses API et des erreurs JSON. |
| Origine des requêtes | Le serveur exigeait déjà le JSON et un en-tête applicatif. Il acceptait l’hôte reçu pour construire ses URL publiques. | Validation de `PUBLIC_URL`, origine locale par défaut, contrôle de l’origine déclarée pour les écritures et des métadonnées de navigation lorsqu’elles sont présentes. Le webhook Stripe conserve son contrôle de signature sur le corps brut. | Tests avec une origine locale et une origine HTTPS configurée, et essais de facturation simulée. |
| Navigateur | Les règles de chargement, de transport et de permissions pouvaient être précisées. | HSTS en version compilée avec `PUBLIC_URL` en HTTPS. Polices et formulaires sur la même origine, scripts locaux, cadres interdits, caméra limitée au site, microphone et géolocalisation désactivés. | Tests des en-têtes et du scanner avec un flux vidéo simulé. |
| Export CSV | Les champs texte fournis par les clients étaient destinés à être ouverts dans un tableur. | Échappement des guillemets, normalisation des caractères de contrôle et neutralisation des préfixes de formule, y compris après des espaces. | Tests de sérialisation et téléchargement du fichier client en navigateur. |

## Contrôles effectués

- Les 25 tests Node passent, dont les tests d’isolation des commerces, de propriété des cartes, de concurrence sur les soldes et les codes de secours, de révocation des sessions, de suppression et de traitement des événements de paiement simulés.
- Les huit tests de configuration HTTP et du site ont aussi été exécutés avec une origine HTTPS déclarée. Cela vérifie les en-têtes et les URL générées. Le certificat et la terminaison TLS du futur hébergeur restent à contrôler.
- `npm audit --json` sur le fichier de verrouillage complet signale zéro vulnérabilité connue lors du contrôle. La couverture dépend des avis disponibles dans le registre npm.
- Les 500 pages ont été parcourues dans Chromium. Le sitemap et le maillage ont été vérifiés en HTTP, avec des titres, des H1 et des descriptions distincts. Les comparaisons personnalisées sont exclues de l’index.
- Les données publiques sont agrégées hors ligne sans lire SQLite. Les données de fidélité et les données de l’observatoire sont séparées. Voir [Méthode](OBSERVATOIRE.md).

## Avant ouverture au public

| Priorité | Action | Critère de validation |
| --- | --- | --- |
| Haute | Définir l’origine publique et servir la version compilée en HTTPS. | `PUBLIC_URL` contient le domaine final, sans chemin. Certificat valide, redirection HTTP, cookie `Secure`, domaine et adresses du sitemap cohérents. Le serveur de développement reste privé. |
| Haute | Protéger les liens clients et les exports. | Les journaux d’accès, outils d’analyse et rapports d’erreur ne conservent pas les URL privées de carte ou de portefeuille. Seules les personnes autorisées voient les fichiers clients. |
| Haute | Contrôler les sauvegardes et accès à SQLite. | Répertoire privé sur volume persistant, sauvegarde cohérente en mode WAL, durée de conservation définie et restauration testée. |
| Haute | Définir la politique de compte et de récupération. | Le commerçant conserve son code de secours. La procédure d’assistance précise la vérification d’identité et la perte simultanée du mot de passe et du code. Les adresses e-mail ne sont pas vérifiées. |
| Avant diffusion | Vérifier le proxy et les limites de requêtes. | Le serveur identifie correctement le client derrière le proxy de confiance. Les limites s’appliquent séparément aux clients. Une réplication du serveur nécessitera un stockage partagé des limites et une révision du fonctionnement SQLite. |
| Avant collecte | Adapter les mentions légales et l’information des personnes. | Coordonnées de l’éditeur, finalités, base légale, procédures d’exercice des droits et durées de conservation approuvées. Les exports et sauvegardes font partie de la procédure d’effacement. |
| Avant activation | Vérifier les prestataires. | Paiement, annulation et webhook vérifiés dans Stripe en mode test. Apple et Google Wallet essayés avec les comptes émetteurs et les appareils visés. |

## Risques qui subsistent

Le lien personnel donne accès à la consultation et à la suppression de la carte. Toute personne qui le détient peut exercer ces actions. La désactivation de la mémorisation ne supprime ni les favoris, ni l’historique, ni les copies du lien. Les identifiants déjà mémorisés avant cette mise à jour restent sur les appareils jusqu’à leur retrait. Les liens ne sont pas révocables individuellement sans supprimer la carte.

Un commerce utilise un seul accès administrateur. Les salariés ne disposent pas de permissions séparées. Le tableau de bord charge l’historique complet du commerce. Avant une exploitation à grande échelle, évaluer les rôles par employé, la pagination et la charge sur des volumes représentatifs.

Le contrôle est une revue défensive locale. Son périmètre exclut les tests d’intrusion, l’infrastructure de production, les prestataires réels et une certification réglementaire. Les protections contre la mise en cache et l’indexation complètent le contrôle d’accès.

## Rejouer les contrôles

```sh
npm ci
npm test
npm run build
npm audit --json
PUBLIC_URL=https://cardapp.example.org node --test test/security.test.js test/site.test.js
```

Les essais en navigateur ont été effectués séparément avec des comptes fictifs, des sessions indépendantes et une caméra simulée. Le lien de carte affiché en caisse doit toujours être testé sur un téléphone réel connecté au domaine final.
