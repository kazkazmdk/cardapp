// Exemples de programmes. Un tampon correspond à une visite éligible.
export const metiers = [
  {
    slug: "cafes",
    label: "Cafés",
    title: "Carte de fidélité digitale pour café et coffee shop",
    description:
      "Testez un expresso offert après huit passages. Organisez le scan au comptoir et gérez les commandes de groupe pendant le coup de feu.",
    intro:
      "À 8 h 30, une cliente commande deux cappuccinos et un expresso pour ses collègues. Combien de tampons lui donner ? Pour encourager les habitudes du matin, comptez les passages au café. Un plateau entier vaut alors un tampon, comme une tasse au comptoir.",
    symbol: "coffee",
    reward: "Un expresso offert",
    goal: 8,
    routine:
      "Placez le QR d’inscription près de la carte des boissons. Les habitués peuvent préparer leur code en attendant. Une fois la commande réglée, la personne en caisse le scanne et valide le passage pendant que le barista prépare les cafés.",
    conseil:
      "Pour un client qui vient deux fois par semaine, le premier expresso offert arrive au bout de quatre semaines. Essayez ce rythme avec les habitués de votre service le plus chargé et chronométrez quelques validations.",
    erreur:
      "Laisser la personne à la caisse et celle qui sert les boissons valider toutes les deux le même ticket. Confiez le scan à un seul poste.",
    question: "Le client peut-il choisir un latte à la place de l’expresso ?",
    reponse:
      "Vous pouvez accepter la différence de prix en caisse. Inscrivez la valeur de l’expresso sur votre menu et expliquez cette option avant de déduire les huit tampons.",
  },
  {
    slug: "barbiers",
    label: "Barbiers",
    title: "Carte de fidélité pour barbier et barbershop",
    description:
      "Un soin de barbe après cinq rendez-vous. Choisissez les prestations éligibles, prévoyez le temps au fauteuil et reliez votre agenda à la carte.",
    intro:
      "Une taille express et une coupe avec entretien de la barbe n’occupent pas le fauteuil aussi longtemps. Pour que le client comprenne la règle dès sa première visite, affichez les prestations qui donnent droit au tampon à côté de vos tarifs.",
    symbol: "scissors",
    reward: "Un soin de barbe offert",
    goal: 5,
    routine:
      "À la fin de la coupe, scannez la carte avant que le client ne range son téléphone. Au cinquième rendez-vous, proposez de réserver le prochain passage avec le soin. Inscrivez le temps supplémentaire dans l’agenda du salon.",
    conseil:
      "Ajoutez le lien de réservation dans les paramètres du commerce. Un habitué qui vient toutes les trois semaines peut ainsi retrouver rapidement le créneau de son barbier depuis la page de sa carte.",
    erreur:
      "Évaluer le cadeau au seul prix de l’huile. Si le soin prend dix minutes et que quatre clients le demandent le samedi, il faut dégager quarante minutes au planning.",
    question: "Faut-il retirer les tampons dès la prise de rendez-vous ?",
    reponse:
      "Attendez que le soin soit effectué. En cas de report, l’avantage reste disponible et le client retrouve son solde chez le prochain barbier qui le reçoit.",
  },
  {
    slug: "pizzerias",
    label: "Pizzerias",
    title: "Carte de fidélité pour pizzeria à emporter",
    description:
      "Récompensez les commandes retirées à la pizzeria. Définissez la pizza offerte, gérez les suppléments et évitez le double scan au retrait.",
    intro:
      "La famille qui vient chercher quatre pizzas le vendredi et l’étudiant qui en emporte une ont en commun un passage au comptoir. Si votre priorité est la fréquence des retraits, choisissez une règle par visite et indiquez-la sur la boîte.",
    symbol: "pizza",
    reward: "Une margherita offerte",
    goal: 9,
    routine:
      "Sur les commandes par téléphone, prenez la commande comme d’habitude. Au retrait, la personne qui remet les boîtes vérifie le règlement et ajoute le tampon. Gardez cette étape au même endroit pour les commandes déjà payées en ligne.",
    conseil:
      "Précisez le diamètre de la margherita offerte et le tarif des suppléments. Pour chiffrer le cadeau, additionnez pâte, tomate, mozzarella, cuisson et carton. Une pizza livrée exige aussi du temps de tournée.",
    erreur:
      "Afficher « dixième pizza offerte » alors que le compteur avance à chaque retrait. Un groupe peut acheter dix pizzas en une seule soirée.",
    question: "Comment prévoir la pizza gratuite avant de lancer la cuisson ?",
    reponse:
      "Demandez au client de signaler sa récompense lors de la commande. Vérifiez le solde dans sa fiche avant la préparation, puis confirmez la remise lorsqu’il présente sa carte au retrait.",
  },
  {
    slug: "boulangeries",
    label: "Boulangeries",
    title: "Carte de fidélité pour boulangerie de quartier",
    description:
      "Faites découvrir une viennoiserie aux habitués du pain. Adaptez le seuil au panier du matin et prévoyez une règle simple en cas de rupture.",
    intro:
      "Le pain attire des visites fréquentes avec des paniers parfois très modestes. Un croissant au beurre après dix passages permet de faire goûter une autre spécialité de la maison. Vérifiez d’abord la marge dégagée sur dix achats d’une baguette.",
    symbol: "coffee",
    reward: "Un croissant offert",
    goal: 10,
    routine:
      "Installez le QR d’adhésion sur la vitrine, à hauteur des yeux dans la file. Le vendeur qui encaisse demande le code client pendant que le pain est emballé. Une même visite peut inclure pain et viennoiseries.",
    conseil:
      "Relevez pendant une semaine le nombre de croissants encore disponibles après la dernière fournée. Convenez avec l’équipe d’une viennoiserie de remplacement que le client peut accepter ou refuser.",
    erreur:
      "Déduire les tampons avant de savoir si le produit est en rayon. À l’heure de la sortie des classes, la fournée du matin peut être épuisée.",
    question: "Les clients du soir peuvent-ils réserver leur croissant ?",
    reponse:
      "Oui, avec votre procédure habituelle de mise de côté. Inscrivez le retrait sur le cahier de commandes et débitez la récompense au moment de donner le sachet.",
  },
  {
    slug: "instituts-de-beaute",
    label: "Instituts de beauté",
    title: "Carte de fidélité pour institut de beauté",
    description:
      "Associez quatre soins en cabine à un masque offert. Prévoyez le temps de pose et les règles de cumul avec les cures et les coffrets cadeaux.",
    intro:
      "Un masque peut s’intégrer à un soin déjà réservé si le temps de pose est prévu. Ce détail change le coût de la récompense. Un protocole qui ajoute quinze minutes à chaque réservation peut décaler toute une après-midi.",
    symbol: "flower",
    reward: "Un masque visage offert",
    goal: 4,
    routine:
      "Présentez le programme lors du règlement à l’accueil. Quand la cliente atteint quatre soins éligibles, indiquez quels rendez-vous permettent d’ajouter le masque et notez son choix dans votre agenda.",
    conseil:
      "Gardez la fiche de fidélité limitée au suivi des passages. Les informations recueillies pour choisir les produits et vérifier leur tolérance relèvent du dossier de soin de l’institut.",
    erreur:
      "Créditer l’achat d’une cure, puis chacun des soins compris dans cette cure, sans avoir prévu ce cumul dans le calcul.",
    question: "Qui reçoit le tampon lorsqu’un soin est offert en cadeau ?",
    reponse:
      "Pour un programme fondé sur la fréquentation des cabines, attribuez le passage à la personne qui vient recevoir le soin. Précisez ce choix au moment de vendre le coffret.",
  },
  {
    slug: "restaurants",
    label: "Restaurants",
    title: "Carte de fidélité pour le restaurant du midi",
    description:
      "Proposez un dessert après six déjeuners. Organisez les additions séparées, le passage en caisse et le suivi des habitués de la formule du midi.",
    intro:
      "Quatre collègues prennent régulièrement la formule du midi et alternent la personne qui règle l’addition. Une carte individuelle permet de suivre le rythme de chaque convive si chaque menu éligible correspond à une personne présente.",
    symbol: "gift",
    reward: "Un dessert du jour offert",
    goal: 6,
    routine:
      "Avant de clôturer la table, annoncez le nombre de menus éligibles. Chaque convive qui souhaite participer présente sa carte une fois. Le serveur qui suit la table valide les passages, même lorsqu’une seule personne règle.",
    conseil:
      "Indiquez sur l’ardoise si le dessert peut compléter la formule plat seul. Si le client choisit déjà une formule avec dessert, proposez de garder la récompense pour un prochain déjeuner.",
    erreur:
      "Compter les paiements fractionnés comme autant de repas. Le nombre de convives ayant commandé une formule donne un critère plus fiable.",
    question: "Comment savoir si le programme attire les clients du midi ?",
    reponse:
      "Choisissez une semaine de départ et comptez les nouveaux inscrits au déjeuner. Quatre semaines plus tard, relevez combien sont revenus pour la formule. Comparez des périodes avec le même nombre de jours d’ouverture.",
  },
  {
    slug: "salons-de-coiffure",
    label: "Salons de coiffure",
    title: "Carte de fidélité pour salon de coiffure",
    description:
      "Offrez un soin au bac après quatre visites. Tenez compte des cycles de coupe et de couleur, des rendez-vous multiples et du changement de coiffeur.",
    intro:
      "Entre deux coupes longues, plusieurs mois peuvent s’écouler. Une personne qui fait entretenir sa couleur revient parfois bien plus tôt. Avec un seuil de quatre visites, calculez le délai jusqu’au cadeau pour chaque rythme avant de choisir votre formule.",
    symbol: "scissors",
    reward: "Un soin au bac offert",
    goal: 4,
    routine:
      "À l’arrivée, vérifiez si le soin est déjà disponible pour pouvoir le proposer au bac. En fin de rendez-vous, enregistrez la remise éventuelle puis ajoutez un tampon pour la prestation réglée.",
    conseil:
      "Simulez les calendriers de deux clients. Pour quatre passages espacés de six semaines, il s’écoule dix-huit semaines entre la première et la quatrième visite. Avec douze semaines d’intervalle, il en faut trente-six.",
    erreur:
      "Faire avancer la carte à chaque étape d’une même transformation. Balayage, coupe et brushing peuvent former une seule visite, même si plusieurs personnes interviennent.",
    question: "La carte suit-elle le client quand il change de coiffeur ?",
    reponse:
      "Dans le même programme du salon, sa carte conserve son historique. La personne chargée de la caisse retrouve le solde avec le code présenté par le client.",
  },
  {
    slug: "ongleries",
    label: "Ongleries",
    title: "Carte de fidélité pour onglerie et bar à ongles",
    description:
      "Un motif sur deux ongles après cinq poses ou remplissages. Précisez les retouches incluses et les décors que vous pouvez réaliser sur le créneau.",
    intro:
      "Le choix d’un décor prend parfois autant de temps que sa réalisation. Une petite sélection de motifs réservés aux membres permet d’annoncer un avantage concret et de conserver des rendez-vous de durée prévisible.",
    symbol: "flower",
    reward: "Un décor sur 2 ongles offert",
    goal: 5,
    routine:
      "Montrez trois exemples sur un nuancier au début de la séance. Si la carte est complète, la cliente choisit son motif avant la pose. Validez le décor une fois terminé et créditez le remplissage payé.",
    conseil:
      "Chronométrez chaque décor sur deux ongles, préparation des pinceaux comprise. Renouvelez le nuancier avec les couleurs de saison en gardant une durée comparable.",
    erreur:
      "Inclure sans limite la dépose seule, la réparation gratuite et la pose complète. Une visite de correction reviendrait à accélérer le prochain cadeau.",
    question:
      "Comment inclure une création plus complexe que le décor offert ?",
    reponse:
      "Présentez un devis complémentaire avant la pose. Indiquez exactement quels deux motifs sont compris dans la récompense et le tarif du reste de la prestation.",
  },
  {
    slug: "snacks",
    label: "Snacks",
    title: "Carte de fidélité pour snack et restauration rapide",
    description:
      "Ajoutez une alternative aux remises sur le menu complet. Testez une portion de frites après sept visites et un scan à la remise du plateau.",
    intro:
      "En restauration rapide, les équipiers changent de poste en plein service. Une règle liée au plateau remis au client aide à retrouver le bon moment pour scanner, surtout quand les commandes arrivent à la fois de la borne et du comptoir.",
    symbol: "pizza",
    reward: "Une portion de frites offerte",
    goal: 7,
    routine:
      "Affichez la règle près du retrait. À l’appel du numéro, vérifiez qu’au moins un plat éligible figure sur le ticket. Scannez le code client juste avant de donner le plateau ou le sac.",
    conseil:
      "Pesez trois petites portions préparées par différents équipiers. Le grammage moyen, le coût de l’huile et celui du cornet donnent une première estimation du coût réel de la récompense.",
    erreur:
      "Choisir un accompagnement déjà inclus dans tous les menus. Le cadeau sera difficile à utiliser pour une personne qui commande toujours la même formule.",
    question:
      "Comment éviter de ralentir le retrait lorsqu’un client s’inscrit ?",
    reponse:
      "Laissez le QR d’inscription visible dans la zone d’attente. Pour les personnes qui découvrent le programme au retrait, prévoyez un deuxième point de validation sur présentation du ticket marqué par l’équipe.",
  },
  {
    slug: "salons-de-the",
    label: "Salons de thé",
    title: "Carte de fidélité pour salon de thé",
    description:
      "Proposez une dégustation de thé en feuilles après cinq goûters. Préparez une sélection de découverte et organisez le service des théières partagées.",
    intro:
      "Certains habitués commandent toujours le même mélange. La récompense peut leur faire découvrir un grand cru ou une infusion de saison, avec une petite tasse préparée au moment du goûter.",
    symbol: "coffee",
    reward: "Un thé découverte offert",
    goal: 5,
    routine:
      "Sur la carte des thés, identifiez les goûters qui comptent pour le programme. Lors du service, présentez le mélange découverte du mois. La personne qui règle un goûter éligible reçoit un tampon sur sa carte.",
    conseil:
      "Préparez une fiche courte par référence avec la quantité de feuilles, le volume d’eau et la durée d’infusion. Vous pourrez chiffrer le nombre de dégustations possibles avec une boîte de 100 grammes.",
    erreur:
      "Présenter une dégustation comme une théière entière à partager. Indiquez la taille de la tasse sur le menu pour que le client sache ce qui sera servi.",
    question: "Peut-on proposer une alternative sans théine ?",
    reponse:
      "Prévoyez deux références, par exemple un thé noir et un rooibos nature. Gardez une quantité de feuilles et un coût par tasse compatibles avec le même seuil de fidélité.",
  },
  {
    slug: "patisseries",
    label: "Pâtisseries",
    title: "Carte de fidélité digitale pour pâtisserie",
    description:
      "Faites goûter une création de saison après cinq achats. Gérez les entremets sur commande, les acomptes et le retrait des pâtisseries individuelles.",
    intro:
      "Un gâteau d’anniversaire peut donner lieu à trois passages en boutique, de la demande de conseil au retrait. Pour suivre les achats réellement terminés, faites coïncider le crédit avec la remise de la commande.",
    symbol: "gift",
    reward: "Une tartelette offerte",
    goal: 5,
    routine:
      "Sur le bon de retrait, réservez une case à la validation de la carte. Au moment où l’équipe remet l’entremets, elle scanne le code client puis coche la case. Les achats directs en vitrine suivent le même principe de remise.",
    conseil:
      "Sélectionnez une tartelette déjà prévue au plan de production. Une série supplémentaire de six pièces peut mobiliser un moule, une plaque et du temps de finition. Intégrez ces contraintes au choix du parfum.",
    erreur:
      "Tamponner au versement de l’acompte et au paiement du solde. Une même commande consommerait deux fois le budget de fidélité.",
    question: "Comment honorer une récompense pendant les fêtes ?",
    reponse:
      "Annoncez la référence disponible pour la période et proposez la réservation avec la commande principale. Une personne qui préfère la tartelette habituelle peut garder son solde pour le retour de la gamme classique.",
  },
  {
    slug: "food-trucks",
    label: "Food trucks",
    title: "Carte de fidélité pour food truck itinérant",
    description:
      "Gardez la même carte sur tous les emplacements du camion. Organisez le scan des précommandes et le partage de votre tournée hebdomadaire.",
    intro:
      "Le lundi devant les bureaux et le jeudi sur le marché, les mêmes personnes peuvent croiser votre camion à plusieurs kilomètres de distance. Une carte commune à toute la tournée leur permet de faire avancer un seul compteur.",
    symbol: "pizza",
    reward: "Un dessert maison offert",
    goal: 6,
    routine:
      "Fixez un exemplaire du QR d’inscription côté file et un autre à hauteur du comptoir. À chaque arrêt, utilisez le même programme pour les précommandes retirées et les plats réglés à la fenêtre.",
    conseil:
      "Utilisez le lien de menu pour donner aussi vos horaires et emplacements. Vérifiez la connexion mobile avant le premier service dans une nouvelle zone. Sans réseau, gardez les tickets à rapprocher au retour de la connexion.",
    erreur:
      "Créer une carte différente pour chaque adresse de stationnement. Un client qui vous retrouve deux fois par semaine devrait pouvoir présenter le même code.",
    question: "Comment annoncer un changement de place aux habitués ?",
    reponse:
      "Actualisez d’abord votre page de tournée. Publiez ensuite une annonce temporaire sur la carte web en indiquant le jour, l’heure et un repère visible. Le message sera lu à l’ouverture de la carte.",
  },
  {
    slug: "glaciers",
    label: "Glaciers",
    title: "Carte de fidélité pour glacier artisanal",
    description:
      "Choisissez un seuil adapté à la saison touristique. Organisez une boule offerte après quatre visites et clarifiez la règle pour les commandes familiales.",
    intro:
      "En bord de mer, certains clients restent dix jours. Au centre-ville, d’autres reviennent chaque dimanche tout l’été. Un seuil de quatre visites mérite d’être testé si vous souhaitez que les deux publics puissent profiter d’une récompense.",
    symbol: "star",
    reward: "Une boule offerte",
    goal: 4,
    routine:
      "Présentez les parfums éligibles sur la vitrine. Pour une famille, créditez la carte présentée par l’adulte qui règle les glaces. Une commande de trois cornets fait avancer cette carte d’une visite.",
    conseil:
      "Avant de lancer la saison, comparez le coût d’une boule de sorbet et d’une boule de pistache avec le même portionneur. Définissez à l’avance si un supplément s’applique aux parfums les plus coûteux.",
    erreur:
      "Imprimer des supports annonçant une expiration en fin de saison si votre équipe n’a prévu aucun moyen de la gérer. Expliquez aux habitués ce qu’ils retrouveront à la réouverture.",
    question: "La boule offerte peut-elle compléter une coupe déjà commandée ?",
    reponse:
      "Oui, si votre carte le précise. Dites au client de présenter sa récompense avant le dressage afin de choisir le contenant adapté et d’éviter un second pot.",
  },
  {
    slug: "sandwicheries",
    label: "Sandwicheries",
    title: "Carte de fidélité pour sandwicherie du midi",
    description:
      "Fidélisez les clients de la pause déjeuner avec un cookie après huit passages. Gérez les commandes de bureau et le retrait sur un créneau court.",
    intro:
      "Dans une sandwicherie de bureaux, une même personne peut chercher plusieurs déjeuners pour son équipe. Si vous privilégiez les commandes individuelles, rattachez le tampon à chaque retrait personnel d’une formule.",
    symbol: "pizza",
    reward: "Un cookie offert",
    goal: 8,
    routine:
      "Ajoutez le QR d’adhésion sur les sacs en papier. À la prochaine commande, invitez le client à ouvrir sa carte pendant le choix du sandwich. À la caisse, confirmez le tampon dès que le règlement est accepté.",
    conseil:
      "Pour un rythme de deux déjeuners par semaine, huit passages représentent environ un mois. Comparez le nombre de clients qui atteignent ce seuil avant et après les congés d’été des entreprises voisines.",
    erreur:
      "Faire circuler les liens personnels des collègues entre plusieurs personnes. Le lien donne aussi accès aux données et à la suppression de la carte.",
    question: "Quel cadeau choisir si la formule inclut déjà un dessert ?",
    reponse:
      "Proposez un cookie emballé à emporter pour la pause de l’après-midi. Comptez le sachet individuel et le temps de préparation dans votre coût par cadeau.",
  },
  {
    slug: "creperies",
    label: "Crêperies",
    title: "Carte de fidélité pour crêperie et galetterie",
    description:
      "Servez une crêpe beurre-sucre après cinq repas. Préparez le passage de la récompense entre la salle, la caisse et le poste de cuisson.",
    intro:
      "Dans une crêperie, le moment idéal pour parler du cadeau arrive quand le serveur débarrasse les galettes. Si le client découvre son avantage au moment de payer l’addition, il a peut-être déjà décliné le dessert.",
    symbol: "gift",
    reward: "Une crêpe beurre-sucre offerte",
    goal: 5,
    routine:
      "Au moment de proposer la carte sucrée, vérifiez le solde de la carte de fidélité. Pour une récompense disponible, identifiez la crêpe sur le bon transmis à la cuisine. Confirmez la remise une fois la crêpe servie.",
    conseil:
      "Prévoyez un bouton ou une mention dédiée dans votre procédure de caisse pour retrouver les desserts servis en récompense. En fin de semaine, comparez cette quantité aux récompenses enregistrées sur les cartes.",
    erreur:
      "Oublier le temps d’occupation de la billig. La préparation d’une crêpe simple mobilise une plaque qui pourrait être déjà réservée aux galettes du service suivant.",
    question:
      "La cinquième galette peut-elle donner droit au dessert du même repas ?",
    reponse:
      "Si votre organisation permet de régler la galette avant le dessert, validez d’abord ce cinquième passage. Sinon, affichez clairement que la crêpe sera proposée au repas suivant.",
  },
  {
    slug: "torrefacteurs",
    label: "Torréfacteurs",
    title: "Carte de fidélité pour torréfacteur indépendant",
    description:
      "Faites découvrir un nouveau café après quatre achats en boutique. Choisissez le grammage de l’échantillon et la mouture selon le matériel du client.",
    intro:
      "Un client qui rachète toujours le même paquet de grains hésite parfois à essayer une origine plus fruitée. Un échantillon de 50 g lui donne de quoi préparer plusieurs tasses chez lui avec son équipement habituel.",
    symbol: "coffee",
    reward: "50 g de café offerts",
    goal: 4,
    routine:
      "Créditez un passage pour tout achat de café en grains ou moulu. À la remise du cadeau, demandez si le client utilise un moulin ou préfère votre mouture. Notez le nom du lot et un conseil de préparation sur le sachet.",
    conseil:
      "Avec un kilo de café torréfié, vous préparez au plus vingt sachets de 50 g avant les pertes de pesée. Ajoutez au coût du lot les sachets, les étiquettes et le temps passé au moulin.",
    erreur:
      "Préparer toute la dotation en café moulu plusieurs semaines avant sa distribution. La date de préparation compte pour l’expérience de dégustation.",
    question:
      "Comment vérifier si les échantillons donnent envie de changer de café ?",
    reponse:
      "Pendant un mois, demandez aux clients concernés s’ils ont préparé le lot offert. Tenez un décompte anonyme des essais et des achats de cette origine lors du retour en boutique.",
  },
  {
    slug: "chocolatiers",
    label: "Chocolatiers",
    title: "Carte de fidélité pour chocolatier artisanal",
    description:
      "Proposez une dégustation de deux chocolats après quatre passages. Préparez l’assortiment et sa présentation pour les périodes de forte affluence.",
    intro:
      "Une commande de ballotins peut être destinée à toute une famille. Le client qui choisit les cadeaux repart parfois sans avoir goûté les créations. Un duo de chocolats réservé aux habitués lui permet de découvrir le travail de la maison.",
    symbol: "gift",
    reward: "Deux chocolats offerts",
    goal: 4,
    routine:
      "Après règlement, enregistrez la visite de la personne qui achète le ballotin. Pour une carte complète, présentez un duo présélectionné avec sa fiche d’ingrédients et les informations sur les allergènes avant de le remettre.",
    conseil:
      "Associez deux pièces qui racontent quelque chose ensemble, comme deux ganaches de la même origine avec des teneurs en cacao différentes. Indiquez l’ordre de dégustation sur une petite carte glissée dans le sachet.",
    erreur:
      "Ouvrir des coffrets déjà conditionnés pour prélever les pièces offertes pendant la semaine de Pâques. Réservez une quantité spécifique dès la préparation en laboratoire.",
    question:
      "Que proposer aux clients qui achètent surtout à Noël et à Pâques ?",
    reponse:
      "À deux passages par an, quatre achats s’étendent sur deux saisons de fêtes. Si ce délai semble long à votre clientèle, testez un duo plus petit accessible après deux passages avant de fixer le barème.",
  },
  {
    slug: "primeurs",
    label: "Primeurs",
    title: "Carte de fidélité pour primeur et maraîcher",
    description:
      "Récompensez quatre paniers de marché avec un bouquet d’herbes. Organisez le scan près de la balance et anticipez les variations de récolte.",
    intro:
      "Le panier du samedi suit les récoltes. Au printemps, la ciboulette accompagne les premières pommes de terre. En été, le basilic trouve sa place à côté des tomates. Des herbes de saison permettent de renouveler le cadeau sans changer le nombre de visites.",
    symbol: "flower",
    reward: "Un bouquet d’herbes offert",
    goal: 4,
    routine:
      "Affichez l’herbe du jour à proximité de la balance. Quand toutes les pesées du panier sont terminées, le vendeur qui reçoit le paiement scanne le code une fois. Le bouquet offert peut ensuite rejoindre le panier.",
    conseil:
      "Préparez deux suggestions de recettes sur une ardoise et gardez les bouquets au frais jusqu’à la remise. Le nombre de bottes encore fraîches à la fermeture aide à ajuster la préparation du marché suivant.",
    erreur:
      "Promettre une variété précise toute l’année alors que sa récolte dépend de la météo. Préférez un libellé générique sur la carte et une ardoise actualisée le jour même.",
    question: "Un abonnement à un panier hebdomadaire peut-il participer ?",
    reponse:
      "Oui. Comptez un tampon lors de chaque retrait effectif du panier prépayé. Le règlement initial sert uniquement à enregistrer l’abonnement dans votre outil habituel.",
  },
  {
    slug: "fromageries",
    label: "Fromageries",
    title: "Carte de fidélité pour fromagerie à la coupe",
    description:
      "Proposez une portion découverte après cinq visites chez le fromager. Choisissez le poids offert, le fromage du mois et le moment de la découpe.",
    intro:
      "Les clients de la fromagerie reviennent souvent chercher leurs références habituelles. Pour leur faire connaître un producteur, choisissez une tomme qui se découpe facilement en portions de dégustation de 60 g.",
    symbol: "gift",
    reward: "60 g de tomme offerts",
    goal: 5,
    routine:
      "Regroupez les pesées d’un même panier avant de valider la carte. Pour la récompense, préparez la portion sur demande et glissez dans le paquet le nom du producteur, le type de lait et une idée d’accord.",
    conseil:
      "Une meule achetée 20 € le kilo représente 1,20 € de matière pour 60 g avant les pertes de découpe. Pesez la part réellement utilisable et ajoutez le papier d’emballage pour approcher le coût par dégustation.",
    erreur:
      "Fixer le cadeau aux dimensions d’une tranche. Une part coupée au cœur et une part proche de la croûte peuvent avoir un poids et une valeur très différents.",
    question: "Comment changer de producteur sans refaire la carte ?",
    reponse:
      "Conservez la désignation « tomme » et le grammage sur la carte. Faites connaître la référence retenue et sa provenance sur l’étiquette de la vitrine à chaque rotation.",
  },
  {
    slug: "epiceries-vrac",
    label: "Épiceries vrac",
    title: "Carte de fidélité pour épicerie en vrac",
    description:
      "Offrez un bocal réutilisable après six courses en vrac. Distinguez les achats, les consignes et les retours de contenants au moment du scan.",
    intro:
      "Un ticket d’épicerie en vrac peut regrouper des denrées, une consigne et le remboursement d’anciens pots. Pour que le compteur reste compréhensible, retenez les passages qui comprennent au moins un produit acheté en vrac.",
    symbol: "star",
    reward: "Un bocal réutilisable offert",
    goal: 6,
    routine:
      "Après les pesées et la déduction des tares, vérifiez la présence d’un achat éligible sur le ticket. Au sixième passage, proposez un bocal que le client pourra conserver pour ses prochains achats.",
    conseil:
      "Choisissez un format de bocal adapté au rayon le plus fréquenté. Une étiquette avec la tare du contenant vide évitera une pesée supplémentaire au prochain remplissage si votre procédure de caisse l’accepte.",
    erreur:
      "Prélever les bocaux cadeaux dans le stock des consignes sans enregistrer la sortie. Le suivi des contenants à restituer s’en trouverait faussé.",
    question: "Le retour de cinq bocaux donne-t-il droit à un tampon ?",
    reponse:
      "Dans ce modèle, seul un passage avec achat de vrac fait progresser la carte. Le retour des contenants conserve sa contrepartie habituelle, le remboursement de la consigne.",
  },
  {
    slug: "boucheries",
    label: "Boucheries",
    title: "Carte de fidélité pour boucherie artisanale",
    description:
      "Faites découvrir un mélange d’épices après cinq visites. Intégrez les retraits de colis et les commandes du week-end à votre programme de fidélité.",
    intro:
      "Le coût des pièces varie fortement entre un repas de semaine et un rôti de fête. Un sachet d’épices préparé par la maison offre une occasion de parler cuisson avec le client tout en maîtrisant la quantité offerte.",
    symbol: "gift",
    reward: "Un mélange d’épices offert",
    goal: 5,
    routine:
      "Le boucher conseille un assaisonnement adapté au morceau choisi. Au règlement, la personne en caisse consulte la carte, valide le passage et propose le sachet disponible avec ses indications de dosage.",
    conseil:
      "Constituez une petite gamme de sachets étiquetés. Un mélange doux pour la volaille et une préparation aux herbes pour les grillades permettent de varier la recommandation sans multiplier les formats.",
    erreur:
      "Demander à la personne en pleine découpe de manipuler également le téléphone du client. Organisez le scan côté caisse sur le matériel du commerce.",
    question:
      "Comment traiter le retrait d’un colis familial payé à l’avance ?",
    reponse:
      "Créditez le retrait avec le numéro de commande sous les yeux et marquez le bon comme traité. Si le client complète son colis au comptoir, l’ensemble constitue une seule visite.",
  },
  {
    slug: "traiteurs",
    label: "Traiteurs",
    title: "Carte de fidélité pour traiteur de quartier",
    description:
      "Distinguez le retrait régulier de plats cuisinés des commandes événementielles. Proposez un accompagnement après cinq passages au comptoir.",
    intro:
      "Dans une boutique de traiteur, le déjeuner individuel et le buffet pour trente personnes suivent des cycles d’achat très différents. Commencez par un programme consacré au rayon des plats à emporter, où le client peut revenir chaque semaine.",
    symbol: "pizza",
    reward: "Une garniture offerte",
    goal: 5,
    routine:
      "À la prise de commande, montrez les plats du jour qui comptent sur la carte. Au retrait, la personne qui ferme le sac vérifie le passage. Si le client choisit d’utiliser sa récompense, elle ajoute une barquette de garniture du jour.",
    conseil:
      "Utilisez une louche dédiée et une barquette de taille fixe. Le nombre de portions que vous tirez d’un bac de légumes aide à prévoir le coût du cadeau et le volume à préparer avant le service.",
    erreur:
      "Accorder le même avantage aux devis de réception et aux plats de la boutique sans distinguer les conditions de vente. Gardez une mention explicite sur le menu du comptoir.",
    question:
      "Une commande de cinq repas pour la semaine vaut-elle cinq visites ?",
    reponse:
      "Un retrait groupé vaut une visite dans cette formule. Si les repas sont retirés un par un sur cinq jours, les cinq passages peuvent être enregistrés séparément.",
  },
  {
    slug: "fleuristes",
    label: "Fleuristes",
    title: "Carte de fidélité digitale pour fleuriste",
    description:
      "Une petite composition après quatre achats chez le fleuriste. Préparez le volume de fleurs et adaptez la récompense à vos arrivages.",
    intro:
      "Entre les grandes occasions, de nombreux achats de fleurs tiennent à une petite attention. Un mini-bouquet de saison permet à une personne qui offre régulièrement des fleurs de repartir aussi avec une composition pour elle.",
    symbol: "flower",
    reward: "Un mini-bouquet offert",
    goal: 4,
    routine:
      "À la réservation, demandez si le client possède déjà sa carte. Si une récompense l’attend, profitez du temps de préparation du bouquet principal pour assembler le petit format. À l’enlèvement, confirmez sa remise.",
    conseil:
      "Essayez un format de trois tiges et une branche de feuillage. Le jour d’un nouvel arrivage, choisissez les variétés qui tiennent dans votre budget et prenez en compte le temps d’assemblage.",
    erreur:
      "Associer la carte au destinataire d’une livraison alors que l’acheteur est la personne qui revient en boutique. Rattachez l’avantage à la personne qui a passé commande.",
    question: "Comment préparer les récompenses autour de la fête des Mères ?",
    reponse:
      "Annoncez la composition prévue quelques jours avant et invitez les titulaires à la réserver. Comptez les demandes avec les autres commandes de la fête pour ajuster vos achats de fleurs.",
  },
  {
    slug: "pret-a-porter",
    label: "Boutiques de mode",
    title: "Carte de fidélité pour boutique de prêt-à-porter",
    description:
      "Associez trois visites à une retouche simple. Cadrez les échanges, les retours de vêtements et la prise de mesures avec l’atelier partenaire.",
    intro:
      "Un pantalon à la bonne longueur peut lever une hésitation en cabine. Si votre boutique travaille avec un atelier, proposer un ourlet simple après trois visites est une façon de valoriser le service de proximité.",
    symbol: "scissors",
    reward: "Un ourlet simple offert",
    goal: 3,
    routine:
      "Convenez avec l’atelier des modèles de pantalons éligibles. Lorsqu’une cliente utilise son avantage, notez la mesure et le délai sur le bon de retouche. Confirmez la remise lorsque la pièce ajustée est récupérée.",
    conseil:
      "Si votre boutique accepte les retours, définissez avant le lancement le moment où l’achat est considéré comme définitif. Pour les ventes concernées, vous pouvez créditer le passage sur ticket à l’issue du délai de retour.",
    erreur:
      "Inclure sans distinction les ourlets invisibles, les doublures et les finitions d’origine d’un jean. Ces ouvrages peuvent demander des temps de couture très différents.",
    question: "Un échange de taille fait-il gagner un deuxième tampon ?",
    reponse:
      "Le changement de taille concerne le même achat. Rattachez-le au ticket initial et prévoyez un nouveau passage uniquement lorsque le client effectue un achat supplémentaire éligible.",
  },
  {
    slug: "ateliers-velo",
    label: "Ateliers vélo",
    title: "Carte de fidélité pour atelier de réparation vélo",
    description:
      "Proposez un nettoyage de chaîne après trois interventions. Coordonnez diagnostic, dépôt et restitution du vélo avec la fiche d’atelier.",
    intro:
      "Une crevaison se règle parfois sur place. Une révision complète peut exiger un devis et plusieurs jours d’attente. Utilisez la restitution du vélo comme repère commun pour l’ensemble des interventions terminées.",
    symbol: "star",
    reward: "Un nettoyage de chaîne offert",
    goal: 3,
    routine:
      "Vérifiez le solde de la carte lors du dépôt pour prévoir le temps de nettoyage. Ajoutez le nettoyage à l’ordre de réparation avec son prix offert. À la restitution, confirmez l’avantage et créditez l’intervention payée.",
    conseil:
      "Prenez trois cas réels de chaînes plus ou moins encrassées et notez le temps passé. Choisissez un périmètre précis pour le nettoyage, avec les consommables et la lubrification qui suivent l’opération.",
    erreur:
      "Mettre au programme un service déjà inclus dans toutes les révisions. Vérifiez la liste des opérations de vos forfaits pour que la récompense apporte quelque chose au cycliste.",
    question: "Peut-on réunir les vélos d’une famille sur une carte ?",
    reponse:
      "La personne qui règle les réparations peut présenter sa carte pour les vélos qu’elle fait entretenir. Conservez les caractéristiques de chaque vélo dans votre dossier d’atelier afin que la carte reste dédiée aux passages du client.",
  },
  {
    slug: "pressings",
    label: "Pressings",
    title: "Carte de fidélité pour pressing de quartier",
    description:
      "Offrez le repassage d’une chemise après six retraits. Distinguez les dépôts, les pièces confiées et les retraits partiels d’un même lot.",
    intro:
      "Un costume peut être prêt le mercredi alors qu’une robe déposée le même jour exige encore une finition. Rattacher la fidélité au bon de dépôt permet de suivre le lot même si sa restitution se fait en deux fois.",
    symbol: "star",
    reward: "Un repassage offert",
    goal: 6,
    routine:
      "Au dernier retrait du lot, rapprochez le bon du paiement et ajoutez le tampon. Si le client souhaite utiliser son avantage au dépôt suivant, indiquez « repassage d’une chemise » sur le nouveau bon avant le départ vers l’atelier.",
    conseil:
      "Choisissez une pièce standard pour la récompense. Affichez les conditions du repassage seul avec les tarifs du nettoyage complet afin que chacun comprenne la différence au moment de déposer ses vêtements.",
    erreur:
      "Assimiler chaque cintre à une visite. Un seul dépôt de linge professionnel peut occuper plusieurs rangées du convoyeur.",
    question: "Que se passe-t-il si un proche récupère les vêtements ?",
    reponse:
      "Appliquez votre contrôle habituel du bon de retrait. Si le titulaire souhaite garder sa carte privée, notez la validation en attente sur le bon et régularisez-la avec lui lors de sa prochaine venue.",
  },
  {
    slug: "cordonneries",
    label: "Cordonneries",
    title: "Carte de fidélité pour cordonnerie et entretien du cuir",
    description:
      "Après trois réparations, offrez un cirage adapté au cuir. Calculez le temps de finition et expliquez les conditions pour les paires déposées ensemble.",
    intro:
      "Une clientèle de cordonnerie peut revenir à chaque changement de saison. Un seuil court permet d’envisager la récompense au fil de quelques réparations, même lorsque les visites sont très espacées.",
    symbol: "gift",
    reward: "Un cirage offert",
    goal: 3,
    routine:
      "Au dépôt, identifiez les paires pour lesquelles le cirage proposé convient. Si la carte le permet, ajoutez la finition sur le ticket d’atelier. Au retrait, montrez le résultat avant de valider le cadeau.",
    conseil:
      "Mesurez le temps de brossage et de lustrage sur une paire basse. Définissez séparément le traitement des bottes et des articles de maroquinerie, qui mobilisent d’autres quantités de produit.",
    erreur:
      "Annoncer un même cirage pour toutes les matières. Le daim et le cuir lisse demandent des produits et des gestes différents.",
    question: "Faut-il compter chaque paire déposée en même temps ?",
    reponse:
      "Pour une carte à la visite, plusieurs paires confiées lors du même dépôt donnent un tampon au retrait du lot. Si vous privilégiez la valeur des travaux, étudiez plutôt une carte à points dès le départ.",
  },
  {
    slug: "salons-de-toilettage",
    label: "Salons de toilettage",
    title: "Carte de fidélité pour salon de toilettage",
    description:
      "Après quatre toilettages, proposez un accessoire adapté à l’animal. Organisez une seule carte pour les propriétaires de plusieurs chiens.",
    intro:
      "Deux chiens du même foyer peuvent avoir des rythmes de toilettage très différents. Une carte au nom du propriétaire lui évite de retrouver un code par animal au moment où il reprend la laisse.",
    symbol: "scissors",
    reward: "Un bandana offert",
    goal: 4,
    routine:
      "Vérifiez la carte à l’arrivée avec le propriétaire. Lors d’une visite éligible, proposez le choix du tissu et de la taille disponibles. Remettez le bandana au propriétaire avant de valider la récompense.",
    conseil:
      "Conservez deux ou trois tailles et notez celles qui partent le plus vite. Un petit échantillon de chaque tissu au comptoir réduit le temps de choix lors des rendez-vous rapprochés.",
    erreur:
      "Synchroniser la fidélité avec le nombre d’animaux présents sans le préciser. Une famille qui dépose deux chiens ensemble doit savoir si la visite compte une ou deux fois.",
    question: "Le passage pour une coupe de griffes seule est-il éligible ?",
    reponse:
      "Ce modèle réserve le tampon aux rendez-vous de toilettage complet. Placez la mention sur le tarif concerné. Vous pouvez consacrer une carte distincte aux prestations courtes si elles représentent une activité régulière.",
  },
  {
    slug: "animaleries",
    label: "Animaleries",
    title: "Carte de fidélité pour animalerie indépendante",
    description:
      "Récompensez les achats réguliers d’alimentation avec un accessoire au choix. Tenez compte de la taille des sacs et de la fréquence de réassort.",
    intro:
      "Un sac de 12 kg peut couvrir de nombreuses semaines alors qu’un petit sachet de litière se renouvelle vite. Avant de choisir le seuil de visites, demandez à quelques habitués quand ils prévoient leur prochain réassort.",
    symbol: "gift",
    reward: "Un accessoire offert",
    goal: 5,
    routine:
      "Signalez les familles de produits éligibles dans les rayons concernés. Au cinquième passage, invitez le client à choisir dans une sélection d’accessoires adaptés à l’espèce et à la taille de son animal.",
    conseil:
      "Composez un petit présentoir avec plusieurs références de coût d’achat proche. Si les clients reviennent surtout pour l’alimentation de chats, ajustez la répartition des cadeaux en fonction des choix observés.",
    erreur:
      "Inclure des achats déjà récompensés par une carte de fabricant sans vérifier les conditions de cumul. Expliquez au client le programme qui s’applique à son sac.",
    question:
      "Un gros conditionnement devrait-il donner davantage de tampons ?",
    reponse:
      "Ici, la fréquence d’achat détermine le solde. Pour tenir compte de la taille des commandes, choisissez un barème de points selon le montant et affichez sa règle de calcul près des sacs.",
  },
  {
    slug: "lavages-auto",
    label: "Centres de lavage auto",
    title: "Carte de fidélité pour centre de lavage auto",
    description:
      "Ajoutez une aspiration de l’habitacle après cinq lavages. Identifiez les postes avec personnel et gérez les passages de plusieurs véhicules.",
    intro:
      "À la sortie du tunnel, une place d’aspiration occupée peut bloquer la file. Le cadeau fonctionne mieux si le conducteur sait où se rendre, combien de temps il dispose et qui valide son avantage.",
    symbol: "star",
    reward: "Une aspiration offerte",
    goal: 5,
    routine:
      "Le personnel en caisse valide le passage une fois la formule de lavage réglée. Pour une carte complète, vérifiez la disponibilité du poste d’aspiration et remettez le jeton au conducteur avant de débiter la récompense.",
    conseil:
      "Définissez la durée de l’aspiration à partir du fonctionnement réel du poste. Si quatre clients utilisent chacun cinq minutes, réservez vingt minutes de capacité dans votre estimation du samedi matin.",
    erreur:
      "Afficher un programme à scanner sur une piste autonome en supposant qu’un QR d’inscription valide le paiement. L’ajout de tampons demande une validation côté commerce.",
    question: "La carte peut-elle suivre un conducteur qui a deux véhicules ?",
    reponse:
      "Oui, la carte appartient à la personne inscrite. Elle peut présenter son code pour chaque lavage éligible sans renseigner les plaques d’immatriculation.",
  },
  {
    slug: "garages",
    label: "Garages",
    title: "Carte de fidélité pour garage automobile indépendant",
    description:
      "Offrez un nettoyage des vitres après trois passages en atelier. Définissez la place des révisions, devis et retours sous garantie dans le programme.",
    intro:
      "Pour un automobiliste qui vient une fois par an, dix tampons seraient difficiles à réunir. Trois passages constituent déjà un engagement sur plusieurs saisons. Choisissez un avantage que le garage peut préparer au moment de la restitution.",
    symbol: "star",
    reward: "Un nettoyage de vitres offert",
    goal: 3,
    routine:
      "Vérifiez la carte à l’accueil lorsque le client dépose ses clés. Si une récompense est disponible, ajoutez le nettoyage des vitres à la fiche de préparation. À la restitution, confirmez sa réalisation et enregistrez la visite payée.",
    conseil:
      "Listez les interventions qui comptent sur la carte, notamment l’entretien périodique et le changement de pneus. Pour mesurer la fidélité, regardez le retour à l’échéance habituelle du véhicule sur une période suffisamment longue.",
    erreur:
      "Faire avancer la carte lors du devis, de la commande de la pièce et de sa pose. Un seul dossier d’intervention peut nécessiter plusieurs déplacements.",
    question: "Comment traiter le retour pour une reprise sous garantie ?",
    reponse:
      "Rattachez la reprise au dossier de l’intervention initiale. Gardez les conditions de garantie indépendantes de la fidélité. Une nouvelle prestation facturée séparément peut en revanche ouvrir droit à un passage.",
  },
  {
    slug: "studios-de-yoga",
    label: "Studios de yoga",
    title: "Carte de fidélité pour studio de yoga",
    description:
      "Récompensez six présences à un cours avec une invitation découverte. Prévoyez la réservation de l’invité et le suivi des carnets prépayés.",
    intro:
      "Un carnet de dix cours indique combien de séances restent à utiliser. Une carte de fidélité peut suivre un autre objectif, celui de permettre à une personne régulière d’inviter un proche à découvrir le studio.",
    symbol: "flower",
    reward: "Une invitation offerte",
    goal: 6,
    routine:
      "Au contrôle des présences, rapprochez la réservation du code présenté. Ajoutez un tampon pour chaque séance suivie. Après six présences, la personne choisit avec l’accueil une date où une place découverte est ouverte.",
    conseil:
      "Réservez quelques places d’invités sur les cours qui gardent habituellement des tapis libres. Utilisez votre système de réservation pour bloquer la place et communiquez les consignes pratiques à la personne invitée.",
    erreur:
      "Créditer les réservations dès l’ouverture du planning. Les désistements et changements de date feraient diverger le nombre de tampons et la fréquentation réelle du studio.",
    question: "Une invitation consomme-t-elle un crédit du carnet ?",
    reponse:
      "Conservez le carnet et les récompenses séparés dans vos procédures. Quand l’invité vient au cours, débitez les six tampons de fidélité du titulaire et enregistrez la place offerte dans l’agenda.",
  },
  {
    slug: "salles-escalade",
    label: "Salles d’escalade",
    title: "Carte de fidélité pour salle d’escalade de bloc",
    description:
      "Testez une location de chaussons après cinq entrées. Adaptez le programme aux grimpeurs occasionnels et coordonnez la remise du matériel.",
    intro:
      "Les personnes qui découvrent le bloc louent souvent leurs chaussons à l’accueil. Pour elles, une location offerte a une valeur immédiate. Les grimpeurs déjà équipés peuvent préférer un autre avantage, à étudier avant de choisir la formule.",
    symbol: "star",
    reward: "Une location offerte",
    goal: 5,
    routine:
      "À la vente de l’entrée, demandez au grimpeur s’il souhaite louer une paire. Si une récompense est disponible, vérifiez la pointure en stock avant de la débiter. Enregistrez ensuite la nouvelle entrée sur sa carte.",
    conseil:
      "Sur une semaine, comptez combien d’entrées à l’unité incluent une location. Ce rapport donne une indication utile sur le nombre de visiteurs auxquels le programme pourrait convenir.",
    erreur:
      "Oublier les frais d’entretien, de désinfection et de remplacement des paires. Ces coûts existent aussi lorsque la location est prise en charge par la salle.",
    question:
      "Une sortie puis une nouvelle entrée dans la journée comptent-elles deux fois ?",
    reponse:
      "Lorsque le billet autorise plusieurs accès dans la journée, associez un tampon au billet du jour. Le second contrôle d’accès permet simplement de retrouver la séance en cours.",
  },
  {
    slug: "salles-de-sport",
    label: "Salles de sport",
    title: "Carte de fidélité pour salle de sport et cours collectifs",
    description:
      "Proposez un atelier technique après huit séances. Séparez abonnement et assiduité, puis prévoyez les places disponibles avec votre équipe.",
    intro:
      "Une personne abonnée peut régler son mois sans toujours profiter des cours. Une récompense liée aux présences donne un repère concret aux adhérents qui souhaitent retrouver une pratique régulière.",
    symbol: "star",
    reward: "Un atelier collectif offert",
    goal: 8,
    routine:
      "Au début d’un cours éligible, la personne chargée de l’accueil valide les cartes des participants présents. Quand un adhérent atteint huit séances, proposez une place sur un atelier encadré par l’équipe.",
    conseil:
      "Calculez le coût d’une place avec le nombre de participants réellement attendus. Pour une heure d’encadrement à 48 € et six personnes présentes, le coût d’encadrement s’établit à 8 € par participant, hors frais de salle.",
    erreur:
      "Compter les scans du portique comme des visites distinctes à chaque entrée et sortie du vestiaire. Le contrôle de présence au cours fournit une base plus cohérente.",
    question: "Comment gérer les demandes si l’atelier est complet ?",
    reponse:
      "Tenez la liste d’attente dans l’agenda habituel de la salle et proposez les dates suivantes. Les adhérents conservent leurs tampons jusqu’à leur participation effective.",
  },
  {
    slug: "spas",
    label: "Spas",
    title: "Carte de fidélité pour spa et espace bien-être",
    description:
      "Un accès prolongé après trois visites au spa. Calculez la capacité des vestiaires et prévoyez des créneaux adaptés aux récompenses.",
    intro:
      "Une demi-heure de détente supplémentaire ne mobilise pas forcément une cabine de soin. Elle occupe toutefois un casier, un peignoir et une place dans l’espace commun. Ces limites permettent de définir les créneaux sur lesquels la proposer.",
    symbol: "flower",
    reward: "30 minutes d’accès offertes",
    goal: 3,
    routine:
      "À la troisième visite, expliquez comment réserver la prolongation pour le prochain accès. Lors de la réservation, bloquez le créneau complet dans le planning. Confirmez le cadeau à l’accueil une fois la prolongation accordée.",
    conseil:
      "Repérez les horaires où les vestiaires disposent encore de places. Indiquez ces plages sur la page de réservation liée à la carte, notamment si les fins de semaine affichent régulièrement complet.",
    erreur:
      "Laisser entendre que la prolongation inclut trente minutes de massage. Formulez clairement sur le tarif que l’avantage concerne l’accès à l’espace commun.",
    question:
      "Faut-il deux récompenses pour prolonger une réservation en duo ?",
    reponse:
      "Si le cadeau est prévu pour une personne, chaque membre présente sa carte complète. Annoncez le tarif d’accès supplémentaire pour l’accompagnant qui souhaite rester plus longtemps sans avantage disponible.",
  },
  {
    slug: "ateliers-de-retouche",
    label: "Ateliers de retouche",
    title: "Carte de fidélité pour couturier et atelier de retouche",
    description:
      "Proposez la pose d’un bouton après quatre retraits. Distinguez essayage et ouvrage livré, puis définissez le temps de couture compris dans le cadeau.",
    intro:
      "Un ajustement de veste peut demander deux essayages avant que la pièce soit prête. Pour reconnaître les commandes confiées à l’atelier, rattachez chaque tampon à un retrait d’ouvrages terminés.",
    symbol: "scissors",
    reward: "La pose d’un bouton offerte",
    goal: 4,
    routine:
      "Conservez le suivi des essayages sur la fiche de couture. Au retrait, validez la carte après vérification de la retouche avec le client. À la commande suivante, il peut apporter une pièce et son bouton de rechange.",
    conseil:
      "Précisez la prestation couverte, par exemple la pose d’un bouton plat sur une chemise avec fil courant. Avant de recevoir le vêtement, convenez du coût éventuel d’un bouton spécial à commander.",
    erreur:
      "Proposer toute petite réparation au choix sans limite de temps. La réfection d’une boutonnière et la pose d’un bouton isolé demandent des opérations différentes.",
    question: "Que faire si la pièce livrée a besoin d’un dernier ajustement ?",
    reponse:
      "Gardez la commande ouverte dans l’atelier jusqu’au retrait définitif. Un passage crédité à la clôture du bon tient compte de l’ensemble du travail, quel que soit le nombre d’essayages.",
  },
];
