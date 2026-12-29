# Accès au compte commerçant

## Conserver l’accès

- Lors de l’inscription, enregistrer le code de secours dans un gestionnaire de mots de passe. Il comprend huit groupes de quatre caractères. La saisie accepte les minuscules et omet les espaces et tirets.
- Pour réinitialiser un mot de passe oublié, fournir l’adresse associée au commerce, le code de secours et un nouveau mot de passe. Le code est utilisable une seule fois.
- Si le code a été perdu mais que le mot de passe reste connu, se connecter puis demander un nouveau code dans les paramètres. Cette procédure s’applique aussi aux comptes créés avant l’ajout des codes.
- Tout changement du mot de passe, toute récupération ou régénération du code ferme les autres sessions du commerce et remplace le code précédent. Sauvegarder immédiatement le nouveau code.
- En cas de perte simultanée du mot de passe et du code, aucune récupération automatique n’est disponible. Le service ne vérifie pas les adresses par e-mail.

## Contrat HTTP

Les requêtes d’écriture requièrent un corps JSON et l’en-tête `X-CardApp: 1`. Une réponse contenant un code de secours ne doit pas être journalisée. Ne jamais placer un mot de passe ou un code de secours dans une URL.

| Route | Corps ou action | Résultat |
| --- | --- | --- |
| GET /api/session | Lecture sans création de compte | `authenticated` et `demo` |
| POST /api/register | `owner`, `name`, `email`, `password` | Session ouverte et code de secours |
| POST /api/login | `email`, `password` | Session ouverte |
| POST /api/reset | `email`, `recoveryCode`, `password` | Nouvelle session et nouveau code |
| POST /api/password | `currentPassword`, `password` | Nouvelle session et nouveau code |
| POST /api/recovery | `password` | Nouvelle session et nouveau code |
| POST /api/logout | Objet vide | Session courante révoquée |
| DELETE /api/shop | `password` | Commerce et données associées supprimés |

Les actions de gestion d’accès nécessitent un mot de passe de 10 à 128 caractères. Un code de secours est renvoyé dans `recoveryCode`. La base contient uniquement son empreinte. Les sessions commerçants durent 30 jours. Les sessions de démonstration donnent accès à des données distinctes et expirent au bout de 24 heures. Les espaces expirés sont purgés au démarrage ou à la prochaine requête API.

## Exploitation

Prévoir une adresse publique HTTPS dans `PUBLIC_URL` pour activer les cookies sécurisés. Protéger les sauvegardes, fixer leur durée de conservation et prévoir une procédure de restauration. Supprimer un commerce efface ses données actives dans SQLite. Cette opération ne supprime pas automatiquement les sauvegardes, les exports CSV ou les fichiers des portefeuilles déjà enregistrés.
