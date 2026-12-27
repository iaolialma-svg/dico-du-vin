{
const REGIONS=["Alsace","Beaujolais","Bordeaux","Bourgogne","Champagne","Corse","Jura","Languedoc-Roussillon","Provence","Savoie","Vallée de la Loire","Vallée du Rhône"];
const RCOL={"Alsace":"#e7efb8","Beaujolais":"#e3d4f2","Bordeaux":"#efc3cf","Bourgogne":"#f6d2dc","Champagne":"#f6e7b3","Corse":"#c9ecdf","Jura":"#f1e2b8","Languedoc-Roussillon":"#f8d6bf","Provence":"#dcd3f3","Savoie":"#cfe3f4","Vallée de la Loire":"#d3e9cf","Vallée du Rhône":"#f6cdb8"};
const EXTRA=["#f3d3e6","#d5eef0","#ece0c9","#d8dcf3","#e2f0d0","#f5dccf"];
const VIEWS={accueil:"Mon Dico du Vin",domaines:"Mes domaines",cepages:"Les cépages",millesimes:"Les millésimes",degustation:"La dégustation",cave:"Ma cave",accords:"Accords mets-vins"};
const STAR='<path d="M12 2.6l2.9 6 6.6.8-4.9 4.6 1.3 6.5L12 17.3l-5.9 3.2 1.3-6.5-4.9-4.6 6.6-.8z"/>';
const CHEV='<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const XI='<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
const LSK="dicoVin.v1";

const st={dom:[],vis:[],deg:[],nez:{f:{},conf:{}},cave:{vins:[],sorties:[],lieux:[]},ready:false,q:""};
const $=s=>document.querySelector(s);
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const uid=()=>{try{return crypto.randomUUID()}catch(e){return Date.now().toString(36)+Math.random().toString(36).slice(2,10)}};
const today=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const fdate=s=>{if(!s)return"";const[y,m,d]=s.split("-").map(Number);return new Date(y,m-1,d).toLocaleDateString("fr-FR",{day:"numeric",month:"long",year:"numeric"})};
const rcol=r=>RCOL[r]||EXTRA[[...String(r)].reduce((a,c)=>a+c.charCodeAt(0),0)%EXTRA.length];
const coll=(a,b)=>a.localeCompare(b,"fr",{sensitivity:"base"});
const stars=r=>{if(r==="?"||r==null||r==="")return'<span class="qm" title="Absent du guide RVF">?</span>';const n=+r;let h="";for(let i=0;i<4;i++)h+=`<svg viewBox="0 0 24 24" class="${i<n?"on":"off"}">${STAR}</svg>`;return`<span class="stars" role="img" aria-label="${n} étoile${n>1?"s":""} RVF">${h}</span>`};
const domById=id=>st.dom.find(d=>d.id===id);
const visOf=id=>st.vis.filter(v=>v.domaineId===id).sort((a,b)=>b.date.localeCompare(a.date));
const toast=m=>{const t=$("#toast");t.textContent=m;t.classList.add("on");clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove("on"),2200)};
const banner=m=>{$("#banner").textContent=m||""};

/* ---------- stockage local (remplace claude.use("db") de la v1) ----------
   Tout reste sur l'appareil, dans localStorage sous la clé LSK.
   Format enregistré : { schema:1, domaines:[...], visites:[...], cave:{vins,sorties,lieux}, degustations:[...], nez:{f,conf} }
   (cave ajoutée le 17 déc. 2026 ; les autres clés déjà présentes sont conservées telles quelles.)
   On sait aussi relire l'ancien format de secours de la v1 : { dom:[...], vis:[...] }. */
const store={
  locked:false, // true si les données existantes sont illisibles : on n'écrase jamais
  read(){
    let raw=null;
    try{raw=localStorage.getItem(LSK)}catch(e){return{ok:false,why:"acces"}}
    if(raw==null)return{ok:true,dom:[],vis:[],deg:[],nez:null,cave:{vins:[],sorties:[],lieux:[]}};
    try{
      const j=JSON.parse(raw);
      const dom=Array.isArray(j.domaines)?j.domaines:Array.isArray(j.dom)?j.dom:[];
      const vis=Array.isArray(j.visites)?j.visites:Array.isArray(j.vis)?j.vis:[];
      const c=j.cave&&typeof j.cave==="object"?j.cave:{},arr=x=>Array.isArray(x)?x:[];
      if(j&&typeof j==="object"&&!Array.isArray(j))this.raw=j;
      return{ok:true,dom,vis,deg:arr(j.degustations),nez:j.nez,cave:{vins:arr(c.vins),sorties:arr(c.sorties),lieux:arr(c.lieux)}};
    }catch(e){return{ok:false,why:"illisible"}}
  },
  raw:null, // contenu lu au démarrage : ses autres clés sont recopiées à chaque enregistrement
  write(dom,vis,cave){
    if(this.locked)return false;
    const o={...(this.raw||{}),schema:1,domaines:dom,visites:vis,cave:cave||st.cave,degustations:st.deg,nez:st.nez};delete o.dom;delete o.vis;
    try{localStorage.setItem(LSK,JSON.stringify(o));this.raw=o;return true}catch(e){return false}
  }
};
function commit(key,next){
  const dom=key==="dom"?next:st.dom,vis=key==="vis"?next:st.vis;
  if(!store.write(dom,vis))throw new Error("save");
  st.dom=dom;st.vis=vis;render();
}
async function put(c,obj){
  const key=c==="domaines"?"dom":"vis",arr=[...st[key]],i=arr.findIndex(x=>x.id===obj.id);
  if(i<0)arr.push(obj);else arr[i]=obj;
  commit(key,arr);
}
async function del(c,id){
  const key=c==="domaines"?"dom":"vis";
  commit(key,st[key].filter(x=>x.id!==id));
}
/* Migrations : ne jamais perdre une donnée déjà enregistrée.
   - 9 déc. 2026 : les régions « Vallée du Rhône septentrionale / méridionale », proposées
     quelques heures, redeviennent « Vallée du Rhône » + sous-région « Rhône septentrional / méridional ».
   - ajout du champ texte libre sousRegion (vide par défaut). */
const OLD_RHONE={"Vallée du Rhône septentrionale":"Rhône septentrional","Vallée du Rhône méridionale":"Rhône méridional"};
function migrate(dom){
  let changed=false;
  for(const d of dom){
    if(OLD_RHONE[d.region]){if(!d.sousRegion)d.sousRegion=OLD_RHONE[d.region];d.region="Vallée du Rhône";changed=true}
    if(typeof d.sousRegion!=="string"){d.sousRegion="";changed=true}
  }
  return changed;
}
async function boot(){
  const r=store.read();
  if(r.ok){
    st.dom=r.dom;st.vis=r.vis;st.cave=r.cave;st.deg=r.deg;st.nez=nzLire(r.nez);
    if(migrate(st.dom))store.write(st.dom,st.vis);
  }
  else{store.locked=true;banner(r.why==="acces"?"Le stockage de cet appareil est inaccessible : rien ne pourra être enregistré.":"Les données enregistrées sont illisibles. Par sécurité, l’appli ne modifiera rien tant que le problème n’est pas réglé.")}
  st.ready=true;render();dgRafraichir();if(acCur)accView(acCur,true);
  try{if(navigator.storage&&navigator.storage.persist)await navigator.storage.persist()}catch(e){}
}

/* ---------- navigation ---------- */
function go(v,push=true){
  if(!VIEWS[v])v="accueil";
  document.querySelectorAll(".view").forEach(s=>s.classList.toggle("on",s.id==="v-"+v));
  document.querySelectorAll(".nav button").forEach(b=>{if(b.dataset.go===v)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")});
  $("#title").textContent=VIEWS[v];
  if(v==="cave"&&kst.view!=="home")caveView("home");
  if(v==="degustation")degView("");
  if(v==="accords")accView("");
  if(push&&location.hash!=="#"+v)history.replaceState(null,"","#"+v);
  window.scrollTo(0,0);
}
document.addEventListener("click",e=>{const b=e.target.closest("[data-go]");if(b)go(b.dataset.go)});
window.addEventListener("hashchange",()=>go(location.hash.slice(1),false));

/* ---------- rendu ---------- */
function render(){
  renderCave();
  const n=st.dom.length,planned=st.vis.filter(v=>v.statut==="prevue").sort((a,b)=>a.date.localeCompare(b.date));
  $("#tileCount").textContent=st.ready?(n?n+" domaine"+(n>1?"s":""):"Aucun domaine"):"…";
  $("#hello").textContent=!st.ready?"Chargement de ton carnet…":n?`${n} domaine${n>1?"s":""} · ${planned.length} visite${planned.length>1?"s":""} prévue${planned.length>1?"s":""}`:"Ton carnet est vide : commence par ajouter un domaine.";
  const nx=$("#nextVisit"),p0=planned[0];
  if(p0&&domById(p0.domaineId)){nx.hidden=false;nx.innerHTML=`<h3>Prochaine visite</h3><button class="row" style="padding:4px 0" data-dom="${esc(p0.domaineId)}"><span class="nm">${esc(domById(p0.domaineId).nom)}<span class="sub">${esc(fdate(p0.date))}</span></span>${CHEV}</button>`}else nx.hidden=true;
  $("#addVis").disabled=!n;

  const pl=$("#planned");
  pl.innerHTML=planned.length?`<div class="block"><h2>Visites prévues<span class="n">${planned.length}</span></h2><div class="list">${planned.map(v=>{const d=domById(v.domaineId);return d?`<button class="row" data-dom="${esc(d.id)}"><span class="nm">${esc(d.nom)}<span class="sub">${esc(fdate(v.date))}</span></span><span class="badge b-prev">Prévue</span>${CHEV}</button>`:""}).join("")}</div></div>`:"";

  if(openId&&mode==="detail"&&scrim.classList.contains("on"))detail(openId,true);
  const q=st.q.trim().toLowerCase();
  const list=st.dom.filter(d=>!q||d.nom.toLowerCase().includes(q)||String(d.region).toLowerCase().includes(q)||String(d.sousRegion||"").toLowerCase().includes(q));
  const box=$("#domList");
  if(!st.ready){box.innerHTML='<div class="empty"><p>Chargement…</p></div>';return}
  if(!n){box.innerHTML=`<div class="empty"><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30" fill="var(--wine-soft)"/><path d="M14 46V31l18-12 18 12v15z" fill="var(--card)"/><path d="M14 31l18-12 18 12" fill="none" stroke="var(--wine)" stroke-width="2.6" stroke-linejoin="round"/><rect x="28" y="36" width="8" height="10" rx="1.5" fill="var(--wine)"/></svg><p>Aucun domaine pour l'instant.</p><button class="btn" data-act="newdom">Ajouter mon premier domaine</button></div>`;return}
  if(!list.length){box.innerHTML=`<div class="empty"><p>Aucun domaine ne correspond à « ${esc(st.q)} ».</p></div>`;return}
  const groups={};list.forEach(d=>(groups[d.region||"Sans région"]??=[]).push(d));
  /* Tri : région, puis sous-région (domaines sans sous-région en dernier), puis nom.
     Un intertitre discret par sous-région, seulement si la région en contient au moins une. */
  const sr=d=>String(d.sousRegion||"").trim();
  const row=d=>`<button class="row" data-dom="${esc(d.id)}"><span class="nm">${esc(d.nom)}</span>${stars(d.rvf)}${CHEV}</button>`;
  box.innerHTML=Object.keys(groups).sort(coll).map(r=>{
    const g=groups[r].sort((a,b)=>{const x=sr(a),y=sr(b);if(x&&!y)return -1;if(y&&!x)return 1;return coll(x,y)||coll(a.nom,b.nom)});
    const withSub=g.some(sr);let cur=null,body="";
    for(const d of g){if(withSub&&(cur===null||coll(sr(d),cur)!==0)){cur=sr(d);body+=`<div class="subh">${esc(cur||"Sans sous-région")}</div>`}body+=row(d)}
    return`<div class="block"><h2><span class="dot" style="background:${rcol(r)}"></span>${esc(r)}<span class="n">${g.length}</span></h2><div class="list">${body}</div></div>`}).join("");
}

/* ---------- panneau ---------- */
let openId=null,mode=null,lastFocus=null;
const scrim=$("#scrim"),sheet=$("#sheet");
function openSheet(html){lastFocus=lastFocus||document.activeElement;sheet.innerHTML='<div class="grab"></div>'+html;scrim.classList.add("on");document.body.style.overflow="hidden";const f=sheet.querySelector("input:not([type=hidden]),select,textarea,.x");f&&setTimeout(()=>f.focus({preventScroll:true}),60)}
function closeSheet(){const saisie=mode==="dgform"||mode==="dgpick";scrim.classList.remove("on");document.body.style.overflow="";openId=null;mode=null;lastFocus&&lastFocus.focus&&lastFocus.focus();lastFocus=null;if(saisie)dgRafraichir()}
scrim.addEventListener("click",e=>{if(e.target===scrim)closeSheet()});
document.addEventListener("keydown",e=>{if(e.key==="Escape"){if($("#cfm").classList.contains("on"))cfmClose(false);else if(scrim.classList.contains("on"))closeSheet()}});
const head=t=>`<div class="sh"><h2 id="shTitle">${t}</h2><button class="x" data-act="close" aria-label="Fermer">${XI}</button></div>`;

let cfmCb=null;
function confirmBox(t,p,cb){$("#cfmT").textContent=t;$("#cfmP").textContent=p;cfmCb=cb;$("#cfm").classList.add("on");$("#cfmNo").focus()}
function cfmClose(ok){$("#cfm").classList.remove("on");const c=cfmCb;cfmCb=null;if(ok&&c)c()}
$("#cfmNo").onclick=()=>cfmClose(false);$("#cfmYes").onclick=()=>cfmClose(true);
$("#cfm").addEventListener("click",e=>{if(e.target.id==="cfm")cfmClose(false)});

function detail(id,refresh){
  const d=domById(id);if(!d){if(refresh)closeSheet();return}
  openId=id;mode="detail";
  const vs=visOf(id),eff=vs.filter(v=>v.statut==="effectuee"),pre=vs.filter(v=>v.statut==="prevue");
  const visState=eff.length?`Visité · dernière visite le ${fdate(eff[0].date)}`:"Non visité";
  const html=head(esc(d.nom))+
  `<dl class="kv" style="margin-top:0">
    <div><dt>Région</dt><dd><span class="chip" style="background:${rcol(d.region)}"><span class="dot" style="background:${rcol(d.region)};box-shadow:inset 0 0 0 2px rgba(0,0,0,.08)"></span>${esc(d.region||"—")}</span></dd></div>
    <div><dt>Sous-région</dt><dd>${d.sousRegion?esc(d.sousRegion):'<span style="color:var(--mute)">—</span>'}</dd></div>
    <div><dt>Note RVF</dt><dd>${stars(d.rvf)} <span style="color:var(--mute);font-size:14px">${d.rvf==="?"?"Absent du guide":esc(d.rvf)+" étoile"+(+d.rvf>1?"s":"")}</span></dd></div>
    <div><dt>Dégusté</dt><dd>${d.deguste?"Oui":"Non"}</dd></div>
    <div><dt>Visites</dt><dd>${esc(visState)}${pre.length?`<br><span style="color:var(--mute);font-size:14px">${pre.length} visite${pre.length>1?"s":""} prévue${pre.length>1?"s":""}</span>`:""}</dd></div>
    <div><dt>Adresse</dt><dd>${d.adresse?esc(d.adresse):'<span style="color:var(--mute)">—</span>'}</dd></div>
    <div><dt>Commentaires</dt><dd>${d.commentaires?esc(d.commentaires):'<span style="color:var(--mute)">—</span>'}</dd></div>
  </dl>
  <h3 class="sec">Historique des visites</h3>
  <div class="vis">${vs.length?vs.map(v=>`<div class="vi"><div class="hd"><span class="dt">${esc(fdate(v.date))}</span><span class="badge ${v.statut==="prevue"?"b-prev":"b-eff"}">${v.statut==="prevue"?"Prévue":"Effectuée"}</span></div>${v.commentaire?`<p>${esc(v.commentaire)}</p>`:""}<div class="ops">${v.statut==="prevue"?`<button class="btn sm" data-act="done" data-v="${esc(v.id)}">Marquer effectuée</button>`:""}<button class="btn ghost sm" data-act="editvis" data-v="${esc(v.id)}">Modifier</button><button class="btn danger sm" data-act="delvis" data-v="${esc(v.id)}">Supprimer</button></div></div>`).join(""):'<div class="empty" style="padding:18px">Non visité pour l\'instant.</div>'}</div>
  <button class="btn" style="width:100%;margin-bottom:10px" data-act="visfor">Ajouter une visite</button>
  <div class="foot"><button class="btn ghost" data-act="editdom">Modifier</button><button class="btn danger" data-act="deldom">Supprimer</button></div>`;
  if(refresh&&scrim.classList.contains("on")){const y=sheet.scrollTop;sheet.innerHTML='<div class="grab"></div>'+html;sheet.scrollTop=y}else openSheet(html);
}

function domForm(d){
  mode="form";openId=d?d.id:null;
  const regs=[...new Set([...REGIONS,...st.dom.map(x=>x.region).filter(Boolean)])].sort(coll);
  const r=d?d.region:"";
  openSheet(head(d?"Modifier le domaine":"Nouveau domaine")+`
  <form id="fDom" novalidate>
    <label class="f"><span>Nom du domaine *</span><input name="nom" required maxlength="120" value="${esc(d?.nom)}" autocomplete="off"></label>
    <label class="f"><span>Région viticole *</span><select name="region"><option value="">Choisir…</option>${regs.map(x=>`<option${x===r?" selected":""}>${esc(x)}</option>`).join("")}<option value="__autre">Autre région…</option></select></label>
    <label class="f" id="autreBox" hidden><span>Nom de la région</span><input name="autre" maxlength="60" autocomplete="off"></label>
    <label class="f"><span>Sous-région</span><input name="sous" maxlength="80" value="${esc(d?.sousRegion)}" autocomplete="off" placeholder="Ex. : Rhône septentrional, Côte de Nuits, Médoc…"></label>
    <div class="sugs" id="sousSug" hidden></div>
    <div class="f"><span class="lbl" id="rvfL">Note RVF *</span><div class="seg" role="group" aria-labelledby="rvfL" data-seg="rvf">${["?","0","1","2","3","4"].map(v=>`<button type="button" data-v="${v}" aria-pressed="${d&&String(d.rvf)===v}">${v==="?"?"?":v+'<svg viewBox="0 0 24 24" aria-hidden="true">'+STAR+"</svg>"}</button>`).join("")}</div></div>
    <div class="f"><span class="lbl" id="degL">Dégusté ?</span><div class="seg" role="group" aria-labelledby="degL" data-seg="deg"><button type="button" data-v="1" aria-pressed="${!!d?.deguste}">Oui</button><button type="button" data-v="0" aria-pressed="${!d?.deguste}">Non</button></div></div>
    <label class="f"><span>Adresse</span><textarea name="adresse" rows="2" maxlength="300">${esc(d?.adresse)}</textarea></label>
    <label class="f"><span>Commentaires / infos utiles</span><textarea name="commentaires" maxlength="4000">${esc(d?.commentaires)}</textarea></label>
    <p class="err" id="fErr"></p>
    <div class="foot"><button type="button" class="btn ghost" data-act="${d?"back":"close"}">Annuler</button><button class="btn" type="submit">Enregistrer</button></div>
  </form>`);
  const f=$("#fDom");
  /* Suggestions de sous-régions déjà saisies pour la région choisie (boutons, fiables sur iPhone et Android). */
  const sugs=()=>{
    const reg=f.region.value==="__autre"?f.autre.value.trim():f.region.value,seen=new Map();
    st.dom.filter(x=>x.id!==d?.id&&x.region===reg&&String(x.sousRegion||"").trim()).forEach(x=>{const v=x.sousRegion.trim(),k=v.toLocaleLowerCase("fr");if(!seen.has(k))seen.set(k,v)});
    const list=[...seen.values()].sort(coll),box=$("#sousSug");
    box.hidden=!list.length;
    box.innerHTML=list.length?'<span class="sugl">Déjà utilisées :</span>'+list.map(v=>`<button type="button" class="sug" data-s="${esc(v)}">${esc(v)}</button>`).join(""):"";
  };
  $("#sousSug").addEventListener("click",e=>{const b=e.target.closest(".sug");if(b){f.sous.value=b.dataset.s;f.sous.focus()}});
  f.autre.addEventListener("input",sugs);
  sugs();
  f.region.onchange=()=>{$("#autreBox").hidden=f.region.value!=="__autre";if(f.region.value==="__autre")f.autre.focus();sugs()};
  f.onsubmit=async e=>{
    e.preventDefault();const err=$("#fErr");
    const nom=f.nom.value.trim(),region=f.region.value==="__autre"?f.autre.value.trim():f.region.value;
    const rvf=f.querySelector('[data-seg=rvf] [aria-pressed=true]')?.dataset.v;
    const deg=f.querySelector('[data-seg=deg] [aria-pressed=true]')?.dataset.v==="1";
    if(!nom){err.textContent="Indique le nom du domaine.";f.nom.focus();return}
    if(!region){err.textContent="Choisis ou saisis une région.";return}
    if(rvf==null){err.textContent="Choisis la note RVF (ou « ? » si le domaine n'est pas dans le guide).";return}
    if(st.dom.some(x=>x.id!==d?.id&&x.nom.trim().toLowerCase()===nom.toLowerCase())){err.textContent="Un domaine porte déjà ce nom.";return}
    const now=new Date().toISOString();
    const obj={id:d?.id||uid(),nom,region,sousRegion:f.sous.value.trim(),rvf,deguste:deg,adresse:f.adresse.value.trim(),commentaires:f.commentaires.value.trim(),createdAt:d?.createdAt||now,updatedAt:now};
    f.querySelector("[type=submit]").disabled=true;
    try{await put("domaines",obj);toast(d?"Domaine modifié":"Domaine ajouté");detail(obj.id,true);if(!scrim.classList.contains("on"))detail(obj.id)}
    catch(x){err.textContent="L'enregistrement a échoué. Réessaie.";f.querySelector("[type=submit]").disabled=false}
  };
}

function visForm(v,preId){
  mode="form";openId=v?v.domaineId:preId||null;
  const doms=[...st.dom].sort((a,b)=>coll(a.nom,b.nom));
  const sel=v?v.domaineId:preId||"";
  let touched=!!v;
  openSheet(head(v?"Modifier la visite":"Nouvelle visite")+`
  <form id="fVis" novalidate>
    <label class="f"><span>Domaine *</span><select name="dom"><option value="">Choisir…</option>${doms.map(d=>`<option value="${esc(d.id)}"${d.id===sel?" selected":""}>${esc(d.nom)} · ${esc(d.region)}</option>`).join("")}</select></label>
    <label class="f"><span>Date *</span><input type="date" name="date" value="${esc(v?.date||today())}"></label>
    <div class="f"><span class="lbl" id="stL">Statut</span><div class="seg" role="group" aria-labelledby="stL" data-seg="st"><button type="button" data-v="prevue" aria-pressed="${v?v.statut==="prevue":false}">Prévue</button><button type="button" data-v="effectuee" aria-pressed="${v?v.statut==="effectuee":true}">Effectuée</button></div></div>
    <label class="f"><span>Commentaire</span><textarea name="com" maxlength="4000">${esc(v?.commentaire)}</textarea></label>
    <p class="err" id="fErr"></p>
    <div class="foot"><button type="button" class="btn ghost" data-act="${openId?"back":"close"}">Annuler</button><button class="btn" type="submit">Enregistrer</button></div>
  </form>`);
  const f=$("#fVis");
  const setSt=s=>f.querySelectorAll("[data-seg=st] button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.v===s));
  f.date.oninput=()=>{if(!touched&&f.date.value)setSt(f.date.value>today()?"prevue":"effectuee")};
  f.querySelector("[data-seg=st]").addEventListener("click",()=>touched=true);
  f.onsubmit=async e=>{
    e.preventDefault();const err=$("#fErr");
    const domaineId=f.dom.value,date=f.date.value,statut=f.querySelector("[data-seg=st] [aria-pressed=true]")?.dataset.v||"effectuee";
    if(!domaineId){err.textContent="Choisis un domaine.";return}
    if(!date){err.textContent="Indique une date.";return}
    const now=new Date().toISOString();
    const obj={id:v?.id||uid(),domaineId,date,statut,commentaire:f.com.value.trim(),createdAt:v?.createdAt||now,updatedAt:now};
    f.querySelector("[type=submit]").disabled=true;
    try{await put("visites",obj);toast(v?"Visite modifiée":statut==="prevue"?"Visite prévue ajoutée":"Visite ajoutée");detail(domaineId,true);if(!scrim.classList.contains("on"))detail(domaineId)}
    catch(x){err.textContent="L'enregistrement a échoué. Réessaie.";f.querySelector("[type=submit]").disabled=false}
  };
}

sheet.addEventListener("click",async e=>{
  const seg=e.target.closest(".seg button");
  if(seg){seg.parentElement.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",b===seg));return}
  const b=e.target.closest("[data-act],[data-dom]");if(!b)return;
  if(b.dataset.dom){detail(b.dataset.dom,true);return}
  const a=b.dataset.act,d=domById(openId),vid=b.dataset.v,v=st.vis.find(x=>x.id===vid);
  if(a==="close")closeSheet();
  else if(a==="back"){openId&&domById(openId)?detail(openId,true):closeSheet()}
  else if(a==="editdom"&&d)domForm(d);
  else if(a==="visfor"&&d)visForm(null,d.id);
  else if(a==="editvis"&&v)visForm(v);
  else if(a==="done"&&v){try{await put("visites",{...v,statut:"effectuee",updatedAt:new Date().toISOString()});toast("Visite marquée effectuée");detail(v.domaineId,true)}catch(x){toast("L'enregistrement a échoué")}}
  else if(a==="delvis"&&v)confirmBox("Supprimer cette visite ?",`Visite du ${fdate(v.date)}. Cette action est définitive.`,async()=>{try{await del("visites",v.id);toast("Visite supprimée");detail(v.domaineId,true)}catch(x){toast("La suppression a échoué")}});
  else if(a==="deldom"&&d){const n=visOf(d.id).length;confirmBox(`Supprimer « ${d.nom} » ?`,`Le domaine${n?` et ses ${n} visite${n>1?"s":""}`:""} seront supprimés définitivement.`,async()=>{try{for(const x of visOf(d.id))await del("visites",x.id);await del("domaines",d.id);closeSheet();toast("Domaine supprimé")}catch(x){toast("La suppression a échoué")}})}
});

document.addEventListener("click",e=>{
  if(e.target.closest("#sheet"))return;
  const r=e.target.closest("[data-dom]");if(r){detail(r.dataset.dom);return}
  const a=e.target.closest("[data-act=newdom]");if(a)domForm(null);
});
$("#addDom").onclick=()=>domForm(null);
$("#addVis").onclick=()=>visForm(null,null);
$("#q").oninput=e=>{st.q=e.target.value;render()};
$("#copyJson").onclick=async()=>{
  const data=JSON.stringify({exporte:new Date().toISOString(),domaines:st.dom,visites:st.vis,cave:st.cave,degustations:st.deg,nez:st.nez},null,2);
  try{await navigator.clipboard.writeText(data);toast("Données copiées : colle-les dans une note ou un mail")}catch(x){toast("Copie refusée par le navigateur")}
};


/* ---------- onglet Cépages (données dans cepages.js) ----------
   Textes de la fiche Word repris tels quels. Une rubrique sans source vérifiée affiche « Je ne sais pas ». */
const cst={q:"",sort:"surface"};
const fha=n=>n.toLocaleString("fr-FR")+" ha";
const NR='<p class="nr">Je ne sais pas : aucune source vérifiée pour cette rubrique.</p>';
const srcLine=s=>s?`<p class="src">Source : ${s.url?`<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.src)}</a>`:esc(s.src)}</p>`:"";
const norm=v=>String(v||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
function cepSort(a,b){
  if(cst.sort==="surface"){const x=a.surface?a.surface.ha:-1,y=b.surface?b.surface.ha:-1;if(x!==y)return y-x}
  return coll(a.nom,b.nom);
}
function renderCep(){
  if(typeof CEPAGES==="undefined")return;
  const nR=CEPAGES.filter(c=>c.couleur==="rouge").length,nB=CEPAGES.length-nR;
  $("#cepCount").textContent=`${nR} rouges · ${nB} blancs`;
  $("#cnote").textContent=cst.sort==="surface"?"Classés par surface plantée en France quand un chiffre sourcé existe. Les chiffres viennent de sources et d’années différentes (voir chaque fiche). Les cépages sans chiffre vérifié sont à la fin, par ordre alphabétique.":"";
  const q=norm(cst.q.trim());
  const ok=c=>!q||norm(c.nom).includes(q)||norm(c.regions).includes(q);
  const row=c=>`<button class="row" data-cep="${esc(c.id)}"><span class="cdot ${c.couleur}"></span><span class="nm">${esc(c.nom)}<span class="sub">${c.surface?`${fha(c.surface.ha)} · ${c.surface.annee}${c.surface.ancien?" (chiffre ancien)":""}`:"Surface : je ne sais pas"}</span></span>${c.ajout?'<span class="badge b-part">Fiche partielle</span>':""}${CHEV}</button>`;
  const html=[["rouge","Cépages rouges"],["blanc","Cépages blancs"]].map(([k,t])=>{
    const l=CEPAGES.filter(c=>c.couleur===k&&ok(c)).sort(cepSort);
    return l.length?`<div class="block"><h2><span class="cdot ${k}"></span>${t}<span class="n">${l.length}</span></h2><div class="list">${l.map(row).join("")}</div></div>`:"";
  }).join("");
  $("#cepList").innerHTML=html||`<div class="empty"><p>Aucun cépage ne correspond à « ${esc(cst.q)} ».</p></div>`;
}
function cepDetail(id){
  const c=CEPAGES.find(x=>x.id===id);if(!c)return;
  openId=null;mode="cep";
  const sec=(t,v,s)=>`<h3 class="sec">${t}</h3><div class="cbox">${v?`<p>${esc(v)}</p>${srcLine(s)}`:NR}</div>`;
  const s=c.surface;
  const html=head(esc(c.nom))+
  `<p class="chead"><span class="chip ${c.couleur}">${c.couleur==="rouge"?"Rouge":"Blanc"}</span>${c.ajout?'<span class="chip part">Fiche ajoutée, partielle</span>':""}</p>
  <div class="cbox surf"><b>Surface plantée en France</b>${s?`<p class="big">${fha(s.ha)} <span>en ${s.annee}</span></p>${s.ancien?'<p class="nr">Chiffre ancien, d’une source secondaire.</p>':""}${srcLine(s)}`:'<p class="nr">Je ne sais pas : pas de chiffre vérifié sur une source primaire.</p>'}</div>
  ${sec("Régions et appellations types",c.regions,c.regionsSrc)}
  ${sec("Profil de structure",c.structure,c.structureSrc)}
  ${sec("Arômes caractéristiques",c.aromes)}
  ${sec("Effet de l’élevage et du temps",c.elevage)}${c.corr?`<p class="src" style="margin:6px 2px 0">Corrigé le 23 décembre 2026 : ${esc(c.corr)}</p>`:""}
  ${sec("Pièges de dégustation classiques",c.pieges)}
  ${c.origine?sec("Origine",c.origine.texte,c.origine):""}
  ${c.sourceTexte?`<p class="src" style="margin-top:14px">Textes des rubriques : ${esc(c.sourceTexte)}.</p>`:""}`;
  openSheet(html);sheet.scrollTop=0;
}
function cepInfo(){
  const I=CEP_INFO;mode="cep";openId=null;
  const ul=a=>`<ul class="cul">${a.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`;
  openSheet(head("Repères de dégustation")+
  `<p class="src" style="margin:-6px 2px 12px">Textes repris de ta fiche Word, avec deux corrections listées plus bas.</p>
  <h3 class="sec">Avertissement méthodologique</h3><div class="cbox">${ul(I.avert)}<p class="nr">Ajout de l’appli : les surfaces affichées dans les fiches viennent de FranceAgriMer (2024) ou de Plantgrape (2016-2018), avec la source sur chaque fiche.</p></div>
  <h3 class="sec">Ce que l’élevage change</h3><div class="cbox"><p>${esc(I.elevageIntro)}</p>${ul(I.elevage)}</div>
  <h3 class="sec">Ce qui change par rapport à ta fiche</h3><div class="cbox">${ul(I.corr)}</div>
  <h3 class="sec">Les trois erreurs de raisonnement</h3><div class="cbox">${ul(I.erreurs)}</div>
  <h3 class="sec">Limites et sources</h3><div class="cbox">${ul(I.limites)}${ul(I.refs)}<p>${esc(I.refsNote)}</p></div>`);
}
$("#cq").oninput=e=>{cst.q=e.target.value;renderCep()};
$("#csort").onclick=e=>{const b=e.target.closest("button");if(!b)return;cst.sort=b.dataset.s;$("#csort").querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",x===b));renderCep()};
$("#cinfo").onclick=cepInfo;
$("#cepList").addEventListener("click",e=>{const r=e.target.closest("[data-cep]");if(r)cepDetail(r.dataset.cep)});
renderCep();

/* ---------- onglet Millésimes (données dans millesimes.js) ----------
   Une année = l’essentiel en haut, puis les régions. Un clic sur une région ouvre sa fiche. */
const mst={an:null,sort:"groupe"};
const MECH=["","Faible","Faible à passable","Passable","Passable à bon","Bon","Bon à excellent","Excellent","Excellent à exceptionnel","Exceptionnel"];
const mNote=n=>String(n).replace(".",",");
const mWord=n=>MECH[Math.round(n*2)-1]||"";
const mPct=v=>{const p=Math.round((v[0]/v[1]-1)*100);return(p>0?"+":p<0?"−":"")+Math.abs(p)+" %"};
const mHl=n=>(n>=1000?(n/1000).toLocaleString("fr-FR",{minimumFractionDigits:1,maximumFractionDigits:1})+" Mhl":(n*1000).toLocaleString("fr-FR")+" hl");
const FIAB={forte:"Fiabilité forte",moyenne:"Fiabilité moyenne",faible:"Fiabilité faible",aucune:"Qualité inconnue"};
const mNotes=(an,r)=>(MIL_NOTES[r.nom]||[]).filter(x=>x[2][an]!=null).map(([l,c,y])=>({l,c,n:y[an],prec:y[an-1]}));
const mAgr=an=>["agreste"+(an+1-2000),"agreste"+(an-2000)].filter(k=>MIL_SOURCES[k]); // publications des volumes de l’année et de la précédente
const milAn=()=>typeof MILLESIMES==="undefined"?null:MILLESIMES.find(m=>m.annee===mst.an)||MILLESIMES.find(m=>!m.provisoire)||MILLESIMES[0]; // à l’ouverture : la dernière année non provisoire
const mSrc=ids=>!ids.length?"":`<details class="msrc"><summary>Sources (${ids.length})</summary><ul>${ids.map(i=>MIL_SOURCES[i]).filter(Boolean).map(([t,u,k])=>`<li>${u?`<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`:esc(t)}<span>${esc(k)}</span></li>`).join("")}</ul></details>`;
/* Pastilles de la liste : une par couleur, avec l’écart si la région a plusieurs notes. */
function mBadges(an,r){
  const N=mNotes(an,r);
  if(!N.length)return(r.alt||[]).map(([c,t])=>`<span class="mb alt"><span class="cdot ${c}"></span><span class="sr">${c==="rouge"?"Rouges":"Blancs"} : </span>${esc(t)}<small>/20</small></span>`).join("");
  return["","rouge","blanc"].map(c=>{
    const l=N.filter(x=>x.c===c).map(x=>x.n);if(!l.length)return"";
    const a=Math.min(...l),b=Math.max(...l),t=a===b?mNote(a):mNote(a)+"–"+mNote(b);
    return`<span class="mb"><span class="cdot ${c||"tous"}"></span><span class="sr">${c==="rouge"?"Rouges":c==="blanc"?"Blancs":"Toutes couleurs"} : </span>${t}<span class="sr"> sur 5</span></span>`;
  }).join("");
}
function renderMil(){
  const m=milAn();if(!m)return;
  $("#milCount").textContent=MILLESIMES.length>1?`${Math.min(...MILLESIMES.map(x=>x.annee))} à ${Math.max(...MILLESIMES.map(x=>x.annee))} · ${m.regions.length} régions`:`${m.annee} · ${m.regions.length} régions`;
  $("#milYears").innerHTML=MILLESIMES.map(x=>`<button data-an="${x.annee}" aria-pressed="${x===m}">${x.annee}</button>`).join("");
  const ul=a=>`<ul class="cul">${a.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`;
  const sn=!m.regions.some(r=>mNotes(m.annee,r).length||r.alt); // année trop récente : aucune note nulle part
  const row=r=>`<button class="row" data-mil="${esc(r.nom)}"><span class="dot" style="background:${rcol(r.nom)}"></span><span class="nm">${esc(r.nom)}<span class="sub">${esc(r.bref)}</span></span><span class="mbs">${mBadges(m.annee,r)||(sn?"":'<span class="mnn">sans note</span>')}</span>${CHEV}</button>`;
  const lists=mst.sort==="az"?`<div class="list">${[...m.regions].sort((a,b)=>coll(a.nom,b.nom)).map(row).join("")}</div>`:
    MIL_GROUPES.map(([k,t])=>{const l=m.regions.filter(r=>r.groupe===k);return l.length?`<div class="block"><h2>${esc(t)}<span class="n">${l.length}</span></h2><div class="list">${l.map(row).join("")}</div></div>`:""}).join("");
  $("#milBody").innerHTML=`<div class="mhero"><h2>${esc(m.titre)}</h2><p>${esc(m.resume)}</p><button class="mgo" id="milGo">Voir les ${m.regions.length} régions ›</button></div>
  <div class="kpis mk">${m.reperes.map(k=>`<div class="kpi"><span>${esc(k.t)}</span><b>${esc(k.v)}</b><span>${esc(k.d)}</span></div>`).join("")}</div>
  <div class="mbox ok"><h3>À privilégier</h3>${ul(m.privilegier)}</div>
  <div class="mbox no"><h3>Prudence</h3>${ul(m.prudence)}</div>
  <h3 class="sec" id="milReg">Région par région</h3>
  <div class="seg" id="msort" role="group" aria-label="Ordre des régions"><button aria-pressed="${mst.sort==="groupe"}" data-s="groupe">Par réussite</button><button aria-pressed="${mst.sort==="az"}" data-s="az">A → Z</button></div>
  ${sn?'<p class="cnote">Pas encore de note sur 5 pour ce millésime.</p>':`<p class="cnote mleg"><span class="cdot rouge"></span>rouges<span class="cdot blanc"></span>blancs<span class="cdot tous"></span>toutes couleurs<span class="on5">note sur 5</span></p>`}${m.regions.some(r=>r.alt)?'<p class="cnote" style="margin-top:-8px">Notes sur 20 : iDealwine, un marchand, faute de note sur 5.</p>':""}
  ${lists}
  <h3 class="sec">La météo de l’année</h3>
  <div class="cbox"><dl class="mtl">${m.climat.map(([t,x])=>`<div><dt>${esc(t)}</dt><dd>${esc(x)}</dd></div>`).join("")}</dl></div>
  <button class="btn ghost" id="milInfo" style="width:100%;margin-top:18px">D’où viennent ces infos ?</button>
  <p class="ver">Fiche mise à jour le ${esc(m.maj)}.</p>`;
}
function milRegion(nom){
  const m=milAn(),r=m.regions.find(x=>x.nom===nom);if(!r)return;
  openId=null;mode="mil";
  const p=(t,v)=>v?`<h3 class="sec">${t}</h3><div class="cbox"><p>${esc(v)}</p></div>`:"";
  const V=MIL_VOLUMES[r.nom]||{},v=V[m.annee]&&V[m.annee-1]?[V[m.annee],V[m.annee-1]]:null,vs=V[m.annee],N=mNotes(m.annee,r),vn=MIL_VOLNOTE[r.nom],bar=n=>`<span class="nb" aria-hidden="true"><i style="width:${n/5*100}%"></i></span>`;
  openSheet(head(`${esc(r.nom)} <span class="man">${m.annee}</span>`)+
  `<p class="chead">${m.provisoire?'<span class="chip fi-faible">Provisoire</span>':""}<span class="chip fi-${r.fiab}">${FIAB[r.fiab]}</span></p>
  <p class="mess">${esc(r.essentiel)}</p>
  ${N.length?`<div class="cbox">${N.map(x=>`<div class="mn"><div class="l"><span class="cdot ${x.c||"tous"}"></span><b>${esc(x.l)}</b><span class="w">${mWord(x.n)}</span></div>${bar(x.n)}<div class="v"><b>${mNote(x.n)}</b>/5<span>${x.prec!=null?`${m.annee-1} : ${mNote(x.prec)}`:""}</span></div></div>`).join("")}<p class="src">Barème : Wine Scholar Guild, Andrew Jefford.</p></div>`:`<div class="cbox"><p class="nr">${m.regions.some(x=>mNotes(m.annee,x).length)?"Pas de note sur 5 pour cette région.":"Pas encore de note sur 5 pour ce millésime."}${r.alt?" La note sur 20 d’iDealwine, un marchand, est plus bas.":""}</p></div>`}
  ${r.vins.length?`<h3 class="sec">Les vins</h3><dl class="kv mkv">${r.vins.map(([a,b])=>`<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join("")}</dl>`:""}
  ${p("Garde",r.garde)}
  ${r.avis.length?`<h3 class="sec">${r.avis.some(a=>!/marchand/.test(a[0]))?"Ce qu’en disent les critiques":"Ce qu’en dit un marchand"}</h3><div class="list mav">${r.avis.map(([a,n,t,s])=>`<div><p class="h"><a href="${esc(MIL_SOURCES[s][1])}" target="_blank" rel="noopener">${esc(a)}</a><span>${esc(n)}</span></p><p>${esc(t)}</p></div>`).join("")}</div>`:""}
  ${p("Où les sources se contredisent",r.desaccord)}
  <h3 class="sec">Récolte</h3><div class="cbox">${v?`<p class="big">${mPct(v)} <span>par rapport à ${m.annee-1}</span></p><p class="src" style="margin:0 0 8px">${mHl(v[0])}, contre ${mHl(v[1])}.${vn?" "+esc(vn):""}</p>`:vs?`<p class="big">${mHl(vs)}</p>${vn?`<p class="src" style="margin:0 0 8px">${esc(vn)}</p>`:""}`:""}<p>${esc(r.recolte)}</p></div>
  ${p("À l’achat",r.achat)}
  ${p("Limite de cette fiche",r.limite)}
  ${mSrc([...r.src,...(vs?mAgr(m.annee):[])])}`);sheet.scrollTop=0;
}
function milInfo(){
  const m=milAn();mode="mil";openId=null;
  const ul=a=>`<ul class="cul">${a.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`;
  const ids=[...new Set([...m.reperes.flatMap(k=>k.s),...m.climatSrc,...m.regions.flatMap(r=>r.src),...mAgr(m.annee)])];
  openSheet(head(`Sources ${m.annee}`)+`<h3 class="sec" style="margin-top:0">Comment lire les notes</h3><div class="cbox">${ul(MIL_METHODE)}</div>
  <h3 class="sec">Ce que je n’ai pas pu vérifier</h3><div class="cbox">${ul([...m.nonVerifie,...MIL_NON_VERIFIE])}</div>${mSrc(ids)}`);sheet.scrollTop=0;
}
$("#milYears").onclick=e=>{const b=e.target.closest("[data-an]");if(b){mst.an=+b.dataset.an;renderMil();$(`#milYears [data-an="${mst.an}"]`).focus({preventScroll:true})}};
$("#milBody").addEventListener("click",e=>{
  const r=e.target.closest("[data-mil]"),s=e.target.closest("#msort button");
  if(r)milRegion(r.dataset.mil);
  else if(s){mst.sort=s.dataset.s;renderMil();$(`#msort [data-s=${mst.sort}]`).focus({preventScroll:true})}
  else if(e.target.closest("#milInfo"))milInfo();
  else if(e.target.closest("#milGo"))$("#milReg").scrollIntoView({behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth"});
});
renderMil();

/* ---------- onglet Ma cave (cahier des charges du 17 déc. 2026) ----------
   Un « vin » = une référence achetée en N bouteilles (quantite). Une « sortie » = des bouteilles bues
   ou sorties à une date. Bouteilles en cave = quantite − sorties. Un vin sans bouteille restante
   disparaît de la liste mais reste dans « Vins consommés ». Les lieux de stockage sont une liste libre. */
const COUL=[["rouge","Rouge"],["blanc","Blanc"],["rose","Rosé"],["effervescent","Effervescent"]];
const GAM=[["accessible","Accessible"],["intermediaire","Intermédiaire"],["premium","Premium"]];
const ACH=[["internet","Internet"],["caviste","Caviste"],["domaine","Domaine"],["salon","Salon"]];
const CCOL={rouge:"#a8455f",blanc:"#e3cf7a",rose:"#f0a8b8",effervescent:"#d6c16a"};
const lab=(L,k)=>(L.find(x=>x[0]===k)||[0,""])[1];
const kst={q:"",sort:"region",filt:null,per:"1a",view:"home"};
const KC=()=>st.cave;
const sortiesOf=id=>KC().sorties.filter(s=>s.vinId===id);
const sortis=v=>sortiesOf(v.id).reduce((a,s)=>a+(+s.qte||0),0);
const reste=v=>Math.max(0,(+v.quantite||0)-sortis(v));
const enCave=()=>KC().vins.filter(v=>reste(v)>0);
const vinById=id=>KC().vins.find(v=>v.id===id);
const lieuNom=id=>(KC().lieux.find(l=>l.id===id)||{}).nom||"";
const entreeDate=v=>v.dateAchat||String(v.createdAt||"").slice(0,10)||today();
const milTxt=v=>v.millesime==="NM"?"Non millésimé":v.millesime?String(v.millesime):"";
/* Titre d'un vin dans les listes (demande du 17 déc. 2026) : millésime · appellation · cuvée ; le domaine en petit dessous.
   Sans appellation ni cuvée, le domaine sert de titre pour qu'aucune ligne ne reste vide. */
const vTitle=v=>{const m=v.millesime&&v.millesime!=="NM"?v.millesime:"",t=[v.appellation,v.cuvee].filter(Boolean);return[m,...(t.length?t:[v.domaine])].filter(Boolean).join(" · ")};
const vSub=v=>[v.appellation||v.cuvee?v.domaine:""];
const feur=n=>n.toLocaleString("fr-FR",{style:"currency",currency:"EUR"});
const pl=(n,w,p)=>n+" "+(n>1?(p||w+"s"):w);
const numIn=s=>{const t=String(s??"").replace(",",".").replace(/[\s%€]/g,"");if(!t)return null;const x=Number(t);return isFinite(x)?x:NaN};
const apoTxt=v=>v.apogeeDe&&v.apogeeA?(v.apogeeDe===v.apogeeA?String(v.apogeeDe):v.apogeeDe+" – "+v.apogeeA):v.apogeeDe?"À partir de "+v.apogeeDe:v.apogeeA?"Jusqu’à "+v.apogeeA:"";
const bottle=(c,big)=>`<svg viewBox="0 0 24 56" aria-hidden="true"${big?' class="bt"':""}><path d="M9 2h6v12c0 4 5 6 5 12v26a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V26c0-6 5-8 5-12z" fill="${CCOL[c]||"var(--line)"}" stroke="rgba(0,0,0,.18)" stroke-width="1"/><rect x="6" y="32" width="12" height="11" rx="1.5" fill="var(--card)" opacity=".85"/></svg>`;
function commitCave(next){if(!store.write(st.dom,st.vis,next))throw new Error("save");st.cave=next;render()}
const withVins=f=>({...KC(),vins:f([...KC().vins])});

function caveView(v){kst.view=v;$("#caveHome").hidden=v!=="home";$("#caveList").hidden=v!=="list";renderCave();window.scrollTo(0,0)}

function renderCave(){
  if(!$("#cvN"))return;
  const vins=enCave(),n=vins.reduce((a,v)=>a+reste(v),0),nl=KC().lieux.length,nc=KC().sorties.reduce((a,s)=>a+(+s.qte||0),0);
  $("#caveCount").textContent=st.ready?(n?pl(n,"bouteille"):"Aucune bouteille"):"…";
  $("#cvN").textContent=n;$("#cvNl").textContent=n>1?"bouteilles en cave":"bouteille en cave";
  $("#cvLieuxN").textContent=nl?pl(nl,"lieu","lieux"):"Aucun lieu pour l’instant";
  $("#cvConsoN").textContent=nc?pl(nc,"bouteille")+" sortie"+(nc>1?"s":""):"Aucune bouteille sortie";
  $("#cvOut").disabled=!n;
  if(kst.view==="list")renderVinList();else renderStats();
}

/* ---------- liste des vins ---------- */
const SORTS=[["region","Région"],["millesime","Millésime"],["couleur","Couleur"],["gamme","Gamme"],["lieu","Lieu de stockage"],["apogee","Apogée"],["prix","Prix d’achat"],["achat","Date d’achat"],["domaine","Château / Domaine (A → Z)"]];
const GROUPED=["region","millesime","couleur","gamme","lieu"];
function gKey(v,k){
  if(k==="region")return v.region||"";
  if(k==="millesime")return v.millesime?String(v.millesime):"";
  if(k==="couleur")return v.couleur||"";
  if(k==="gamme")return v.gamme||"";
  if(k==="lieu")return v.lieuId||"";
  return"";
}
function gLabel(k,val){
  if(k==="region")return val||"Sans région";
  if(k==="millesime")return val==="NM"?"Non millésimé":val||"Millésime non indiqué";
  if(k==="couleur")return lab(COUL,val)||"Couleur non indiquée";
  if(k==="gamme")return lab(GAM,val)||"Gamme non indiquée";
  if(k==="lieu")return lieuNom(val)||"Sans lieu de stockage";
  if(k==="cepage")return val;
  if(k==="phase")return lab(PHASES,val);
  if(k==="aboire")return val;
  return val;
}
function gOrder(k,a,b){
  if(!a&&b)return 1;if(a&&!b)return -1;
  if(k==="millesime"){if(a==="NM")return 1;if(b==="NM")return -1;return(+b)-(+a)}
  if(k==="couleur")return COUL.findIndex(x=>x[0]===a)-COUL.findIndex(x=>x[0]===b);
  if(k==="gamme")return GAM.findIndex(x=>x[0]===b)-GAM.findIndex(x=>x[0]===a);
  if(k==="lieu")return coll(lieuNom(a),lieuNom(b));
  return coll(a,b);
}
const byName=(a,b)=>coll(a.appellation||"",b.appellation||"")||coll(a.cuvee||"",b.cuvee||"")||coll(a.domaine||"",b.domaine||"")||String(b.millesime||"").localeCompare(String(a.millesime||""));
const byDom=(a,b)=>coll(a.domaine||"",b.domaine||"")||byName(a,b);
/* Phase de vieillissement d'après l'apogée saisie et l'année en cours (règles de l'utilisateur, 20 déc. 2026).
   Une seule borne saisie : « De » seule → jeunesse avant, apogée ensuite ; « À » seule → apogée jusqu'à, déclin après. */
const YEAR=()=>new Date().getFullYear();
function phase(v){const y=YEAR(),d=+v.apogeeDe||0,a=+v.apogeeA||0;if(!d&&!a)return"";if(d&&y<d)return"jeunesse";if(a&&y>a)return"declin";return"apogee"}
const PHASES=[["jeunesse","Jeunesse"],["apogee","Apogée"],["declin","Déclin"],["","Apogée non renseignée"]];
/* À boire dans les 2 ans : fin d'apogée cette année ou l'an prochain (les vins déjà en déclin sont comptés à part). */
const aBoire=v=>{const a=+v.apogeeA||0,y=YEAR();return a>=y&&a<=y+1};
function matchFilt(v){const f=kst.filt;if(!f)return true;if(f.k==="phase")return phase(v)===f.val;if(f.k==="aboire")return aBoire(v);if(f.k==="cepage")return(v.cepages||[]).some(c=>coll(c.nom,f.val)===0);return gKey(v,f.k)===f.val}
function renderVinList(){
  const sel=$("#ksort");
  if(!sel.options.length)sel.innerHTML=SORTS.map(([k,t])=>`<option value="${k}">${t}</option>`).join("");
  sel.value=kst.sort;
  $("#kfilt").innerHTML=kst.filt?`<button class="fchip" id="kfx">${esc(kst.filt.t)} : ${esc(gLabel(kst.filt.k,kst.filt.val))} <span aria-hidden="true">✕</span><span class="sr">Retirer le filtre</span></button>`:"";
  const q=norm(kst.q.trim());
  const ok=v=>!q||norm([v.domaine,v.cuvee,v.appellation,v.region,v.pays,v.millesime,v.notes,lieuNom(v.lieuId),...(v.cepages||[]).map(c=>c.nom)].join(" ")).includes(q);
  const all=enCave(),list=all.filter(v=>matchFilt(v)&&ok(v)),box=$("#vinList");
  if(!all.length){box.innerHTML=`<div class="empty"><p>Aucune bouteille dans ta cave pour l’instant.</p><button class="btn" data-k="add">Ajouter mon premier vin</button></div>`;return}
  if(!list.length){box.innerHTML=`<div class="empty"><p>Aucun vin ne correspond${kst.q?` à « ${esc(kst.q)} »`:""}.</p></div>`;return}
  const k=kst.sort;
  const extra=v=>k==="apogee"?(apoTxt(v)?"Apogée "+apoTxt(v):"Apogée non indiquée"):k==="prix"?(v.prix!=null?feur(v.prix)+" la bouteille":"Prix non indiqué"):k==="achat"?(v.dateAchat?"Acheté le "+fdate(v.dateAchat):"Date d’achat non indiquée"):"";
  const row=v=>{const x=extra(v),sub=[...vSub(v),x].filter(Boolean).join(" · ");return`<button class="row" data-vin="${esc(v.id)}"><span class="cdot ${esc(v.couleur||"")}"></span><span class="nm">${esc(vTitle(v)||"Vin sans nom")}${sub?`<span class="sub">${esc(sub)}</span>`:""}</span><span class="badge b-qte" aria-label="${pl(reste(v),"bouteille")}">×${reste(v)}</span>${CHEV}</button>`};
  if(GROUPED.includes(k)){
    const groups=new Map();list.forEach(v=>{const g=gKey(v,k);if(!groups.has(g))groups.set(g,[]);groups.get(g).push(v)});
    box.innerHTML=[...groups.keys()].sort((a,b)=>gOrder(k,a,b)).map(g=>{const l=groups.get(g).sort(byName),nb=l.reduce((a,v)=>a+reste(v),0);
      const dot=k==="region"?`<span class="dot" style="background:${rcol(g||"Sans région")}"></span>`:k==="couleur"?`<span class="cdot ${esc(g)}"></span>`:"";
      return`<div class="block"><h2>${dot}${esc(gLabel(k,g))}<span class="n">${pl(nb,"bouteille")}</span></h2><div class="list">${l.map(row).join("")}</div></div>`}).join("");
  }else{
    const s=[...list];
    if(k==="apogee")s.sort((a,b)=>{const x=+a.apogeeA||+a.apogeeDe||1e9,y=+b.apogeeA||+b.apogeeDe||1e9;return x-y||byName(a,b)});
    else if(k==="prix")s.sort((a,b)=>(b.prix??-1)-(a.prix??-1)||byName(a,b));
    else if(k==="achat")s.sort((a,b)=>String(b.dateAchat||"").localeCompare(String(a.dateAchat||""))||byName(a,b));
    else s.sort(byDom);
    box.innerHTML=`<div class="block"><h2>${esc(lab(SORTS,k))}<span class="n">${pl(s.reduce((a,v)=>a+reste(v),0),"bouteille")}</span></h2><div class="list">${s.map(row).join("")}</div></div>`;
  }
}
$("#cvHero").onclick=()=>{kst.filt=null;caveView("list")};
$("#cvBack").onclick=()=>caveView("home");
$("#kq").oninput=e=>{kst.q=e.target.value;renderVinList()};
$("#ksort").onchange=e=>{kst.sort=e.target.value;renderVinList()};
$("#kfilt").addEventListener("click",e=>{if(e.target.closest("#kfx")){kst.filt=null;renderVinList()}});
$("#v-cave").addEventListener("click",e=>{
  const r=e.target.closest("[data-vin]");if(r){vinDetail(r.dataset.vin);return}
  const f=e.target.closest("[data-filt]");if(f){const[k,val,t]=JSON.parse(f.dataset.filt);kst.filt={k,val,t};kst.q="";$("#kq").value="";caveView("list");return}
  const p=e.target.closest("[data-per]");if(p){kst.per=p.dataset.per;renderStats();return}
  const a=e.target.closest("[data-k=add]");if(a)vinForm(null);
});
$("#cvAdd").onclick=()=>vinForm(null);
$("#cvOut").onclick=()=>pickOut();
$("#cvLieux").onclick=()=>lieuxSheet();
$("#cvConso").onclick=()=>consoSheet();

/* ---------- fiche d'un vin ---------- */
function vinDetail(id,refresh){
  const v=vinById(id);if(!v){closeSheet();return}
  openId=id;mode="vin";
  const r=reste(v),so=sortiesOf(id).sort((a,b)=>b.date.localeCompare(a.date));
  const dash='<span style="color:var(--mute)">—</span>';
  const kv=(t,x)=>`<div><dt>${t}</dt><dd>${x||dash}</dd></div>`;
  const ceps=(v.cepages||[]).map(c=>esc(c.nom)+(c.pct!=null?` <span style="color:var(--mute)">${String(c.pct).replace(".",",")} %</span>`:"")).join("<br>");
  const html=head(esc(vTitle(v)||"Vin sans nom"))+
  `<p class="chead">${v.couleur?`<span class="chip kc"><span class="cdot ${esc(v.couleur)}"></span>${esc(lab(COUL,v.couleur))}</span>`:""}<span class="chip kq">${r?pl(r,"bouteille")+" en cave":"Plus en cave"}</span></p>
  <dl class="kv">
    ${kv("Château / Domaine",esc(v.domaine))}${kv("Cuvée",esc(v.cuvee))}${kv("Millésime",esc(milTxt(v)))}
    ${kv("Appellation",esc(v.appellation))}${kv("Région",v.region?`<span class="chip" style="background:${rcol(v.region)}">${esc(v.region)}</span>`:"")}${kv("Pays",esc(v.pays))}
    ${kv("Degré d’alcool",v.degre!=null?esc(String(v.degre).replace(".",","))+" %":"")}${kv("Gamme",esc(lab(GAM,v.gamme)))}${kv("Apogée",esc(apoTxt(v)))}
    ${kv("Cépages",ceps)}
  </dl>
  <dl class="kv">
    ${kv("Bouteilles",`${r} en cave${(+v.quantite||0)!==r?` <span style="color:var(--mute)">sur ${v.quantite} achetée${v.quantite>1?"s":""}</span>`:""}`)}
    ${kv("Lieu de stockage",esc(lieuNom(v.lieuId)))}
    ${kv("Prix d’achat",v.prix!=null?feur(v.prix)+' <span style="color:var(--mute)">la bouteille</span>':"")}
    ${kv("Date d’achat",esc(fdate(v.dateAchat)))}${kv("Lieu d’achat",esc(lab(ACH,v.lieuAchat)))}
    ${kv("Mes notes",esc(v.notes))}
  </dl>
  ${so.length?`<h3 class="sec">Sorties</h3><div class="vis">${so.map(s=>`<div class="vi"><div class="hd"><span class="dt">${esc(fdate(s.date))}</span><span class="badge b-eff">${pl(+s.qte,"bouteille")}</span>${s.score!=null&&s.score!==""?`<span class="badge b-score">${esc(s.score)}/100</span>`:""}</div>${s.note?`<p>${esc(s.note)}</p>`:""}<div class="ops"><button class="btn danger sm" data-k="unout" data-s="${esc(s.id)}">Annuler cette sortie</button></div></div>`).join("")}</div>`:""}
  ${r?'<button class="btn" style="width:100%;margin-bottom:10px" data-k="out">Sortir une bouteille</button>':""}
  <button class="btn ghost" style="width:100%;margin-bottom:10px" data-ac-vin="${esc(v.id)}">Avec quel plat ?</button>
  <div class="foot"><button class="btn ghost" data-k="edit">Modifier</button><button class="btn danger" data-k="del">Supprimer</button></div>`;
  if(refresh&&scrim.classList.contains("on")){const y=sheet.scrollTop;sheet.innerHTML='<div class="grab"></div>'+html;sheet.scrollTop=y}else{openSheet(html);sheet.scrollTop=0}
}

/* ---------- formulaire Ajouter / Modifier un vin ---------- */
function vinForm(v){
  mode="vform";openId=v?v.id:null;
  const y=new Date().getFullYear(),years=[];for(let i=y;i>=1980;i--)years.push(String(i));
  if(v&&v.millesime&&v.millesime!=="NM"&&!years.includes(String(v.millesime)))years.push(String(v.millesime));
  const regs=[...new Set([...REGIONS,...st.dom.map(x=>x.region),...KC().vins.map(x=>x.region)].filter(Boolean))].sort(coll);
  const cepNames=[...new Set([...(typeof CEPAGES!=="undefined"?CEPAGES.map(c=>c.nom):[]),...KC().vins.flatMap(x=>(x.cepages||[]).map(c=>c.nom))].filter(Boolean))].sort(coll);
  const lieux=[...KC().lieux].sort((a,b)=>coll(a.nom,b.nom));
  const seg=(n,L,val,opt)=>`<div class="seg" role="group" aria-labelledby="${n}L" data-seg="${n}"${opt?" data-opt":""}>${L.map(([k,t])=>`<button type="button" data-v="${k}" aria-pressed="${val===k}">${t}</button>`).join("")}</div>`;
  const cepRow=c=>`<div class="cr"><select class="cn" aria-label="Cépage"><option value="">Choisir…</option>${cepNames.map(x=>`<option${c&&c.nom===x?" selected":""}>${esc(x)}</option>`).join("")}<option value="__autre">Autre cépage…</option></select><input class="ca" hidden maxlength="60" placeholder="Nom du cépage" aria-label="Nom du cépage"><input class="cp" inputmode="decimal" maxlength="5" placeholder="%" aria-label="Pourcentage" value="${c&&c.pct!=null?esc(String(c.pct).replace(".",",")):""}"><button type="button" class="x" data-k="cdel" aria-label="Retirer ce cépage">${XI}</button></div>`;
  const dec=x=>x!=null?String(x).replace(".",","):"";
  openSheet(head(v?"Modifier le vin":"Ajouter un vin")+`
  <form id="fVin" novalidate>
    <div class="f"><span class="lbl" id="coulL">Couleur *</span>${seg("coul",COUL,v?.couleur)}</div>
    <label class="f"><span>Château / Domaine *</span><input name="domaine" maxlength="120" value="${esc(v?.domaine)}" autocomplete="off"></label>
    <label class="f"><span>Cuvée</span><input name="cuvee" maxlength="120" value="${esc(v?.cuvee)}" autocomplete="off"></label>
    <label class="f"><span>Millésime</span><select name="mil"><option value="">Choisir…</option><option value="NM"${v?.millesime==="NM"?" selected":""}>Non millésimé</option>${years.map(x=>`<option${String(v?.millesime)===x?" selected":""}>${x}</option>`).join("")}</select></label>
    <label class="f"><span>Appellation</span><input name="appellation" maxlength="120" value="${esc(v?.appellation)}" autocomplete="off" placeholder="Ex. : Saint-Joseph, Pauillac…"></label>
    <label class="f"><span>Région</span><select name="region"><option value="">Choisir…</option>${regs.map(x=>`<option${x===v?.region?" selected":""}>${esc(x)}</option>`).join("")}<option value="__autre">Autre région…</option></select></label>
    <label class="f" id="kAutre" hidden><span>Nom de la région</span><input name="autre" maxlength="60" autocomplete="off"></label>
    <label class="f"><span>Pays</span><input name="pays" maxlength="60" value="${esc(v?v.pays:"France")}" autocomplete="off"></label>
    <div class="f"><span class="lbl">Cépages</span><div id="cepRows">${(v?.cepages||[]).map(cepRow).join("")}</div><button type="button" class="btn ghost sm" data-k="cadd">+ Ajouter un cépage</button></div>
    <div class="two"><label class="f"><span>Degré d’alcool (%)</span><input name="degre" inputmode="decimal" maxlength="5" value="${esc(dec(v?.degre))}" placeholder="13,5"></label>
    <label class="f"><span>Nombre de bouteilles *</span><input name="qte" type="number" inputmode="numeric" min="1" max="9999" value="${esc(v?.quantite??1)}"></label></div>
    <div class="f"><span class="lbl" id="gamL">Gamme</span>${seg("gam",GAM,v?.gamme,1)}</div>
    <div class="f"><span class="lbl">Apogée (années)</span><div class="two"><input name="apoDe" inputmode="numeric" maxlength="4" placeholder="De (ex. 2028)" aria-label="Apogée à partir de" value="${esc(v?.apogeeDe)}"><input name="apoA" inputmode="numeric" maxlength="4" placeholder="À (ex. 2035)" aria-label="Apogée jusqu’à" value="${esc(v?.apogeeA)}"></div></div>
    <label class="f"><span>Lieu de stockage</span><select name="lieu"><option value="">${lieux.length?"Non précisé":"Aucun lieu : ajoute-en dans « Mes lieux de stockage »"}</option>${lieux.map(l=>`<option value="${esc(l.id)}"${l.id===v?.lieuId?" selected":""}>${esc(l.nom)}</option>`).join("")}</select></label>
    <div class="two"><label class="f"><span>Prix d’achat (€)</span><input name="prix" inputmode="decimal" maxlength="9" value="${esc(dec(v?.prix))}" placeholder="par bouteille"></label>
    <label class="f"><span>Date d’achat</span><input type="date" name="dateAchat" value="${esc(v?v.dateAchat||"":today())}"></label></div>
    <div class="f"><span class="lbl" id="achL">Lieu d’achat</span>${seg("ach",ACH,v?.lieuAchat,1)}</div>
    <label class="f"><span>Mes notes</span><textarea name="notes" maxlength="4000">${esc(v?.notes)}</textarea></label>
    <p class="err" id="fErr"></p>
    <div class="foot"><button type="button" class="btn ghost" data-k="${v?"back":"close"}">Annuler</button><button class="btn" type="submit">Enregistrer</button></div>
  </form>`);
  const f=$("#fVin");
  f.region.onchange=()=>{$("#kAutre").hidden=f.region.value!=="__autre";if(f.region.value==="__autre")f.autre.focus()};
  const rows=$("#cepRows");
  rows.addEventListener("change",e=>{const s=e.target.closest(".cn");if(s){const a=s.parentElement.querySelector(".ca");a.hidden=s.value!=="__autre";if(!a.hidden)a.focus()}});
  f.querySelector("[data-k=cadd]").onclick=()=>{rows.insertAdjacentHTML("beforeend",cepRow(null));rows.lastElementChild.querySelector(".cn").focus()};
  rows.addEventListener("click",e=>{const b=e.target.closest("[data-k=cdel]");if(b)b.parentElement.remove()});
  f.onsubmit=async e=>{
    e.preventDefault();const err=$("#fErr"),bad=(m,el)=>{err.textContent=m;el&&el.focus()};
    const pick=n=>f.querySelector(`[data-seg=${n}] [aria-pressed=true]`)?.dataset.v||"";
    const couleur=pick("coul"),domaine=f.domaine.value.trim(),qte=Number(f.qte.value);
    const region=f.region.value==="__autre"?f.autre.value.trim():f.region.value;
    const degre=numIn(f.degre.value),prix=numIn(f.prix.value);
    const yr=s=>{const t=s.trim();if(!t)return"";return/^\d{4}$/.test(t)?+t:NaN};
    const apoDe=yr(f.apoDe.value),apoA=yr(f.apoA.value);
    if(!couleur)return bad("Choisis la couleur du vin.");
    if(!domaine)return bad("Indique le château ou le domaine.",f.domaine);
    if(!Number.isInteger(qte)||qte<1)return bad("Indique un nombre de bouteilles (1 ou plus).",f.qte);
    if(v&&qte<sortis(v))return bad(`Ce vin a déjà ${pl(sortis(v),"bouteille")} sortie${sortis(v)>1?"s":""} : le nombre ne peut pas être plus petit.`,f.qte);
    if(f.region.value==="__autre"&&!region)return bad("Écris le nom de la région, ou choisis-en une dans la liste.",f.autre);
    if(Number.isNaN(degre)||degre!=null&&(degre<0||degre>100))return bad("Le degré d’alcool doit être un nombre entre 0 et 100 (ex. 13,5).",f.degre);
    if(Number.isNaN(prix)||prix!=null&&prix<0)return bad("Le prix doit être un nombre (ex. 25 ou 25,50).",f.prix);
    if(Number.isNaN(apoDe)||Number.isNaN(apoA))return bad("L’apogée s’écrit avec des années à 4 chiffres (ex. 2028).");
    if(apoDe&&apoA&&apoDe>apoA)return bad("Dans l’apogée, la première année doit être avant la seconde.",f.apoDe);
    const cepages=[];let sum=0;
    for(const r of rows.querySelectorAll(".cr")){
      const s=r.querySelector(".cn"),nom=s.value==="__autre"?r.querySelector(".ca").value.trim():s.value,p=numIn(r.querySelector(".cp").value);
      if(!nom){if(r.querySelector(".cp").value.trim())return bad("Choisis le nom du cépage pour chaque pourcentage.",s);continue}
      if(Number.isNaN(p)||p!=null&&(p<=0||p>100))return bad(`Le pourcentage de ${nom} doit être un nombre entre 1 et 100.`,r.querySelector(".cp"));
      if(cepages.some(c=>coll(c.nom,nom)===0))return bad(`${nom} est en double dans les cépages.`,s);
      cepages.push({nom,pct:p});sum+=p||0;
    }
    if(sum>100.001)return bad(`Le total des cépages fait ${String(Math.round(sum*10)/10).replace(".",",")} % : il ne peut pas dépasser 100 %.`);
    const now=new Date().toISOString();
    const obj={...(v||{}),id:v?.id||uid(),couleur,pays:f.pays.value.trim(),appellation:f.appellation.value.trim(),region,domaine,cuvee:f.cuvee.value.trim(),
      millesime:f.mil.value,degre,gamme:pick("gam"),apogeeDe:apoDe||"",apogeeA:apoA||"",cepages,quantite:qte,lieuId:f.lieu.value,notes:f.notes.value.trim(),
      prix:prix==null?null:Math.round(prix*100)/100,dateAchat:f.dateAchat.value,lieuAchat:pick("ach"),createdAt:v?.createdAt||now,updatedAt:now};
    f.querySelector("[type=submit]").disabled=true;
    try{commitCave(withVins(a=>{const i=a.findIndex(x=>x.id===obj.id);if(i<0)a.push(obj);else a[i]=obj;return a}));toast(v?"Vin modifié":pl(qte,"bouteille")+" ajoutée"+(qte>1?"s":""));vinDetail(obj.id,true);sheet.scrollTop=0}
    catch(x){err.textContent="L’enregistrement a échoué. Réessaie.";f.querySelector("[type=submit]").disabled=false}
  };
}

/* ---------- sortir un vin ---------- */
function pickOut(){
  mode="pick";openId=null;
  const l=enCave().sort((a,b)=>coll(a.region||"~",b.region||"~")||byName(a,b));
  openSheet(head("Sortir un vin")+`<input class="search" id="pq" type="search" placeholder="Rechercher un vin…" autocomplete="off" aria-label="Rechercher un vin" style="margin-bottom:12px"><div class="list" id="pList"></div>`);
  const draw=()=>{const q=norm($("#pq").value.trim());
    const m=l.filter(v=>!q||norm([v.domaine,v.cuvee,v.appellation,v.region,v.millesime].join(" ")).includes(q));
    $("#pList").innerHTML=m.length?m.map(v=>`<button class="row" data-k="pick" data-id="${esc(v.id)}"><span class="cdot ${esc(v.couleur||"")}"></span><span class="nm">${esc(vTitle(v))}<span class="sub">${esc([...vSub(v),v.region].filter(Boolean).join(" · "))}</span></span><span class="badge b-qte">×${reste(v)}</span>${CHEV}</button>`).join(""):'<div class="empty" style="border:0">Aucun vin trouvé.</div>'};
  $("#pq").oninput=draw;draw();
}
function outForm(v,fromPick){
  mode="oform";openId=v.id;const r=reste(v);
  openSheet(head("Sortir une bouteille")+`
  <p class="otitle"><span class="cdot ${esc(v.couleur||"")}"></span><b>${esc(vTitle(v))}</b>${vSub(v)[0]?`<br>${esc(vSub(v)[0])}`:""}<br><span>${pl(r,"bouteille")} en cave</span></p>
  <form id="fOut" novalidate>
    <div class="two"><label class="f"><span>Date *</span><input type="date" name="date" value="${today()}"></label>
    <label class="f"><span>Nombre de bouteilles *</span><input type="number" name="qte" inputmode="numeric" min="1" max="${r}" value="1"></label></div>
    <label class="f"><span>Note sur 100 (facultatif)</span><input name="score" type="number" inputmode="numeric" min="0" max="100" placeholder="Ex. : 92"></label>
    <label class="f"><span>Commentaire (facultatif)</span><textarea name="note" maxlength="2000" placeholder="Occasion, impression…"></textarea></label>
    <p class="err" id="fErr"></p>
    <div class="foot"><button type="button" class="btn ghost" data-k="${fromPick?"close":"back"}">Annuler</button><button class="btn" type="submit">Sortir</button></div>
  </form>`);
  const f=$("#fOut");
  f.onsubmit=e=>{e.preventDefault();const err=$("#fErr"),q=Number(f.qte.value);
    if(!f.date.value){err.textContent="Indique la date.";return}
    if(!Number.isInteger(q)||q<1||q>reste(v)){err.textContent=`Indique un nombre entre 1 et ${reste(v)}.`;f.qte.focus();return}
    const sc=f.score.value.trim();
    if(sc&&!(/^\d{1,3}$/.test(sc)&&+sc<=100)){err.textContent="La note doit être un nombre entier de 0 à 100.";f.score.focus();return}
    const s={id:uid(),vinId:v.id,date:f.date.value,qte:q,score:sc===""?null:+sc,note:f.note.value.trim(),createdAt:new Date().toISOString()};
    try{commitCave({...KC(),sorties:[...KC().sorties,s]});toast(q>1?q+" bouteilles sorties":"Bouteille sortie");vinDetail(v.id,true)}
    catch(x){err.textContent="L’enregistrement a échoué. Réessaie."}
  };
}

/* ---------- lieux de stockage ---------- */
function lieuxSheet(){
  mode="lieux";openId=null;
  const l=[...KC().lieux].sort((a,b)=>coll(a.nom,b.nom));
  const nb=id=>enCave().filter(v=>v.lieuId===id).reduce((a,v)=>a+reste(v),0);
  const html=head("Mes lieux de stockage")+`
  <form id="fLieu" class="addl" novalidate><input name="nom" maxlength="80" placeholder="Ex. : Cave à vin, Cellier, Chez mes parents…" aria-label="Nom du nouveau lieu" autocomplete="off"><button class="btn" type="submit">Ajouter</button></form>
  <p class="err" id="fErr"></p>
  ${l.length?`<div class="list">${l.map(x=>`<div class="row"><span class="nm">${esc(x.nom)}<span class="sub">${pl(nb(x.id),"bouteille")}</span></span><button class="btn danger sm" data-k="ldel" data-id="${esc(x.id)}">Enlever</button></div>`).join("")}</div>`:'<div class="empty">Aucun lieu pour l’instant.</div>'}`;
  if(scrim.classList.contains("on")&&mode==="lieux"&&sheet.querySelector("#fLieu"))sheet.innerHTML='<div class="grab"></div>'+html;else openSheet(html);
  const f=$("#fLieu");
  f.onsubmit=e=>{e.preventDefault();const nom=f.nom.value.trim(),err=$("#fErr");
    if(!nom){err.textContent="Écris le nom du lieu.";f.nom.focus();return}
    if(KC().lieux.some(x=>coll(x.nom,nom)===0)){err.textContent="Ce lieu existe déjà.";return}
    try{commitCave({...KC(),lieux:[...KC().lieux,{id:uid(),nom,createdAt:new Date().toISOString()}]});toast("Lieu ajouté");lieuxSheet()}catch(x){err.textContent="L’enregistrement a échoué. Réessaie."}
  };
}

/* ---------- vins consommés ---------- */
function consoSheet(){
  mode="conso";openId=null;
  const so=[...KC().sorties].filter(s=>vinById(s.vinId)).sort((a,b)=>b.date.localeCompare(a.date)||String(b.createdAt).localeCompare(String(a.createdAt)));
  const days=new Map();so.forEach(s=>{if(!days.has(s.date))days.set(s.date,[]);days.get(s.date).push(s)});
  openSheet(head("Vins consommés")+(so.length?[...days].map(([d,l])=>`<div class="block"><h2>${esc(fdate(d))}</h2><div class="list">${l.map(s=>{const v=vinById(s.vinId);return`<button class="row" data-k="open" data-id="${esc(v.id)}"><span class="cdot ${esc(v.couleur||"")}"></span><span class="nm">${esc(vTitle(v))}<span class="sub">${esc([...vSub(v),pl(+s.qte,"bouteille"),s.score!=null&&s.score!==""?s.score+"/100":""].filter(Boolean).join(" · "))}</span></span>${CHEV}</button>`}).join("")}</div></div>`).join(""):'<div class="empty">Aucune bouteille sortie pour l’instant.</div>'));
}

/* Boutons des panneaux de la cave. Écouteur en phase de capture : il passe avant celui des domaines. */
sheet.addEventListener("click",e=>{
  const sb=e.target.closest(".seg[data-opt] button");
  if(sb&&sb.getAttribute("aria-pressed")==="true"){sb.setAttribute("aria-pressed","false");e.stopPropagation();return}
  const b=e.target.closest("[data-k]");if(!b||b.closest("#cepRows")||b.dataset.k==="cadd")return;
  const k=b.dataset.k,v=vinById(openId);
  if(k==="close")closeSheet();
  else if(k==="back"){v?vinDetail(v.id,true):closeSheet()}
  else if(k==="edit"&&v)vinForm(v);
  else if(k==="out"&&v)outForm(v,false);
  else if(k==="pick"){const x=vinById(b.dataset.id);if(x)outForm(x,true)}
  else if(k==="open"){vinDetail(b.dataset.id,true)}
  else if(k==="unout"&&v){const s=KC().sorties.find(x=>x.id===b.dataset.s);if(s)confirmBox("Annuler cette sortie ?",`${pl(+s.qte,"bouteille")} du ${fdate(s.date)} reviendr${s.qte>1?"ont":"a"} dans ta cave.`,()=>{try{commitCave({...KC(),sorties:KC().sorties.filter(x=>x.id!==s.id)});toast("Sortie annulée");vinDetail(v.id,true)}catch(x){toast("L’enregistrement a échoué")}})}
  else if(k==="del"&&v){const n=sortiesOf(v.id).length;confirmBox(`Supprimer « ${vTitle(v)} » ?`,`Le vin${n?` et l’historique de ses sorties`:""} seront supprimés définitivement. Pour un vin bu, utilise plutôt « Sortir une bouteille ».`,()=>{try{commitCave({...KC(),vins:KC().vins.filter(x=>x.id!==v.id),sorties:KC().sorties.filter(x=>x.vinId!==v.id)});closeSheet();toast("Vin supprimé")}catch(x){toast("La suppression a échoué")}})}
  else if(k==="ldel"){const l=KC().lieux.find(x=>x.id===b.dataset.id);if(!l)return;const n=KC().vins.filter(x=>x.lieuId===l.id&&reste(x)>0).reduce((a,x)=>a+reste(x),0);
    confirmBox(`Enlever « ${l.nom} » ?`,n?`${pl(n,"bouteille")} y ${n>1?"sont rangées":"est rangée"}. ${n>1?"Elles resteront":"Elle restera"} dans ta cave, sans lieu de stockage.`:"Aucune bouteille n’y est rangée.",()=>{try{commitCave({...KC(),lieux:KC().lieux.filter(x=>x.id!==l.id),vins:KC().vins.map(x=>x.lieuId===l.id?{...x,lieuId:""}:x)});toast("Lieu enlevé");lieuxSheet()}catch(x){toast("L’enregistrement a échoué")}})}
},true);

/* ---------- graphiques (SVG dessinés ici, sans bibliothèque : marchent hors connexion) ---------- */
const ymd=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
function periods(per){
  const now=new Date(),first=[...KC().vins.map(entreeDate),...KC().sorties.map(s=>s.date)].filter(Boolean).sort()[0];
  let unit,start;
  if(per==="1a"){unit=1;start=new Date(now.getFullYear(),now.getMonth()-11,1)}
  else if(per==="3a"){unit=3;const q=Math.floor(now.getMonth()/3)*3;start=new Date(now.getFullYear(),q-33,1)}
  else{
    const f=first?new Date(+first.slice(0,4),+first.slice(5,7)-1,1):new Date(now.getFullYear(),now.getMonth(),1);
    const months=(now.getFullYear()-f.getFullYear())*12+now.getMonth()-f.getMonth()+1;
    unit=months<=24?1:months<=72?3:12;
    start=unit===12?new Date(f.getFullYear(),0,1):unit===3?new Date(f.getFullYear(),Math.floor(f.getMonth()/3)*3,1):f;
    if(months<6){unit=1;start=new Date(now.getFullYear(),now.getMonth()-5,1)}
  }
  const out=[];
  for(let d=new Date(start);d<=now;d=new Date(d.getFullYear(),d.getMonth()+unit,1)){
    const e=new Date(d.getFullYear(),d.getMonth()+unit,0);
    const label=unit===12?String(d.getFullYear()):unit===3?`T${Math.floor(d.getMonth()/3)+1} ${String(d.getFullYear()).slice(2)}`:d.toLocaleDateString("fr-FR",{month:"short"}).replace(".","")+" "+String(d.getFullYear()).slice(2);
    out.push({from:ymd(d),to:ymd(e),label});
  }
  return out;
}
function series(per){
  const P=periods(per),V=KC().vins,S=KC().sorties.filter(s=>vinById(s.vinId));
  return P.map(p=>{
    const inn=V.filter(v=>{const d=entreeDate(v);return d>=p.from&&d<=p.to}).reduce((a,v)=>a+(+v.quantite||0),0);
    const out=S.filter(s=>s.date>=p.from&&s.date<=p.to).reduce((a,s)=>a+(+s.qte||0),0);
    const stock=V.filter(v=>entreeDate(v)<=p.to).reduce((a,v)=>a+(+v.quantite||0),0)-S.filter(s=>s.date<=p.to).reduce((a,s)=>a+(+s.qte||0),0);
    return{...p,inn,out,stock:Math.max(0,stock)};
  });
}
const niceMax=m=>{if(m<=4)return 4;const raw=m/4,p=Math.pow(10,Math.floor(Math.log10(raw))),f=raw/p,st=(f<=1?1:f<=2?2:f<=2.5?2.5:f<=5?5:10)*p;return Math.ceil(st)*4};
const CW=340,CH=190,PL=30,PR=8,PT=14,PB=26;
function axes(max,n,labels){
  let g="";for(let i=0;i<=4;i++){const v=max*i/4,y=PT+(1-i/4)*(CH-PT-PB);g+=`<line x1="${PL}" x2="${CW-PR}" y1="${y}" y2="${y}" stroke="var(--line)"/><text x="${PL-6}" y="${y+3.5}" text-anchor="end">${Math.round(v)}</text>`}
  const step=Math.ceil(n/5);labels.forEach((l,i)=>{if(n<=6||i%step===0||i===n-1){if(n>6&&i!==n-1&&n-1-i<step)return;g+=`<text x="${l.x>CW-PR-22?CW-PR:l.x}" y="${CH-8}" text-anchor="${l.x>CW-PR-22?"end":"middle"}">${esc(l.t)}</text>`}});
  return g;
}
function lineChart(d){
  const n=d.length,max=niceMax(Math.max(...d.map(x=>x.stock),0)),w=CW-PL-PR,h=CH-PT-PB;
  const X=i=>PL+(n>1?i*w/(n-1):w/2),Y=v=>PT+(1-v/max)*h;
  const pts=d.map((x,i)=>[X(i),Y(x.stock)]),line=pts.map((p,i)=>(i?"L":"M")+p[0].toFixed(1)+" "+p[1].toFixed(1)).join(" ");
  const last=pts[n-1];
  return`<svg class="chart" viewBox="0 0 ${CW} ${CH}" role="img" aria-label="Évolution du stock : ${d.map(x=>x.label+" "+x.stock).join(", ")}">${axes(max,n,d.map((x,i)=>({x:X(i),t:x.label})))}
  <path d="${line} L${X(n-1).toFixed(1)} ${Y(0)} L${X(0).toFixed(1)} ${Y(0)} Z" fill="var(--wine-soft)" opacity=".7"/><path d="${line}" fill="none" stroke="var(--wine)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
  ${n<=12?pts.map(p=>`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.6" fill="var(--wine)"/>`).join(""):""}
  <circle cx="${last[0]}" cy="${last[1]}" r="4.5" fill="var(--card)" stroke="var(--wine)" stroke-width="2.5"/><text x="${last[0]-6}" y="${Math.max(10,last[1]-9)}" text-anchor="end" class="vlab">${d[n-1].stock}</text></svg>`;
}
function barChart(d){
  const n=d.length,max=niceMax(Math.max(...d.map(x=>Math.max(x.inn,x.out)),0)),w=CW-PL-PR,h=CH-PT-PB,gw=w/n,bw=Math.min(13,gw*.36);
  const cx=i=>PL+gw*(i+.5),Y=v=>PT+(1-v/max)*h;let b="";
  d.forEach((x,i)=>{const c=cx(i);
    if(x.inn){b+=`<rect x="${(c-bw-1).toFixed(1)}" y="${Y(x.inn).toFixed(1)}" width="${bw.toFixed(1)}" height="${(Y(0)-Y(x.inn)).toFixed(1)}" rx="2.5" fill="var(--wine)"/>`;if(n<=12)b+=`<text x="${(c-bw/2-1).toFixed(1)}" y="${(Y(x.inn)-3).toFixed(1)}" text-anchor="middle" class="vlab s">${x.inn}</text>`}
    if(x.out){b+=`<rect x="${(c+1).toFixed(1)}" y="${Y(x.out).toFixed(1)}" width="${bw.toFixed(1)}" height="${(Y(0)-Y(x.out)).toFixed(1)}" rx="2.5" fill="#8fb0d6"/>`;if(n<=12)b+=`<text x="${(c+bw/2+1).toFixed(1)}" y="${(Y(x.out)-3).toFixed(1)}" text-anchor="middle" class="vlab s">${x.out}</text>`}
  });
  return`<div class="legend"><span><i style="background:var(--wine)"></i>Entrées</span><span><i style="background:#8fb0d6"></i>Sorties</span></div><svg class="chart" viewBox="0 0 ${CW} ${CH}" role="img" aria-label="Entrées et sorties : ${d.map(x=>`${x.label} ${x.inn} entrées ${x.out} sorties`).join(", ")}">${axes(max,n,d.map((x,i)=>({x:cx(i),t:x.label})))}${b}</svg>`;
}
function donut(items,total,word){
  const R=74,r=46,c=80;let a=-Math.PI/2,p="";
  const pt=(rad,ang)=>[(c+rad*Math.cos(ang)).toFixed(2),(c+rad*Math.sin(ang)).toFixed(2)];
  items.forEach(it=>{const da=it.n/total*Math.PI*2;
    if(items.length===1){p+=`<circle cx="${c}" cy="${c}" r="${(R+r)/2}" fill="none" stroke="${it.col}" stroke-width="${R-r}"/>`;return}
    const b=a+da,l=da>Math.PI?1:0,[x1,y1]=pt(R,a),[x2,y2]=pt(R,b),[x3,y3]=pt(r,b),[x4,y4]=pt(r,a);
    p+=`<path d="M${x1} ${y1}A${R} ${R} 0 ${l} 1 ${x2} ${y2}L${x3} ${y3}A${r} ${r} 0 ${l} 0 ${x4} ${y4}Z" fill="${it.col}" stroke="var(--card)" stroke-width="2"/>`;a=b});
  return`<svg class="donut" viewBox="0 0 160 160" role="img" aria-label="${items.map(i=>esc(i.t)+" "+i.n).join(", ")}">${p}<text x="80" y="80" text-anchor="middle" class="dn">${total}</text><text x="80" y="98" text-anchor="middle" class="dw">${word}</text></svg>`;
}
const perSeg=()=>`<div class="seg per" role="group" aria-label="Période">${[["1a","1 an"],["3a","3 ans"],["max","Tout"]].map(([k,t])=>`<button type="button" data-per="${k}" aria-pressed="${kst.per===k}">${t}</button>`).join("")}</div>`;
const fdata=(k,val,t)=>esc(JSON.stringify([k,val,t]));
function tRows(rows,k,t,unit){
  const max=Math.max(...rows.map(r=>r.n),1);
  return rows.map(r=>`<button class="trow" data-filt="${fdata(k,r.key,t)}">${r.dot||""}<span class="nm">${esc(r.t)}</span><span class="bar"><i style="width:${(r.n/max*100).toFixed(1)}%"></i></span><span class="v">${r.n}</span>${CHEV}</button>`).join("")+(unit?`<p class="cs" style="margin:8px 2px 0">${unit}</p>`:"");
}
function renderStats(){
  const box=$("#cvStats");if(!box)return;
  const V=enCave(),n=V.reduce((a,v)=>a+reste(v),0);
  if(!KC().vins.length){box.innerHTML=`<div class="empty"><p>Ajoute ton premier vin : les graphiques de ta cave apparaîtront ici.</p><button class="btn" data-k="add">Ajouter un vin</button></div>`;return}
  const d=series(kst.per),cnt=(keyf)=>{const m=new Map();V.forEach(v=>{const k=keyf(v);m.set(k,(m.get(k)||0)+reste(v))});return m};
  let h="";
  if(n){
    const pc=new Map();V.forEach(v=>{const p=phase(v);pc.set(p,(pc.get(p)||0)+reste(v))});
    const ab=V.filter(aBoire),nab=ab.reduce((a,v)=>a+reste(v),0),y=YEAR();
    h+=`<div class="card"><h3>Mes bouteilles par phase</h3><p class="cs">D’après l’apogée saisie et l’année ${y}</p><div class="phases">${PHASES.slice(0,3).map(([k,t])=>`<button class="ph ph-${k}" data-filt="${fdata("phase",k,"Phase")}"><b>${pc.get(k)||0}</b><span>${t}</span></button>`).join("")}</div>${pc.get("")?`<button class="trow" data-filt="${fdata("phase","","Phase")}"><span class="nm" style="font-weight:600;color:var(--mute)">${pl(pc.get(""),"bouteille")} sans apogée renseignée</span>${CHEV}</button>`:""}
    <button class="aboire" data-filt="${fdata("aboire",`fin d’apogée en ${y} ou ${y+1}`,"À boire")}"><b>${nab}</b><span class="t">${nab>1?"bouteilles":"bouteille"} à boire dans les 2 ans<span class="sub">${ab.length?pl(ab.length,"vin")+" · fin d’apogée en "+y+" ou "+(y+1):"Aucun vin dont l’apogée finit en "+y+" ou "+(y+1)}</span></span>${CHEV}</button></div>`;
  }
  h+=`<div class="card"><h3>Évolution de mon stock</h3><p class="cs">Bouteilles en cave à la fin de chaque période</p>${perSeg()}${lineChart(d)}</div>`;
  h+=`<div class="card"><h3>Entrées et sorties</h3><p class="cs">Bouteilles par ${kst.per==="1a"?"mois":"période"} · entrée = date d’achat (ou d’ajout dans l’appli)</p>${perSeg()}${barChart(d)}</div>`;
  if(n){
    /* Camembert : couleurs vives et bien distinctes (demande du 17 déc. 2026), attribuées dans l'ordre des parts. */
    const PIE=["#c0475f","#3b7fc4","#e0a526","#3f9e6e","#8a5cc2","#e2733a","#2aa6a6","#d65fa6","#7a8a2e","#8c6a4f"];
    const reg=[...cnt(v=>v.region||"")].map(([key,c])=>({key,n:c,t:key||"Sans région"})).sort((a,b)=>b.n-a.n||coll(a.t,b.t)).map((r,i)=>({...r,col:PIE[i%PIE.length]}));
    h+=`<div class="card"><h3>Mes vins par région</h3><p class="cs">Nombre de bouteilles</p>${donut(reg,n,n>1?"bouteilles":"bouteille")}${tRows(reg.map(r=>({...r,dot:`<span class="dot" style="background:${r.col}"></span>`})),"region","Région")}</div>`;
    const priced=V.filter(v=>v.prix!=null),nb=priced.reduce((a,v)=>a+reste(v),0),val=priced.reduce((a,v)=>a+v.prix*reste(v),0),miss=n-nb;
    h+=`<div class="card"><h3>Valeur de ma cave</h3><p class="cs">D’après les prix d’achat des bouteilles en cave</p><div class="kpis"><div class="kpi"><b>${feur(val)}</b><span>Valeur d’achat</span></div><div class="kpi"><b>${nb?feur(val/nb):"—"}</b><span>Prix moyen d’une bouteille</span></div></div>${miss?`<p class="cs" style="margin:10px 2px 0">${pl(miss,"bouteille")} sans prix ${miss>1?"ne sont pas comptées":"n’est pas comptée"}.</p>`:""}</div>`;
    const cc=cnt(v=>v.couleur||"");
    h+=`<div class="card"><h3>Mes vins par couleur</h3><p class="cs">Nombre de bouteilles</p><div class="coul">${COUL.map(([k,t])=>`<button class="ck" data-filt="${fdata("couleur",k,"Couleur")}">${bottle(k)}<span><b>${cc.get(k)||0}</b>${t}</span></button>`).join("")}</div>${cc.get("")?`<p class="cs" style="margin:10px 2px 0">${pl(cc.get(""),"bouteille")} sans couleur.</p>`:""}</div>`;
    const gc=cnt(v=>v.gamme||"");
    h+=`<div class="card"><h3>Mes vins par gamme</h3><p class="cs">Nombre de bouteilles</p>${tRows([...GAM].reverse().map(([k,t])=>({key:k,t,n:gc.get(k)||0})).concat(gc.get("")?[{key:"",t:"Gamme non indiquée",n:gc.get("")}]:[]),"gamme","Gamme")}</div>`;
    const cm=new Map();V.forEach(v=>(v.cepages||[]).forEach(c=>{const k=[...cm.keys()].find(x=>coll(x,c.nom)===0)||c.nom;cm.set(k,(cm.get(k)||0)+1)}));
    const cr=[...cm].map(([key,c])=>({key,t:key,n:c})).sort((a,b)=>b.n-a.n||coll(a.t,b.t));
    h+=`<div class="card"><h3>Mes vins par cépage</h3><p class="cs">Nombre de vins (références) contenant ce cépage</p>${cr.length?tRows(cr,"cepage","Cépage"):'<p class="cs">Aucun cépage renseigné pour l’instant.</p>'}</div>`;
    const mc=cnt(v=>v.millesime?String(v.millesime):"");
    const mr=[...mc].map(([key,c])=>({key,t:key==="NM"?"Non millésimé":key||"Non indiqué",n:c})).sort((a,b)=>gOrder("millesime",a.key,b.key));
    h+=`<div class="card"><h3>Mes vins par millésime</h3><p class="cs">Nombre de bouteilles</p>${tRows(mr,"millesime","Millésime")}</div>`;
  }
  const lastIn=[...KC().vins].sort((a,b)=>entreeDate(b).localeCompare(entreeDate(a))||String(b.createdAt).localeCompare(String(a.createdAt))).slice(0,5);
  const lastOut=[...KC().sorties].filter(s=>vinById(s.vinId)).sort((a,b)=>b.date.localeCompare(a.date)||String(b.createdAt).localeCompare(String(a.createdAt))).slice(0,5);
  const li=(v,date,q)=>`<button class="row" data-vin="${esc(v.id)}"><span class="cdot ${esc(v.couleur||"")}"></span><span class="nm">${esc(vTitle(v))}<span class="sub">${esc([...vSub(v),fdate(date),pl(q,"bouteille")].filter(Boolean).join(" · "))}</span></span>${CHEV}</button>`;
  h+=`<div class="card"><h3>Mes dernières entrées</h3><div class="list flat">${lastIn.map(v=>li(v,entreeDate(v),+v.quantite||0)).join("")}</div></div>`;
  h+=`<div class="card"><h3>Mes dernières sorties</h3>${lastOut.length?`<div class="list flat">${lastOut.map(s=>li(vinById(s.vinId),s.date,+s.qte)).join("")}</div>`:'<p class="cs">Aucune sortie pour l’instant.</p>'}</div>`;
  box.innerHTML=h;
}

/* ---------- import d'un export Viniou (CSV « journal » : une ligne par entrée ou sortie) ----------
   Règles validées par l'utilisateur le 17 déc. 2026 : voir CLAUDE.md section 5 quater.
   Rien n'est enregistré avant la confirmation. Un vin déjà importé (même Identifiant Viniou) n'est pas recréé :
   seuls ses mouvements nouveaux sont ajoutés. */
function parseCSV(txt,sep){
  txt=txt.replace(/^\uFEFF/,"");const rows=[];let row=[],f="",q=false;
  for(let i=0;i<txt.length;i++){const c=txt[i];
    if(q){if(c==='"'){if(txt[i+1]==='"'){f+='"';i++}else q=false}else f+=c;continue}
    if(c==='"')q=true;else if(c===sep){row.push(f);f=""}
    else if(c==="\n"||c==="\r"){if(c==="\r"&&txt[i+1]==="\n")i++;row.push(f);rows.push(row);row=[];f=""}
    else f+=c}
  if(f!==""||row.length){row.push(f);rows.push(row)}
  return rows.filter(r=>r.some(x=>x.trim()!==""));
}
const VN_COUL=t=>{const x=norm(t);return x.startsWith("rouge")?"rouge":x.startsWith("blanc")?"blanc":x.startsWith("rose")?"rose":x.includes("fferv")||x.includes("petill")?"effervescent":""};
const VN_ACH=t=>{const x=norm(t);return x.includes("propri")||x.includes("domaine")?"domaine":x.includes("salon")?"salon":x.includes("internet")||x.includes("web")?"internet":x.includes("cavist")?"caviste":""};
const VN_REG=t=>{const r=t.trim();return norm(r)==="languedoc"?"Languedoc-Roussillon":r};
const vnDate=t=>{const m=String(t).trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);return m?`${m[3]}-${m[2].padStart(2,"0")}-${m[1].padStart(2,"0")}`:""};
function viniouPlan(txt){
  const rows=parseCSV(txt,";");if(rows.length<2)return{err:"Le fichier est vide."};
  const H=rows[0].map(h=>h.trim()),ix=n=>H.indexOf(n);
  const need=["Date","Type","Quantité","Identifiant","Domaine ou Château"];
  const miss=need.filter(n=>ix(n)<0);
  if(miss.length)return{err:"Ce fichier ne ressemble pas à un export « journal » de Viniou (colonnes absentes : "+miss.join(", ")+")."};
  const g=(r,n)=>{const i=ix(n);return i<0?"":String(r[i]??"").trim()};
  const bad=[],by=new Map();
  rows.slice(1).forEach((r,k)=>{
    const id=g(r,"Identifiant"),type=norm(g(r,"Type")),date=vnDate(g(r,"Date")),qte=Number(g(r,"Quantité"));
    if(!id||!date||!Number.isInteger(qte)||qte<1||(type!=="entree"&&type!=="sortie")){bad.push(k+2);return}
    if(!by.has(id))by.set(id,[]);by.get(id).push({r,type,date,qte});
  });
  const C0=KC(),plan={nv:[],add:[],sorties:[],bad,skipped:0,multi:0};
  for(const [id,mv] of by){
    const ent=mv.filter(m=>m.type==="entree"),out=mv.filter(m=>m.type==="sortie");
    // clé de chaque mouvement : identifiant + type + date + quantité + rang (pour deux lignes identiques)
    const seen=new Map(),key=m=>{const b=[id,m.type,m.date,m.qte].join("|"),n=(seen.get(b)||0)+1;seen.set(b,n);return b+"|"+n};
    mv.forEach(m=>m.key=key(m));
    const ex=C0.vins.find(v=>v.viniouId===id),src=(ent[0]||out[0]).r;
    const done=new Set([...(ex?.viniouCles||[]),...C0.sorties.filter(s=>s.viniouCle).map(s=>s.viniouCle)]);
    const newEnt=ent.filter(m=>!done.has(m.key)),newOut=out.filter(m=>!done.has(m.key));
    if(!newEnt.length&&!newOut.length){plan.skipped++;continue}
    if(ent.length>1)plan.multi++;
    let vin;
    if(ex){vin={...ex,quantite:(+ex.quantite||0)+newEnt.reduce((a,m)=>a+m.qte,0),viniouCles:[...(ex.viniouCles||[]),...newEnt.map(m=>m.key)]};plan.add.push(vin)}
    else{
      const prix=numIn(g(src,"Prix Achat Unitaire (€)")),mil=g(src,"Année du Millésime"),chez=g(src,"Lieu Achat");
      const dates=ent.map(m=>m.date).sort();
      vin={id:uid(),viniouId:id,viniouCles:newEnt.map(m=>m.key),couleur:VN_COUL(g(src,"Couleur du Vin"))||(norm(g(src,"Type de Vin")).includes("fferv")?"effervescent":""),
        pays:g(src,"Pays d'origine"),appellation:g(src,"Appellation"),region:VN_REG(g(src,"Région Viticole")),domaine:g(src,"Domaine ou Château"),cuvee:g(src,"Nom de la Cuvée"),
        millesime:/^\d{4}$/.test(mil)?mil:"",degre:null,gamme:"",apogeeDe:"",apogeeA:"",cepages:[],quantite:newEnt.reduce((a,m)=>a+m.qte,0),lieuId:"",
        notes:chez?"Acheté chez : "+chez:"",prix:prix==null||Number.isNaN(prix)?null:Math.round(prix*100)/100,dateAchat:dates[0]||"",lieuAchat:VN_ACH(g(src,"Type Achat")),
        createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()};
      plan.nv.push(vin);
    }
    // sorties plus nombreuses que les entrées connues (vin acheté avant la période exportée) : on complète le stock pour ne pas passer sous zéro
    const tot=sortis(ex||{id:"__"})+newOut.reduce((a,m)=>a+m.qte,0);
    if(vin.quantite<tot)vin.quantite=tot;
    newOut.forEach(m=>plan.sorties.push({id:uid(),vinId:vin.id,date:m.date,qte:m.qte,score:null,note:g(m.r,"Commentaire Sortie"),viniouCle:m.key,createdAt:new Date().toISOString()}));
  }
  plan.bouteilles=plan.nv.reduce((a,v)=>a+v.quantite,0)+plan.add.reduce((a,v)=>a+v.quantite-(+KC().vins.find(x=>x.id===v.id).quantite||0),0);
  plan.sortis=plan.sorties.reduce((a,s)=>a+s.qte,0);
  return plan;
}
function importSheet(){
  mode="import";openId=null;
  const lieux=[...KC().lieux].sort((a,b)=>coll(a.nom,b.nom));
  openSheet(head("Importer depuis Viniou")+`
  <div class="cbox" style="margin-bottom:14px"><p>Dans Viniou, exporte ton <b>journal</b> (fichier CSV), puis choisis-le ici. Rien n’est enregistré avant que tu confirmes.</p><p class="nr">Le degré, la gamme, l’apogée et les cépages ne sont pas dans l’export : tu pourras les compléter dans chaque fiche.</p></div>
  <label class="f"><span>Fichier CSV</span><input type="file" id="vnFile"></label>
  <div id="vnOut"></div>`);
  $("#vnFile").onchange=async e=>{
    const file=e.target.files[0],out=$("#vnOut");if(!file)return;
    let txt;try{txt=await file.text()}catch(x){out.innerHTML='<p class="err">Impossible de lire ce fichier.</p>';return}
    const p=viniouPlan(txt);
    if(p.err){out.innerHTML=`<p class="err">${esc(p.err)}</p>`;return}
    const nothing=!p.nv.length&&!p.add.length&&!p.sorties.length;
    out.innerHTML=`<div class="kv"><div><dt>Vins nouveaux</dt><dd>${p.nv.length}</dd></div><div><dt>Vins déjà là, complétés</dt><dd>${p.add.length}</dd></div><div><dt>Bouteilles entrées</dt><dd>${p.bouteilles}</dd></div><div><dt>Bouteilles sorties</dt><dd>${p.sortis}</dd></div><div><dt>Déjà importés</dt><dd>${p.skipped}</dd></div></div>
    ${p.bad.length?`<p class="nr">Ligne${p.bad.length>1?"s":""} ignorée${p.bad.length>1?"s":""} car incomplète${p.bad.length>1?"s":""} : ${p.bad.join(", ")}.</p>`:""}
    ${p.multi?`<p class="nr">${pl(p.multi,"vin")} acheté${p.multi>1?"s":""} en plusieurs fois : la date d’achat retenue est la plus ancienne.</p>`:""}
    ${nothing?'<p class="cs">Rien de nouveau dans ce fichier : tout est déjà dans ta cave.</p>':`
    ${p.nv.length?`<label class="f"><span>Ranger les nouveaux vins dans</span><select id="vnLieu"><option value="">${lieux.length?"Aucun lieu pour l’instant":"Aucun lieu (crée-en dans « Mes lieux de stockage »)"}</option>${lieux.map(l=>`<option value="${esc(l.id)}">${esc(l.nom)}</option>`).join("")}</select></label>`:""}
    <h3 class="sec">Aperçu</h3><div class="list" style="margin-bottom:14px">${[...p.nv,...p.add].slice(0,8).map(v=>`<div class="row"><span class="cdot ${esc(v.couleur)}"></span><span class="nm">${esc(vTitle(v))}<span class="sub">${esc([...vSub(v),v.region].filter(Boolean).join(" · "))}</span></span></div>`).join("")}${p.nv.length+p.add.length>8?`<div class="row"><span class="nm sub">… et ${p.nv.length+p.add.length-8} autres</span></div>`:""}</div>
    <div class="foot"><button type="button" class="btn ghost" data-k="close">Annuler</button><button type="button" class="btn" id="vnGo">Importer</button></div>`}`;
    const go=$("#vnGo");if(!go)return;
    go.onclick=()=>{
      const lieu=$("#vnLieu")?.value||"";p.nv.forEach(v=>v.lieuId=lieu);
      const c=KC(),vins=c.vins.map(v=>p.add.find(a=>a.id===v.id)||v).concat(p.nv);
      try{commitCave({...c,vins,sorties:[...c.sorties,...p.sorties]});closeSheet();toast(`Import terminé : ${pl(p.nv.length,"vin")} ajouté${p.nv.length>1?"s":""}`)}
      catch(x){toast("L’enregistrement a échoué. Rien n’a été importé.")}
    };
  };
}
$("#cvImport").onclick=()=>importSheet();

/* ---------- onglet Dégustation ----------
   Cinq rubriques demandées le 23 déc. 2026, à compléter une par une.
   Pour en construire une : lui donner une fonction `rendu` qui retourne le HTML de sa page.
   Tant qu'elle n'en a pas, la rubrique affiche « À compléter ». */
const DEG=[
  {id:"notes",nom:"Mes dégustations",desc:"Mes vins dégustés, avec une fiche de dégustation",fond:"--lav",rendu:()=>dgListe(),
   ico:'<path d="M9 5h14l5 5v17H9z"/><path d="M23 5v5h5M13 15h10M13 19h10M13 23h6"/>'},
  {id:"exercices",nom:"Exercices de dégustation",desc:"Pour m’entraîner",fond:"--sage",rendu:()=>exoPage(),sous:()=>exoActif(),
   ico:'<path d="M5 8h9l-.8 6a3.7 3.7 0 0 1-7.4 0zM9.5 18v7M6.5 26h6M18 8h9l-.8 6a3.7 3.7 0 0 1-7.4 0zM22.5 18v7M19.5 26h6"/>'},
  {id:"terroirs",nom:"Les terroirs et leur impact",desc:"Ce que le terroir change dans le vin",fond:"--gold",rendu:()=>terPage(),
   ico:'<path d="M4 14c5-6 9-6 13-2s7 3 11-1M4 20c5-4 9-4 13-1s7 2 11-1M4 26c5-3 9-3 13-1s7 1 11-1"/>'},
  {id:"elevages",nom:"Les élevages et leur impact",desc:"De la vendange à la bouteille, et ce que chaque choix change",fond:"--wine-soft",rendu:()=>elvPage(),
   ico:'<path d="M9 5h14c3 7 3 15 0 22H9C6 20 6 12 9 5zM7.3 11h17.4M7.3 21h17.4M16 5v22"/>'},
  {id:"art",nom:"L’art de la dégustation",desc:"Les étapes, les gestes et le vocabulaire",fond:"--sky",rendu:()=>artPage(),
   ico:'<path d="M10 4h12l-1 9a5 5 0 0 1-10 0zM10.6 10h10.8M16 18v9M11 28h10"/>'}
];
const degIco=d=>`<span class="dgi" style="background:var(${d.fond})"><svg viewBox="0 0 32 32" aria-hidden="true">${d.ico}</svg></span>`;
let degCur="";
function degView(id,surPlace){
  degCur=id;
  const d=DEG.find(x=>x.id===id),home=$("#degHome"),page=$("#degPage"),s=d&&d.sous&&d.sous();
  home.hidden=!!d;page.hidden=!d;
  if(d)page.innerHTML=`${s?`<button class="cvback" data-exo="">‹ ${d.nom}</button>`:'<button class="cvback" data-deg="">‹ La dégustation</button>'}<div class="dgh">${degIco(s||d)}<h2>${(s||d).nom}</h2></div>${d.rendu?d.rendu():`<div class="empty"><p><b>À compléter</b></p><p>${d.desc}.</p></div>`}`;
  else home.innerHTML=`<div class="list">${DEG.map(x=>`<button class="row dgr" data-deg="${x.id}">${degIco(x)}<span class="nm">${x.nom}<span class="sub">${x.id==="notes"&&st.deg.length?pl(st.deg.length,"dégustation"):x.desc}</span>${x.rendu?"":'<span class="badge dgb">À compléter</span>'}</span>${CHEV}</button>`).join("")}</div>`;
  if(!surPlace)window.scrollTo(0,0);
}
$("#v-degustation").addEventListener("click",e=>{const b=e.target.closest("[data-deg]");if(b){exoCur="";degView(b.dataset.deg)}});

/* ---------- Mes dégustations ----------
   Fiche validée par l'utilisateur le 23 déc. 2026 (CLAUDE.md, section 5 octies).
   Les champs propres à un type de vin ne sont affichés que pour ce type, et retirés à l'enregistrement sinon. */
const DG_TEINTES={
  rouge:[["violace","Violacé","#6b1f4f"],["rubis","Rubis","#9b1b3a"],["grenat","Grenat","#7d1f26"],["tuile","Tuilé","#a2492f"],["brun","Brun","#6a3b24"]],
  blanc:[["jaunevert","Jaune-vert","#dfe79a"],["paille","Jaune paille","#efdc82"],["or","Or","#e3b944"],["ambre","Ambré","#cb8a32"],["brunb","Brun","#8f5a2b"]],
  rose:[["rose","Rose","#f09fb1"],["saumon","Saumon","#f3a184"],["orange","Orangé","#e99a58"]]
};
DG_TEINTES.effervescent=[...DG_TEINTES.blanc.slice(0,4),...DG_TEINTES.rose.slice(0,2)];
const DG_SUCRE={
  blanc:[["sec","Sec"],["demisec","Demi-sec"],["moelleux","Moelleux"],["liquoreux","Liquoreux"]],
  rose:[["sec","Sec"],["demisec","Demi-sec"],["moelleux","Moelleux"]],
  effervescent:[["brutnature","Brut nature"],["extrabrut","Extra-brut"],["brut","Brut"],["extradry","Extra-dry"],["secm","Sec"],["demisecm","Demi-sec"],["doux","Doux"]]
};
const DG_ON=[["oui","Oui"],["non","Non"]];
const DG_LIMP=[["limpide","Limpide"],["trouble","Trouble"]];
const DG_ETAT=[["net","Net"],["defaut","Défaut"]];
const DG_BULLES=[["fines","Fines"],["moyennes","Moyennes"],["grossieres","Grossières"]];
const DG_MOUSSE=[["fine","Fine"],["cremeuse","Crémeuse"],["agressive","Agressive"]];
const DG_TANTYPE=[["fondus","Fondus"],["souples","Souples"],["fermes","Fermes"],["rugueux","Rugueux"]];
const DG_DEFAUTS=["Bouchon","Oxydé","Réduit","Acétique","Moisi, terreux","Animal"];
const DG_QUAL=[["defectueux","Défectueux"],["mediocre","Médiocre"],["correct","Correct"],["bon","Bon"],["tresbon","Très bon"],["exceptionnel","Exceptionnel"]];
const DG_POT=[["boire","À boire"],["garder","À garder"],["vieux","Trop vieux"]];
/* Échelles : [champ, nom, mots du plus faible au plus fort] */
const DG_ECH={
  robe:["Intensité de la couleur",["Pâle","Moyenne","Profonde"]],
  nezInt:["Intensité du nez",["Discrète","Légère","Moyenne","Marquée","Très intense"]],
  acidite:["Acidité",["Faible","Légère","Moyenne","Vive","Très vive"]],
  tanins:["Tanins",["Faibles","Légers","Moyens","Marqués","Puissants"]],
  alcool:["Alcool",["Faible","Léger","Moyen","Chaleureux","Brûlant"]],
  corps:["Corps",["Léger","Plutôt léger","Moyen","Ample","Puissant"]],
  boucheInt:["Intensité des arômes en bouche",["Discrète","Légère","Moyenne","Marquée","Très intense"]],
  longueur:["Longueur",["Courte","Assez courte","Moyenne","Longue","Très longue"]]
};
/* Familles d'arômes : [nom, types de vin concernés ("" = tous), arômes, couleur sur la roue]. Tout autre arôme s'ajoute à la main.
   Les 54 arômes du coffret Le Nez du Vin y sont tous (demande du 27 déc. 2026, familles inchangées), et chaque type de vin
   y a accès : les familles hors de sa roue sont proposées sous la roue. Les arômes d'évolution du coffret sont donc dans les deux « Évolution ». */
const DG_AROMES=[
  ["Fruits rouges","rouge rose effervescent",["Fraise","Framboise","Cerise","Groseille"],"#f6cdd6"],
  ["Fruits noirs","rouge",["Cassis","Mûre","Myrtille","Prune"],"#dccbe8"],
  ["Agrumes","blanc rose effervescent",["Citron","Pamplemousse","Orange","Zeste"],"#faeeb0"],
  ["Fruits blancs","blanc effervescent",["Pomme","Poire","Coing","Muscat"],"#e6efc0"],
  ["Fruits à noyau","blanc rose effervescent",["Pêche","Abricot","Nectarine","Amande (noyau)"],"#fbdcc0"],
  ["Fruits exotiques","blanc rose",["Ananas","Banane","Litchi","Mangue","Melon","Fruit de la passion"],"#fbe3a6"],
  ["Fleurs","",["Violette","Rose","Acacia","Aubépine","Tilleul","Fleurs blanches"],"#f8dcec"],
  ["Végétal et herbes","",["Poivron vert","Bourgeon de cassis","Buis","Herbe coupée","Foin coupé","Menthe","Thym","Garrigue","Pin"],"#d3e8cf"],
  ["Épices","",["Poivre","Réglisse","Clou de girofle","Cannelle","Safran"],"#f3d2bd"],
  ["Minéral","blanc rose effervescent",["Pierre à fusil","Craie","Iode"],"#dbe3ec"],
  ["Levure et lait","blanc rose effervescent",["Brioche","Pain","Beurre","Crème","Lie de vin"],"#f7ecd6"],
  ["Bois","rouge blanc effervescent",["Vanille","Cèdre","Pain grillé","Note fumée","Café","Chocolat","Caramel","Amande grillée","Noisette grillée","Noix de coco"],"#e6d5c3"],
  ["Évolution","rouge",["Cuir","Musc","Sous-bois","Champignon","Truffe","Tabac","Pruneau","Noix","Miel"],"#e3dace"],
  ["Évolution","blanc effervescent",["Miel","Noix","Fruits secs","Cire","Pétrole","Champignon","Truffe","Pruneau","Cuir","Musc"],"#e3dace"]
];
/* Anciens noms de la roue, remplacés par ceux du coffret : repris à l'ouverture d'une fiche pour garder la part allumée. */
const DG_AR_ANCIENS={"Poivron":"Poivron vert","Fumé":"Note fumée","Toasté":"Pain grillé"};
const DG_PICTO={
  vin:'<path d="M13 3h6v7c0 3 3 4 3 8v11H10V18c0-4 3-5 3-8zM10 20h12"/>',
  oeil:'<path d="M3 16c4-6 8-8.5 13-8.5S25 10 29 16c-4 6-8 8.5-13 8.5S7 22 3 16z"/><circle cx="16" cy="16" r="4.5"/>',
  nez:'<path d="M18 4c0 7-8 11-8 16 0 2.5 2 4 4.5 3.5 1 3.5 5.5 4 8 1.5M16.5 20.5c1-1.5 3-1.5 4 0"/>',
  bouche:'<path d="M3 16c4-3 7-7 10-7 1.5 0 2 1 3 1s1.5-1 3-1c3 0 6 4 10 7-4 5-8 8-13 8S7 21 3 16zM3 16c5 1 8 1.5 13 1.5S24 17 29 16"/>',
  fin:'<path d="M16 4l3.700 7.600 8.300 1.200-6 5.900 1.400 8.300L16 23l-7.400 4 1.400-8.300-6-5.900 8.300-1.200z"/>'
};
const dgPicto=k=>`<svg class="dgpic" viewBox="0 0 32 32" aria-hidden="true">${DG_PICTO[k]}</svg>`;
const DGK="dicoVin.brouillonDegustation"; // dégustation commencée mais pas encore enregistrée
const dgBrouillon={
  lire(){try{const d=JSON.parse(localStorage.getItem(DGK));return d&&typeof d==="object"&&!Array.isArray(d)?d:null}catch(e){return null}},
  ecrire(d){try{localStorage.setItem(DGK,JSON.stringify(d))}catch(e){}},
  effacer(){try{localStorage.removeItem(DGK)}catch(e){}}
};
let dgTri="date",dg=null; // dg : dégustation en cours de saisie
const degById=id=>st.deg.find(d=>d.id===id);
/* Champs absents de la fiche rapide */
const DG_OBS=["teinte","robe","limpidite","bulles","etat","nezInt","aromes","sucre","acidite","tanins","tanType","mousse","alcool","corps","boucheInt","longueur","boucheTxt","qualite","potentiel","plat","racheter"];
const dgTeinte=d=>(DG_TEINTES[d.couleur]||[]).find(t=>t[0]===d.teinte);
function commitDeg(deg,cave){
  const avant=st.deg;st.deg=deg;
  if(!store.write(st.dom,st.vis,cave)){st.deg=avant;throw new Error("save")}
  if(cave)st.cave=cave;
  render();
}
/* Verre dessiné avec la teinte et l'intensité choisies */
function dgVerre(d){
  const t=dgTeinte(d),c=t?t[2]:CCOL[d.couleur]||"var(--line)",o=[.8,.5,.78,1][d.robe||0];
  const b=d.couleur==="effervescent"?'<g fill="none" stroke="#fff" stroke-width="1.4" opacity=".9"><circle cx="34" cy="50" r="2.4"/><circle cx="44" cy="40" r="2"/><circle cx="52" cy="54" r="2.6"/><circle cx="41" cy="60" r="1.8"/><circle cx="56" cy="42" r="1.8"/></g>':"";
  return`<svg class="dgv" viewBox="0 0 90 130" aria-hidden="true"><path d="M20 34h50l1 8c1 18-10 30-26 30S18 60 19 42z" fill="${c}" opacity="${o}"/>${b}<path d="M24 6h42l5 36c1 18-10 30-26 30S18 60 19 42z" fill="none" stroke="var(--mute)" stroke-width="2.4" stroke-linejoin="round"/><path d="M45 72v44M27 118h36" stroke="var(--mute)" stroke-width="2.4" stroke-linecap="round"/></svg>`;
}

/* --- liste --- */
function dgListe(){
  const l=[...st.deg].sort(dgTri==="note"?(a,b)=>b.note-a.note||b.date.localeCompare(a.date):(a,b)=>b.date.localeCompare(a.date)||String(b.createdAt).localeCompare(String(a.createdAt)));
  const br=dgBrouillon.lire();
  return`<button class="btn" style="width:100%;margin-bottom:14px" data-dga="new"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>Nouvelle dégustation</button>
  ${br?`<button class="aboire" style="margin:0 0 14px" data-dga="new"><span class="t">Dégustation en cours<span class="sub">${esc(vTitle(br)||"Vin à préciser")} · appuie pour reprendre</span></span>${CHEV}</button>`:""}
  ${l.length?`${l.length>1?`<div class="seg" role="group" aria-label="Trier mes dégustations" style="margin-bottom:12px"><button data-tri="date" aria-pressed="${dgTri==="date"}">Plus récentes</button><button data-tri="note" aria-pressed="${dgTri==="note"}">Meilleures notes</button></div>`:""}
  <div class="list">${l.map(d=>`<button class="row" data-dgo="${esc(d.id)}"><span class="cdot ${esc(d.couleur)}"></span><span class="nm">${esc(vTitle(d))}<span class="sub">${esc([...vSub(d),fdate(d.date)].filter(Boolean).join(" · "))}</span></span><span class="dgn"><b>${esc(d.note)}</b>/100</span>${CHEV}</button>`).join("")}</div>`
  :'<div class="empty"><p>Aucune dégustation pour l’instant.</p></div>'}`;
}
$("#degPage").addEventListener("click",e=>{
  const t=e.target.closest("[data-tri]"),o=e.target.closest("[data-dgo]"),a=e.target.closest("[data-dga]");
  if(t){dgTri=t.dataset.tri;dgRafraichir()}
  else if(o)dgDetail(o.dataset.dgo);
  else if(a)dgNouvelle();
});
function dgRafraichir(){if(!$("#degPage").hidden&&degCur)degView(degCur,true);else if(!$("#degHome").hidden)degView("",true)}

/* --- fiche enregistrée --- */
const dgPoints=(f,v)=>{const[n,m]=DG_ECH[f];return`<div class="dgp"><span>${n}</span><i role="img" aria-label="${v} sur ${m.length}">${m.map((_,i)=>`<u class="${i===v-1?"on":""}"></u>`).join("")}</i><b>${m[v-1]}</b></div>`};
function dgDetail(id,refresh){
  const d=degById(id);if(!d){closeSheet();return}
  openId=id;mode="deg";
  const kv=(t,x)=>x?`<div><dt>${t}</dt><dd>${x}</dd></div>`:"";
  const bloc=(t,x,p="")=>x||p?`<h3 class="sec dgh3">${t}</h3>${p?`<div class="cbox dgps">${p}</div>`:""}${x?`<dl class="kv">${x}</dl>`:""}`:"";
  const pts=(...f)=>f.filter(k=>d[k]).map(k=>dgPoints(k,d[k])).join("");
  const ar=(d.aromes||[]).map(a=>`<span class="dgc">${esc(a)}</span>`).join("");
  const T=dgTeinte(d);
  const html=head(esc(vTitle(d)))+
  `<div class="dgtop">${dgVerre(d)}<div><p class="dgbig"><b>${esc(d.note)}</b>/100</p>${d.qualite?`<span class="badge b-score">${esc(lab(DG_QUAL,d.qualite))}</span>`:""}<p class="cs" style="margin:8px 0 0">${esc(lab(COUL,d.couleur))} · dégusté le ${esc(fdate(d.date))}${d.rapide?" · fiche rapide":""}</p></div></div>
  <dl class="kv">${kv("Domaine",esc(d.domaine))}${kv("Millésime",esc(milTxt(d)))}${kv("Région",d.region?`<span class="chip" style="background:${rcol(d.region)}">${esc(d.region)}</span>`:"")}${kv("Cépages",esc(d.cepages))}${kv("Lieu, occasion",esc(d.lieu))}${kv("À l’aveugle",esc(lab(DG_ON,d.aveugle)))}</dl>
  ${bloc("L’œil"+dgPicto("oeil"),kv("Limpidité",esc(lab(DG_LIMP,d.limpidite)))+kv("Teinte",T?`<span class="dot" style="background:${T[2]};display:inline-block;margin-right:8px"></span>${T[1]}`:"")+kv("Bulles",esc(lab(DG_BULLES,d.bulles))),pts("robe"))}
  ${bloc("Le nez"+dgPicto("nez"),kv("État",d.etat==="defaut"?"Défaut"+(d.defauts?.length?" : "+esc(d.defauts.join(", ")):""):esc(lab(DG_ETAT,d.etat)))+kv("Arômes",ar&&`<span class="dgcs">${ar}</span>`),pts("nezInt"))}
  ${bloc("La bouche"+dgPicto("bouche"),kv("Sucre",esc(lab(DG_SUCRE[d.couleur]||[],d.sucre)))+kv("Tanins",esc(lab(DG_TANTYPE,d.tanType)))+kv("Mousse",esc(lab(DG_MOUSSE,d.mousse)))+kv("Arômes",esc(d.boucheTxt)),pts("acidite","tanins","alcool","corps","boucheInt","longueur"))}
  ${bloc((d.rapide?"Mon avis":"Conclusion")+dgPicto("fin"),kv("Potentiel",esc(lab(DG_POT,d.potentiel)))+kv("Plat",esc(d.plat))+kv("J’en rachèterais",esc(lab(DG_ON,d.racheter)))+kv("Commentaire",esc(d.commentaire)))}
  ${d.rapide?'<button class="btn" style="width:100%;margin-bottom:10px" data-dgk="completer">Compléter la fiche</button>':""}
  <div class="foot"><button class="btn ghost" data-dgk="edit">Modifier</button><button class="btn danger" data-dgk="del">Supprimer</button></div>`;
  if(refresh&&scrim.classList.contains("on"))sheet.innerHTML='<div class="grab"></div>'+html;else openSheet(html);
  sheet.scrollTop=0;
}

/* --- saisie --- */
function dgNouvelle(){famOuverte="";dg=dgBrouillon.lire()||{date:today()};dgForm()}
function dgForm(){
  mode="dgform";openId=null;
  if(dg.aromes)dg.aromes=[...new Set(dg.aromes.map(a=>DG_AR_ANCIENS[a]||a))];
  const c=dg.couleur,rapide=dg.rapide===true,vin=dg.vinId&&vinById(dg.vinId),lie=!!(vin&&vin.couleur&&vin.domaine);
  const seg=(f,L)=>`<div class="seg">${L.map(([k,t])=>`<button type="button" data-f="${f}" data-v="${k}" aria-pressed="${dg[f]===k}">${t}</button>`).join("")}</div>`;
  const bl=(t,x)=>`<div class="f" role="group" aria-label="${t}"><span class="lbl">${t}</span>${x}</div>`;
  const ech=f=>{const[n,m]=DG_ECH[f],v=dg[f]||0;return`<div class="f dge" role="group" aria-label="${n}"><span class="lbl">${n}<em data-mot="${f}">${v?m[v-1]:""}</em></span><div class="dgt" data-ech="${f}">${m.map((w,i)=>`<button type="button" data-e="${f}" data-v="${i+1}" aria-pressed="${v===i+1}" aria-label="${w}"></button>`).join("")}</div><div class="dgx" aria-hidden="true"><span>${m[0]}</span><span>${m[m.length-1]}</span></div></div>`};
  const txt=(n,t,max,ph="")=>`<label class="f"><span>${t}</span><input name="${n}" maxlength="${max}" value="${esc(dg[n])}" autocomplete="off"${ph?` placeholder="${ph}"`:""}></label>`;
  const carte=(id,t,x)=>`<section class="card dgs" id="dg-${id}"><h3>${t}${dgPicto(id)}</h3>${x}</section>`;
  const y=new Date().getFullYear(),years=[];for(let i=y;i>=1950;i--)years.push(String(i));
  const regs=[...new Set([...REGIONS,...st.dom.map(x=>x.region),...KC().vins.map(x=>x.region),...st.deg.map(x=>x.region),dg.region].filter(Boolean))].sort(coll);
  const champs=`${bl("Couleur *",seg("couleur",COUL))}
    ${txt("domaine","Château / Domaine *",120)}${txt("appellation","Appellation",120,"Ex. : Saint-Joseph, Pauillac…")}${txt("cuvee","Cuvée",120)}
    <div class="two"><label class="f"><span>Millésime</span><select name="millesime"><option value="">Choisir…</option><option value="NM"${dg.millesime==="NM"?" selected":""}>Non millésimé</option>${years.map(x=>`<option${String(dg.millesime)===x?" selected":""}>${x}</option>`).join("")}</select></label>
    <label class="f"><span>Région</span><select name="region"><option value="">Choisir…</option>${regs.map(x=>`<option${x===dg.region?" selected":""}>${esc(x)}</option>`).join("")}<option value="__autre">Autre région…</option></select></label></div>
    <label class="f" id="dgAutre" hidden><span>Nom de la région</span><input name="autre" maxlength="60" autocomplete="off"></label>
    ${txt("cepages","Cépages",200,"Ex. : Syrah, Grenache")}<div class="sugs dgcep" id="dgCep" role="group" aria-label="Cépages proposés" hidden></div>`;
  const champNote=`<div class="f" role="group" aria-label="Note sur 100"><span class="lbl">Note sur 100 *</span><div class="dgnote"><button type="button" data-pas="-1" aria-label="Un point de moins">−</button><label><input name="note" inputmode="numeric" maxlength="3" value="${esc(dg.note)}" placeholder="–" aria-label="Note sur 100"><span>/100</span></label><button type="button" data-pas="1" aria-label="Un point de plus">+</button></div><input type="range" id="dgR" min="0" max="100" value="${dg.note??50}" class="${dg.note==null?"vide":""}" aria-label="Note sur 100, curseur"></div>`,
    champCom=`<label class="f"><span>Commentaire</span><textarea name="commentaire" maxlength="4000">${esc(dg.commentaire)}</textarea></label>`,
    champSortir=lie&&!dg.id&&reste(vin)>0?bl("Sortir aussi une bouteille de ma cave ?",seg("sortir",DG_ON)):"";
  const etapes=[["vin","Vin"],["oeil","Œil"],["nez","Nez"],["bouche","Bouche"],["fin","Note"]];
  const y0=scrim.classList.contains("on")?sheet.scrollTop:0;
  const html=head(dg.id?"Modifier la dégustation":"Nouvelle dégustation")+`
  <form id="fDeg" novalidate>
  <div class="dgmode"><div class="seg" role="group" aria-label="Type de fiche"><button type="button" data-rapide="1" aria-pressed="${rapide}">Rapide</button><button type="button" data-rapide="" aria-pressed="${!rapide}">Complète</button></div><p class="cs">${rapide?"Le vin, une note et un commentaire. Tu pourras compléter plus tard.":"Le vin, puis l’œil, le nez, la bouche et la conclusion."}</p></div>
  ${rapide?"":`<div class="dgnav">${etapes.map(([k,t],i)=>`<button type="button" data-saut="${k}"${i&&!c?" disabled":""}>${t}</button>`).join("")}</div>`}
  ${carte("vin","Le vin",(lie?`<div class="otitle"><span class="cdot ${esc(vin.couleur)}"></span><b>${esc(vTitle(dg))}</b>${vSub(dg)[0]?`<br>${esc(vSub(dg)[0])}`:""}<br><span>De ma cave · ${pl(reste(vin),"bouteille")} en stock</span></div><div class="actions" style="margin-top:0"><button type="button" class="btn ghost sm" data-dgk="cave">Changer de vin</button><button type="button" class="btn ghost sm" data-dgk="detacher">Saisir à la main</button></div>`
    :`${KC().vins.length?'<button type="button" class="btn ghost" style="width:100%;margin-bottom:14px" data-dgk="cave">Choisir un vin de ma cave</button>':""}${champs}`)+
    `<label class="f"><span>Date de dégustation *</span><input type="date" name="date" max="${today()}" value="${esc(dg.date)}"></label>${txt("lieu","Lieu, occasion",200)}${bl("Dégusté à l’aveugle ?",seg("aveugle",DG_ON))}`)}
  ${rapide?carte("fin","Mon avis",champNote+champCom+champSortir):!c?'<div class="empty">Choisis la couleur du vin : la suite de la fiche s’adapte.</div>':
  carte("oeil","L’œil",`<div class="dgeye"><div id="dgV">${dgVerre(dg)}</div><div class="dgsw" role="group" aria-label="Teinte">${DG_TEINTES[c].map(t=>`<button type="button" data-f="teinte" data-v="${t[0]}" aria-pressed="${dg.teinte===t[0]}"><i style="background:${t[2]}"></i>${t[1]}</button>`).join("")}</div></div>
    ${ech("robe")}${bl("Limpidité",seg("limpidite",DG_LIMP))}${c==="effervescent"?bl("Bulles",seg("bulles",DG_BULLES)):""}`)+
  carte("nez","Le nez",`${bl("État",seg("etat",DG_ETAT))}
    <div id="dgDef"${dg.etat==="defaut"?"":" hidden"}>${bl("Quel défaut ?",`<div class="dgcs">${DG_DEFAUTS.map(a=>`<button type="button" class="dgc" data-m="defauts" data-v="${esc(a)}" aria-pressed="${(dg.defauts||[]).includes(a)}">${esc(a)}</button>`).join("")}</div>`)}</div>
    ${ech("nezInt")}<div class="f"><span class="lbl">Arômes</span><div class="dgcs" id="dgSel"></div>
    <p class="cs" style="margin:0">Appuie sur une famille de la roue. Tu peux garder la famille seule ou préciser l’arôme.</p>
    <div id="dgRoue"></div><div id="dgFam" aria-live="polite"></div><div id="dgAut"></div>
    <div class="addl" style="margin-top:10px"><input id="dgPlus" maxlength="40" placeholder="Autre arôme…" aria-label="Autre arôme" autocomplete="off"><button type="button" class="btn ghost" data-dgk="plus">Ajouter</button></div></div>`)+
  carte("bouche","La bouche",`${DG_SUCRE[c]?bl("Sucre",seg("sucre",DG_SUCRE[c])):""}${ech("acidite")}${c==="rouge"?ech("tanins")+bl("Nature des tanins",seg("tanType",DG_TANTYPE).replace('"seg"','"seg dg2"')):""}${c==="effervescent"?bl("Mousse",seg("mousse",DG_MOUSSE)):""}${ech("alcool")}${ech("corps")}${ech("boucheInt")}${ech("longueur")}${txt("boucheTxt","Arômes en bouche",300)}`)+
  carte("fin","Conclusion",`${champNote}
    ${bl("Qualité",seg("qualite",DG_QUAL).replace('"seg"','"seg dg3"'))}${bl("Potentiel",seg("potentiel",DG_POT))}${txt("plat","Plat dégusté avec",200)}${bl("J’en rachèterais",seg("racheter",DG_ON))}
    ${champCom}
    ${champSortir}`)}
  <p class="err" id="fErr" role="alert"></p>
  <div class="foot"><button type="button" class="btn ghost" data-dgk="annuler">Annuler</button><button class="btn" type="submit"${c||rapide?"":" disabled"}>Enregistrer</button></div>
  </form>`;
  if(scrim.classList.contains("on"))sheet.innerHTML='<div class="grab"></div>'+html;else openSheet(html);
  sheet.scrollTop=y0;dgAromes();
  const f=$("#fDeg"),garder=()=>{if(!dg.id)dgBrouillon.ecrire(dg)};
  const setNote=n=>{dg.note=n;f.note.value=n??"";const r=$("#dgR");r.value=n??50;r.classList.toggle("vide",n==null);garder()};
  const curseur=(k,v)=>{
    dg[k]=v;
    f.querySelectorAll(`[data-e="${k}"]`).forEach((x,i)=>x.setAttribute("aria-pressed",i+1===v));
    f.querySelector(`[data-mot="${k}"]`).textContent=v?DG_ECH[k][1][v-1]:"";
    if(k==="robe")$("#dgV").innerHTML=dgVerre(dg);
  };
  // Le repère se pose d'un appui ou se fait glisser le long de la ligne.
  let piste=null,glisse=false;
  f.addEventListener("pointerdown",e=>{piste=e.target.closest(".dgt");glisse=false});
  f.addEventListener("pointermove",e=>{
    if(!piste||!e.buttons)return;
    const r=piste.getBoundingClientRect(),k=piste.dataset.ech,n=DG_ECH[k][1].length,v=Math.max(1,Math.min(n,Math.ceil((e.clientX-r.left)/r.width*n)));
    if(v!==dg[k]&&(glisse||!e.target.closest(`[data-v="${v}"]`))){glisse=true;curseur(k,v);garder()}
  });
  for(const t of["pointerup","pointercancel"])f.addEventListener(t,()=>{piste=null});
  f.addEventListener("click",e=>{
    const q=e.target.closest("[data-part]");if(q){famOuverte=q.dataset.part;dgAromes();return}
    const b=e.target.closest("button");if(!b)return;const s=b.dataset;
    if(s.dgcep){const i=f.elements.cepages,p=i.value.split(",").slice(0,-1).map(x=>x.trim()).filter(Boolean);i.value=dg.cepages=[...p,s.dgcep].join(", ")+", ";garder();dgCepages();return}
    if("rapide"in s){e.stopPropagation();dg.rapide=!!s.rapide;garder();dgForm();return}
    if(s.f){
      e.stopPropagation();const v=dg[s.f]===s.v&&s.f!=="couleur"?"":s.v;dg[s.f]=v;
      if(s.f==="couleur"){if(!dgTeinte(dg))dg.teinte="";garder();dgForm();return}
      f.querySelectorAll(`[data-f="${s.f}"]`).forEach(x=>x.setAttribute("aria-pressed",x.dataset.v===v));
      if(s.f==="teinte")$("#dgV").innerHTML=dgVerre(dg);
      if(s.f==="etat")$("#dgDef").hidden=v!=="defaut";
    }else if(s.e){
      if(glisse){glisse=false;return}
      curseur(s.e,dg[s.e]===+s.v?0:+s.v);
    }else if(s.m){
      const l=dg[s.m]||[];dg[s.m]=l.includes(s.v)?l.filter(x=>x!==s.v):[...l,s.v];
      f.querySelectorAll(`[data-m="${s.m}"]`).forEach(x=>x.setAttribute("aria-pressed",dg[s.m].includes(x.dataset.v)));
      if(s.m==="aromes")dgAromes();
    }else if(s.pas)setNote(Math.max(0,Math.min(100,(dg.note??50)+ +s.pas)));
    else if(s.saut){const t=$("#dg-"+s.saut);if(t)sheet.scrollTo({top:sheet.scrollTop+t.getBoundingClientRect().top-sheet.getBoundingClientRect().top-66,behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth"});return}
    else return;
    garder();
  });
  f.addEventListener("input",e=>{
    const t=e.target;
    if(t.id==="dgR")return setNote(+t.value);
    if(t.name==="note"){const n=t.value.replace(/\D/g,"");t.value=n;if(n===""||+n<=100){dg.note=n===""?null:+n;const r=$("#dgR");r.value=dg.note??50;r.classList.toggle("vide",dg.note==null)}else dg.note=+n;return garder()}
    if(t.name==="region"){$("#dgAutre").hidden=t.value!=="__autre";dg.region=t.value==="__autre"?"":t.value;return garder()}
    if(t.name==="cepages")dgCepages();
    if(t.name==="autre")dg.region=t.value;else if(t.name)dg[t.name]=t.value;
    garder();
  });
  f.addEventListener("focusin",e=>{if(e.target.name==="cepages")dgCepages()});
  // Choisir un cépage ne doit pas fermer le clavier.
  f.addEventListener("mousedown",e=>{if(e.target.closest("#dgCep"))e.preventDefault()});
  // Entrée ne doit pas enregistrer une fiche à moitié remplie
  f.addEventListener("keydown",e=>{const q=e.target.closest("[data-part]");if(q&&(e.key==="Enter"||e.key===" ")){e.preventDefault();famOuverte=q.dataset.part;dgAromes();sheet.querySelector(`[data-part="${famOuverte}"]`).focus();return}
    if(e.key==="Enter"&&e.target.tagName==="INPUT"){e.preventDefault();if(e.target.id==="dgPlus")dgPlus();else e.target.blur()}});
  f.onsubmit=e=>{e.preventDefault();dgEnregistrer()};
}
/* Cépages proposés pendant la saisie : ceux de l'onglet Cépages, de la cave et des dégustations passées.
   Le champ reste un texte libre, séparé par des virgules ; un cépage absent de la liste est gardé tel quel. */
const cepCourt=n=>n.replace(/\s*\(.*\)/,"");
function dgCepages(){
  const z=$("#dgCep"),i=sheet.querySelector("[name=cepages]");if(!z||!i)return;
  const p=i.value.split(","),q=norm(p.pop().trim()),pris=p.map(x=>x.trim()),c=dg.couleur==="blanc"?"blanc":dg.couleur==="rouge"?"rouge":"";
  const L=typeof CEPAGES!=="undefined"?CEPAGES.map(x=>({n:cepCourt(x.nom),t:x.nom,c:x.couleur})):[];
  // Un nom déjà saisi garde la couleur de son vin ; « Grenache » n'est pas répété à côté de « Grenache noir ».
  const deja=[...KC().vins.flatMap(v=>(v.cepages||[]).map(x=>[x.nom,v.couleur])),...st.deg.flatMap(d=>String(d.cepages||"").replace(/\s*\([^)]*\)/g,"").split(",").map(n=>[n,d.couleur]))];
  for(const[x,k]of deja){const n=cepCourt(String(x||"")).trim();if(n&&!L.some(y=>coll(y.n,n)===0||norm(y.n).startsWith(norm(n)+" ")))L.push({n,t:n,c:k==="blanc"||k==="rouge"?k:""})}
  const m=L.filter(x=>!pris.some(y=>coll(cepCourt(y),x.n)===0)&&(q?norm(x.t).includes(q):!c||!x.c||x.c===c)).sort((a,b)=>(q?norm(b.t).startsWith(q)-norm(a.t).startsWith(q):0)||coll(a.n,b.n));
  z.hidden=false;
  z.innerHTML=m.length?m.map(x=>`<button type="button" class="sug" data-dgcep="${esc(x.n)}">${esc(x.n)}</button>`).join(""):'<span class="sugl">Pas dans la liste : ton texte sera gardé tel quel.</span>';
}
/* Roue des arômes : une part par famille, plus foncée quand on y a choisi des arômes. */
let famOuverte="";
const dgFamilles=c=>DG_AROMES.filter(a=>!a[1]||a[1].split(" ").includes(c));
/* Familles hors de la roue de ce type de vin, une seule fois chacune */
const dgAutresFam=c=>{const F=dgFamilles(c);return DG_AROMES.filter((a,i)=>!F.some(x=>x[0]===a[0])&&DG_AROMES.findIndex(x=>x[0]===a[0])===i)};
/* Une famille choisie seule est enregistrée sous son propre nom, parmi les arômes. */
const dgNbFam=([nom,,L],l)=>l.filter(x=>x===nom||L.includes(x)).length;
function dgRoue(c,l,ouverte){
  const F=dgFamilles(c),n=F.length,pt=(r,a)=>[170+r*Math.sin(a),170-r*Math.cos(a)].map(x=>x.toFixed(1)).join(" "),T=2*Math.PI/n;
  const part=(fam,i)=>{
    const[nom,,,col]=fam;
    const a=(i-.5)*T,b=a+T,k=dgNbFam(fam,l),m=nom.split(" "),mots=m.length>2?[m.slice(0,-1).join(" "),m[m.length-1]]:m,on=nom===ouverte;
    const[tx,ty]=pt(118,i*T).split(" ").map(Number);
    const arc=(r0,r1)=>`M${pt(r0,a)}L${pt(r1,a)}A${r1} ${r1} 0 0 1 ${pt(r1,b)}L${pt(r0,b)}A${r0} ${r0} 0 0 0 ${pt(r0,a)}Z`;
    return`<g role="button" tabindex="0" data-part="${esc(nom)}" aria-pressed="${on}" aria-label="${esc(nom)}${k?`, ${pl(k,"arôme")}`:""}"><path d="${arc(44,164)}" fill="${col}" stroke="var(--card)" stroke-width="3"/>${k?`<path d="${arc(44,64)}" fill="var(--wine)" stroke="var(--card)" stroke-width="3"/>`:""}${on?`<path d="${arc(47,161)}" fill="none" stroke="var(--wine)" stroke-width="3.5" stroke-linejoin="round"/>`:""}<text x="${tx}" y="${ty+4-(mots.length-1)*7}" text-anchor="middle">${mots.map((w,j)=>`<tspan x="${tx}" dy="${j?14:0}">${esc(w)}</tspan>`).join("")}</text></g>`};
  // la part ouverte est dessinée en dernier pour que son contour reste entier
  const P=F.map((x,i)=>[x[0]===ouverte,part(x,i)]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]).join("");
  return`<svg class="dgroue" viewBox="0 0 340 340" role="group" aria-label="Roue des arômes">${P}<text class="t" x="170" y="172" text-anchor="middle">${l.length}</text><text x="170" y="189" text-anchor="middle">arôme${l.length>1?"s":""}</text></svg>`;
}
function dgAromes(){
  const s=$("#dgSel");if(!s)return;const l=dg.aromes||[],R=dgAutresFam(dg.couleur),o=[...dgFamilles(dg.couleur),...R].find(x=>x[0]===famOuverte);
  s.innerHTML=l.map(a=>`<button type="button" class="dgc sel" data-m="aromes" data-v="${esc(a)}" aria-label="Retirer ${esc(a)}">${esc(a)} ×</button>`).join("");
  $("#dgRoue").innerHTML=dgRoue(dg.couleur,l,o&&famOuverte);
  $("#dgAut").innerHTML=(R.length?`<p class="cs dgaut">Autres familles, hors de la roue de ce type de vin</p><div class="dgcs">${R.map(x=>{const k=dgNbFam(x,l);return`<button type="button" class="dgc dgaf" data-part="${esc(x[0])}" aria-pressed="${x===o}" style="background:${x[3]}">${esc(x[0])}${k?` <b>${k}</b>`:""}</button>`}).join("")}</div>`:"");
  $("#dgFam").innerHTML=o?`<div class="dgfam" style="background:${o[3]}"><b>${esc(o[0])}</b><button type="button" class="dgc dgseul" data-m="aromes" data-v="${esc(o[0])}" aria-pressed="${l.includes(o[0])}">${esc(o[0])}, sans préciser</button><div class="dgcs">${o[2].map(a=>`<button type="button" class="dgc" data-m="aromes" data-v="${esc(a)}" aria-pressed="${l.includes(a)}">${esc(a)}</button>`).join("")}</div></div>`:"";
}
function dgPlus(){
  const i=$("#dgPlus"),t=i.value.trim();if(!t)return;
  const connu=DG_AROMES.flatMap(a=>[a[0],...a[2]]).find(a=>coll(a,t)===0)||t;
  if(!(dg.aromes||[]).some(a=>coll(a,connu)===0))dg.aromes=[...(dg.aromes||[]),connu];
  i.value="";dgAromes();if(!dg.id)dgBrouillon.ecrire(dg);
}
function dgChoisir(){
  mode="dgpick";const l=[...KC().vins].sort((a,b)=>(reste(b)>0)-(reste(a)>0)||coll(a.region||"~",b.region||"~")||byName(a,b));
  sheet.innerHTML='<div class="grab"></div>'+head("Choisir un vin de ma cave")+`<input class="search" id="dgq" type="search" placeholder="Rechercher un vin…" autocomplete="off" aria-label="Rechercher un vin" style="margin-bottom:12px"><div class="list" id="dgPick"></div><button class="btn ghost" style="width:100%;margin-top:14px" data-dgk="retour">Retour à la fiche</button>`;
  const draw=()=>{const q=norm($("#dgq").value.trim()),m=l.filter(v=>!q||norm([v.domaine,v.cuvee,v.appellation,v.region,v.millesime].join(" ")).includes(q));
    $("#dgPick").innerHTML=m.length?m.map(v=>`<button class="row" data-dgk="prendre" data-id="${esc(v.id)}"><span class="cdot ${esc(v.couleur||"")}"></span><span class="nm">${esc(vTitle(v))}<span class="sub">${esc([...vSub(v),v.region].filter(Boolean).join(" · "))}</span></span>${reste(v)?`<span class="badge b-qte">×${reste(v)}</span>`:'<span class="badge">Sorti</span>'}${CHEV}</button>`).join(""):'<div class="empty" style="border:0">Aucun vin trouvé.</div>'};
  $("#dgq").oninput=draw;draw();sheet.scrollTop=0;
}
function dgEnregistrer(){
  const bad=(m,sel)=>{$("#fErr").textContent=m;toast(m);const el=sel&&sheet.querySelector(sel);if(el){el.scrollIntoView({block:"center"});if(el.matches("input"))el.focus({preventScroll:true})}};
  const d={...dg},c=d.couleur;
  for(const k of["domaine","appellation","cuvee","region","cepages","lieu","boucheTxt","plat","commentaire"])d[k]=String(d[k]||"").trim();
  d.cepages=d.cepages.replace(/[\s,]+$/,"");
  if(!c)return bad("Choisis la couleur du vin.",'[data-f="couleur"]');
  if(!d.domaine)return bad("Indique le château ou le domaine.","[name=domaine]");
  if(!d.date)return bad("Indique la date de dégustation.","[name=date]");
  if(d.date>today())return bad("La date de dégustation est dans le futur.","[name=date]");
  if(!Number.isInteger(d.note)||d.note<0||d.note>100)return bad("Donne une note de 0 à 100.","[name=note]");
  if(c!=="rouge"){delete d.tanins;delete d.tanType}
  if(c!=="effervescent"){delete d.bulles;delete d.mousse}
  if(!(DG_SUCRE[c]||[]).some(s=>s[0]===d.sucre))delete d.sucre;
  if(d.etat!=="defaut")delete d.defauts;
  // Rien de saisi n’est effacé : une fiche qui contient déjà des observations reste une fiche complète.
  if(!d.rapide||DG_OBS.some(k=>Array.isArray(d[k])?d[k].length:d[k]))delete d.rapide;
  const vin=d.vinId&&vinById(d.vinId),sortir=d.sortir==="oui"&&!d.id&&vin&&reste(vin)>0;delete d.sortir;
  const now=new Date().toISOString(),neuf=!d.id;
  Object.assign(d,{id:d.id||uid(),createdAt:d.createdAt||now,updatedAt:now});
  const cave=sortir?{...KC(),sorties:[...KC().sorties,{id:uid(),vinId:vin.id,date:d.date,qte:1,score:d.note,note:d.commentaire,degustationId:d.id,createdAt:now}]}:undefined;
  try{commitDeg(neuf?[...st.deg,d]:st.deg.map(x=>x.id===d.id?d:x),cave)}
  catch(x){return bad("L’enregistrement a échoué. Réessaie.")}
  if(neuf)dgBrouillon.effacer();dg=null;dgRafraichir();
  toast(neuf?"Dégustation enregistrée"+(sortir?", bouteille sortie":""):"Dégustation modifiée");dgDetail(d.id,true);
}
sheet.addEventListener("click",e=>{
  const b=e.target.closest("[data-dgk]");if(!b)return;const k=b.dataset.dgk;
  if(k==="edit"||k==="completer"){famOuverte="";dg=JSON.parse(JSON.stringify(degById(openId)));if(k==="completer")delete dg.rapide;sheet.scrollTop=0;dgForm()}
  else if(k==="del"){const d=degById(openId);if(d)confirmBox("Supprimer cette dégustation ?",`« ${vTitle(d)} », du ${fdate(d.date)}. Cette action est définitive.`,()=>{try{commitDeg(st.deg.filter(x=>x.id!==d.id));closeSheet();dgRafraichir();toast("Dégustation supprimée")}catch(x){toast("La suppression a échoué")}})}
  else if(k==="cave")dgChoisir();
  else if(k==="retour")dgForm();
  else if(k==="prendre"){const v=vinById(b.dataset.id);if(!v)return;
    Object.assign(dg,{vinId:v.id,couleur:v.couleur||dg.couleur,domaine:v.domaine||"",appellation:v.appellation||"",cuvee:v.cuvee||"",millesime:v.millesime||"",region:v.region||"",cepages:(v.cepages||[]).map(c=>c.nom).join(", ")});
    if(!dgTeinte(dg))dg.teinte="";if(!dg.id)dgBrouillon.ecrire(dg);sheet.scrollTop=0;dgForm()}
  else if(k==="detacher"){dg.vinId="";dg.sortir="";if(!dg.id)dgBrouillon.ecrire(dg);dgForm()}
  else if(k==="plus")dgPlus();
  else if(k==="annuler"){
    if(dg.id){dgDetail(dg.id,true);return}
    const fin=()=>{dgBrouillon.effacer();dg=null;closeSheet();dgRafraichir()};
    if(dgBrouillon.lire())confirmBox("Abandonner cette dégustation ?","Ce que tu as saisi sera supprimé. Pour finir plus tard, ferme plutôt la fiche avec la croix.",fin);else fin();
  }
});

/* ---------- L’art de la dégustation ---------- (données : art-degustation.js) */
let artPas="avant";
const artCurseur=(m,i)=>`style="background:rgba(185,102,127,${(.1+.38*i/Math.max(1,m.length-1)).toFixed(2)})"`;
const ART_SCHEMA={
  temp:()=>`<h3 class="sec">Températures de service</h3><div class="card">${ART_TEMP.map(([n,a,b,c])=>`<div class="art-t"><span>${n}</span><b>${a} à ${b} °C</b><i><u style="left:${(a-6)/14*100}%;width:${(b-a)/14*100}%;background:${c}"></u></i></div>`).join("")}<p class="cs" style="margin:8px 0 0">Ordres de grandeur, échelle de 6 à 20 °C.</p></div>`,
  teintes:()=>`<h3 class="sec">Teintes, du plus jeune au plus évolué</h3><div class="card">${ART_TEINTES.map(([n,L])=>`<p class="lbl">${n}</p><div class="art-c">${L.map(([t,c])=>`<span><i style="background:${c}"></i>${t}</span>`).join("")}</div>`).join("")}</div>`,
  aromes:()=>`<h3 class="sec">D’où viennent les arômes</h3><div class="card art-o">${ART_ORIG.map(([n,o,x])=>`<div><b>${n}</b><em>${o}</em><span>${x}</span></div>`).join("")}</div>
    <h3 class="sec">Les huit familles</h3><div class="art-f">${ART_FAM.map(([n,c,x])=>`<div style="background:${c}"><b>${n}</b><span>${x}</span></div>`).join("")}</div>`,
  bouche:()=>`<h3 class="sec">Les trois temps</h3><div class="card"><svg class="art-b" viewBox="0 0 330 96" aria-hidden="true"><path d="M4 84C22 80 34 18 58 18S88 50 112 48 168 40 200 50 270 84 326 86V88H4z" fill="var(--wine-soft)"/><path d="M4 84C22 80 34 18 58 18S88 50 112 48 168 40 200 50 270 84 326 86" fill="none" stroke="var(--wine)" stroke-width="3" stroke-linecap="round"/><path d="M4 90H326M102 8V90M214 8V90" stroke="var(--mute)" stroke-width="1" opacity=".5"/></svg>
    <div class="art-3"><div><b>Attaque</b><em>1 à 2 s</em><span>sucre, acidité, alcool</span></div><div><b>Milieu</b><em>3 à 8 s</em><span>corps, tanins, texture</span></div><div><b>Finale</b><em>la longueur</em><span>persistance, en caudalies</span></div></div></div>`,
  equilibre:()=>{
    const plateau=(x,L)=>`<path d="M${x} 24V44" stroke="var(--mute)" stroke-width="2"/><rect x="${x-58}" y="44" width="116" height="84" rx="14" fill="var(--wine-soft)"/>${L.map((t,i)=>`<text x="${x}" y="${91+(i-(L.length-1)/2)*23}" text-anchor="middle">${t}</text>`).join("")}`;
    return`<h3 class="sec">L’équilibre</h3>${[["Dans un blanc",["Acidité"],["Sucre","Gras","Alcool"],"Si l’acidité manque, le vin paraît mou."],["Dans un rouge",["Tanins","Acidité"],["Alcool","Gras","Fruit"],"Tanins et acidité durcissent, alcool et fruit assouplissent."]].map(([t,a,b,x])=>`<div class="card art-e"><b>${t}</b><svg width="320" height="136" viewBox="0 0 320 136" role="img" aria-label="${a.join(", ")} d’un côté ; ${b.join(", ")} de l’autre"><path d="M160 24L142 128H178Z" fill="var(--card)" stroke="var(--wine)" stroke-width="3" stroke-linejoin="round"/><path d="M40 24H280" stroke="var(--wine)" stroke-width="5" stroke-linecap="round"/><circle cx="160" cy="24" r="8" fill="var(--wine)"/>${plateau(66,a)}${plateau(254,b)}</svg><p class="cs">${x}</p></div>`).join("")}<p class="cs" style="margin:0 2px">Le gras est la sensation de volume et de rondeur.</p>`;
  }
};
function artPage(){
  const i=Math.max(0,ART.findIndex(x=>x.id===artPas)),e=ART[i],n=ART[i+1],pic={oeil:"oeil",nez:"nez",bouche:"bouche",bilan:"fin",avant:"vin"}[e.id];
  return`<div class="dgnav art-n" role="group" aria-label="Étapes">${ART.map(x=>`<button data-art="${x.id}" aria-pressed="${x===e}">${x.nom}</button>`).join("")}</div>
  <div class="art-h"><div><h2>${e.titre}</h2>${e.duree?`<p>${e.duree}</p>`:""}</div>${dgPicto(pic)}</div>
  ${e.intro?`<p class="art-i">${e.intro}</p>`:""}
  <div class="card"><ol class="art-g">${e.gestes.map(([t,x])=>`<li><div><b>${t}</b>${x?`<span>${x}</span>`:""}</div></li>`).join("")}</ol></div>
  ${ART_SCHEMA[e.schema]()}
  ${e.voc?`<h3 class="sec">Le vocabulaire</h3><div class="card art-v">${e.voc.map(([t,m,o,r])=>`<div><p class="lbl">${t}${o?`<em>${o===1?"du moins au plus":o}</em>`:""}</p><div class="dgcs">${m.map((w,j)=>`<span class="dgc"${o?artCurseur(m,j):""}>${w}</span>`).join("")}</div>${r?`<p class="cs">${r}</p>`:""}</div>`).join("")}</div>`:""}
  ${e.sucre?`<details class="msrc art-d"><summary>Sucre : voir les seuils officiels</summary>${ART_SUCRE.map(([t,L])=>`<dl class="kv art-s"><div class="subh">${t}</div>${L.map(([a,b,c])=>`<div><dt>${a}</dt><dd>${b}${c?`<span class="sub">${c}</span>`:""}</dd></div>`).join("")}</dl>`).join("")}<p class="cs" style="margin:-4px 2px 0">Sur un vin très acide, le sucre peut passer inaperçu. La mention est facultative sur les vins tranquilles.</p></details>`:""}
  ${e.modele?`<h3 class="sec">Une note en quatre lignes</h3><dl class="kv">${e.modele.map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join("")}</dl>`:""}
  ${e.eviter?`<h3 class="sec">À éviter</h3><div class="mbox no art-x">${e.eviter.map(([t,x])=>`<p><b>${t}.</b> ${x}</p>`).join("")}</div>`:""}
  ${n?`<button class="btn" style="width:100%;margin:14px 0 18px" data-art="${n.id}">Étape suivante : ${n.nom.toLowerCase()}</button>`:'<button class="btn" style="width:100%;margin:14px 0 18px" data-art-go="fiche">Remplir une fiche de dégustation</button>'}
  <div class="list"><button class="row" data-art-go="defauts"><span class="nm">Les défauts du vin<span class="sub">Les reconnaître et savoir quoi faire</span></span>${CHEV}</button><button class="row" data-art-go="sources"><span class="nm">Sources et limites<span class="sub">Ce qui est vérifié, ce qui ne l’est pas</span></span>${CHEV}</button></div>`;
}
function artDefauts(){
  mode="art";openId=null;
  openSheet(head("Les défauts du vin")+`${ART_DEF.map(([n,p,o])=>`<div class="card"><h3>${n}</h3><p class="art-p">${p}</p><p class="cs" style="margin:0">${o}</p></div>`).join("")}<div class="mbox no"><b>N’annonce pas « bouchonné » trop vite.</b> Attends dix minutes : une réduction s’estompe souvent, le bouchon reste.</div>`);sheet.scrollTop=0;
}
function artSources(){
  mode="art";openId=null;const ul=a=>`<ul class="cul">${a.map(x=>`<li>${x}</li>`).join("")}</ul>`;
  openSheet(head("Sources et limites")+`<p class="src" style="margin:-6px 2px 12px">Textes condensés de ta fiche Word « Le vocabulaire de la dégustation ».</p>
  <h3 class="sec">Ce qui change par rapport à ta fiche</h3><div class="cbox">${ul(ART_CORR)}</div>
  <h3 class="sec">Ce qui n’est pas vérifié</h3><div class="cbox">${ul(ART_NV)}</div>
  <h3 class="sec">Sources consultées le 23 décembre 2026</h3><div class="cbox"><ul class="cul">${ART_SRC.map(([t,x,u])=>`<li><a href="${esc(u)}" target="_blank" rel="noopener" style="color:var(--wine);font-weight:700">${t}</a><br>${x}</li>`).join("")}</ul></div>`);sheet.scrollTop=0;
}
$("#degPage").addEventListener("click",e=>{
  const a=e.target.closest("[data-art]"),g=e.target.closest("[data-art-go]");
  if(a){artPas=a.dataset.art;degView("art")}
  else if(g){const k=g.dataset.artGo;if(k==="defauts")artDefauts();else if(k==="sources")artSources();else{degView("notes");dgNouvelle()}}
});

/* ---------- Exercices de dégustation ---------- (données : exercices.js)
   Ajouter un exercice = ajouter une entrée dans EXOS, avec sa fonction `rendu`. */
const EXOS=[
  {id:"paires",nom:"Les paires de dégustation",desc:"Comparer deux vins pour isoler une différence",fond:"--sage",rendu:()=>paiPage(),
   ico:'<path d="M5 8h9l-.8 6a3.7 3.7 0 0 1-7.4 0zM9.5 18v7M6.5 26h6M18 8h9l-.8 6a3.7 3.7 0 0 1-7.4 0zM22.5 18v7M19.5 26h6"/>'},
  {id:"nez",nom:"Entraîner son nez",desc:"Avec les 54 arômes du coffret Le Nez du Vin",fond:"--lav",rendu:()=>nzPage(),
   ico:'<path d="M12 4h8v5h-8zM13 9v3c-2.5 1-4 2.5-4 5v9a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-9c0-2.5-1.5-4-4-5V9M9 18h14M9 24h14"/>'}
];
let exoCur="",paiFiltre="tout";
const exoActif=()=>EXOS.find(x=>x.id===exoCur);
function exoPage(){
  const x=exoActif();if(x)return x.rendu();
  return`<div class="list">${EXOS.map(x=>`<button class="row dgr" data-exo="${x.id}">${degIco(x)}<span class="nm">${x.nom}<span class="sub">${x.desc}</span></span>${CHEV}</button>`).join("")}</div><p class="cs" style="margin:12px 4px 0">D’autres exercices pourront s’ajouter ici.</p>`;
}
const paiNom=p=>p.titre.join(" / ");
const paiPts=p=>`<span class="pai-d" aria-hidden="true">${[p.a,p.b].map(v=>`<i style="background:${dgTeinte({couleur:p.coul,teinte:v.t})[2]}"></i>`).join("")}</span>`;
const paiLigne=(p,k)=>`<button class="row" data-pai="${p.n}">${k?`<span class="pai-n">${k}</span>`:paiPts(p)}<span class="nm">${paiNom(p)}<span class="sub">${p.sujet} · ${p.detail}</span>${p.cout&&!k?`<span class="badge pai-b ${p.cout==="Chère"?"b-score":"b-eff"}">${p.cout}</span>`:""}</span>${CHEV}</button>`;
function paiPage(){
  const L=PAIRES.filter(p=>paiFiltre==="tout"||p.coul===paiFiltre),lien=(k,t,s)=>`<button class="row" data-pai-go="${k}"><span class="nm">${t}<span class="sub">${s}</span></span>${CHEV}</button>`;
  return`<p class="art-i">Goûte deux vins côte à côte : la comparaison te donne une échelle.</p>
  <div class="list" style="margin-bottom:18px">${lien("regles","Les 8 règles à suivre","À lire avant la première paire")}${lien("bouteilles","Que faire des bouteilles ouvertes ?","Quatre solutions")}</div>
  <div class="block"><h2>Les trois à faire en premier</h2><div class="list">${PAIRES.filter(p=>p.debut).sort((a,b)=>a.debut-b.debut).map(p=>paiLigne(p,p.debut)).join("")}</div></div>
  <div class="block"><h2>Toutes les paires<span class="n">${L.length}</span></h2>
  <div class="seg" role="group" aria-label="Filtrer les paires" style="margin-bottom:10px">${[["tout","Toutes"],["rouge","Rouges"],["blanc","Blancs"]].map(([k,t])=>`<button data-pai-f="${k}" aria-pressed="${paiFiltre===k}">${t}</button>`).join("")}</div>
  <div class="list">${L.map(p=>paiLigne(p)).join("")}</div></div>
  <div class="list">${lien("sources","Sources et limites","Ce qui est vérifié, ce qui ne l’est pas")}</div>`;
}
function paiDetail(n,change){
  const p=PAIRES.find(x=>x.n===n);if(!p)return;mode="pai";openId=null;
  const verre=(l,v)=>`<div><span class="pai-l">Verre ${l}</span>${dgVerre({couleur:p.coul,teinte:v.t,robe:3})}<b>${v.vin}</b>${v.ou?`<span>${v.ou}</span>`:""}<em>${v.cep}</em></div>`;
  const nav=(k,t)=>{const q=PAIRES.find(x=>x.n===k);return q?`<button class="btn ghost" data-pai="${k}" aria-label="${t}, ${paiNom(q)}">${t}</button>`:""};
  const html=head(p.titre.join(" ou "))+`
  <div class="pai-s"><span>Paire ${p.n} · ce qui change</span><b>${p.sujet}</b>${p.detail}</div>
  <div class="card pai-v">${verre("A",p.a)}${verre("B",p.b)}</div>
  <h3 class="sec">À comparer</h3>
  <div class="card pai-c"><div class="pai-h"><span>Verre A</span><span>Verre B</span></div>${[["Son rôle",p.a.role,p.b.role],...p.cmp].map(([t,a,b])=>`<div><b>${t}</b><p>${a}</p><p>${b}</p></div>`).join("")}</div>
  ${p.commun?`<p class="pai-m"><b>Dans les deux verres.</b> ${p.commun}</p>`:""}
  <div class="mbox pai-k"><h3>Le marqueur qui tranche</h3>${p.cle}</div>
  <div class="mbox no"><h3>L’erreur fréquente</h3>${p.erreur}</div>
  <div class="mbox ok"><h3>Conseil pratique</h3>${p.conseil}</div>
  ${p.savoir?`<div class="mbox pai-i"><h3>À savoir</h3>${p.savoir}</div>`:""}
  <div class="foot">${nav(p.n-1,"‹ Précédente")}${nav(p.n+1,"Suivante ›")}</div>`;
  if(change)sheet.innerHTML='<div class="grab"></div>'+html;else openSheet(html);sheet.scrollTop=0;
}
function paiInfo(k){
  mode="pai";openId=null;const ul=a=>`<ul class="cul">${a.map(x=>`<li>${x}</li>`).join("")}</ul>`,ol=L=>`<div class="card"><ol class="art-g">${L.map(([t,x])=>`<li><div><b>${t}</b><span>${x}</span></div></li>`).join("")}</ol></div>`;
  openSheet(k==="regles"?head("Les 8 règles à suivre")+ol(PAI_REGLES):k==="bouteilles"?head("Les bouteilles ouvertes")+ol(PAI_BOUT)
  :head("Sources et limites")+`<p class="src" style="margin:-6px 2px 12px">Textes condensés de ta fiche Word « Douze paires de dégustation comparative ».</p>
  <h3 class="sec">Ce qui change par rapport à ta fiche</h3><div class="cbox">${ul(PAI_CORR)}</div>
  <h3 class="sec">Ce qui n’est pas vérifié</h3><div class="cbox">${ul(PAI_NV)}</div>
  <h3 class="sec">Sources consultées le 23 décembre 2026</h3><div class="cbox"><ul class="cul">${PAI_SRC.map(([t,x,u])=>`<li><a href="${esc(u)}" target="_blank" rel="noopener" style="color:var(--wine);font-weight:700">${t}</a><br>${x}</li>`).join("")}</ul></div>`);
  sheet.scrollTop=0;
}
$("#degPage").addEventListener("click",e=>{
  const x=e.target.closest("[data-exo]"),p=e.target.closest("[data-pai]"),f=e.target.closest("[data-pai-f]"),g=e.target.closest("[data-pai-go]");
  if(x){exoCur=x.dataset.exo;degView("exercices")}
  else if(p)paiDetail(+p.dataset.pai);
  else if(f){paiFiltre=f.dataset.paiF;degView("exercices",true)}
  else if(g)paiInfo(g.dataset.paiGo);
});
sheet.addEventListener("click",e=>{const p=e.target.closest("[data-pai]");if(p)paiDetail(+p.dataset.pai,true)});

/* ---------- Exercice : entraîner son nez ---------- (données : nez.js)
   Progression enregistrée dans st.nez = {f:{numéro:{b,du,ok,ko,mot}}, conf:{"1-2":fois}}.
   b = réussites espacées (0 à 5), du = date de la prochaine révision. L'appli ne sait pas quel flacon est pris :
   l'utilisateur répond d'abord, puis lit le numéro du flacon. */
const NEZ_JOURS=[1,3,7,21,60];
const nzA=n=>NEZ.find(a=>a[0]===n),nzNom=n=>nzA(n)[1];
const nzJour=(d=0)=>{const x=new Date();x.setDate(x.getDate()+d);return`${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,"0")}-${String(x.getDate()).padStart(2,"0")}`};
const nzVus=()=>Object.keys(st.nez.f).map(Number).filter(nzA);
const nzDus=()=>nzVus().filter(n=>st.nez.f[n].du<=nzJour());
const nzLot=()=>NEZ_LOTS.findIndex(l=>l.some(n=>!st.nez.f[n]));
const nzMelange=a=>{const r=[...a];for(let i=r.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[r[i],r[j]]=[r[j],r[i]]}return r};
function nzLire(x){ // relit la progression enregistrée en écartant ce qui n'a pas la bonne forme
  const f={},conf={},o=v=>v&&typeof v==="object"&&!Array.isArray(v)?v:{},nb=v=>Number.isInteger(v)&&v>0?v:0;
  for(const[k,v]of Object.entries(o(o(x).f)))if(nzA(+k)&&v&&typeof v==="object")f[k]={b:Math.min(5,nb(v.b)),du:/^\d{4}-\d\d-\d\d$/.test(v.du)?v.du:nzJour(),ok:nb(v.ok),ko:nb(v.ko),mot:String(v.mot||"")};
  for(const[k,v]of Object.entries(o(o(x).conf)))if(/^\d+-\d+$/.test(k)&&k.split("-").every(n=>nzA(+n))&&nb(v))conf[k]=nb(v);
  return{f,conf};
}
function nzSave(nez){
  const avant=st.nez;st.nez=nez;
  if(!store.write(st.dom,st.vis)){st.nez=avant;toast("L’enregistrement a échoué");return false}
  if(exoCur==="nez"&&degCur==="exercices")degView("exercices",true);
  return true;
}
/* r : "ok", "famille" ou "ko". Une réussite ne compte que si la révision était due, pour ne pas gonfler les résultats le même jour. */
function nzNote(n,r,pris){
  const v=st.nez.f[n],conf={...st.nez.conf};if(!v)return;
  const x={...v};
  if(r==="ok"){x.ok++;if(v.du<=nzJour()){x.b=Math.min(5,v.b+1);x.du=nzJour(NEZ_JOURS[x.b-1])}}
  else{x.ko++;if(r==="ko")x.b=0;x.du=nzJour(1)}
  if(pris&&pris!==n){const k=[n,pris].sort((a,b)=>a-b).join("-");conf[k]=(conf[k]||0)+1}
  nzSave({f:{...st.nez.f,[n]:x},conf});
}
const NEZ_EXOS=[
  ["lot","Mémoriser un lot","Quatre arômes à la fois",0],
  ["aveugle","Reconnaître à l’aveugle","Choisir le nom dans une liste",3],
  ["intrus","Trouver l’intrus","Un arôme inconnu s’est glissé dans le lot",3],
  ["libre","Nommer sans liste","Trouver le nom tout seul",3],
  ["voisins","Séparer deux voisins","Citron ou pamplemousse ? Fraise ou framboise ?",0],
  ["melange","Démêler un mélange","Deux arômes ensemble, puis trois",4],
  ["vin","Du flacon au vin","Vérifier ses arômes dans un vrai verre",0]];
const nzLigne=(k,t,s,n)=>`<button class="row" data-nz="${k}">${n?`<span class="pai-n">${n}</span>`:""}<span class="nm">${t}<span class="sub">${s}</span></span>${CHEV}</button>`;
function nzPage(){
  const vus=nzVus(),dus=nzDus(),acquis=vus.filter(n=>st.nez.f[n].b>=3).length,lot=nzLot();
  const proch=vus.map(n=>st.nez.f[n].du).sort()[0];
  const [k,t,s]=dus.length>=3?["aveugle","Réviser à l’aveugle",`${pl(dus.length,"arôme")} à revoir aujourd’hui.`]
    :lot>=0?["lot",`Mémoriser le lot ${lot+1}`,vus.length?"Rien d’urgent à réviser : tu peux ajouter un lot, si le précédent est bien reconnu.":"Prends ton coffret et installe-toi au calme. Dix minutes suffisent."]
    :["aveugle","Refaire un test",`Tu as vu les 54 arômes. Prochaine révision : ${fdate(proch)}.`];
  return`<p class="art-i">Dix minutes avec ton coffret Le Nez du Vin, deux ou trois fois par semaine. Un ou deux exercices suffisent à chaque séance.</p>
  <div class="list" style="margin-bottom:14px">${nzLigne("notice","Mode d’emploi","Que faire à chaque séance, et quand")}</div>
  <div class="card nz-a"><h3>Aujourd’hui</h3><p>${s}</p><button class="btn" data-nz="${k}">${t}</button>
  <div class="nz-j" aria-hidden="true"><i style="width:${vus.length/54*100}%"></i><b style="width:${acquis/54*100}%"></b></div>
  <p class="nz-n"><span>${pl(vus.length,"arôme")} sur 54 déjà ${vus.length>1?"mémorisés":"mémorisé"}</span><span>${acquis} bien acquis</span></p></div>
  ${[["La base de chaque séance",0,2],["Pour varier, un seul par séance",2,6],["Quand tu ouvres une bouteille",6,7]].map(([h,a,z])=>`<div class="block"><h2>${h}</h2><div class="list">${NEZ_EXOS.slice(a,z).map(([k,t,s],i)=>nzLigne(k,t,s,a+i+1)).join("")}</div></div>`).join("")}
  <div class="list">${nzLigne("liste","Les 54 arômes","Ma progression, arôme par arôme")}${nzLigne("conseils","Rythme et conseils","Pour bien sentir et mieux retenir")}${nzLigne("sources","Sources et limites","Ce qui est prouvé, ce qui ne l’est pas")}</div>`;
}
const nzPuce=(n,x="")=>`<span class="nz-f" style="background:${NEZ_FAM[nzA(n)[2]][1]}">${n}</span>${x}`;
const nzEtapes=L=>`<div class="card"><ol class="art-g">${L.map(([t,x])=>`<li><div><b>${t}</b><span>${x}</span></div></li>`).join("")}</ol></div>`;
function nzOuvre(html){mode="nez";openId=null;openSheet(html);sheet.scrollTop=0}
function nzLotSheet(i){
  const L=NEZ_LOTS[i];
  nzOuvre(head(`Mémoriser le lot ${i+1}`)+`<p class="src" style="margin:-6px 2px 12px">Sors les flacons ${L.join(", ")}. Lis d’abord le nom, puis sens le flacon.</p>
  <div class="card nz-l">${L.map(n=>`<div>${nzPuce(n)}<div class="f"><b>${nzNom(n)}</b><span>${NEZ_FAM[nzA(n)[2]][0]}</span><input id="nzm${n}" data-nz-mot="${n}" maxlength="80" autocomplete="off" aria-label="${nzNom(n)} : ça me rappelle" placeholder="Ça me rappelle…" value="${esc(st.nez.f[n]?st.nez.f[n].mot:"")}"></div></div>`).join("")}</div>
  ${nzEtapes([["Sens les flacons un par un","Dis le nom à voix haute en sentant."],["Écris un souvenir précis","« Confiture de mamie » marque plus que « sucré »."],["Refais le tour dans un autre ordre","Avant de sentir, essaie d’imaginer l’odeur."]])}
  <div class="foot"><button class="btn" data-nz="appris" data-l="${i}">C’est mémorisé, je me teste</button></div>
  <p class="nz-r"><button class="fchip" data-nz="lots">Choisir un autre lot</button></p>`);
}
function nzNotice(){
  const N=NEZ_NOTICE,ul=a=>`<div class="cbox"><ul class="cul">${a.map(x=>`<li>${x}</li>`).join("")}</ul></div>`;
  nzOuvre(head("Mode d’emploi")+`<div class="mbox ok"><h3>Non, pas les sept à chaque fois</h3>${N.court}</div>
  <h3 class="sec">Une séance, pas à pas</h3>${nzEtapes(N.seance)}
  <h3 class="sec">Quand faire chaque exercice</h3>${nzEtapes(N.quand)}
  <h3 class="sec">Exemple : tes deux premières semaines</h3><div class="mbox pai-i">${N.semaines.map(([t,L],i)=>`<h3${i?' style="margin-top:12px"':""}>${t}</h3><ul class="cul">${L.map(x=>`<li>${x}</li>`).join("")}</ul>`).join("")}</div>
  <h3 class="sec">Ce que l’appli retient</h3>${ul(N.suivi)}
  <p class="src" style="margin:12px 2px">${N.limite}</p>`);
}
function nzLots(){
  nzOuvre(head("Choisir un lot")+`<div class="list">${NEZ_LOTS.map((L,i)=>`<button class="row" data-nz="lot" data-l="${i}"><span class="nm">Lot ${i+1}<span class="sub">${L.map(nzNom).join(", ")}</span></span>${L.every(n=>st.nez.f[n])?'<span class="badge b-eff">Vu</span>':""}${CHEV}</button>`).join("")}</div>`);
}
function nzListe(){
  const e=n=>{const v=st.nez.f[n];return!v?"Pas encore vu":`${v.b>=3?"Bien acquis":v.b?`${pl(v.b,"réussite")} ${v.b>1?"espacées":"espacée"} sur 3`:"À revoir"} · ${v.ok} juste${v.ok>1?"s":""}, ${v.ko} raté${v.ko>1?"s":""}`};
  const c=Object.entries(st.nez.conf).sort((a,b)=>b[1]-a[1]).slice(0,5);
  nzOuvre(head("Les 54 arômes")+(c.length?`<h3 class="sec">Ce que tu confonds</h3><div class="cbox"><ul class="cul">${c.map(([k,v])=>`<li>${k.split("-").map(n=>nzNom(+n)).join(" et ")} : ${v} fois</li>`).join("")}</ul></div>`:"")+
  Object.entries(NEZ_FAM).map(([f,[t]])=>`<h3 class="sec">${t}</h3><div class="card nz-l nz-s">${NEZ.filter(a=>a[2]===f).map(([n,nom])=>`<div>${nzPuce(n)}<div><b>${nom}</b><span>${e(n)}</span>${st.nez.f[n]&&st.nez.f[n].mot?`<em>${esc(st.nez.f[n].mot)}</em>`:""}</div></div>`).join("")}</div>`).join("")
  +(nzVus().length?`<div class="foot"><button class="btn danger" data-nz="zero">Remettre ma progression à zéro</button></div>`:""));
}
function nzVoisins(){
  const conf=Object.entries(st.nez.conf).sort((a,b)=>b[1]-a[1]).slice(0,4).map(([k])=>k.split("-").map(Number));
  const deja=new Set(conf.map(x=>x.join("-"))),li=L=>`<div class="list">${L.map(p=>`<button class="row" data-nz="duo" data-p="${p.join("-")}"><span class="nm">${p.map(nzNom).join(" ou ")}<span class="sub">Flacons ${p.join(" et ")}</span></span>${CHEV}</button>`).join("")}</div>`;
  nzOuvre(head("Séparer deux voisins")+(conf.length?`<h3 class="sec">Tes confusions</h3>${li(conf)}<h3 class="sec">Autres voisins</h3>`:'<p class="src" style="margin:-6px 2px 12px">Choisis deux arômes de la même veine.</p>')+li(NEZ_VOISINS.filter(p=>!deja.has(p.join("-")))));
}
/* Séance de test : nzT = {k, set, choix, par (arômes par essai), essais, i, etape, rep, num, pris, res} */
let nzT=null;
function nzDebut(k,p){
  const vus=nzVus(),min=(NEZ_EXOS.find(x=>x[0]===k)||[])[3]||0,titre=k==="duo"?"Séparer deux voisins":NEZ_EXOS.find(x=>x[0]===k)[1];
  if(vus.length<min){nzOuvre(head(titre)+`<div class="mbox no"><h3>Il te faut d’abord un lot</h3>Cet exercice utilise des arômes que tu as déjà mémorisés.</div><div class="foot"><button class="btn" data-nz="lot">Mémoriser un lot</button></div>`);return}
  const ordre=nzMelange(vus).sort((a,b)=>st.nez.f[a].du.localeCompare(st.nez.f[b].du)||st.nez.f[a].b-st.nez.f[b].b);
  const T={k,titre,par:1,i:0,etape:"prep",rep:[],num:[],pris:[],res:[],intrus:k==="intrus",remise:k==="duo"||k==="melange"};
  if(k==="duo"){T.set=p;T.essais=6}
  else if(k==="melange"){T.par=p||2;T.set=ordre.sort((a,b)=>st.nez.f[b].b-st.nez.f[a].b).slice(0,T.par+2);T.essais=3}
  else{T.set=ordre.slice(0,k==="aveugle"?6:5);T.essais=T.set.length+(T.intrus?1:0)}
  // Dans « Reconnaître à l'aveugle », la liste contient aussi des noms absents : on ne peut pas répondre par élimination.
  const fams=T.set.map(n=>nzA(n)[2]);
  const pieges=k==="aveugle"?nzMelange(NEZ.map(a=>a[0]).filter(n=>!T.set.includes(n))).sort((a,b)=>fams.includes(nzA(b)[2])-fams.includes(nzA(a)[2])).slice(0,4):[];
  T.choix=[...T.set,...pieges].sort((a,b)=>coll(nzNom(a),nzNom(b)));T.set=[...T.set].sort((a,b)=>a-b);
  nzT=T;nzTest();
}
const nzNb=["zéro","un","deux","trois"];
function nzTest(){
  const T=nzT;if(!T)return;let h=head(T.titre);
  if(T.etape==="prep"){
    const L=[[`Sors les flacons ${T.set.join(", ")}`,T.k==="duo"?"Sens-les une fois en lisant leur nom, puis referme-les.":"Ne les sens pas encore."]];
    if(T.intrus)L.push(["Ajoute un flacon pris au hasard","Un flacon que tu n’as pas encore mémorisé. Ne regarde pas son numéro."]);
    L.push(["Mélange-les sans regarder les numéros","Le plus sûr : quelqu’un d’autre te les tend."]);
    if(T.par>1)L.push([`Prends-en ${nzNb[T.par]} à chaque essai`,"Ouvre-les et tiens-les côte à côte sous ton nez. Ne verse jamais un flacon dans un autre."]);
    h+=`${nzEtapes(L)}${T.k==="melange"?`<div class="seg" role="group" aria-label="Nombre d’arômes mêlés" style="margin-bottom:14px">${[2,3].map(n=>`<button data-nz="par" data-n="${n}" aria-pressed="${T.par===n}"${nzVus().length<n+2?" disabled":""}>${n} arômes</button>`).join("")}</div>`:""}
    <div class="foot"><button class="btn" data-nz="go">C’est prêt</button></div>`;
  }else if(T.etape==="fin"){
    const ok=T.res.filter(r=>r.ok).length,rates=T.res.filter(r=>!r.ok);
    h+=`<div class="card nz-z"><b>${ok} sur ${T.res.length}</b><span>${ok===T.res.length?"Tout est juste.":"Les arômes ratés sont à sentir de nouveau, avec leur nom."}</span></div>
    ${rates.length?`<h3 class="sec">À reprendre</h3><div class="cbox"><ul class="cul">${rates.map(r=>`<li>${r.txt}</li>`).join("")}</ul></div>`:""}
    ${T.remise?'<p class="src" style="margin:12px 2px">Cet exercice ne change pas tes dates de révision.</p>':""}
    <div class="foot"><button class="btn ghost" data-nz="encore">Recommencer</button><button class="btn" data-act="close">Terminer</button></div>`;
  }else{
    h+=`<p class="nz-e">${T.par>1?"Mélange":"Flacon"} ${T.i+1} sur ${T.essais}</p>`;
    if(T.etape==="sens"){
      if(T.k==="libre")h+=`<div class="mbox pai-i"><h3>Sens, puis dis un nom</h3>À voix haute, avant de regarder. Si rien ne vient, cherche d’abord la famille : fruit, fleur, végétal, épice, animal ou grillé.</div><div class="foot"><button class="btn" data-nz="ok">J’ai répondu</button></div>`;
      else h+=`<h3 class="sec">${T.par>1?`Quels sont les ${nzNb[T.par]} arômes ?`:"Que sens-tu ?"}</h3><div class="nz-c">${T.choix.map(n=>`<button data-nz="rep" data-n="${n}" aria-pressed="${T.rep.includes(n)}">${nzNom(n)}</button>`).join("")}${T.intrus?`<button data-nz="rep" data-n="0" aria-pressed="${T.rep.includes(0)}">L’intrus</button>`:""}${T.par===1?`<button data-nz="rep" data-n="-1" aria-pressed="${T.rep.includes(-1)}">Je ne sais pas</button>`:""}</div>
      <div class="foot"><button class="btn" data-nz="ok"${T.rep.length<T.par?" disabled":""}>Valider</button></div>`;
    }else if(T.etape==="num"){
      const reste=T.set.filter(n=>!T.pris.includes(n));
      h+=`<h3 class="sec">${T.par>1?"Regarde les numéros des flacons":"Regarde le numéro du flacon"}</h3><div class="nz-c nz-g">${reste.map(n=>`<button data-nz="num" data-n="${n}" aria-pressed="${T.num.includes(n)}">${n}</button>`).join("")}${T.intrus&&!T.pris.includes(0)?`<button data-nz="num" data-n="0" aria-pressed="${T.num.includes(0)}">Un autre</button>`:""}</div>
      <div class="foot"><button class="btn" data-nz="voir"${T.num.length<T.par?" disabled":""}>Voir la réponse</button></div>`;
    }else if(T.etape==="juge"){
      h+=`<div class="card nz-z"><span>Flacon ${T.num[0]}</span><b>${nzNom(T.num[0])}</b><span>${NEZ_FAM[nzA(T.num[0])[2]][0]}</span></div><h3 class="sec">Avais-tu trouvé ?</h3><div class="foot nz-3"><button class="btn ghost" data-nz="juge" data-r="ko">Non</button><button class="btn ghost" data-nz="juge" data-r="famille">La famille</button><button class="btn" data-nz="juge" data-r="ok">Oui</button></div>`;
    }else{
      const r=T.res[T.res.length-1],n=T.num[0],m=T.par===1&&n&&st.nez.f[n]?st.nez.f[n].mot:"";
      h+=`<div class="mbox ${r.ok?"ok":"no"}" role="status"><h3>${r.ok?"C’est juste":"Ce n’est pas ça"}</h3>${r.txt}${m?`<br>Ton souvenir : ${esc(m)}`:""}</div>
      <p class="src" style="margin:0 2px 14px">${r.ok?(T.intrus&&!n?"Sens-le encore et cherche sa famille, puis son nom avec son numéro dans « Les 54 arômes ».":"Referme le flacon et fais une pause à l’air neutre."):"Sens-le encore une fois en disant son nom."}${T.remise?" Remets ensuite les flacons avec les autres et mélange.":" Mets-le ensuite de côté."}</p>
      <div class="foot"><button class="btn" data-nz="suite">${T.i+1<T.essais?"Suivant":"Voir le résultat"}</button></div>`;
    }
  }
  nzOuvre(h);
}
function nzVerdict(){
  const T=nzT,nom=n=>n>0?nzNom(n):n===0?"l’intrus":"rien";
  if(T.par>1){
    const bons=T.num.filter(n=>T.rep.includes(n)).length;
    T.res.push({ok:bons===T.par,txt:`C’était ${T.num.map(nzNom).join(" + ")}. ${bons===T.par?"":`Tu avais ${bons} bonne${bons>1?"s":""} réponse${bons>1?"s":""} sur ${T.par}.`}`});
  }else{
    const n=T.num[0],r=T.rep[0],ok=n===r;
    T.res.push({ok,txt:ok?(n?`${nzNom(n)}, flacon ${n}.`:"C’était bien l’intrus."):`C’était ${nom(n)}${n?`, flacon ${n}`:""}. ${r===-1?"Tu ne savais pas.":`Tu avais répondu ${nom(r)}.`}`});
    if(!T.remise&&n)nzNote(n,ok?"ok":"ko",r>0?r:0);
    else if(T.k==="duo"&&!ok&&r>0){const k=[n,r].sort((a,b)=>a-b).join("-");nzSave({...st.nez,conf:{...st.nez.conf,[k]:(st.nez.conf[k]||0)+1}})}
  }
  T.etape="res";
}
function nzClic(b){
  const k=b.dataset.nz,n=+b.dataset.n,T=nzT;
  if(k==="lot"){const l=nzLot();nzLotSheet(b.dataset.l?+b.dataset.l:l<0?0:l)}
  else if(k==="lots")nzLots();
  else if(k==="appris"){
    const f={...st.nez.f};
    for(const x of NEZ_LOTS[+b.dataset.l]){const mot=$("#nzm"+x).value.trim();f[x]=f[x]?{...f[x],mot}:{b:0,du:nzJour(),ok:0,ko:0,mot}}
    if(nzSave({...st.nez,f}))nzDebut("aveugle");
  }
  else if(["aveugle","intrus","libre","melange"].includes(k))nzDebut(k);
  else if(k==="par")nzDebut("melange",n);
  else if(k==="voisins")nzVoisins();
  else if(k==="duo")nzDebut("duo",b.dataset.p.split("-").map(Number));
  else if(k==="vin")nzOuvre(head("Du flacon au vin")+`<p class="src" style="margin:-6px 2px 12px">Un verre de vin, ton coffret, et les arômes que tu connais déjà.</p>${nzEtapes(NEZ_VIN)}<div class="mbox pai-k"><h3>Pourquoi c’est le plus important</h3>Dans un vin, les odeurs sont mêlées et plus discrètes que dans un flacon. Cet exercice fait le pont entre les deux.</div>`);
  else if(k==="liste")nzListe();
  else if(k==="notice")nzNotice();
  else if(k==="conseils")nzOuvre(head("Rythme et conseils")+nzEtapes(NEZ_CONSEILS));
  else if(k==="sources"){const ul=a=>`<div class="cbox"><ul class="cul">${a.map(x=>`<li>${x}</li>`).join("")}</ul></div>`;
    nzOuvre(head("Sources et limites")+`<h3 class="sec">La méthode de tes podcasts</h3>${ul(NEZ_AVIS)}<h3 class="sec">Ce qui n’est pas prouvé</h3>${ul(NEZ_NV)}<h3 class="sec">Sources consultées le 23 décembre 2026</h3>${ul(NEZ_SRC.map(([t,x,u])=>`<a href="${esc(u)}" target="_blank" rel="noopener" style="color:var(--wine);font-weight:700">${t}</a><br>${x}`))}`)}
  else if(k==="zero")confirmBox("Remettre à zéro ?","Tes résultats et tes souvenirs notés pour les 54 arômes seront effacés. Cette action est définitive.",()=>{if(nzSave({f:{},conf:{}})){closeSheet();toast("Progression remise à zéro")}});
  else if(!T)return;
  else if(k==="go"){T.etape="sens";nzTest()}
  else if(k==="rep"||k==="num"){
    const L=T[k];if(T.par===1)T[k]=[n];else T[k]=L.includes(n)?L.filter(x=>x!==n):L.length<T.par?[...L,n]:L;
    sheet.querySelectorAll(`[data-nz=${k}]`).forEach(x=>x.setAttribute("aria-pressed",T[k].includes(+x.dataset.n)));
    sheet.querySelector(k==="rep"?"[data-nz=ok]":"[data-nz=voir]").disabled=T[k].length<T.par;
  }
  else if(k==="ok"){T.etape="num";nzTest()}
  else if(k==="voir"){if(T.k==="libre")T.etape="juge";else nzVerdict();nzTest()}
  else if(k==="juge"){const r=b.dataset.r,x=T.num[0];T.res.push({ok:r==="ok",txt:`${nzNom(x)}, flacon ${x}.${r==="famille"?" Tu avais la bonne famille.":""}`});nzNote(x,r);T.etape="res";nzTest()}
  else if(k==="suite"){if(!T.remise)T.pris.push(...T.num);T.rep=[];T.num=[];T.i++;T.etape=T.i<T.essais?"sens":"fin";nzTest()}
  else if(k==="encore")nzDebut(T.k,T.k==="duo"?T.set:T.k==="melange"?T.par:undefined);
}
for(const z of[$("#degPage"),sheet])z.addEventListener("click",e=>{const b=e.target.closest("[data-nz]");if(b)nzClic(b)});

/* ---------- onglet Accords mets-vins ---------- (données : accords.js ; CLAUDE.md, section 5 duodecies)
   Trois rubriques demandées le 23 déc. 2026 : règles et saveurs, idées d'accords (du plat ou du vin), avec ma cave. */
const ACC=[
  {id:"regles",nom:"Les règles et les saveurs",desc:"Ce qui marche, et pourquoi",fond:"--gold",rendu:()=>acRegles(),
   ico:'<path d="M16 5v22M10 27h12M6 10h20M6 10l-3 8a3.5 3.5 0 0 0 7 0zM26 10l-4 8a3.5 3.5 0 0 0 7 0z"/>'},
  {id:"idees",nom:"Idées d’accords",desc:"Je pars d’un plat ou d’un vin",fond:"--peach",rendu:()=>acIdees(),
   ico:'<path d="M7 4v6a3 3 0 0 0 6 0V4M10 4v24M17 4h9l-.8 7a3.7 3.7 0 0 1-7.4 0zM21.5 14.5V28M18 28h7"/>'},
  {id:"cave",nom:"Avec ma cave",desc:"Quelle bouteille ouvrir, avec quel plat",fond:"--sky",rendu:()=>acCave(),
   ico:'<path d="M13 28V15c0-2.5 2-3.5 2-6V4h3v5c0 2.5 2 3.5 2 6v13zM13 19h7"/>'}
];
let acCur="",acSens="plat",acQ="",acCaveSens="plat";
const acStyle=k=>ACC_STYLES.find(s=>s[0]===k),acPlat=id=>ACC_PLATS.find(p=>p.id===id);
const acOk=()=>typeof ACC_PLATS!=="undefined";
function accView(id,surPlace){
  acCur=id;const d=ACC.find(x=>x.id===id),home=$("#accHome"),page=$("#accPage");
  home.hidden=!!d;page.hidden=!d;
  if(!acOk()){home.hidden=false;page.hidden=true;home.innerHTML='<div class="empty"><p>Les données de cet onglet n’ont pas pu être chargées. Ferme puis rouvre l’appli.</p></div>';return}
  if(d)page.innerHTML=`<button class="cvback" data-acc="">‹ Accords mets-vins</button><div class="dgh">${degIco(d)}<h2>${d.nom}</h2></div>${d.rendu()}`;
  else home.innerHTML=`<div class="list">${ACC.map(x=>`<button class="row dgr" data-acc="${x.id}">${degIco(x)}<span class="nm">${x.nom}<span class="sub">${x.desc}</span></span>${CHEV}</button>`).join("")}</div>
  <div class="block" style="margin-top:22px"><h2>Les grands classiques</h2><div class="list">${ACC_PLATS.filter(p=>p.c).map(acLigne).join("")}</div></div>
  <div class="list"><button class="row" data-ac-info><span class="nm">Sources et limites<span class="sub">Ce qui est vérifié, ce qui ne l’est pas</span></span>${CHEV}</button></div>`;
  if(!surPlace)window.scrollTo(0,0);
}
const acLigne=p=>`<button class="row" data-ac-plat="${p.id}"><span class="cdot ${acStyle(p.v[0][0])[2]}"></span><span class="nm">${p.nom}<span class="sub">${p.v[0][1]}</span></span>${CHEV}</button>`;
const acSeg=(k,v,L)=>`<div class="seg" role="group" aria-label="Point de départ" style="margin-bottom:14px">${L.map(([x,t])=>`<button data-ac-${k}="${x}" aria-pressed="${v===x}">${t}</button>`).join("")}</div>`;
const acPuces=ids=>`<div class="ac-p">${ids.map(acPlat).map(p=>`<button class="fchip" data-ac-plat="${p.id}">${p.nom}</button>`).join("")}</div>`;
const acPreuve=k=>`<span class="badge ${ACC_PREUVE[k][1]}">${ACC_PREUVE[k][0]}</span>`;
const acLien=k=>{const s=ACC_SRC[k];return`<a href="${esc(s[2])}" target="_blank" rel="noopener">${s[0]}</a>`};
function acRegles(){
  const tab=L=>`<div class="list">${L.map(([t,v,w,p])=>`<button class="row" data-ac-plat="${p}"><span class="nm">${t}<span class="ac-v">${v}</span><span class="sub">${w}</span></span>${CHEV}</button>`).join("")}</div>`;
  return`<p class="art-i">Il n’y a pas d’accord parfait, seulement des mélanges qui aident ou gênent le vin.</p>
  <div class="block"><h2>Ce que le plat fait au vin</h2>${ACC_SAVEURS.map(([s,e,c,x,f])=>`<div class="ac-s" style="background:var(${f})"><b>${s}</b><p>${e}</p><div><span><i>Choisis</i>${c}</span><span><i>Évite</i>${x}</span></div></div>`).join("")}</div>
  <div class="block"><h2>Quel vin pour quel poisson ?</h2>${tab(ACC_POISSON)}</div>
  <div class="block"><h2>Quel vin pour quelle viande ?</h2>${tab(ACC_VIANDE)}</div>
  <div class="block"><h2>Les règles, et leur solidité<span class="n">${ACC_REGLES.length}</span></h2><div class="list">${ACC_REGLES.map(r=>`<button class="row" data-ac-regle="${r.id}"><span class="nm">${r.nom}<span class="sub">${r.fais}</span><span class="ac-b">${acPreuve(r.preuve)}</span></span>${CHEV}</button>`).join("")}</div></div>
  <div class="list"><button class="row" data-ac-info><span class="nm">Sources et limites</span>${CHEV}</button></div>`;
}
const acNorm=t=>norm(t).replace(/œ/g,"oe").replace(/[’']/g," "); // « boeuf » trouve « bœuf »
const acTrouve=()=>{const q=acNorm(acQ.trim());return ACC_PLATS.filter(p=>!q||acNorm(p.nom+" "+p.mots+" "+p.v.map(v=>v[1]+" "+(v[3]||"")).join(" ")).includes(q))};
function acListePlats(){
  const L=acTrouve();
  if(!L.length)return`<div class="empty"><p>Aucun accord vérifié pour « ${esc(acQ)} ».</p><p>Essaie un mot plus général : poisson, agneau, fromage…</p></div>`;
  return ACC_GROUPES.map(([k,t])=>{const l=L.filter(p=>p.g===k);return l.length?`<div class="block"><h2>${t}<span class="n">${l.length}</span></h2><div class="list">${l.map(acLigne).join("")}</div></div>`:""}).join("");
}
const acDeStyle=k=>ACC_PLATS.filter(p=>p.v.some(v=>v[0]===k));
function acIdees(){
  return acSeg("sens",acSens,[["plat","J’ai un plat"],["vin","J’ai un vin"]])+(acSens==="plat"
  ?`<input class="search" id="acq" type="search" placeholder="Rechercher un plat ou un vin…" autocomplete="off" aria-label="Rechercher un accord" value="${esc(acQ)}"><div id="acList">${acListePlats()}</div>`
  :`<div class="list">${ACC_STYLES.map(([k,n,c,r])=>`<button class="row" data-ac-style="${k}"><span class="cdot ${c}"></span><span class="nm">${n}<span class="sub">${r}</span></span><span class="badge b-qte">${pl(acDeStyle(k).length,"plat")}</span>${CHEV}</button>`).join("")}</div>`);
}
/* Style d'un vin de la cave : choix de l'utilisateur (v.styleAccord), sinon appellation, cuvée et cépages, sinon région et couleur.
   sur = false : simple supposition, signalée à l'écran. */
function acDuVin(v){
  const ch=acStyle(v.styleAccord);if(ch&&(!v.couleur||ch[2]===v.couleur))return{k:v.styleAccord,sur:true,par:"choisi par toi"};
  const app=norm([v.appellation,v.cuvee].join(" ")).replace(/’/g,"'"),cep=norm((v.cepages||[]).map(c=>c.nom).join(" "));
  const mot=(t,m)=>new RegExp("(^|[^a-z])"+m.replace(/[ -]/g,"[ -]")+"($|[^a-z])").test(t);
  for(const t of[app,cep])for(const[k,c,m]of ACC_APP){
    if(c!==v.couleur)continue;
    if(!m)return{k,sur:true,par:"d’après la couleur"};
    if(m.split("|").some(x=>mot(t,x)))return{k,sur:true,par:t===app?"d’après l’appellation ou la cuvée":"d’après le cépage"};
  }
  const r=ACC_REG.find(x=>x[1]===v.couleur&&x[2]===v.region);
  return r?{k:r[0],sur:false,par:"supposé d’après la région"}:null;
}
/* L'appellation du vin est-elle nommée par la source ? */
const acNomme=(v,txt)=>{const a=norm(v.appellation).replace(/-/g," ").trim();return a.length>3&&(" "+norm(txt).replace(/[-,]/g," ")+" ").includes(" "+a+" ")};
function acBouteilles(p){
  const ph={apogee:0,"":1,jeunesse:2,declin:3};
  return enCave().map(v=>{const s=acDuVin(v);if(!s)return null;const L=p.v.filter(x=>x[0]===s.k);if(!L.length)return null;
    const n=L.find(x=>acNomme(v,x[1]));return{v,s,a:n||L[0],nomme:!!n,rang:p.v.findIndex(x=>x[0]===s.k)}}).filter(Boolean)
    .sort((a,b)=>b.nomme-a.nomme||ph[phase(a.v)]-ph[phase(b.v)]||b.s.sur-a.s.sur||a.rang-b.rang||byName(a.v,b.v));
}
const acPhase=v=>({apogee:"À son apogée",jeunesse:"Encore jeune",declin:"Apogée dépassé : à boire vite","":""})[phase(v)];
function acLigneVin(x){
  const v=x.v,i=[x.nomme?"Appellation citée par la source":"Même famille : "+acStyle(x.s.k)[1].toLowerCase(),x.s.sur?"":"famille supposée",acPhase(v)].filter(Boolean).join(" · ");
  return`<button class="row" data-ac-vin="${esc(v.id)}"><span class="cdot ${esc(v.couleur||"")}"></span><span class="nm">${esc(vTitle(v)||"Vin sans nom")}<span class="sub">${esc([...vSub(v)].filter(Boolean).join(" · "))}</span><span class="sub">${i}</span></span>${CHEV}</button>`;
}
function acCave(){
  const C=enCave();
  if(!C.length)return`<div class="empty"><p>Ta cave est vide : ajoute tes bouteilles dans « Ma cave » pour voir les accords.</p><button class="btn" data-go="cave">Ouvrir Ma cave</button></div>`;
  const seg=acSeg("csens",acCaveSens,[["plat","J’ai un plat"],["vin","J’ai une bouteille"]]);
  if(acCaveSens==="vin"){
    const L=[...C].sort(byName).map(v=>({v,s:acDuVin(v)}));
    return seg+`<p class="cs">Touche une bouteille pour voir les plats qui lui vont.</p><div class="list">${L.map(({v,s})=>`<button class="row" data-ac-vin="${esc(v.id)}"><span class="cdot ${esc(v.couleur||"")}"></span><span class="nm">${esc(vTitle(v)||"Vin sans nom")}<span class="sub">${esc([...vSub(v),s?acStyle(s.k)[1]+(s.sur?"":" (supposé)"):"Famille à choisir"].filter(Boolean).join(" · "))}</span></span>${CHEV}</button>`).join("")}</div>`;
  }
  const avec=ACC_PLATS.map(p=>({p,n:acBouteilles(p).length})),inc=C.filter(v=>!acDuVin(v)).length;
  return seg+(inc?`<div class="mbox pai-k">${inc>1?`${inc} vins ne sont pas reconnus`:"1 vin n’est pas reconnu"} : ouvre « J’ai une bouteille » pour choisir ${inc>1?"leur":"sa"} famille.</div>`:"")
  +ACC_GROUPES.map(([k,t])=>`<div class="block"><h2>${t}</h2><div class="list">${avec.filter(x=>x.p.g===k).map(({p,n})=>`<button class="row" data-ac-plat="${p.id}" data-cave="1"><span class="nm">${p.nom}</span><span class="badge ${n?"b-eff":"b-qte"}">${n?pl(n,"vin"):"Aucun"}</span>${CHEV}</button>`).join("")}</div></div>`).join("");
}
function acOuvre(html){mode="acc";openId=null;const on=scrim.classList.contains("on");if(on)sheet.innerHTML='<div class="grab"></div>'+html;else openSheet(html);sheet.scrollTop=0}
function acPlatSheet(id,caveDabord){
  const p=acPlat(id);if(!p)return;
  const B=acBouteilles(p),r=ACC_REGLES.find(x=>x.id===p.regle);
  const lies={poisson:["Quel vin pour quel poisson ?",ACC_POISSON],viande:["Quel vin pour quelle viande ?",ACC_VIANDE]}[p.regle];
  const w=lies&&lies[1].find(x=>x[3]===p.id);
  const ks=[...new Set(p.v.map(v=>v[0]))];
  const vins=`<h3 class="sec">Vins conseillés</h3><div class="card ac-l">${ks.map(k=>{const s=acStyle(k);return`<div><h4><span class="cdot ${s[2]}"></span>${s[1]}</h4>${p.v.filter(v=>v[0]===k).map(v=>`<p><b>${v[1]}</b>${v[3]?`<span>${v[3]}</span>`:""}<small>${acLien(v[2])}</small></p>`).join("")}</div>`}).join("")}</div>`;
  const cave=`<h3 class="sec">Dans ma cave</h3>${B.length?`<div class="list">${B.slice(0,caveDabord?99:5).map(acLigneVin).join("")}</div>${!caveDabord&&B.length>5?`<button class="btn ghost" style="width:100%;margin-top:10px" data-ac-plat="${p.id}" data-cave="1">Voir les ${B.length} vins</button>`:""}`:`<p class="cs">${enCave().length?"Aucune bouteille de ta cave n’est dans une famille conseillée.":"Ta cave est vide pour l’instant."}</p>`}`;
  const why=r?`<div class="mbox pai-k"><h3>Pourquoi</h3>${r.pourquoi}<div style="margin-top:10px"><button class="fchip ac-w" data-ac-regle="${r.id}">Voir la règle</button></div></div>`:w?`<div class="mbox pai-k"><h3>Pourquoi</h3><b>${w[1]}.</b> ${w[2]}</div>`:lies?`<div class="mbox pai-k"><h3>Pourquoi</h3>${p.g==="mer"?"Plus le poisson est gras ou la sauce riche, plus le vin peut être ample. Plus la chair est délicate, plus il doit être vif et léger.":"Peu de gras : beaucoup de tanins dessécheraient la bouche."}</div>`:"";
  acOuvre(head(p.nom)+(caveDabord?cave+vins+why:vins+why+cave));
}
function acStyleSheet(k){
  const s=acStyle(k),L=acDeStyle(k);
  acOuvre(head(s[1])+`<p class="chead"><span class="chip kc"><span class="cdot ${s[2]}"></span>${s[3]}</span></p>${acPlatsDe(L,k)}`);
}
/* Plats qui vont à une famille de vin ; les plats où l'appellation est nommée passent devant. */
function acPlatsDe(L,k,v){
  const x=L.map(p=>{const c=p.v.filter(y=>y[0]===k),n=v&&c.find(y=>acNomme(v,y[1]));return{p,a:n||c[0],n:!!n}});
  const li=l=>`<div class="list">${l.map(({p,a})=>`<button class="row" data-ac-plat="${p.id}"><span class="nm">${p.nom}<span class="sub">${a[1]}${a[3]?" · "+a[3]:""}</span></span>${CHEV}</button>`).join("")}</div>`;
  const N=x.filter(y=>y.n),R=x.filter(y=>!y.n);
  return(N.length?`<h3 class="sec">Conseillés pour cette appellation</h3>${li(N)}`:"")+(R.length?`${N.length||v?`<h3 class="sec">Conseillés pour des vins de la même famille</h3>`:""}${ACC_GROUPES.map(([g,t])=>{const l=R.filter(y=>y.p.g===g);return l.length?`<div class="block"><h2>${t}</h2>${li(l)}</div>`:""}).join("")}`:"");
}
function acVinSheet(id){
  const v=vinById(id);if(!v)return;const s=acDuVin(v);
  const opts=ACC_STYLES.filter(x=>x[2]===v.couleur||!v.couleur);
  acOuvre(head(esc(vTitle(v)||"Vin sans nom"))+`${vSub(v)[0]?`<p class="cs">${esc(vSub(v)[0])}</p>`:""}
  <div class="card"><label class="ksort ac-k"><span>Famille</span><select id="acFam" data-id="${esc(v.id)}">${s?"":'<option value="">À choisir…</option>'}${opts.map(x=>`<option value="${x[0]}"${s&&s.k===x[0]?" selected":""}>${x[1]}</option>`).join("")}</select></label><p class="cs" style="margin:8px 0 0">${s?`Famille ${s.par}. Change-la si elle ne correspond pas à ce vin.`:"L’appli ne reconnaît pas ce vin. Choisis sa famille pour voir les plats."}${acPhase(v)?` ${acPhase(v)}.`:""}</p></div>
  ${s?acPlatsDe(acDeStyle(s.k),s.k,v):""}
  <button class="btn ghost" style="width:100%;margin-top:14px" data-ac-fiche="${esc(v.id)}">Voir la fiche du vin</button>`);
}
function acRegleSheet(id){
  const r=ACC_REGLES.find(x=>x.id===id);if(!r)return;
  acOuvre(head(r.nom)+`<p style="margin:0 0 12px">${acPreuve(r.preuve)}</p><div class="mbox ok"><h3>En pratique</h3>${r.fais}</div><div class="mbox pai-i"><h3>Pourquoi</h3>${r.pourquoi}</div>${r.limite?`<div class="mbox no"><h3>À nuancer</h3>${r.limite}</div>`:""}
  <h3 class="sec">Exemples</h3>${acPuces(r.ex)}<p class="src">${r.src.length>1?"Sources":"Source"} : ${r.src.map(acLien).join(" · ")}</p>`);
}
function acInfo(){
  acOuvre(head("Sources et limites")+`<h3 class="sec">À savoir</h3><div class="cbox"><ul class="cul">${ACC_NV.map(x=>`<li>${x}</li>`).join("")}</ul></div>
  <h3 class="sec">Solidité des règles</h3><div class="cbox"><p>${acPreuve("modere")} Étude chez des dégustateurs.</p><p>${acPreuve("labo")} Observé en solution ou sur des cellules, pas à table.</p><p>${acPreuve("usage")} Conseil partagé, sans démonstration trouvée.</p></div>
  <h3 class="sec">Sources consultées le 23 décembre 2026</h3><div class="cbox"><ul class="cul">${Object.keys(ACC_SRC).map(k=>`<li>${acLien(k).replace("<a ",'<a style="color:var(--wine);font-weight:700" ')}<br>${ACC_SRC[k][1]}</li>`).join("")}</ul></div>`);
}
for(const z of[$("#v-accords"),sheet])z.addEventListener("click",e=>{
  const q=s=>e.target.closest(s);let b;
  if(b=q("[data-acc]"))accView(b.dataset.acc);
  else if(b=q("[data-ac-sens]")){acSens=b.dataset.acSens;accView("idees",true)}
  else if(b=q("[data-ac-csens]")){acCaveSens=b.dataset.acCsens;accView("cave",true)}
  else if(b=q("[data-ac-plat]"))acPlatSheet(b.dataset.acPlat,!!b.dataset.cave);
  else if(b=q("[data-ac-style]"))acStyleSheet(b.dataset.acStyle);
  else if(b=q("[data-ac-vin]"))acVinSheet(b.dataset.acVin);
  else if(b=q("[data-ac-regle]"))acRegleSheet(b.dataset.acRegle);
  else if(b=q("[data-ac-info]"))acInfo();
  else if(b=q("[data-ac-fiche]"))vinDetail(b.dataset.acFiche);
});
$("#v-accords").addEventListener("input",e=>{if(e.target.id==="acq"){acQ=e.target.value;$("#acList").innerHTML=acListePlats()}});
sheet.addEventListener("change",e=>{
  if(e.target.id!=="acFam"||!e.target.value)return;const id=e.target.dataset.id,k=e.target.value;
  try{commitCave(withVins(a=>a.map(v=>v.id===id?{...v,styleAccord:k}:v)));toast("Famille enregistrée");acVinSheet(id);if(acCur)accView(acCur,true)}catch(x){toast("L’enregistrement a échoué.")}
});

/* ---------- Les terroirs et leur impact ---------- (données et carte : terroirs.js) */
let terVue="region";
const TER_NOMS={"Alsace":[318,84],"Beaujolais":[211,181],"Bordeaux":[78,228],"Bourgogne":[262,132],"Champagne":[232,92],"Corse":[343,288],"Jura":[294,158],"Languedoc-Roussillon":[247,297],"Provence":[296,268],"Savoie":[305,195],"Sud-Ouest":[137,264],"Vallée de la Loire":[142,122],"Vallée du Rhône":[272,234]};
const terZ=TER_REG.flatMap(r=>r.zones.map(z=>({...z,reg:r.nom})));
const terFond=`<path class="ter-m" d="${TER_CARTE.o}"/><path class="ter-d" d="${TER_CARTE.i}"/>`;
/* Carte de France. sol : ne met en avant que les zones où ce type de sol est cité. */
function terFrance(sol){
  const on=z=>!sol||z.s.includes(sol),pts=[...terZ].sort((a,b)=>on(a)-on(b));
  return`<svg class="ter-f" viewBox="4 -2 372 358" role="img" aria-label="${sol?`Zones où l’on trouve : ${TER_SOLS[sol].nom}`:"Carte des terroirs de France"}">${terFond}${pts.map(z=>{const[x,y]=TER_CARTE.p[z.id];return`<circle cx="${x}" cy="${y}" r="${on(z)?sol?5.5:4:2}" fill="${on(z)?TER_SOLS[sol||z.s[0]].c:"#d9cdd3"}"${on(z)?' class="ter-p"':""}/>`}).join("")}${sol?"":Object.entries(TER_NOMS).map(([n,[x,y]])=>{const w=n.split("-R"),c=TER_CARTE.p[TER_REG.find(r=>r.nom===n).zones[0].id];return`<g data-ter-r="${n}"><circle cx="${c[0]}" cy="${c[1]}" r="15" fill="transparent"/><text x="${x}" y="${y}" text-anchor="middle">${n==="Languedoc-Roussillon"?`Languedoc-<tspan x="${x}" dy="10">Roussillon</tspan>`:n==="Vallée du Rhône"?"Rhône":n==="Vallée de la Loire"?"Loire":n}</text></g>`}).join("")}</svg>`;
}
/* Carte d'une région : cadrage sur ses zones, points numérotés écartés s'ils se touchent (la position reste indicative). */
function terCarte(r){
  const P=r.zones.map(z=>[...TER_CARTE.p[z.id]]),V=r.villes.map(n=>TER_CARTE.p[n]),X=[...P,...V].map(p=>p[0]),Y=[...P,...V].map(p=>p[1]);
  let w=Math.max(34,Math.max(...X)-Math.min(...X)+22),h=Math.max(...Y)-Math.min(...Y)+18;
  w=Math.max(w,h/1.05);h=Math.max(h,w*.62);const u=w/340,x0=(Math.max(...X)+Math.min(...X)-w)/2,y0=(Math.max(...Y)+Math.min(...Y)-h)/2,D=27*u;
  for(let k=0;k<60;k++)for(let i=0;i<P.length;i++)for(let j=0;j<i;j++){let dx=P[i][0]-P[j][0],dy=P[i][1]-P[j][1],d=Math.hypot(dx,dy)||.01;if(d<D){const m=(D-d)/2/d;dx*=m;dy*=m;P[i][0]+=dx;P[i][1]+=dy;P[j][0]-=dx;P[j][1]-=dy}}
  const f=v=>+v.toFixed(2);
  // Nom de ville : à droite, à gauche, dessous ou dessus, là où il gêne le moins les points et le bord.
  const ville=n=>{
    const[x,y]=TER_CARTE.p[n],l=n.length*6.8*u,H=12*u;
    const gene=([a,b])=>P.reduce((t,[px,py])=>t+(px>a-13*u&&px<a+l+13*u&&py>b-H-9*u&&py<b+13*u?1:0),0)+(a<x0+3*u||a+l>x0+w-3*u||b-H<y0||b>y0+h-3*u?3:0);
    const[a,b]=[[x+6*u,y+4*u],[x-6*u-l,y+4*u],[x-l/2,y+17*u],[x-l/2,y-7*u],[x+19*u,y+4*u],[x-l/2,y-18*u],[x-l/2,y+27*u]].reduce((m,c)=>gene(c)<gene(m)?c:m);
    return`<rect x="${f(x-2.5*u)}" y="${f(y-2.5*u)}" width="${f(5*u)}" height="${f(5*u)}" fill="#7d6a75"/><text x="${f(a+l/2)}" y="${f(b)}" font-size="${f(12*u)}" text-anchor="middle">${n}</text>`;
  };
  return`<svg class="ter-z" viewBox="${f(x0)} ${f(y0)} ${f(w)} ${f(h)}" role="img" aria-label="Carte des zones : ${r.nom}">${terFond}${r.villes.map(ville).join("")}${r.zones.map((z,i)=>`<circle class="ter-p" cx="${f(P[i][0])}" cy="${f(P[i][1])}" r="${f(12.5*u)}" fill="${TER_SOLS[z.s[0]].c}"/><text class="n" x="${f(P[i][0])}" y="${f(P[i][1]+4.8*u)}" font-size="${f(14*u)}" text-anchor="middle"${z.s[0]==="volcan"?' style="fill:#fff"':""}>${i+1}</text>`).join("")}</svg>`;
}
const terPuce=k=>`<button class="ter-t" data-ter-s="${k}"><i style="background:${TER_SOLS[k].c}"></i>${TER_SOLS[k].nom}</button>`;
const terSrc=L=>`<details class="msrc"><summary>Sources</summary><ul class="cul" style="margin-top:10px">${[...new Set(L)].map(k=>TER_SRC[k]).map(([t,x,u])=>`<li><a href="${esc(u)}" target="_blank" rel="noopener" style="color:var(--wine);font-weight:700">${t}</a><br>${x}</li>`).join("")}</ul></details>`;
function terPage(){
  const seg=`<div class="seg" role="group" aria-label="Classement" style="margin-bottom:14px">${[["region","Par région"],["sol","Par type de sol"]].map(([k,t])=>`<button data-ter-v="${k}" aria-pressed="${terVue===k}">${t}</button>`).join("")}</div>`;
  const bas=`<div class="list" style="margin-top:18px"><button class="row" data-ter-i="action"><span class="nm">Comment le sol agit sur le vin<span class="sub">L’eau, la chaleur, et pas le goût de la pierre</span></span>${CHEV}</button><button class="row" data-ter-i="sources"><span class="nm">Sources et limites<span class="sub">Ce qui est vérifié, ce qui ne l’est pas</span></span>${CHEV}</button></div>`;
  if(terVue==="sol")return seg+`<div class="list">${Object.entries(TER_SOLS).map(([k,s])=>`<button class="row" data-ter-s="${k}"><span class="ter-c" style="background:${s.c}"></span><span class="nm">${s.nom}<span class="sub">${s.bref}</span></span>${CHEV}</button>`).join("")}</div>`+bas;
  return seg+`<div class="card ter-k">${terFrance()}<p class="cs">Chaque point est une zone, à la couleur de son sol principal. Touche une région.</p></div>
  <div class="list">${TER_REG.map(r=>`<button class="row" data-ter-r="${r.nom}"><span class="nm">${r.nom}<span class="sub">${[...new Set(r.zones.map(z=>z.s[0]))].slice(0,3).map(k=>TER_SOLS[k].nom.split(/,| et /)[0]).join(", ").toLowerCase().replace(/^./,c=>c.toUpperCase())}</span></span><span class="pai-d" aria-hidden="true">${[...new Set(r.zones.map(z=>z.s[0]))].slice(0,3).map(k=>`<i style="background:${TER_SOLS[k].c}"></i>`).join("")}</span>${CHEV}</button>`).join("")}</div>`+bas;
}
const TER_NSP='<span class="nr">Je ne sais pas : aucune source ne relie ce sol à un style.</span>';
function terOuvre(html){mode="ter";openId=null;openSheet(html);sheet.scrollTop=0}
function terRegion(n){
  const r=TER_REG.find(x=>x.nom===n);if(!r)return;
  terOuvre(head(r.nom)+`<p class="art-i">${r.intro}</p><div class="card ter-k">${terCarte(r)}</div>
  ${r.zones.map((z,i)=>`<div class="card ter-b"><div class="ter-h"><span class="ter-n" style="background:${TER_SOLS[z.s[0]].c}${z.s[0]==="volcan"?";color:#fff":""}">${i+1}</span><div><h3>${z.nom}</h3><p>${z.ou}</p></div></div>
  <div class="ter-l">${z.s.map(terPuce).join("")}</div><p>${z.sol}</p><p class="ter-w"><b>Dans le vin</b>${z.vin||TER_NSP}</p></div>`).join("")}
  ${terSrc(r.zones.flatMap(z=>z.src))}`);
}
function terSol(k){
  const s=TER_SOLS[k],L=terZ.filter(z=>z.s.includes(k));if(!s)return;
  terOuvre(head(s.nom)+`<div class="pai-s ter-e" style="border-color:${s.c}"><b>${s.bref}</b></div>
  <h3 class="sec">La roche</h3><div class="cbox"><p>${s.roche}</p></div>
  <h3 class="sec">Effet sur la vigne</h3><div class="cbox"><p>${s.vigne}</p></div>
  <h3 class="sec">Effet sur le vin</h3><div class="mbox ok" style="margin:0 0 12px">${s.vin||TER_NSP}${s.preuve?`<p class="ter-q">Niveau de preuve : ${s.preuve.toLowerCase()}</p>`:""}</div>
  <div class="mbox pai-k"><h3>À nuancer</h3>${s.nuance}</div>
  <h3 class="sec">Où le trouver</h3><div class="card ter-k">${terFrance(k)}</div>
  <div class="list" style="margin-bottom:14px">${L.map(z=>`<button class="row" data-ter-r="${z.reg}"><span class="nm">${z.nom}<span class="sub">${z.reg}</span></span>${CHEV}</button>`).join("")}</div>
  ${terSrc([...s.src,"roches"])}`);
}
function terInfo(k){
  const ul=a=>`<div class="cbox"><ul class="cul">${a.map(x=>`<li>${x}</li>`).join("")}</ul></div>`;
  if(k==="action")terOuvre(head("Comment le sol agit")+`<div class="card"><ol class="art-g">${TER_ACTION.map(([t,x])=>`<li><div><b>${t}</b><span>${x}</span></div></li>`).join("")}</ol></div>${terSrc(["revue","concept","hierarchie","mineral"])}`);
  else terOuvre(head("Sources et limites")+`<h3 class="sec">À savoir avant de lire</h3>${ul(TER_NV)}<h3 class="sec">Sources consultées le 23 décembre 2026</h3><p class="src" style="margin:-4px 2px 10px">Les cahiers des charges sont des textes officiels : preuve forte pour la nature des sols, faible pour leur effet sur le goût. Fond de carte : IGN, Admin Express, licence ouverte.</p>${ul(Object.values(TER_SRC).map(([t,x,u])=>`<a href="${esc(u)}" target="_blank" rel="noopener" style="color:var(--wine);font-weight:700">${t}</a><br>${x}`))}`);
}
for(const z of[$("#degPage"),sheet])z.addEventListener("click",e=>{
  const r=e.target.closest("[data-ter-r]"),s=e.target.closest("[data-ter-s]"),v=e.target.closest("[data-ter-v]"),i=e.target.closest("[data-ter-i]");
  if(r)terRegion(r.dataset.terR);else if(s)terSol(s.dataset.terS);else if(i)terInfo(i.dataset.terI);
  else if(v){terVue=v.dataset.terV;degView("terroirs",true)}
});

/* ---------- Les élevages et leur impact ---------- (données : elevages.js) */
let elvVue="etapes",elvCoul="rouge";
const ELV_COUL={rouge:"#a94a63",blanc:"#e3c65c",rose:"#f0a3b1",bulles:"#cfd9a0"};
/* Silhouettes des contenants, dessinées pour l'appli (à titre indicatif, pas à l'échelle). */
const elvFut=(w,h)=>{const x=24-w/2,y=42-h,b=w*.14;return`<path d="M${x+b} ${y}h${w-2*b}q${b*2} ${h/2} 0 ${h}h${-(w-2*b)}q${-b*2} ${-h/2} 0 ${-h}z" fill="#e2b98c"/><path d="M${x+b*.35} ${y+h*.28}h${w-b*.7}M${x+b*.35} ${y+h*.72}h${w-b*.7}" stroke-width="2.4"/>`};
const ELV_DES={
  inox:'<path d="M13 10l11-5 11 5v28H13z" fill="#dfe6ec"/><path d="M13 10h22M16 38v5M32 38v5M21 31h6v5h-6z"/>',
  beton:'<path d="M9 9h30v32H9z" fill="#d3cfca"/><path d="M19 27h10v9H19zM24 9V6"/>',
  oeuf:'<path d="M24 4c8 0 13 13 13 22a13 13 0 0 1-26 0C11 17 16 4 24 4z" fill="#d3cfca"/><path d="M16 38l-3 5M32 38l3 5M20 28h8v6h-8z"/>',
  barrique:elvFut(19,23),demimuid:elvFut(27,30),foudre:elvFut(42,38),
  amphore:'<path d="M19 5h10v5c7 3 9 9 8 16-1 8-7 13-9 17h-8c-2-4-8-9-9-17-1-7 1-13 8-16z" fill="#dd9c78"/><path d="M19 10h10M12 24h24"/>',
  bonbonne:'<path d="M21 5h6v8c8 2 12 8 12 15 0 9-6 14-15 14S9 37 9 28c0-7 4-13 12-15z" fill="#d6e6d2"/><path d="M10 27h28v2c0 8-6 13-14 13s-14-5-14-13z" fill="#c67a3c"/>',
  copeaux:'<path d="M9 14l5-7 24 24-6 6zM26 8l5-3 9 12-5 4zM8 30l6-4 9 12-6 4z" fill="#e2b98c"/>'
};
const elvIco=k=>`<svg class="elv-i" viewBox="0 0 48 48" width="48" height="48" aria-hidden="true" fill="none" stroke="#6b4a3d" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">${ELV_DES[k]}</svg>`;
const elvPv=p=>p?`<p class="ter-q">Niveau de preuve : ${p.toLowerCase()}</p>`:"";
const elvLien=([t,x,l])=>`<li><a href="${esc(encodeURI(l))}" target="_blank" rel="noopener" style="color:var(--wine);font-weight:700">${t}</a><br>${x}</li>`;
const elvSrc=L=>L.length?`<details class="msrc"><summary>Sources</summary><ul class="cul" style="margin-top:10px">${[...new Set(L)].map(k=>elvLien(ELV_SRC[k])).join("")}</ul></details>`:"";
const elvNu=t=>t?`<div class="mbox pai-k"><h3>À nuancer</h3>${t}</div>`:"";
const elvRow=(a,k,nom,sub,av="")=>`<button class="row" data-elv-${a}="${k}">${av}<span class="nm">${nom}<span class="sub">${sub}</span></span>${CHEV}</button>`;
function elvPage(){
  const seg=`<div class="seg elv-s" role="group" aria-label="Parties" style="margin-bottom:14px">${[["etapes","Étapes"],["cont","Contenants"],["choix","Élevage"],["but","But"]].map(([k,t])=>`<button data-elv-v="${k}" aria-pressed="${elvVue===k}">${t}</button>`).join("")}</div>`;
  const bas=`<div class="list" style="margin-top:18px">${elvRow("i","cepages","L’élevage selon le cépage","Les repères de l’onglet Cépages")}${elvRow("i","sources","Sources et limites","Ce qui est vérifié, ce qui ne l’est pas")}</div>`;
  let c;
  if(elvVue==="cont")c=`<p class="art-i">Un contenant joue sur deux choses : l’air qui entre et le bois qui parfume.</p><div class="list">${Object.entries(ELV_CONT).map(([k,x])=>elvRow("c",k,x.nom,x.bref,elvIco(k))).join("")}</div>
    <div class="card elv-m"><h3>Le même vin, six contenants</h3><p class="cs">Arômes de bois mesurés dans un merlot du Médoc après 9 mois, en µg/L.</p>${ELV_MESURE.map(([n,v,k])=>`<button data-elv-c="${k}"><span>${n}</span><b>${v}</b><i style="width:${Math.round(v/ELV_MESURE[0][1]*100)}%"></i></button>`).join("")}<p class="cs">Plus le fût est grand, moins il y a de bois en contact avec chaque litre. Un seul essai, sur un seul vin.</p>${elvSrc(["medoc"])}</div>`;
  else if(elvVue==="choix")c=`<p class="art-i">Une fois le contenant choisi, ces réglages changent encore le vin.</p><div class="list">${Object.entries(ELV_CHOIX).map(([k,x])=>elvRow("x",k,x.nom,x.bref)).join("")}</div>`;
  else if(elvVue==="but")c=`<p class="art-i">Pars de ce que le vigneron veut dans le verre, et regarde comment il y arrive.</p><div class="list">${ELV_BUTS.map(b=>elvRow("b",b.id,b.nom,pl(b.l.length,"moyen"))).join("")}</div>`;
  else{
    const p=ELV_PARC[elvCoul];
    c=`<div class="seg per" role="group" aria-label="Couleur du vin">${Object.entries(ELV_PARC).map(([k,x])=>`<button data-elv-k="${k}" aria-pressed="${elvCoul===k}">${x.nom}</button>`).join("")}</div><p class="art-i">${p.i}</p>
    <div class="list elv-e">${p.e.map((k,i)=>elvRow("e",k,ELV_ETAPES[k].nom,ELV_ETAPES[k].bref,`<span class="elv-n" style="background:${ELV_COUL[elvCoul]}${elvCoul==="rouge"?";color:#fff":""}">${i+1}</span>`)).join("")}</div>`;
  }
  return seg+c+bas;
}
function elvOuvre(html){mode="elv";openId=null;openSheet(html);sheet.scrollTop=0}
function elvEtape(k){
  const e=ELV_ETAPES[k],P=ELV_PARC[elvCoul].e,s=P[P.indexOf(k)+1]&&P.includes(k)?P[P.indexOf(k)+1]:"";if(!e)return;
  elvOuvre(head(e.nom)+`<p class="art-i">${e.quoi}</p>
  ${e.t.length?`<h3 class="sec">${e.liens?"Des durées réelles":"Les techniques et leur but"}</h3>`:""}${e.t.map(([n,q,b,p])=>`<div class="card ter-b elv-t"><h3>${n}</h3>${q?`<p>${q}</p>`:""}<p class="ter-w"><b>${e.liens?"Durée":"But et effet"}</b>${b}</p>${elvPv(p)}</div>`).join("")}
  ${e.liens?`<div class="list" style="margin-bottom:14px">${elvRow("v","cont","Choisir le contenant","Cuve, barrique, foudre, amphore…")}${elvRow("v","choix","Régler l’élevage","Bois neuf, durée, lies, air")}</div>`:""}
  ${elvNu(e.nuance)}
  ${s?`<button class="btn elv-suite" data-elv-e="${s}">Étape suivante : ${ELV_ETAPES[s].nom.replace(/^./,c=>c.toLowerCase())}</button>`:""}
  ${elvSrc([...e.t.flatMap(t=>t[4]),...e.src])}`);
}
function elvCont(k){
  const x=ELV_CONT[k];if(!x)return;
  elvOuvre(head(x.nom)+`<div class="pai-s elv-h">${elvIco(k)}<div><b>${x.bref}</b><span>${x.vol}</span></div></div>
  <div class="cbox elv-f"><p><b>Air</b>${x.air}</p><p><b>Goût de bois</b>${x.bois}</p></div>
  <h3 class="sec">Effet sur le vin</h3><div class="mbox ok" style="margin:0 0 12px">${x.vin}${elvPv(x.preuve)}</div>
  <h3 class="sec">Pour quoi faire</h3><div class="cbox" style="margin-bottom:12px"><p>${x.pour}</p></div>${elvNu(x.nuance)}${elvSrc(x.src)}`);
}
function elvChoix(k){
  const x=ELV_CHOIX[k];if(!x)return;
  elvOuvre(head(x.nom)+`<p class="art-i">${x.bref}.</p><div class="cbox elv-f elv-o" style="margin-bottom:12px">${x.o.map(([n,t])=>`<p><b>${n}</b>${t}</p>`).join("")}${elvPv(x.preuve)}</div>${elvNu(x.nuance)}${elvSrc(x.src)}`);
}
function elvBut(id){
  const b=ELV_BUTS.find(x=>x.id===id),T={e:ELV_ETAPES,c:ELV_CONT,x:ELV_CHOIX};if(!b)return;
  elvOuvre(head(b.nom)+`<p class="art-i">Les moyens possibles. Touche une ligne pour voir l’effet, la preuve et les réserves.</p><div class="list">${b.l.map(([t,k,p])=>elvRow(t,k,p,T[t][k].nom)).join("")}</div>`);
}
function elvInfo(){
  const ul=a=>`<div class="cbox"><ul class="cul">${a.map(x=>`<li>${x}</li>`).join("")}</ul></div>`;
  elvOuvre(head("Sources et limites")+`<h3 class="sec">Les niveaux de preuve</h3>${ul(["<b>Modérée</b> : plusieurs essais, ou une synthèse d’études.","<b>Faible</b> : un seul essai, ou un avis de professionnel.","<b>Usage</b> : une règle ou une description tirée d’un texte officiel ou technique.","<b>Contradictoire</b> : les essais ne disent pas la même chose."])}
  <h3 class="sec">À savoir avant de lire</h3>${ul(ELV_NV)}<h3 class="sec">Sources consultées le 23 décembre 2026</h3><div class="cbox"><ul class="cul">${Object.values(ELV_SRC).map(elvLien).join("")}</ul></div>`);
}
for(const z of[$("#degPage"),sheet])z.addEventListener("click",e=>{
  const b=e.target.closest("[data-elv-v],[data-elv-k],[data-elv-e],[data-elv-c],[data-elv-x],[data-elv-b],[data-elv-i]");if(!b)return;
  const d=b.dataset;
  if(d.elvE)elvEtape(d.elvE);else if(d.elvC)elvCont(d.elvC);else if(d.elvX)elvChoix(d.elvX);else if(d.elvB)elvBut(d.elvB);
  else if(d.elvI==="cepages")cepInfo();else if(d.elvI)elvInfo();
  else{const s=z===sheet;if(d.elvV)elvVue=d.elvV;else elvCoul=d.elvK;if(s)closeSheet();degView("elevages",!s)}
});

go(location.hash.slice(1)||"accueil");
render();
boot();

/* ---------- hors connexion ---------- */
if("serviceWorker" in navigator){
  // Quand une nouvelle version vient d'être installée, on recharge une fois pour l'afficher.
  const hadController=!!navigator.serviceWorker.controller;let reloaded=false;
  navigator.serviceWorker.addEventListener("controllerchange",()=>{if(hadController&&!reloaded){reloaded=true;location.reload()}});
  window.addEventListener("load",()=>{navigator.serviceWorker.register("./sw.js").then(r=>{
    r.update();
    // Sur téléphone, on revient souvent dans l'appli sans la relancer : on vérifie aussi à ce moment-là.
    document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")r.update().catch(()=>{})});
  }).catch(()=>{})});
}
/* Numéro de version affiché sur l'accueil (nom du cache hors connexion), pour savoir quelle version tourne. */
if(window.caches)caches.keys().then(k=>{const v=k.filter(x=>x.startsWith("dico-")).sort().pop();if(v)$("#ver").textContent="Version "+v.replace("dico-","")}).catch(()=>{});
}
