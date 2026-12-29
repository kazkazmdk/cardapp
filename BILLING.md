# Abonnement CardApp Pro

Sans configuration Stripe complète, les cartes et les campagnes sont accessibles gratuitement. Les boutons de paiement ne doivent pas apparaître. La démo reste gratuite dans tous les cas.

## Configuration de l’instance

Fournir au processus serveur les trois variables ci-dessous. Les secrets restent côté serveur, hors du dépôt et du navigateur.

| Variable | Contenu |
| --- | --- |
| `PUBLIC_URL` | Origine publique HTTPS du site. HTTP est accepté uniquement sur localhost ou 127.0.0.1 pour les essais locaux. |
| `STRIPE_SECRET_KEY` | Clé secrète Stripe du compte, en mode test pour la recette. |
| `STRIPE_WEBHOOK_SECRET` | Secret de signature de la destination webhook correspondante. |

1. Renseigner les informations fiscales dans Stripe et configurer Stripe Tax. Le prix de CardApp Pro est défini dans le code à 19 € hors taxes par mois pour un commerce. Les taxes sont calculées au paiement. Aucun identifiant de tarif externe n’est requis.
2. Activer le portail client Stripe pour les factures, la modification du moyen de paiement et la résiliation. Désactiver les modifications de tarif et de quantité.
3. Déclarer la destination HTTPS `/api/webhooks/stripe` dans le même environnement Stripe que la clé serveur. Utiliser les événements complets signés, avec le corps JSON brut conservé par le proxy. Sélectionner les événements suivants.
   - `checkout.session.completed` et `checkout.session.expired`
   - `customer.subscription.created`, `customer.subscription.updated` et `customer.subscription.deleted`
   - `customer.subscription.paused` et `customer.subscription.resumed`
4. Redémarrer le serveur avec les variables définies. Tester dans un compte commerçant distinct de la démo avant toute ouverture au public.

## Fonctionnement

La formule Découverte permet une carte et les campagnes destinées à l’ensemble de ses membres. Pro ouvre la création de plusieurs cartes et les campagnes ciblées par durée d’inactivité. Lors du retour à Découverte, seule la carte la plus ancienne accepte les nouvelles inscriptions, si elle est active. Les autres cartes conservent leurs historiques et les droits des clients inscrits. Les messages ciblés cessent de s’afficher.

Les routes authentifiées `POST /api/checkout` et `POST /api/portal` attendent un objet JSON vide et renvoient le lien Stripe dans `url`. Le serveur détermine le commerce, le client Stripe et le prix. Le paiement et la gestion ont lieu chez Stripe. Le navigateur revient à `/app#settings`. Cette redirection ne prouve aucun paiement.

Le serveur vérifie la signature de chaque événement sur le corps brut. Il relit les abonnements du client chez Stripe puis enregistre le résultat et l’identifiant d’événement dans la même transaction SQLite. Une erreur de communication laisse l’événement disponible pour une nouvelle tentative. Le traitement par commerce est sérialisé pour cette installation avec un seul processus Node.js. L’accès Pro dépend de l’état actif de l’abonnement et de la correspondance du commerce et du prix. Les résiliations programmées conservent l’accès jusqu’à la fin effective de l’abonnement.

La suppression du commerce est refusée tant qu’un abonnement n’est pas terminé. Les sessions de paiement encore ouvertes sont fermées lors d’une demande de suppression confirmée. Les factures et données de paiement déjà conservées chez Stripe sont gérées séparément. Retirer les variables serveur ne résilie aucun abonnement et interrompt la synchronisation.

## Vérification

`node --test test/billing.test.js` vérifie les restrictions, les redirections, les tentatives concurrentes, la signature Stripe, les doublons, les événements reçus en retard, la reprise après erreur et la suppression du compte. Tous les appels sortants du SDK sont simulés dans ces tests. La recette avec un compte Stripe en mode test reste nécessaire pour vérifier les paramètres fiscaux, le paiement hébergé et les événements de la destination réelle.
