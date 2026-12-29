export const tools = [
  {
    slug: "rentabilite",
    label: "Seuil de rentabilité",
    title: "Combien de visites faut-il gagner par mois ?",
    description:
      "Calculez le nombre de ventes supplémentaires nécessaires pour financer les cadeaux et les frais de votre programme de fidélité.",
    fields: [
      ["Frais mensuels (€)", 19],
      ["Récompenses utilisées", 10],
      ["Coût unitaire du cadeau (€)", 1.5],
      ["Marge par vente additionnelle (€)", 5],
    ],
    formula:
      "Additionnez les frais fixes et le coût de toutes les récompenses utilisées. Divisez le résultat par la marge d’une vente additionnelle et arrondissez au passage supérieur.",
    exemple:
      "Pour un snack, dix accompagnements à 1,50 € et 19 € de frais coûtent 34 €. À 5 € de marge par ticket supplémentaire, sept ventes couvrent ce coût. Les passages qui auraient eu lieu sans carte ne sont pas un gain.",
  },
  {
    slug: "budget-cadeaux",
    label: "Budget cadeaux",
    title: "Quel budget réserver pour vos récompenses ?",
    description:
      "Simulez les cadeaux à prévoir à partir de vos visites, du nombre de tampons et du coût unitaire pour le commerce.",
    fields: [
      ["Passages éligibles par mois", 800],
      ["Tampons nécessaires", 8],
      ["Part des récompenses utilisées (%)", 70],
      ["Coût par cadeau (€)", 1.2],
    ],
    formula:
      "Divisez le nombre de passages par le seuil puis appliquez le taux d’utilisation estimé. Le résultat suppose une activité régulière sur plusieurs mois. Une ouverture récente peut produire moins de remises au départ.",
    exemple:
      "À raison de 800 passages et huit tampons par carte, 100 cycles arrivent à terme en moyenne. Si 70 % sont utilisés, prévoyez 70 cadeaux à 1,20 €, soit 84 €.",
  },
  {
    slug: "taux-de-retour",
    label: "Taux de retour",
    title: "Mesurer le retour des nouveaux clients",
    description:
      "Calculez la part des clients venus au moins deux fois pendant une période identique après leur première visite.",
    fields: [
      ["Nouveaux clients de la cohorte", 120],
      ["Revenus au moins une fois", 42],
    ],
    formula:
      "Comptez chaque nouveau client une seule fois. Divisez le nombre de personnes revenues par le nombre d’entrants, puis multipliez par 100. Donnez à tous le même temps pour revenir.",
    exemple:
      "Sur 120 clients inscrits en mai, 42 ont effectué une deuxième visite dans les 30 jours. Le taux de retour est de 35 %. Même si une personne est revenue quatre fois, elle ne compte que pour une.",
  },
  {
    slug: "delai-recompense",
    label: "Durée d’une carte",
    title: "Quand un client obtiendra-t-il son cadeau ?",
    description:
      "Choisissez un seuil de fidélité réaliste selon la fréquence de visite et le nombre de tampons déjà gagnés.",
    fields: [
      ["Jours entre deux passages", 21],
      ["Objectif de tampons", 6],
      ["Tampons déjà obtenus", 1],
    ],
    formula:
      "Soustrayez les tampons acquis de l’objectif et multipliez le solde restant par le délai moyen entre deux achats. Le calcul part de la fin de la visite du jour.",
    exemple:
      "Chez le barbier, un client vient toutes les trois semaines et vient de recevoir son premier tampon. Pour arriver à six, il lui faudra environ quinze semaines. Un avantage plus léger au troisième passage peut mieux correspondre à cette cadence.",
  },
];
