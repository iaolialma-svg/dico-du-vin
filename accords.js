/* Onglet « Accords mets-vins », demandé le 23 déc. 2026 : règles et saveurs, idées d’accords dans les deux sens,
   associations avec les vins de la cave. L’utilisateur n’a pas de fiche : tout vient des sources de ACC_SRC, lues le 23 déc. 2026.
   Ne rien ajouter de mémoire : chaque accord porte la clé de sa source. Ce qui n’a pas été trouvé est dans ACC_NV.

   ACC_STYLES : famille de vin [clé, nom, couleur (rouge, blanc, rose, effervescent), repères].
   ACC_PLATS  : {id, nom, g (groupe), mots (recherche), v:[[style, vins cités par la source, source, précision]], note}.
   ACC_APP    : pour ranger un vin de la cave [style, couleur, mots de l’appellation, de la cuvée ou du cépage] ; la première ligne qui correspond gagne. */
const ACC_STYLES=[
["bv","Blanc sec et vif","blanc","Chablis, Sancerre, muscadet, riesling, sylvaner"],
["br","Blanc sec ample","blanc","Meursault, Condrieu, Graves blanc, pinot gris"],
["ba","Blanc très aromatique","blanc","Gewurztraminer, muscat d’Alsace"],
["vj","Blanc du Jura de type oxydatif","blanc","Vin jaune, savagnin « tradition »"],
["bd","Blanc doux","blanc","Sauternes, vendanges tardives, vin de paille"],
["ef","Effervescent brut","effervescent","Champagne brut, crémants"],
["ed","Effervescent doux","effervescent","Champagne demi-sec"],
["ro","Rosé sec","rose","Provence, Côtes du Rhône Villages"],
["rl","Rouge léger et fruité","rouge","Beaujolais, poulsard, pinot noir léger"],
["rm","Rouge rond","rouge","Bourgogne, Saint-Émilion, Côtes du Rhône, crus du Beaujolais"],
["rp","Rouge puissant et tannique","rouge","Médoc, Madiran, Cahors, Châteauneuf-du-Pape"],
["vd","Rouge doux fortifié","rouge","Banyuls"]
];
const ACC_GROUPES=[["mer","Poissons et fruits de mer"],["viande","Viandes et volailles"],["autre","Entrées, légumes et cuisines épicées"],["fromage","Fromages"],["dessert","Desserts"]];
const ACC_PLATS=[
{id:"huitres",nom:"Huîtres",g:"mer",mots:"coquillage",v:[["bv","Chablis","chablis"],["bv","Riesling bien sec","alsPoi"],["bv","Gros plant du Pays nantais sur lie","inaoGros"]],regle:"fer"},
{id:"fruitsmer",nom:"Fruits de mer, moules, coquillages",g:"mer",mots:"plateau crevette bulot palourde moule",v:[["bv","Muscadet","inaoMusc"],["bv","Sylvaner","alsPoi"],["bv","Petit Chablis","chablis","Avec les moules"],["bv","Blancs de Provence","provence"]],regle:"fer"},
{id:"homard",nom:"Homard, langouste, langoustines",g:"mer",mots:"crustacé crabe écrevisse",v:[["br","Chablis Grand Cru","chablis"],["bv","Riesling","alsPoi"],["br","Châteauneuf-du-Pape blanc","hCdp"],["bv","Muscadet Sèvre-et-Maine sur lie","hMusc","Langoustines grillées"]],regle:"intensite"},
{id:"stjacques",nom:"Noix de Saint-Jacques",g:"mer",mots:"coquille pétoncle",v:[["bv","Muscadet Sèvre-et-Maine sur lie","hCuis"],["br","Pouilly-Fuissé","hCuis"],["bv","Chablis Premier Cru","chablis"],["br","Beaujolais Villages blanc","beaujolais","Rôties, beurre aux agrumes"]],regle:"fer"},
{id:"poissongrille",nom:"Poisson grillé",g:"mer",mots:"bar loup daurade sardine",v:[["bv","Chablis","chablis"],["bv","Blancs de Provence","provence"],["rl","Bordeaux rouge souple et fruité","bxPrinc","Un rouge possible : voir la règle du fer"]],regle:"poisson"},
{id:"poissonsauce",nom:"Poisson au beurre ou à la crème",g:"mer",mots:"sole turbot beurre blanc lotte cabillaud",v:[["br","Chablis Grand Cru","chablis"],["bv","Muscadet Sèvre-et-Maine sur lie","hMusc","Au beurre blanc"],["vj","Vin jaune","jura"],["bv","Riesling ou pinot blanc","alsPoi"]],regle:"poisson"},
{id:"saumon",nom:"Saumon ou thon grillé",g:"mer",mots:"",v:[["br","Châteauneuf-du-Pape blanc","hCdp","Saumon"],["rl","Pinot noir du Jura","jura","Saumon ou thon"]],regle:"poisson"},
{id:"poissoncru",nom:"Poisson cru, sushis, ceviche",g:"mer",mots:"tartare sashimi",v:[["bv","Riesling","alsPoi","Sushis"],["bv","Jurançon sec, Gaillac ou Bergerac secs","sudouest","Ceviche, tartares"],["br","Chablis Grand Cru","chablis"],["bd","Bordeaux liquoreux","bxPrinc","Sushis : accord audacieux"]],regle:"poisson"},
{id:"riviere",nom:"Poisson de rivière, quenelles",g:"mer",mots:"brochet truite sandre",v:[["br","Condrieu","hCond"],["br","Meursault","hMeur","Quenelles de brochet"]],regle:"poisson"},
{id:"bouillabaisse",nom:"Bouillabaisse, aïoli",g:"mer",mots:"soupe de poisson anchoïade",v:[["ro","Côtes de Provence rosé","provence"]],regle:"intensite",c:1},

{id:"volaille",nom:"Volaille rôtie",g:"viande",mots:"poulet dinde chapon pintade",v:[["bv","Chablis","chablis"],["bv","Riesling","alsVia"],["rl","Pinot noir du Jura","jura"],["br","Pinot gris","alsVia","Volaille farcie"]],regle:"viande"},
{id:"volaillecreme",nom:"Volaille à la crème",g:"viande",mots:"poulet champignon",v:[["vj","Vin jaune","jura"],["br","Chablis Grand Cru","chablis"],["br","Côtes du Rhône Villages blanc","rhone"]],regle:"viande",c:1},
{id:"veau",nom:"Blanquette, veau en sauce blanche",g:"viande",mots:"escalope normande lapin",v:[["bv","Riesling","alsVia"],["bv","Chablis Premier Cru","chablis"],["br","Châteauneuf-du-Pape blanc","hCdp","Côte de veau aux girolles"]],regle:"viande"},
{id:"boeufgrille",nom:"Bœuf grillé, côte de bœuf",g:"viande",mots:"steak entrecôte grillade barbecue viande rouge",v:[["rm","Trousseau du Jura","jura"],["rm","Côtes du Rhône","hCdr"],["rp","Châteauneuf-du-Pape","hCdp","Steak au poivre"],["rl","Pinot noir d’Alsace rouge","alsVia"]],regle:"gras"},
{id:"daube",nom:"Bœuf en daube, viande en sauce",g:"viande",mots:"bourguignon mijoté civet ragoût",v:[["rm","Gevrey-Chambertin","hGev"],["rp","Châteauneuf-du-Pape","hCdp"],["rp","Madiran ou Cahors","sudouest","Après 3 à 5 ans de cave"],["rm","Côtes du Rhône Villages","rhone"]],regle:"intensite"},
{id:"coq",nom:"Coq au vin",g:"viande",mots:"",v:[["rm","Gevrey-Chambertin","hGev"],["rp","Madiran ou Cahors","sudouest","Après 3 à 5 ans de cave"]],regle:"intensite"},
{id:"gigot",nom:"Gigot ou agneau rôti",g:"viande",mots:"mouton carré",v:[["rm","Montagne Saint-Émilion, Lalande-de-Pomerol","bxAgn","Rôti au four"],["rp","Haut-Médoc","bxAgn","Rôti au four"],["rp","Pauillac déjà évolué","bxAgn","Gigot de sept heures"],["rm","Saint-Émilion déjà évolué","bxAgn","Gigot de sept heures"],["rp","Madiran ou Cahors","sudouest","Carré rôti"]],regle:"gras",c:1},
{id:"cotelettes",nom:"Côtelettes et brochettes grillées",g:"viande",mots:"agneau barbecue grillades",v:[["rm","Côtes du Rhône","hCdr"],["ro","Pinot noir d’Alsace rosé","alsVia"],["ro","Côtes du Rhône Villages rosé","rhone","Grillades"]],regle:"gras"},
{id:"gibier",nom:"Gibier",g:"viande",mots:"chevreuil sanglier lièvre biche cerf",v:[["rp","Châteauneuf-du-Pape","hCdp","Civet de lièvre, chevreuil"],["rp","Madiran","hMad"],["rm","Morgon","beaujolais","Chevreuil aux girolles"],["rm","Trousseau du Jura","jura","Gibier en sauce"]],regle:"intensite"},
{id:"canard",nom:"Magret ou confit de canard",g:"viande",mots:"oie",v:[["rp","Madiran","hMad"],["rp","Cahors","sudouest","Confit"],["rm","Moulin-à-Vent","beaujolais","Confit, foie gras et figue"]],regle:"gras"},
{id:"cassoulet",nom:"Cassoulet",g:"viande",mots:"haricots toulouse",v:[["rp","Madiran","hMad"],["rp","Cahors","sudouest"]],regle:"gras",c:1},
{id:"charcuterie",nom:"Charcuterie",g:"viande",mots:"saucisson jambon pâté terrine",v:[["bv","Sylvaner","alsVia"],["rl","Poulsard du Jura","jura"],["ro","Côtes du Rhône Villages rosé","rhone"],["rp","Madiran ou Cahors jeunes","sudouest","Terrine de campagne, pâté en croûte"]],regle:"sel"},
{id:"andouillette",nom:"Andouillette, escargots",g:"viande",mots:"",v:[["bv","Chablis Premier Cru","chablis"],["vj","Vin jaune","jura","Cassolette d’escargots"]],regle:"acidite"},

{id:"foiegras",nom:"Foie gras",g:"autre",mots:"noël fêtes",v:[["bd","Bordeaux liquoreux","bxPrinc"],["br","Pinot gris","alsVia"],["bd","Vendanges tardives d’Alsace","alsVia","Avec figues, mangue ou poire"],["bd","Vin de paille","jura"],["vd","Banyuls","hBan"]],regle:"sucre",c:1},
{id:"epice",nom:"Cuisine épicée : curry, thaï, indien",g:"autre",mots:"piment asiatique mexicain chinois coco",v:[["ba","Gewurztraminer","alsVia"],["bd","Bordeaux moelleux","bxPrinc","Poulet au curry"],["ro","Provence rosé","provence"]],regle:"piment"},
{id:"sucresale",nom:"Sucré-salé, tajine",g:"autre",mots:"aigre-doux marocain pruneaux",v:[["br","Pinot gris","alsVia"],["bd","Pacherenc, Jurançon, Monbazillac","sudouest","Tajine, aigre-doux"],["ro","Provence rosé","provence","Tajine"],["ed","Champagne demi-sec","champDoux"]],regle:"sucre"},
{id:"quiche",nom:"Quiche, omelette, soufflé",g:"autre",mots:"œuf lardons tarte salée",v:[["bv","Petit Chablis","chablis"],["vj","Vin blanc « tradition » du Jura","jura"],["rl","Poulsard du Jura","jura","Quiche"]],regle:"acidite"},
{id:"champignons",nom:"Champignons",g:"autre",mots:"cèpe girolle morille risotto truffe",v:[["vj","Vin jaune","jura"],["rp","Châteauneuf-du-Pape","hCdp","Risotto aux champignons"],["rp","Madiran ou Cahors","sudouest","Poêlée, après 3 à 5 ans de cave"]],regle:"intensite"},
{id:"risotto",nom:"Risotto, velouté de légumes",g:"autre",mots:"riz soupe",v:[["br","Bordeaux blanc structuré","bxPrinc"],["rm","Bordeaux rouge rond","bxPrinc","Risotto"]],regle:"intensite"},
{id:"ratatouille",nom:"Ratatouille, farcis provençaux",g:"autre",mots:"courgette aubergine tomate légumes pistou",v:[["ro","Provence rosé","provence"],["rm","Rouges de Provence","provence","Tian de légumes"]],regle:"intensite"},
{id:"asperges",nom:"Asperges",g:"autre",mots:"",v:[["ba","Muscat d’Alsace","alsLeg"],["bv","Chablis Premier Cru","chablis","Asperges chaudes"],["br","Condrieu","hCond","Sauce mousseline"]],regle:"intensite"},
{id:"artichaut",nom:"Artichaut",g:"autre",mots:"barigoule",v:[["ro","Provence rosé","provence","À la barigoule"]],regle:"artichaut"},
{id:"legumes",nom:"Salades, légumes, gratins",g:"autre",mots:"crudités vapeur végétarien",v:[["bv","Sylvaner","alsLeg","Salades, gratins"],["bv","Pinot blanc d’Alsace","alsLeg","Légumes vapeur"],["ro","Côtes du Rhône Villages rosé","rhone","Crudités, salades composées"]],regle:"acidite"},
{id:"tempura",nom:"Tempura, friture légère",g:"autre",mots:"beignet frit",v:[["ef","Champagne brut","champBrut","Légumes"],["br","Condrieu","hCond","Friture de goujons"]],regle:"acidite"},

{id:"chevre",nom:"Fromage de chèvre",g:"fromage",mots:"crottin chavignol sainte-maure brebis",v:[["bv","Sancerre","hSanc","Crottin de Chavignol"],["bv","Riesling","alsFro"],["bv","Bordeaux blanc, Entre-deux-Mers","bxFro","Chèvre frais"],["ef","Crémant de Bordeaux","bxFro","Chèvre sec"]],regle:"acidite",c:1},
{id:"comte",nom:"Comté, beaufort, gruyère",g:"fromage",mots:"pâte pressée cuite emmental",v:[["vj","Vin jaune","jura"],["br","Pinot gris","alsFro"],["bv","Chablis Premier Cru","chablis","Pâtes dures"]],regle:"fromage",c:1},
{id:"camembert",nom:"Camembert, brie, coulommiers",g:"fromage",mots:"croûte fleurie",v:[["ef","Crémant d’Alsace","alsFro"],["rl","Bordeaux rouge souple","bxFro"]],regle:"fromage"},
{id:"munster",nom:"Munster, époisses, maroilles",g:"fromage",mots:"croûte lavée livarot pont-l’évêque odorant",v:[["ba","Gewurztraminer","alsFro"],["bv","Chablis Premier Cru","chablis","Époisses"],["rp","Médoc","bxFro"],["br","Graves blanc","bxFro"]],regle:"fromage",c:1},
{id:"bleu",nom:"Roquefort, bleus, fourme",g:"fromage",mots:"persillé ambert gex",v:[["bd","Sauternes, Barsac, Loupiac, Cadillac","bxFro"],["bd","Vendanges tardives d’Alsace","alsFro"],["vj","Vin jaune","jura","Bleu de Gex"],["vd","Banyuls","hBan"]],regle:"sel",c:1},
{id:"brebis",nom:"Fromage de brebis des Pyrénées",g:"fromage",mots:"ossau iraty",v:[["rp","Madiran","hMad"],["bv","Riesling","alsFro"]],regle:"fromage"},
{id:"fondue",nom:"Fondue, raclette, tartiflette",g:"fromage",mots:"savoie reblochon morbier mont d’or",v:[["bv","Vin de Savoie Montmélian","savoie","Fondue"],["br","Graves ou Pessac-Léognan blanc","bxFro","Raclette, tartiflette"],["rm","Côtes de Bordeaux, Saint-Émilion","bxFro","Raclette"],["vj","Vin blanc « tradition » du Jura","jura","Morbier, Mont d’Or"]],regle:"fromage"},

{id:"chocolat",nom:"Dessert au chocolat noir",g:"dessert",mots:"fondant bûche moelleux",v:[["vd","Banyuls","hBan"],["bd","Sélection de grains nobles d’Alsace","alsDes"],["bd","Vin de paille","jura"],["rp","Bordeaux rouge puissant","bxPrinc","Plus risqué : le sucre durcit les tanins"]],regle:"sucre",c:1},
{id:"tartefruits",nom:"Tarte aux pommes, tatin, abricots",g:"dessert",mots:"poire fruits jaunes",v:[["bd","Pacherenc, Jurançon, Monbazillac","sudouest"],["br","Condrieu","hCond","Tarte aux abricots. Vin sec : plus risqué si la tarte est très sucrée"]],regle:"sucre"},
{id:"exotique",nom:"Fruits exotiques",g:"dessert",mots:"mangue ananas passion",v:[["ba","Gewurztraminer","alsDes"],["bd","Gewurztraminer vendanges tardives","alsDes","Fruits compotés"],["bd","Pacherenc, Jurançon, Monbazillac","sudouest"]],regle:"sucre"},
{id:"fraise",nom:"Fraises et fruits rouges",g:"dessert",mots:"framboise tarte",v:[["ed","Champagne demi-sec","champDoux","Tarte fraise-pistache"],["ef","Crémant d’Alsace rosé","alsDes"]],regle:"sucre"},
{id:"citron",nom:"Tarte au citron, agrumes",g:"dessert",mots:"orange",v:[["bd","Riesling vendanges tardives","alsDes"]],regle:"acidite"},
{id:"creme",nom:"Crème brûlée, flan",g:"dessert",mots:"vanille caramel",v:[["bd","Pinot gris vendanges tardives","alsDes"]],regle:"sucre"},
{id:"gateau",nom:"Gâteaux secs, brioche, financiers",g:"dessert",mots:"biscuit kouglof galette",v:[["ba","Gewurztraminer","alsDes","Gâteaux secs"],["ef","Crémant d’Alsace","alsDes","Kouglof, brioche"],["ed","Champagne demi-sec","champDoux","Financiers"]],regle:"sucre"}
];

/* Les règles. preuve : « modere » (étude chez des dégustateurs), « labo » (solutions modèles ou cellules), « usage » (avis d’experts, tradition). */
const ACC_PREUVE={modere:["Preuve modérée","b-eff"],labo:["Preuve de laboratoire","b-prev"],usage:["Usage, avis d’experts","b-score"]};
const ACC_REGLES=[
{id:"intensite",nom:"Un vin aussi intense que le plat",preuve:"usage",
 fais:"Plat léger, vin léger. Plat mijoté ou relevé, vin plus construit.",
 pourquoi:"Sinon l’un efface l’autre. C’est la règle la plus partagée par les professionnels, mais une revue scientifique de 2020 note qu’elle est plus souvent admise que démontrée.",
 ex:["daube","gibier","legumes"],src:["alsAbc","spence"]},
{id:"acidite",nom:"L’acidité du vin va avec l’acidité du plat",preuve:"modere",
 fais:"Citron, vinaigrette, chèvre frais : prends un vin vif.",
 pourquoi:"Un aliment acide fait paraître le vin moins acide. Un vin déjà mou devient plat, alors qu’un vin vif garde du relief. Dans une étude sur 248 personnes, les vins perçus comme plus acides allaient mieux avec le chèvre et le brie.",
 limite:"« L’acidité coupe le gras » est un conseil très courant. Je n’ai pas trouvé d’étude qui le démontre : c’est un usage.",
 ex:["chevre","citron","andouillette"],src:["zoeck","koone"]},
{id:"gras",nom:"Les tanins aiment le gras et les protéines",preuve:"modere",
 fais:"Viande rouge, canard, fromage affiné : un rouge tannique y paraît plus souple.",
 pourquoi:"Les tanins assèchent la bouche, le gras la rend glissante : les deux sensations se compensent. Des boissons astringentes bues par petites gorgées avec de la viande séchée ont réduit la sensation de gras. Avec du fromage avant le vin, 11 juges entraînés ont trouvé les rouges moins astringents pour 7 fromages sur 8.",
 limite:"L’essai sur la viande utilisait des boissons modèles, pas du vin.",
 ex:["boeufgrille","canard","cassoulet"],src:["peyrot","madrigal"]},
{id:"fer",nom:"Rouge et fruits de mer : le problème est surtout le fer",preuve:"modere",
 fais:"Avec les coquillages, un blanc vif reste l’usage le plus sûr.",
 pourquoi:"On accuse souvent les tanins. Des chercheurs ont fait goûter 38 rouges et 26 blancs avec des pétoncles : plus le vin contenait de fer, plus l’arrière-goût de poisson était fort. Il diminuait quand ils neutralisaient le fer.",
 limite:"Un rouge pauvre en fer peut donc passer, mais la teneur n’est pas sur l’étiquette. Selon les auteurs, elle varie avec le pays, le cépage et le millésime.",
 ex:["huitres","fruitsmer","stjacques"],src:["tamura"]},
{id:"sucre",nom:"Avec un dessert, un vin au moins aussi sucré",preuve:"usage",
 fais:"Dessert sucré : vin doux. Évite le brut et le rouge sec tannique.",
 pourquoi:"Le sucre du plat fait paraître le vin moins sucré et plus acide, et rend les tanins plus présents. Un champagne brut sur un gâteau semble donc agressif.",
 limite:"L’étude sur 248 personnes va dans ce sens pour le chocolat au lait. Le reste vient d’un enseignant en œnologie.",
 ex:["chocolat","tartefruits","foiegras"],src:["zoeck","koone"]},
{id:"sel",nom:"Le sel appelle le sucre ou la fraîcheur",preuve:"labo",
 fais:"Roquefort et vin doux, charcuterie et blanc vif.",
 pourquoi:"En solution, le sel réduit l’amertume et laisse mieux ressortir le sucré. Un peu de sucre dans le vin équilibre aussi le sel du plat.",
 limite:"Les sources ne disent pas toutes la même chose : un enseignant en œnologie estime que le sel durcit les tanins des rouges jeunes.",
 ex:["bleu","charcuterie"],src:["breslin","zoeck","green"]},
{id:"piment",nom:"Avec le piment, évite l’alcool élevé",preuve:"labo",
 fais:"Choisis un vin peu alcoolisé, fruité, avec un peu de sucre. Un verre de lait calme mieux que le vin.",
 pourquoi:"L’alcool active le même récepteur que le piment et amplifie sa réponse. Chez 72 adultes, le lait et une boisson sucrée ont calmé la brûlure mieux que l’eau.",
 limite:"L’effet de l’alcool est montré sur des cellules et des tissus. Regarde le degré sur l’étiquette, même pour un gewurztraminer souvent conseillé.",
 ex:["epice"],src:["trevisani","nolden"]},
{id:"fromage",nom:"Avec le fromage, pense d’abord au blanc",preuve:"modere",
 fais:"Pour un plateau, un blanc sec est le choix le plus sûr.",
 pourquoi:"Une centaine de personnes ont goûté 7 vins et 5 fromages pour l’INRAE : dans l’ensemble, les blancs secs s’accordaient mieux que les rouges. Le fromage rendait tout de même les rouges moins durs.",
 limite:"Un fromage atténue aussi beaucoup d’arômes du rouge : ne sors pas ta plus belle bouteille pour le plateau.",
 ex:["comte","munster","camembert"],src:["inrae","madrigal"]},
{id:"artichaut",nom:"L’artichaut change le goût du vin",preuve:"modere",
 fais:"Sers un vin simple.",
 pourquoi:"L’artichaut fait paraître plus sucré ce qu’on boit ensuite, chez environ 60 % des personnes testées. L’équilibre du vin est faussé.",
 ex:["artichaut"],src:["spence"]},
{id:"region",nom:"Le plat et le vin de la même région",preuve:"usage",
 fais:"C’est une bonne piste de départ, pas une garantie.",
 pourquoi:"Ces accords viennent de la tradition. Selon la revue de 2020, la même origine ne suffit pas : l’accord dure quand il fonctionne aussi en bouche.",
 ex:["cassoulet","chevre","fondue"],src:["spence"]}
];
/* Acidité, tanins, texture : quel poisson, quelle viande. [plat, ce qu’il faut, pourquoi, plats liés] */
const ACC_POISSON=[
["Huîtres, coquillages","Blanc très vif","Le vin tient face à l’iode et au citron.","huitres"],
["Poisson maigre, grillé ou vapeur","Blanc vif et léger","Chair délicate : un vin puissant l’efface.","poissongrille"],
["Poisson en sauce au beurre ou à la crème","Blanc ample, avec de la fraîcheur","L’ampleur suit la sauce, l’acidité évite la lourdeur.","poissonsauce"],
["Poisson gras : saumon, thon","Blanc ample, ou rouge léger peu tannique","La chair est plus riche et supporte plus de matière.","saumon"]
];
const ACC_VIANDE=[
["Volaille rôtie, viande blanche","Blanc sec, ou rouge léger","Peu de gras : beaucoup de tanins dessécheraient la bouche.","volaille"],
["Viande blanche à la crème","Blanc avec de l’acidité ou de l’ampleur","La crème demande de la fraîcheur plutôt que des tanins.","volaillecreme"],
["Viande rouge grillée","Rouge avec des tanins","Le gras et les protéines assouplissent les tanins.","boeufgrille"],
["Viande mijotée, gibier","Rouge puissant ou déjà évolué","La sauce est intense : il faut un vin au même niveau.","daube"],
["Viande longuement confite","Rouge évolué, aux tanins fondus","La chair est fondante : un vin jeune et dur jurerait.","gigot"]
];
/* Mémo des saveurs : [saveur du plat, effet sur le vin, choisis, évite, source] */
const ACC_SAVEURS=[
["Acide","Le vin paraît moins acide, plus rond","Un blanc vif","Un blanc mou","--gold"],
["Gras, protéines","Les tanins paraissent plus souples","Un rouge tannique, ou un blanc frais","Un vin trop léger","--peach"],
["Salé","L’amertume baisse, le sucré ressort","Un vin doux ou un blanc frais","Un rouge jeune et dur","--sky"],
["Sucré","Le vin paraît plus acide et plus tannique","Un vin au moins aussi sucré","Un brut, un rouge tannique","--wine-soft"],
["Pimenté","L’alcool renforce la brûlure","Un vin fruité, peu alcoolisé","Un vin très alcoolisé","--lav"]
];
const ACC_APP=[
["ed","effervescent","demi-sec|demi sec|doux"],
["ef","effervescent",""],
["ro","rose",""],
["vj","blanc","vin jaune|chateau-chalon|chateau chalon|savagnin"],
["bv","blanc","jurancon sec|pacherenc du vic-bilh sec|pacherenc sec"],
["bd","blanc","vendanges tardives|vendange tardive|grains nobles|moelleux|liquoreux|vin de paille|sauternes|barsac|cadillac|loupiac|sainte-croix-du-mont|cerons|monbazillac|saussignac|coteaux du layon|coteaux-du-layon|bonnezeaux|quarts de chaume|quarts-de-chaume|coteaux de l'aubance|jurancon|pacherenc|muscat de|rivesaltes"],
["br","blanc","chablis grand cru"],
["bv","blanc","chablis|sancerre|pouilly-fume|pouilly fume|menetou|quincy|reuilly|muscadet|gros plant|entre-deux-mers|entre deux mers|picpoul|petit chablis|apremont|abymes|montmelian|aligote"],
["ba","blanc","gewurztraminer|muscat"],
["br","blanc","pinot gris|condrieu|chateau-grillet|meursault|puligny|chassagne|montrachet|corton|pouilly-fuisse|pouilly fuisse|saint-aubin|hermitage|saint-joseph|saint-peray|chateauneuf|pessac|graves|viognier|roussanne|marsanne"],
["bv","blanc","riesling|sylvaner|pinot blanc|sauvignon|melon"],
["vd","rouge","banyuls|maury|rivesaltes"],
["rl","rouge","poulsard|ploussard"],
["rm","rouge","morgon|moulin-a-vent|moulin a vent|julienas|chenas|cote de brouilly|trousseau"],
["rl","rouge","beaujolais|brouilly|fleurie|chiroubles|regnie|saint-amour|gamay|alsace"],
["rm","rouge","crozes|saint-joseph|cotes du rhone|cotes-du-rhone|saint-emilion|pomerol|fronsac|cotes de bordeaux|castillon|chinon|bourgueil|saumur|mercurey|gevrey|pommard|volnay|beaune|nuits|vosne|chambolle|morey|bourgogne|pinot noir"],
["rp","rouge","medoc|pauillac|margaux|saint-julien|saint-estephe|moulis|listrac|pessac|graves|madiran|cahors|bandol|chateauneuf|gigondas|vacqueyras|hermitage|cornas|cote-rotie|cote rotie|tannat|malbec"]
];
/* Repli quand l’appellation n’est pas reconnue : [style, couleur, région] */
const ACC_REG=[["bv","blanc","Alsace"],["bv","blanc","Vallée de la Loire"],["bv","blanc","Savoie"],["bv","blanc","Bordeaux"],["br","blanc","Bourgogne"],["br","blanc","Vallée du Rhône"],["rl","rouge","Beaujolais"],["rl","rouge","Jura"],["rm","rouge","Bourgogne"],["rm","rouge","Bordeaux"],["rm","rouge","Vallée du Rhône"],["rm","rouge","Vallée de la Loire"]];

const ACC_NV=[
"Les accords viennent surtout des interprofessions, qui conseillent leurs propres vins, et du Guide Hachette. Ce sont des avis, pas des preuves.",
"Les familles de vin (« blanc vif », « rouge rond »…) sont un classement de l’appli. Un même nom d’appellation peut donner des styles différents selon le producteur et l’année.",
"Les explications des tableaux « quel poisson, quelle viande » appliquent les règles ci-dessus. Elles n’ont pas été testées plat par plat.",
"L’umami (sauce soja, parmesan, champignons) : je n’ai pas lu d’étude solide sur son effet sur le vin. Rien n’est donc affirmé ici.",
"Muscadet et huîtres : l’INAO cite le muscadet avec « les fruits de mer et les poissons » et réserve les huîtres au gros plant. Le site des vins de Loire était illisible.",
"Choucroute, pizza, pâtes, couscous : aucun accord sourcé trouvé, donc absents pour l’instant.",
"Les études sur l’astringence, le fer et la revue de 2020 ont été lues par leur résumé, un communiqué ou un extrait, pas toujours en entier.",
"Choisir un vin parce qu’il partage des arômes avec le plat : la revue de 2020 conclut que cette idée ne marche pas comme règle générale.",
"Le goût est personnel : dans une étude américaine (108 personnes), des groupes de consommateurs préféraient des accords différents."
];
/* [titre, nature, adresse] */
const ACC_SRC={
tamura:["Tamura et al., 2009, J. Agric. Food Chem.","Étude, lue par son communiqué","https://www.eurekalert.org/news-releases/636482"],
peyrot:["Peyrot des Gachons et al., 2012, Current Biology","Étude, lue par son communiqué","https://www.eurekalert.org/news-releases/902038"],
madrigal:["Madrigal-Galan et Heymann, 2006, Am. J. Enol. Vitic.","Étude, 11 juges entraînés","https://static1.squarespace.com/static/6359af275a682269ebcb2a5a/t/649372670c9ec079de5dd704/1687384680069/063-MadrigalHeymann.pdf"],
inrae:["INRAE, 2017, vins et fromages (équipe Schlich)","Résumé d’études, environ 100 personnes","https://www.inrae.fr/en/news/sensory-analysis-innovative-tool-pairing-wine-and-cheese"],
koone:["Koone, 2012, université de l’Arkansas","Mémoire de master, 248 personnes","https://core.ac.uk/download/84119273.pdf"],
spence:["Spence, 2020, Food Research International","Revue critique de la littérature","https://ora.ox.ac.uk/objects/uuid:d9e3a3ea-0ffb-4bf6-b355-5e7673d5d0bb"],
kustos:["Kustos et al., 2020, Food Research International","Étude, 108 consommateurs, résumé lu","https://pubmed.ncbi.nlm.nih.gov/32846551/"],
breslin:["Breslin et Beauchamp, 1997, Nature","Étude en solution, résumé lu","https://www.nature.com/articles/42388"],
green:["Green et al., 2010, Physiology & Behavior","Étude en solution, 35 et 28 personnes","https://pmc.ncbi.nlm.nih.gov/articles/PMC2975745"],
trevisani:["Trevisani et al., 2002, Nature Neuroscience","Étude sur cellules et tissus, résumé lu","https://www.nature.com/articles/nn852"],
nolden:["Nolden, Lenart et Hayes, 2019, Physiology & Behavior","Étude, 72 adultes, sans boisson alcoolisée","https://pmc.ncbi.nlm.nih.gov/articles/PMC6620146"],
zoeck:["B. Zoecklein, Virginia Tech, 2007","Cours d’œnologie : avis d’expert","https://enology.fst.vt.edu/downloads/FoodandWine7Nov2007.pdf"],
inaoMusc:["INAO, AOC Muscadet","Organisme public","https://www.inao.gouv.fr/node/29967/printable/pdf"],
inaoGros:["INAO, Gros plant du Pays nantais","Organisme public","https://www.inao.gouv.fr/node/5283/printable/pdf"],
alsAbc:["Vins d’Alsace, ABC des accords","Interprofession","https://www.vinsalsace.com/fr/a-table/abc-accords-mets-vins/"],
alsPoi:["Vins d’Alsace, poissons","Interprofession","https://www.vinsalsace.com/fr/a-table/accords-mets-vins/avec-mes-poissons/"],
alsVia:["Vins d’Alsace, viandes","Interprofession","https://www.vinsalsace.com/fr/a-table/accords-mets-vins/avec-mes-viandes/"],
alsLeg:["Vins d’Alsace, légumes","Interprofession","https://www.vinsalsace.com/fr/a-table/accords-mets-vins/avec-mes-legumes/"],
alsFro:["Vins d’Alsace, fromages","Interprofession","https://www.vinsalsace.com/fr/a-table/accords-mets-vins/avec-mes-fromages/"],
alsDes:["Vins d’Alsace, desserts","Interprofession","https://www.vinsalsace.com/fr/a-table/accords-mets-vins/avec-mes-desserts/"],
bxPrinc:["Vins de Bordeaux, grands principes","Interprofession","https://www.bordeaux.com/fr/mag/blog/les-grands-principes-des-accords-mets-vins-de-bordeaux/"],
bxFro:["Vins de Bordeaux, fromages","Interprofession","https://www.bordeaux.com/fr/mag/blog/vin-et-fromage-le-guide-ultime-pour-des-accords-savoureux/"],
bxAgn:["Vins de Bordeaux, gigot d’agneau","Interprofession","https://www.bordeaux.com/fr/mag/blog/quel-vin-avec-du-gigot-d-agneau-l-essentiel-a-savoir/"],
jura:["Vins du Jura","Interprofession","https://www.jura-vins.com/quel-plat-avec-mon-vin-du-jura.htm"],
beaujolais:["Vins du Beaujolais, 2024","Interprofession","https://www.beaujolais.com/en/2024/12/16/festive-meals-5-food-and-beaujolais-wine-pairings/"],
chablis:["Vins de Chablis","Interprofession","https://www.chablis.fr/gallery_files/site/25717/25861/81904.pdf"],
champBrut:["Comité Champagne, brut","Interprofession","https://www.champagne.fr/en/champagne-tasting/type-of-champagne/non-vintage-brut"],
champDoux:["Comité Champagne, demi-sec","Interprofession","https://www.champagne.fr/en/champagne-tasting/choosing-your-champagne/demi-sec"],
provence:["Vins de Provence, guide pratique 2016","Interprofession","https://www.vinsdeprovence.com/files/c283a3fa/12_2016_vins_de_provence_guide_pratique_fr.pdf"],
rhone:["Inter Rhône, encyclopédie 2025","Interprofession","https://www.vins-rhone.com/sites/vignoble/files/documentation/2025-07/INTER-RHONE-ENCYCLOPEDIE-2025-FR-WEB.pdf"],
savoie:["Vins de Savoie, Montmélian","Interprofession","https://vindesavoie.fr/en/montmelian-2"],
sudouest:["Vins de Cahors, vins du Sud-Ouest","Interprofession","https://vindecahors.fr/accords-mets-vins-les-vins-du-sud-ouest/"],
hCuis:["Guide Hachette, cuisine et vins","Guide","https://www.hachette-vins.com/cuisine-vins/"],
hMusc:["Guide Hachette, muscadet-sèvre-et-maine","Guide","https://www.hachette-vins.com/tout-sur-le-vin/appellations-vins/462/muscadet-sevre-et-maine/page-14"],
hCdp:["Guide Hachette, châteauneuf-du-pape","Guide","https://www.hachette-vins.com/tout-sur-le-vin/appellations-vins/334/chateauneuf-du-pape"],
hCdr:["Guide Hachette, côtes-du-rhône","Guide","https://www.hachette-vins.com/tout-sur-le-vin/appellations-vins/323/cotes-du-rhone"],
hCond:["Guide Hachette, condrieu","Guide","https://www.hachette-vins.com/tout-sur-le-vin/appellations-vins/326/condrieu"],
hMeur:["Guide Hachette, meursault","Guide","https://www.hachette-vins.com/tout-sur-le-vin/appellations-vins/224/meursault"],
hGev:["Guide Hachette, gevrey-chambertin","Guide","https://www.hachette-vins.com/tout-sur-le-vin/appellations-vins/175/gevrey-chambertin"],
hMad:["Guide Hachette, madiran","Guide","https://www.hachette-vins.com/tout-sur-le-vin/appellations-vins/307/madiran"],
hSanc:["Guide Hachette, sancerre","Guide","https://www.hachette-vins.com/tout-sur-le-vin/appellations-vins/513/sancerre"],
hBan:["Guide Hachette, banyuls","Guide","https://www.hachette-vins.com/tout-sur-le-vin/appellations-vins/345/banyuls"]
};
