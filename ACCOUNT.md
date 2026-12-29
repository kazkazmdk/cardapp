# Accès au compte commerçant

## Conserver l’accès

- Lors de l’inscription, enregistrer le code de secours dans un gestionnaire de mots de passe. Il comprend huit groupes de quatre caractères. La saisie accepte les minuscules et omet les espaces et tirets.
- Pour réinitialiser un mot de passe oublié, fournir l’adresse associée au commerce, le code de secours et un nouveau mot de passe. Le code est utilisable une seule fois.
- Si le code a été perdu mais que le mot de passe reste connu, se connecter puis demander un nouveau code dans les paramètres. Cette procédure s’applique aussi aux comptes créés avant l’ajout des codes.
- Tout changement du mot de passe, toute récupération ou régénération du code ferme les autres sessions du commerce et remplace le code précédent. Sauvegarder immédiatement le nouveau code.
- En production, si vous avez perdu les deux, choisissez « Je n’ai plus mon code de secours ». Seule une adresse déjà vérifiée permet cette récupération. La première connexion d’un ancien compte requiert le mot de passe et une confirmation envoyée à cette adresse. En mode local sans messagerie, seul le code de secours fonctionne.

## Contrat HTTP

Les requêtes d’écriture requièrent un corps JSON et l’en-tête `X-CardApp: 1`. Une réponse contenant un code de secours ne doit pas être journalisée. Ne jamais placer un mot de passe ou un code de secours dans une URL.

| Route | Corps ou action | Résultat |
| --- | --- | --- |
| GET /api/session | Lecture sans création de compte | `authenticated` et `demo` |
| GET /api/auth-options | Configuration | Vérification e-mail active ou non |
| POST /api/email-code | `email` et `purpose` parmi `register`, `login` ou `reset` | Code envoyé, valable dix minutes et cinq tentatives |
| POST /api/reset-email | `email`, `mailCode` et `password` | Compte déjà vérifié, nouveau code de secours |
| POST /api/staff | `name` | Invitation valable 24 h, visible une fois |
| POST /api/staff/login | `invitation` | Session de caisse valable 8 h |
| DELETE /api/staff/:id | Responsable | Révocation de l’invitation et de sa session |
| POST /api/register | `owner`, `name`, `email`, `password` et `mailCode` si activé | Session ouverte et code de secours |
| POST /api/login | `email`, `password` | Session ouverte |
| POST /api/reset | `email`, `recoveryCode`, `password` | Nouvelle session et nouveau code |
| POST /api/password | `currentPassword`, `password` | Nouvelle session et nouveau code |
| POST /api/recovery | `password` | Nouvelle session et nouveau code |
| POST /api/logout | Objet vide | Session courante révoquée |
| DELETE /api/shop | `password` | Commerce et données associées supprimés |

Les actions de gestion d’accès nécessitent un mot de passe de 10 à 128 caractères. Un code de secours est renvoyé dans `recoveryCode`. La base contient uniquement son empreinte. Les sessions commerçants durent 30 jours. Les sessions de démonstration donnent accès à des données distinctes et expirent au bout de 24 heures. Les espaces expirés sont purgés au démarrage ou à la prochaine requête API.

## Assistance

Si l’adresse n’est plus accessible, inviter le titulaire à récupérer sa messagerie auprès de son fournisseur. L’assistance ne demande jamais de code ni de mot de passe. Sans preuve valide dans l’application, refuser tout contournement, y compris si le demandeur fournit des informations publiques sur le commerce. Si l’identité de l’entreprise est contestée, transmettre le dossier au responsable habilité à examiner les justificatifs et consigner sa décision sans recopier de secret. Ne modifier ni l’adresse ni le mot de passe directement en base.

Un changement de mot de passe, un remplacement du code de secours ou une récupération révoquent toutes les sessions, les invitations non consommées et les codes e-mail du compte. Le responsable doit délivrer de nouveaux accès de caisse.

## Exploitation

Prévoir une adresse publique HTTPS dans `PUBLIC_URL` pour activer les cookies sécurisés. Protéger les sauvegardes, fixer leur durée de conservation et prévoir une procédure de restauration. Supprimer un commerce efface ses données actives dans SQLite. Cette opération ne supprime pas automatiquement les sauvegardes, les exports CSV ou les fichiers des portefeuilles déjà enregistrés.
