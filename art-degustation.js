/* « L’art de la dégustation » : textes condensés de la fiche Word « Le vocabulaire de la dégustation » de l’utilisateur
   (23 déc. 2026). Les points corrigés après vérification sont listés dans ART_CORR, les sources dans ART_SRC.
   Ne pas compléter de mémoire.
   Vocabulaire : [critère, mots, 1 si les mots vont du plus faible au plus fort (ou le sens, en toutes lettres), remarque]. */
const ART=[
{id:"avant",nom:"Avant",titre:"Avant de commencer",duree:"",
 gestes:[
  ["Un verre tulipe, rempli au tiers","La forme resserrée concentre les arômes vers le nez, et il reste de la place pour agiter le vin."],
  ["La bonne température","Trop froid, le vin est muet. Trop chaud, l’alcool domine."],
  ["La lumière du jour et un fond blanc","Une feuille de papier suffit. Une lumière chaude fausse la couleur."],
  ["Aucune odeur autour","Ni parfum, ni café, ni cuisine en cours."],
  ["De quoi écrire","Note tes impressions avant d’en parler : les mots des autres influencent les tiens."]],
 schema:"temp"},
{id:"oeil",nom:"Œil",titre:"1. L’œil",duree:"30 secondes suffisent",
 intro:"La robe renseigne sur l’âge, l’état du vin et parfois le cépage, presque jamais sur la qualité.",
 gestes:[
  ["Incline le verre à 45° sur un fond blanc",""],
  ["Regarde le bord du vin, pas le centre","C’est là que la nuance orangée de l’évolution apparaît en premier."],
  ["Nomme la limpidité, l’intensité, puis la teinte",""]],
 schema:"teintes",
 voc:[
  ["Limpidité",["Limpide","Clair","Voilé","Trouble","Louche"],"du plus net au plus trouble","Un vin non filtré peut être légèrement voilé sans défaut."],
  ["Brillance",["Terne","Mat","Brillant","Éclatant","Cristallin"],1],
  ["Intensité",["Pâle","Clair","Soutenu","Profond","Dense","Opaque"],1],
  ["Teinte des rosés",["Pétale de rose","Saumon","Framboise","Pelure d’oignon","Abricot","Corail"],0],
  ["Disque",["Fin","Épais","Brillant","Terne"],0,"La surface du vin vue du dessus."],
  ["Larmes ou jambes",["Nombreuses","Épaisses","Lentes","Rapides"],0,"Les coulures sur la paroi après agitation."],
  ["Effervescence",["Bulle fine ou grossière","Cordon persistant ou fugace","Mousse abondante ou discrète"],0]],
 eviter:[
  ["Lire les larmes comme un signe de qualité","Elles viennent de l’évaporation de l’alcool. Un vin médiocre et alcooleux en fait de belles."],
  ["Confondre couleur intense et concentration","La pâleur du pinot noir et du poulsard vient du cépage, l’opacité d’un malbec aussi."],
  ["Déduire l’âge de la seule couleur","Le grenache tuile vite, un tannat reste sombre bien plus longtemps."],
  ["Prendre un dépôt pour un défaut","C’est normal sur un vin âgé ou non filtré."]]},
{id:"nez",nom:"Nez",titre:"2. Le nez",duree:"3 ou 4 inspirations, puis une pause",
 intro:"Nomme d’abord une famille, ensuite seulement un arôme précis. « Fruits noirs » est une observation, « mûre sauvage » une hypothèse.",
 gestes:[
  ["Premier nez : verre immobile","Repère les défauts et la première impression de fraîcheur."],
  ["Fais tourner le vin dans le verre","L’air aide le vin à s’ouvrir."],
  ["Second nez","Cherche les familles d’arômes, puis précise si tu peux."],
  ["Repose le verre une minute","Le nez sature vite. Reviens ensuite."]],
 schema:"aromes",
 voc:[
  ["Intensité",["Fermé","Discret","Ouvert","Expressif","Intense","Exubérant"],1],
  ["Franchise",["Net","Franc","Propre"],0,"Ou marqué par un défaut : voir « Les défauts »."],
  ["Complexité",["Simple","Linéaire","Nuancé","Complexe","Multiple"],1],
  ["Évolution",["Sur le fruit","Notes de garde","Évolué","Oxydatif"],1]],
 eviter:[
  ["Inventer un arôme précis","Si rien ne vient, la famille suffit : « végétal, un peu sous-bois » est une note honnête."],
  ["Employer « minéral » comme un fait","Le mot n’a pas de définition commune et les minéraux du sol ne se goûtent pas dans le vin. Dis ce que tu perçois : tension acide, salinité, note fumée."],
  ["Confondre réduction et bouchon","La réduction (allumette, fumé) s’estompe souvent à l’air. Le bouchon (carton mouillé) reste."]]},
{id:"bouche",nom:"Bouche",titre:"3. La bouche",duree:"C’est ici que presque tout se décide",
 intro:"La structure en bouche est plus stable que les arômes : prends ton temps.",
 gestes:[
  ["Prends une petite gorgée et fais-la circuler partout","Toutes les saveurs sont perçues sur toute la langue."],
  ["Fais entrer un filet d’air par les lèvres","C’est le « grumage » : les arômes remontent vers le nez par l’arrière de la bouche."],
  ["Décris : acidité, tanins, alcool, corps",""],
  ["Avale ou recrache, puis compte la longueur","Une caudalie est une seconde de persistance. Si tu goûtes plusieurs vins, recrache."]],
 schema:"bouche",
 voc:[
  ["Acidité",["Plate","Molle","Fraîche","Vive","Nerveuse","Tendue","Mordante","Agressive"],1],
  ["Tanins",["Fondus","Soyeux","Souples","Fermes","Serrés","Anguleux","Rugueux","Asséchants"],1],
  ["Alcool",["Léger","Discret","Équilibré","Présent","Chaleureux","Capiteux","Brûlant"],1],
  ["Corps",["Léger","Fluide","Moyen","Ample","Charnu","Puissant","Massif"],1],
  ["Texture",["Aqueuse","Fluide","Ronde","Grasse","Onctueuse","Crémeuse","Huileuse"],1],
  ["Amertume",["Absente","Légère","Présente","Marquée"],1],
  ["Longueur",["Courte","Moyenne","Longue","Très longue"],1]],
 sucre:1,
 eviter:[
  ["Confondre astringence et amertume","L’astringence est une sensation de toucher, la bouche se resserre. L’amertume est une saveur."],
  ["Confondre chaleur de l’alcool et sucre","Le sucre s’installe au milieu de bouche, l’alcool brûle en fin de gorge."],
  ["Prendre les caudalies pour une mesure exacte","« Plus long que le précédent » vaut mieux que « 7,5 caudalies »."]]},
{id:"bilan",nom:"Bilan",titre:"4. Le bilan",duree:"",
 intro:"Décris avant de juger. Une bonne note te permet de reconnaître le vin six mois plus tard.",
 gestes:[
  ["Juge l’équilibre","Ce n’est pas chaque élément qui compte, mais le rapport entre eux."],
  ["Compare","« Plus acide que le précédent » en dit plus que « acidité moyenne »."],
  ["Note les conditions","Date, température, carafe ou non, moment du repas."]],
 schema:"equilibre",
 voc:[["Équilibre",["Déséquilibré","Dur","Anguleux","Équilibré","Harmonieux","Complet"],1]],
 modele:[["Robe","une ligne"],["Nez","intensité, familles dominantes, évolution"],["Bouche","attaque, acidité, tanins, corps, longueur"],["Bilan","équilibre, maturité, potentiel"]]}
];
const ART_TEMP=[["Blanc vif",8,10,"#efe9a8"],["Blanc de garde ou boisé",11,13,"#e6c766"],["Rouge léger",14,16,"#cf7f93"],["Rouge structuré",16,18,"#8f2f49"]];
const ART_TEINTES=[
 ["Rouges",[["Violine","#5a1033"],["Rubis","#8d1530"],["Grenat","#8f3128"],["Tuilé","#a05c33"],["Acajou","#a87c4f"]]],
 ["Blancs",[["Vert pâle","#dde8c4"],["Jaune paille","#efdd92"],["Jaune d’or","#eecb61"],["Doré","#dfad45"],["Ambré","#c98a3b"]]]];
const ART_ORIG=[["Primaires","du raisin","Fruits, fleurs, végétal"],["Secondaires","de la fermentation","Levure, banane, beurre, brioche"],["Tertiaires","de l’élevage et du temps","Vanille, grillé, cuir, sous-bois, truffe, miel"]];
const ART_FAM=[
 ["Fruité","#f6cdd6","agrumes, fruits blancs, rouges, noirs, exotiques, secs, confits"],["Floral","#f8dcec","violette, rose, pivoine, acacia, tilleul, chèvrefeuille"],
 ["Végétal","#d3e8cf","poivron, herbe coupée, buis, sous-bois, champignon, humus"],["Épicé","#f3d2bd","poivre, cannelle, gingembre, réglisse, garrigue, menthol"],
 ["Boisé","#e6d5c3","vanille, cèdre, noix de coco, bois de chauffe"],["Empyreumatique","#dcd3cf","grillé, fumé, moka, cacao, caramel, pain toasté"],
 ["Animal","#e3dace","cuir, gibier, viande, fourrure"],["Lacté et pâtissier","#f7ecd6","beurre, crème, brioche, levure, noisette"]];
const ART_SUCRE=[
 ["Vins tranquilles",[["Sec","jusqu’à 4 g/L","ou 9 si l’acidité est suffisante"],["Demi-sec","jusqu’à 12 g/L","ou 18 si l’acidité est suffisante"],["Moelleux","jusqu’à 45 g/L",""],["Doux","45 g/L et plus","les liquoreux"]]],
 ["Effervescents",[["Brut nature","moins de 3 g/L","sans sucre ajouté"],["Extra-brut","0 à 6 g/L",""],["Brut","moins de 12 g/L",""],["Extra-dry","12 à 17 g/L",""],["Sec","17 à 32 g/L",""],["Demi-sec","32 à 50 g/L",""],["Doux","plus de 50 g/L",""]]]];
const ART_DEF=[
 ["Goût de bouchon","Carton mouillé, cave humide, moisi. Le fruit disparaît.","Molécule TCA, qui étouffe aussi la perception des autres arômes. Irréversible : rapporte la bouteille."],
 ["Oxydation","Pomme blette, noix, madérisé. La robe fonce.","Trop de contact avec l’air. Irréversible, mais recherchée dans le vin jaune et les rancios."],
 ["Réduction","Fumé, silex, allumette craquée, parfois œuf ou chou.","Manque d’oxygène. S’estompe souvent quand on agite le verre et qu’on attend, mais pas toujours."],
 ["Acidité volatile","Vinaigre, dissolvant, colle.","Acide acétique et acétate d’éthyle. À faible dose, certains l’acceptent ; à forte dose, c’est rédhibitoire."],
 ["Brettanomyces","Écurie, sueur, sparadrap, cuir agressif.","Levure d’altération. Une pointe est tolérée par certains, rejetée par d’autres."],
 ["Goût de lumière","Chou, laine mouillée. Surtout blancs et champagnes en verre clair.","La lumière abîme le vin, parfois en quelques heures tout près d’une lampe. Garde les bouteilles claires dans le noir."],
 ["Soufre excessif","Allumette, piquant dans le nez.","Trop de SO₂ libre. S’atténue souvent à l’air."]];
/* Différences avec la fiche Word, après vérification */
const ART_CORR=[
 "Larmes : la fiche citait l’alcool et le glycérol. L’étude lue les explique par l’évaporation de l’alcool ; le glycérol n’y est pas mentionné.",
 "Gras : la fiche le liait au glycérol. Les études se contredisent sur son effet en bouche, le lien a été retiré.",
 "Réduction : la fiche disait qu’elle disparaît à l’air. C’est montré pour un seul composé (H₂S), sur un seul vin blanc : « s’estompe souvent » est plus juste.",
 "Goût de lumière : la fiche parlait d’exposition prolongée. En verre clair, tout près d’une lampe, un défaut est apparu après environ 3 h 30.",
 "Minéralité : la fiche citait une enquête auprès de 3 500 personnes. L’étude publiée retrouvée porte sur 1 697 personnes, avec la même conclusion.",
 "Chiffres retirés, faute de source : « la moitié des erreurs vient des conditions », « la moitié des désaccords » et la baisse de perception « au troisième verre ».",
 "Ajout : les seuils de sucre des effervescents, tirés du même règlement européen."];
const ART_NV=[
 "Les échelles de mots et les huit familles d’arômes sont des conventions, pas des normes. L’origine des arômes aussi : certaines écoles classent le bois dans les arômes secondaires.",
 "Les températures et les durées en bouche sont des ordres de grandeur.",
 "Les conseils pratiques (nombre d’inspirations, pause d’une minute, écrire avant de parler) viennent de ta fiche : je n’ai pas trouvé d’étude sur le vin qui les confirme précisément.",
 "Les autres défauts (oxydation, acidité volatile, brettanomyces, soufre) sont repris de ta fiche sans contrôle séparé.",
 "Les livres cités par ta fiche (Peynaud et Blouin, Robinson, Maltman) n’ont pas été consultés."];
const ART_SRC=[
 ["Seuils de sucre","Règlement délégué (UE) 2019/33, annexe III. Preuve forte (texte officiel).","https://eur-lex.europa.eu/eli/reg_del/2019/33/2025-01-18/eng/pdf"],
 ["Saveurs perçues sur toute la langue","C. Spence, Current Research in Food Science, 2022 (revue). Preuve forte ; de petites différences de sensibilité existent.","https://pmc.ncbi.nlm.nih.gov/articles/PMC8956797"],
 ["Larmes du vin","Scientific Reports, 2015. Preuve forte pour le rôle de l’alcool.","https://pmc.ncbi.nlm.nih.gov/articles/PMC4637898"],
 ["Glycérol et corps du vin","R. Gawel et al., 2007 (résumé lu). Effet irrégulier d’un vin à l’autre.","https://researchers.mq.edu.au/en/publications/the-effects-of-ethanol-and-glycerol-on-the-body-and-other-sensory/"],
 ["Minéralité","W. Parr, A. Maltman et al., Beverages, 2018 (revue). Preuve forte.","https://www.mdpi.com/2306-5710/4/4/77"],
 ["Minéralité, enquête","P. Deneulin et al., Food Research International, 2016 (résumé lu).","https://folia.unifr.ch/global/documents/25329"],
 ["Astringence et amertume","Revue sur les tanins et la salive, Molecules. Preuve forte.","https://pmc.ncbi.nlm.nih.gov/articles/PMC6259628"],
 ["Goût de bouchon","H. Takeuchi et al., PNAS, 2013. Preuve modérée (cellules et 20 dégustateurs).","https://pmc.ncbi.nlm.nih.gov/articles/PMC3791788"],
 ["Agitation et réduction","M. Lesković et al., OENO One, 2026. Preuve faible à modérée (un seul vin).","https://oeno-one.eu/article/view/9616"],
 ["Goût de lumière","D. Fracassetti et al., 2021 (revue). Preuve modérée.","https://air.unimi.it/bitstream/2434/839260/3/1-s2.0-S0924224421002715-main.pdf"],
 ["Température du vin rouge","C. Ross, Washington State University (communiqué, un seul vin). Preuve faible : plus froid, moins d’arômes et plus d’astringence.","https://archive.news.wsu.edu/?p=104726"]];
