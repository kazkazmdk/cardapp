# Observatoire CardApp · édition 2026

Les 400 nouvelles pages de l’observatoire s’ajoutent aux 100 pages existantes. Les URL restent stables tant que le nom et le département du territoire restent les mêmes. Les identifiants de commune utilisés dans la comparaison sont les codes Insee, avec leurs zéros initiaux.

| Chemin | Nombre de pages | Objet |
| --- | ---: | --- |
| `/observatoire` | 1 | Recherche par nom ou numéro de département |
| `/observatoire/ville/…` | 290 | Comparaison aux dix communes sélectionnées les plus proches en population |
| `/observatoire/departement/…` | 100 | Effectifs sur l’ensemble du territoire, concentration et densités |
| `/observatoire/activite/…` | 7 | Classements distincts en effectif et en densité, exemple d’offre |
| `/observatoire/comparer` | 1 | Comparaison entre deux communes |
| `/observatoire/methode` | 1 | Dictionnaire, sources, périmètre et limites |

Les résultats personnalisés du comparateur ont une adresse partageable, une balise `noindex` et une adresse canonique sans paramètres. Le CSV `/observatoire/donnees.csv` est exclu du sitemap. Le catalogue et les tableaux sont rendus côté serveur. Le formulaire de comparaison fonctionne sans JavaScript.

## Sources et attribution

Calculs et rapprochements CardApp à partir de données Insee, sous [Licence Ouverte 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence/). Les millésimes viennent du [registre des sources de France Business Location Models](https://github.com/TheMarcoser/france-location-model/blob/8a47a425b560028b2362971ff31d25777f1a4eff/data/raw/SOURCES.md). Nous avons travaillé sur les copies disponibles de cette révision. Nous n’avons pas vérifié les fichiers par un second téléchargement auprès de l’Insee.

- [Sirene, stock au 1ᵉʳ mai 2026](https://www.data.gouv.fr/fr/datasets/base-sirene-des-entreprises-et-de-leurs-etablissements-siren-siret/). [Extraits des établissements](https://github.com/TheMarcoser/france-location-model/tree/8a47a425b560028b2362971ff31d25777f1a4eff/data/raw/sirene/etablissements) des divisions 10, 56, 96. Un SIRET actif à la date du stock, créé au plus tard le 1ᵉʳ mai 2026, compte une seule fois.
- [BPE 2025 et population du recensement 2023](https://github.com/TheMarcoser/france-location-model/blob/8a47a425b560028b2362971ff31d25777f1a4eff/data/raw/beauty/bpe2025_selected_commune.csv). Six catégories d’équipements, avec vérification des sommes avant restriction géographique sur les [totaux nationaux BPE](https://github.com/TheMarcoser/france-location-model/blob/8a47a425b560028b2362971ff31d25777f1a4eff/data/raw/beauty/bpe2025_totals.csv). Ajouter les effectifs BPE aux données Sirene compterait certaines activités deux fois.
- Population `population_rp2023`. Paris, Lyon et Marseille sont reconstituées en regroupant leurs 45 arrondissements municipaux. Les données couvrent 34 858 communes, 68 094 280 habitants et 651 550 établissements relevant des sept activités. Le département 75 présente une répartition par arrondissement. Le code départemental 69 inclut la métropole de Lyon.

Les 17 communes de Mayotte sont écartées car leurs populations manquent dans l’extrait. Le rapprochement utilise uniquement des correspondances exactes. Dans les 100 départements couverts, 454 SIRET ont un code communal absent du référentiel. Ils restent exclus des effectifs, avec un avertissement pour les territoires concernés. Une fusion communale peut ainsi minorer la densité observée.

## Reproduire les chiffres

L’application utilise le fichier agrégé `server/content/observatoire.json`. Aucun téléchargement ni environnement Python n’est requis pour démarrer le site. Pour régénérer ce fichier, placer les cinq fichiers suivants dans un même répertoire hors du serveur web.

- `naf_10.parquet`, `naf_56.parquet` et `naf_96.parquet`
- `bpe2025_selected_commune.csv` et `bpe2025_totals.csv`

Avec Python 3.12 et DuckDB 2.0.1, depuis la racine du dépôt, exécuter les commandes suivantes.

```sh
python3 -m pip install duckdb==2.0.1
python3 scripts/observatoire.py /chemin/vers/les/extraits
npm test
```

Le script contrôle les empreintes des cinq fichiers, les doublons de SIRET, les totaux d’équipements et les unités géographiques. Le fichier livré contient des agrégats. Il ne contient aucun identifiant d’établissement, nom de client ou enregistrement issu de la base applicative. Avant de changer de millésime, revoir la nomenclature, le découpage, les dates, les contrôles de référence et les éventuelles redirections d’anciennes URL.

## Lire le CSV

Importer les colonnes `code` et `departement` comme texte. Le fichier UTF-8 utilise le point-virgule comme séparateur. Il comporte 391 lignes de données et 33 colonnes. Filtrer un seul niveau géographique. Les départements couvrent toutes les communes étudiées et les 290 fiches n’en constituent qu’une sélection.

| Colonnes | Définition |
| --- | --- |
| `niveau`, `code`, `nom`, `departement` | Ensemble, département ou commune. Les lignes ne sont pas additives d’un niveau à l’autre. |
| `population_rp2023` | Dénominateur résident utilisé pour les densités |
| `*_actifs` | Effectifs d’établissements actifs selon le code NAF principal |
| `*_employeurs` | Sous-ensemble avec caractère employeur O. La part divise ce nombre par tous les actifs retenus, y compris les valeurs non renseignées. |
| `*_recents` | Sous-ensemble créé du 1ᵉʳ mai 2025 au 30 avril 2026 et encore actif dans le stock |
| `bpe_*` | Coiffure A501, beauté et ongleries A507, hôtels G102, remise en forme F120, vêtements B302 et parfumeries B310 |
| `non_apparies_departement` | SIRET écartés au niveau du département, total des exclusions sur la ligne ensemble, case vide sur les communes |

Les sept activités sont la restauration traditionnelle 56.10A, la restauration rapide 56.10C, les débits de boissons 56.30Z, la coiffure 96.02A, les soins de beauté 96.02B, la boulangerie et boulangerie-pâtisserie 10.71C ainsi que la pâtisserie 10.71D. Le code coiffure comprend des barbiers et des prestataires à domicile.

## Interprétation

La sélection inclut la commune la plus peuplée de chaque département, puis les 190 autres communes les plus peuplées. En cas d’égalité, le code croissant départage les communes. La densité est l’effectif multiplié par 10 000 et divisé par la population. Pour Toulouse, 5 679 établissements et 514 819 habitants donnent 110,3 établissements pour 10 000 habitants.

Pour chaque ville, la référence d’une activité est la médiane des dix densités des autres villes les plus proches par population dans la sélection. Pour un département, on divise les effectifs cumulés par la population cumulée des 100 départements. Les calculs précèdent l’arrondi. L’exemple de programme proposé correspond au plus grand écart absolu de densité parmi les sept activités.

Les chiffres ne mesurent ni chiffre d’affaires, ni flux touristique, ni fidélisation. Les créations encore actives ne permettent pas de calculer la croissance nette. Les propositions de carte restent des hypothèses commerciales à tester.
