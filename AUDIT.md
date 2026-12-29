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

- Les 34 tests Node passent, dont les tests d’isolation des commerces, de propriété des cartes, de concurrence sur les soldes et les codes de secours, de révocation des sessions, de suppression et de traitement des événements de paiement simulés.
- Les huit tests de configuration HTTP et du site ont aussi été exécutés avec une origine HTTPS déclarée. Cela vérifie les en-têtes et les URL générées. Le certificat et la terminaison TLS du futur hébergeur restent à contrôler.
- `npm audit --json` sur le fichier de verrouillage complet signale zéro vulnérabilité connue lors du contrôle. La couverture dépend des avis disponibles dans le registre npm.
- Les 500 pages ont été parcourues dans Chromium. Le sitemap et le maillage ont été vérifiés en HTTP, avec des titres, des H1 et des descriptions distincts. Les comparaisons personnalisées sont exclues de l’index.
- Les données publiques sont agrégées hors ligne sans lire SQLite. Les données de fidélité et les données de l’observatoire sont séparées. Voir [Méthode](OBSERVATOIRE.md).

## Vérifications de préparation à la production

| Point de l’audit | Correction et essai local | Vérification sur l’hébergement réel |
| --- | --- | --- |
| HTTPS et origine | Worker à origine fixe, HSTS, refus des écritures HTTP, cookie Secure et vérification des URL canoniques générées. Compilation et essai Wrangler à blanc. | Domaine, certificat et redirection depuis le réseau public. |
| Liens et exports | Le lien permet de consulter la carte. La suppression en libre-service nécessite aussi un cookie HttpOnly du navigateur d’inscription. Le responsable peut remplacer le lien et le QR sans perte du solde, ou supprimer la fiche. L’export filtré est réservé au responsable. | Contrôler les journaux Cloudflare, le connecteur et l’absence de collecteur d’URL privées. Organiser la suppression des copies de CSV. |
| Base de données | Processus non privilégié, répertoires privés, volumes distincts, instantanés au démarrage puis toutes les 24 h, rotation sur sept jours. Restauration locale vérifiée sur base active en WAL avec invalidation des sessions. | Chiffrement, copie hors site, alerte de santé et exercice de reprise avec les droits de l’exploitant. |
| Accès | Vérification par e-mail avant inscription en production, récupération par adresse déjà vérifiée, code de secours à usage unique et révocation des sessions. Les employés disposent d’un accès de caisse nominatif et révocable. | Configurer Resend et vérifier la réception. Le parcours a été testé avec une messagerie simulée. Valider la procédure d’assistance. |
| Proxy | Liaison Workers VPC, secret partagé avec l’API, adresse fournie par Cloudflare, en-têtes de transfert fournis par le navigateur ignorés. Refus des appels directs et séparation de deux quotas testés. | Vérifier le tunnel, l’acheminement et les limites en conditions réelles. Un seul processus API est prévu. |
| Information des personnes | Pages légales et politique de conservation intégrées. Le contrôle de configuration refuse une identité incomplète et exige la validation des textes. | Compléter les coordonnées de l’éditeur et des hébergeurs. Faire valider les bases légales, la durée de conservation et les sous-traitants. |
| Prestataires | Tests Stripe simulés. Options désactivées en l’absence de configuration. Le démarrage de production bloque les paramètres partiels ou non validés. | Avant activation, tester Stripe, les webhooks et les deux portefeuilles sur les comptes et appareils cibles. |

## Charge et limites

Les écrans clients et historique demandent dix lignes à la fois. La vue d’ensemble renvoie cinq opérations et des agrégats journaliers. Les liens personnels sont demandés à l’ouverture de la fiche. Le script de mesure utilise 10 000 clients et 100 000 opérations fictives en mémoire. Sur dix lectures successives dans l’environnement de développement, les médianes observées sont de 174 ms pour la vue d’ensemble, 14 ms pour une page de clients et 132 ms pour une page d’historique. Ces chiffres ne prédisent ni le débit en concurrence ni les latences réseau. Un export CSV complet mobilise encore la mémoire du serveur et du navigateur.

Toute personne détenant un lien valide peut encore consulter la carte. En cas de perte, demander au commerce de remplacer le lien après vérification. La rotation ne retire pas les anciennes copies des appareils. Avant une restauration, tenir compte des demandes d’effacement et des révocations postérieures au fichier restauré. Consulter le [guide de production](PRODUCTION.md).

Le contrôle est une revue défensive locale. Son périmètre exclut les tests d’intrusion, l’infrastructure de production, les prestataires réels et une certification réglementaire.

## Rejouer les contrôles

```sh
npm ci
npm test
npm run cloudflare:check
npm run bench
npm audit --json
PUBLIC_URL=https://cardapp.example.org node --test test/security.test.js test/site.test.js
```

Les essais en navigateur ont été effectués séparément avec des comptes fictifs, des sessions indépendantes et une caméra simulée. Le lien de carte affiché en caisse doit toujours être testé sur un téléphone réel connecté au domaine final.
