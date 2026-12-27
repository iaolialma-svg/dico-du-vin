/* Exercice « Entraîner son nez » avec le coffret Le Nez du Vin (Jean Lenoir, 54 arômes), demandé le 23 déc. 2026.
   Numéros et noms des arômes : liste du coffret, recoupée sur deux sites (bynez.com et napavalleywineacademy.com).
   Les textes du livre et des fiches du coffret sont protégés : ne pas les recopier.
   Les lots, les voisins et le rythme sont un choix de l’appli (NEZ_NV). Sources : NEZ_SRC. Ne pas compléter de mémoire. */
const NEZ_FAM={fruit:["Fruité","#f6cdd6"],fleur:["Floral","#e8d8f3"],vegetal:["Végétal et boisé","#d3e8cf"],epice:["Épicé","#f3d2bd"],animal:["Animal et beurre","#f7ecd6"],grille:["Grillé","#e0cfbe"]};
/* [numéro, nom, famille]. Le coffret range végétal et épices ensemble (30 à 44) : l’appli les sépare. */
const NEZ=[
[1,"Citron","fruit"],[2,"Pamplemousse","fruit"],[3,"Orange","fruit"],[4,"Ananas","fruit"],[5,"Banane","fruit"],[6,"Litchi","fruit"],[7,"Melon","fruit"],[8,"Muscat","fruit"],[9,"Pomme","fruit"],[10,"Poire","fruit"],[11,"Coing","fruit"],[12,"Fraise","fruit"],[13,"Framboise","fruit"],[14,"Groseille","fruit"],[15,"Cassis","fruit"],[16,"Myrtille","fruit"],[17,"Mûre","fruit"],[18,"Cerise","fruit"],[19,"Abricot","fruit"],[20,"Pêche","fruit"],[21,"Amande (noyau)","fruit"],[22,"Pruneau","fruit"],[23,"Noix","fruit"],
[24,"Aubépine","fleur"],[25,"Acacia","fleur"],[26,"Tilleul","fleur"],[27,"Miel","fleur"],[28,"Rose","fleur"],[29,"Violette","fleur"],
[30,"Poivron vert","vegetal"],[31,"Champignon","vegetal"],[32,"Truffe","vegetal"],[33,"Lie de vin","vegetal"],[34,"Cèdre","vegetal"],[35,"Pin","vegetal"],[36,"Réglisse","epice"],[37,"Bourgeon de cassis","vegetal"],[38,"Foin coupé","vegetal"],[39,"Thym","vegetal"],
[40,"Vanille","epice"],[41,"Cannelle","epice"],[42,"Clou de girofle","epice"],[43,"Poivre","epice"],[44,"Safran","epice"],
[45,"Cuir","animal"],[46,"Musc","animal"],[47,"Beurre","animal"],
[48,"Pain grillé","grille"],[49,"Amande grillée","grille"],[50,"Noisette grillée","grille"],[51,"Caramel","grille"],[52,"Café","grille"],[53,"Chocolat noir","grille"],[54,"Note fumée","grille"]];
/* Lots à mémoriser, du plus facile à séparer au plus proche. Le premier reprend les quatre familles
   de l’entraînement olfactif étudié en médecine : fleuri, fruité, épicé, résineux. */
const NEZ_LOTS=[[1,28,42,35],[5,40,30,52],[13,43,47,54],[20,31,41,29],[15,27,45,39],[2,23,36,48],[4,25,34,53],[12,38,44,51],[9,22,32,26],[6,18,37,49],[11,17,24,46],[3,8,21,33],[7,14,50],[10,16,19]];
const NEZ_VOISINS=[[1,2],[2,3],[12,13],[15,37],[16,17],[19,20],[9,10],[14,18],[21,49],[49,50],[24,25],[6,28],[31,32],[34,35],[41,42],[40,51],[52,53],[48,54]];
/* Mode d’emploi, demandé le 27 déc. 2026 : fallait-il tout faire à chaque séance ? Les règles citées ici
   (trois arômes à revoir, trois réussites espacées, minimum par exercice) viennent de app.js : les garder d’accord. */
const NEZ_NOTICE={
 court:"Une séance, c’est dix minutes et un ou deux exercices. Les numéros donnent l’ordre pour les découvrir, sur plusieurs semaines.",
 seance:[
  ["Appuie sur le bouton du cadre « Aujourd’hui »","Il propose de réviser si au moins trois arômes sont à revoir. Sinon, il propose un nouveau lot."],
  ["Fais cet exercice jusqu’au bout","Avec un nouveau lot, tu commences par l’exercice 1 et le 2 s’enchaîne tout seul."],
  ["Encore envie ? Un seul exercice de plus","Choisis-le parmi les exercices 3 à 6."],
  ["Arrête-toi là","Le bouton affichera peut-être déjà la suite : garde-la pour une autre séance."]],
 quand:[
  ["Mémoriser un lot","Dès le premier jour, puis une fois par semaine environ."],
  ["Reconnaître à l’aveugle","Presque à chaque séance : c’est la base de tes révisions."],
  ["Trouver l’intrus","Quand tu reconnais ton premier lot sans hésiter. Il peut remplacer le 2."],
  ["Nommer sans liste","Quand le 2 devient facile. Il peut le remplacer aussi."],
  ["Séparer deux voisins","Quand tu confonds deux arômes. Tes confusions s’affichent en tête de l’exercice."],
  ["Démêler un mélange","Plus tard, quand plusieurs arômes sont « bien acquis ». Commence par deux arômes."],
  ["Du flacon au vin","À part : quand tu ouvres une bouteille, dès ton premier lot."]],
 semaines:[
  ["Semaine 1",["Lundi : lot 1, exercices 1 puis 2.","Mercredi : révision du lot 1, exercice 2.","Vendredi : rien à revoir. Le bouton propose le lot 2, mais fais plutôt l’exercice 3."]],
  ["Semaine 2",["Lundi : révision du lot 1, avec l’exercice 2 ou 4.","Mercredi : lot 2, exercices 1 puis 2.","Vendredi : révision du lot 2, exercice 2.","Un arôme raté revient dès le lendemain : ton calendrier peut donc différer."]]],
 suivi:[
  "Les exercices 2, 3 et 4 fixent la date de ta prochaine révision. Les 5, 6 et 7 ne la changent pas.",
  "Un arôme est « bien acquis » après trois réussites à des jours différents, quand il était à revoir.",
  "Tu as sauté une semaine ? Rien n’est perdu : reprends avec le bouton « Aujourd’hui ».",
  "Passe au lot suivant quand tu reconnais le précédent à l’aveugle. S’il résiste, attends."],
 limite:"Ce rythme est ma proposition, construite à partir des études citées dans « Sources et limites ». Aucune ne l’a testé tel quel : adapte-le si tu avances plus vite ou plus lentement."};
const NEZ_CONSEILS=[
 ["Des séances courtes","Dix minutes, deux ou trois fois par semaine. Dix flacons au plus, comme le conseille le fabricant."],
 ["Un lot nouveau par semaine environ","Attends de reconnaître le lot précédent avant d’en ajouter un. À ce rythme, compte plus de trois mois pour les 54."],
 ["Réponds avant de regarder","Chercher la réponse, même fausse, puis la vérifier fait mieux retenir que relire."],
 ["Laisse passer du temps","Un arôme trouvé revient au bout de 1, 3, 7, 21 puis 60 jours. Un arôme raté revient le lendemain."],
 ["Sens brièvement","Deux ou trois petites inspirations, puis une pause à l’air neutre. Les grains de café n’ont pas fait mieux que l’air dans l’étude lue."],
 ["Un flacon ouvert à la fois","Remets chaque bouchon sur son flacon : un bouchon échangé fausse tout le coffret."],
 ["Tu ne sens rien dans un flacon ?","C’est courant : presque tout le monde a quelques odeurs qu’il ne perçoit pas. Note-le et passe au suivant."],
 ["Range les flacons debout","Loin de la chaleur et de la lumière. Ils contiennent de l’alcool : garde-les loin d’une flamme et des enfants."]];
const NEZ_VIN=[
 ["Sens le vin d’abord","Sans le coffret, sans lire l’étiquette ni la contre-étiquette."],
 ["Écris deux ou trois arômes","Commence par la famille, puis cherche le nom. Trois, c’est déjà beaucoup."],
 ["Sors les flacons correspondants","Sens le flacon, puis le vin. Retrouves-tu vraiment la même odeur ?"],
 ["Corrige ta première idée","Si ce n’est pas ça, essaie un voisin de la même famille."],
 ["Note le résultat","Dans « Mes dégustations », garde seulement les arômes confirmés."]];
const NEZ_AVIS=[
 "Commencer par quatre arômes, en ajouter, glisser un inconnu : la méthode de tes podcasts est cohérente avec les études lues. Je n’ai pas retrouvé ces podcasts, donc je ne sais pas ce qu’ils disent exactement.",
 "Sentir plusieurs arômes mêlés : utile, mais pas au-delà de trois. Même des parfumeurs professionnels ne nomment que trois ou quatre odeurs dans un mélange.",
 "Le nom compte autant que le nez. Une odeur associée à un nom qui a du sens pour toi se retient mieux, d’où la case « Ça me rappelle ».",
 "Dans une étude, huit séances de vingt minutes ont suffi à progresser sur les odeurs travaillées. Le gain s’étend en partie à d’autres odeurs isolées, mais pas aux mélanges d’odeurs nouvelles."];
const NEZ_NV=[
 "Le passage du flacon au vin n’est pas prouvé. Reconnaître un flacon ne garantit pas de retrouver l’arôme dans un verre, d’où l’exercice 7.",
 "Douze étudiants sommeliers suivis dix-huit mois n’ont pas progressé aux tests généraux d’odorat. On apprend surtout les odeurs que l’on travaille.",
 "La composition des lots, les paires d’arômes voisins, les intervalles de révision et la durée des séances sont mes choix. Aucune étude ne les a testés tels quels.",
 "Les études sur la révision espacée portent surtout sur des mots et des cours, pas sur des odeurs.",
 "Les numéros viennent de deux sites qui décrivent le coffret. Vérifie-les avec la liste du tien, une ancienne édition peut différer.",
 "Une perte d’odorat soudaine ou durable ne se règle pas avec un coffret : parles-en à un médecin."];
const NEZ_SRC=[
 ["Entraînement et transfert","P. Morquecho-Campos et al., Chemical Senses, 2019. Preuve modérée (27 personnes, 16 odeurs).","https://academic.oup.com/chemse/article/44/3/197/5306142"],
 ["Trois ou quatre odeurs par mélange","A. Livermore et D. Laing, 1996 (résumé lu). Preuve modérée (18 personnes).","https://acnpsearch.tweb-dev.unibo.it/singlejournalindex/15745065"],
 ["L’expertise en olfaction","J.-P. Royet et al., Frontiers in Psychology, 2013 (synthèse). Preuve modérée.","https://pmc.ncbi.nlm.nih.gov/articles/PMC3861696"],
 ["Nommer pour retenir","C. Jehl et al., Perception & Psychophysics, 1997. Preuve modérée : les noms aident, mais l’identification a baissé d’un test à l’autre.","https://link.springer.com/content/pdf/10.3758/BF03206852.pdf"],
 ["S’entraîner sur des mélanges","X. Chang et al., eLife, 2026. Preuve modérée (48 personnes) : effet encore présent deux semaines après.","https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12904633/"],
 ["Étudiants sommeliers","G. Filiz et al., Human Brain Mapping, 2022 (compte rendu lu, pas l’article). Preuve faible (12 étudiants).","https://www.psypost.org/2022/08/63829-63829"],
 ["Entraînement en médecine","A. Sorokowska et al., Rhinology, 2017 (13 études). Sans maladie de l’odorat, pas de gain démontré pour identifier les odeurs.","https://www.neilmed.com/articles/smell-restore/included-studies/Sorokowska%20-%20effects%20of%20olfactory%20training%20meta-analysis.pdf"],
 ["Odeurs que l’on ne sent pas","I. Croy et al., Cortex, 2015 : une personne sur deux pour au moins une odeur sur vingt. Preuve forte (plus de 1 400 personnes).","https://www.neilmed.com/articles/smell-restore/Croy%20-%20peripheral%20adaptive%20filtering%20in%20human%20olfaction.pdf"],
 ["Se tester et espacer","V. Yan et al., 2023 (synthèse). Preuve forte pour les cours, non testée ici sur les odeurs.","https://pmc.ncbi.nlm.nih.gov/articles/PMC10950551"],
 ["Grains de café","A. Grosofsky et al., Perceptual and Motor Skills, 2011. Preuve faible (étude exploratoire).","https://sage.cnpereading.com/storage/sage/journal/article/PMS/2011/PMS_2011_112_2/unzip/10.2466_24.PMS.112.2.536-538.pdf"],
 ["Guide du fabricant","Éditions Jean Lenoir : flacon au hasard, dix par jour au plus. Avis du vendeur, pas une preuve.","https://www.lenez.com/en/users-guide-le-nez-du-vin/"],
 ["Conservation et alcool","Éditions Jean Lenoir, questions fréquentes.","https://www.lenez.com/en/faq/"],
 ["Liste des 54 arômes","Boutique By Nez (site marchand, utilisé seulement pour la liste).","https://shop.bynez.com/boutique/coffrets-olfaction/editions-jean-lenoir/le-nez-du-vin-le-grand-modele-54-aromes-ed-jean-lenoir"]];
