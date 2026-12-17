{
const REGIONS=["Alsace","Beaujolais","Bordeaux","Bourgogne","Champagne","Corse","Jura","Languedoc-Roussillon","Provence","Savoie","Vallée de la Loire","Vallée du Rhône"];
const RCOL={"Alsace":"#e7efb8","Beaujolais":"#e3d4f2","Bordeaux":"#efc3cf","Bourgogne":"#f6d2dc","Champagne":"#f6e7b3","Corse":"#c9ecdf","Jura":"#f1e2b8","Languedoc-Roussillon":"#f8d6bf","Provence":"#dcd3f3","Savoie":"#cfe3f4","Vallée de la Loire":"#d3e9cf","Vallée du Rhône":"#f6cdb8"};
const EXTRA=["#f3d3e6","#d5eef0","#ece0c9","#d8dcf3","#e2f0d0","#f5dccf"];
const VIEWS={accueil:"Mon Dico du Vin",domaines:"Mes domaines",cepages:"Les cépages",millesimes:"Les millésimes",degustation:"La dégustation",cave:"Ma cave"};
const STAR='<path d="M12 2.6l2.9 6 6.6.8-4.9 4.6 1.3 6.5L12 17.3l-5.9 3.2 1.3-6.5-4.9-4.6 6.6-.8z"/>';
const CHEV='<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const XI='<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
const LSK="dicoVin.v1";

const st={dom:[],vis:[],ready:false,q:""};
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
   Format enregistré : { schema:1, domaines:[...], visites:[...] }
   On sait aussi relire l'ancien format de secours de la v1 : { dom:[...], vis:[...] }. */
const store={
  locked:false, // true si les données existantes sont illisibles : on n'écrase jamais
  read(){
    let raw=null;
    try{raw=localStorage.getItem(LSK)}catch(e){return{ok:false,why:"acces"}}
    if(raw==null)return{ok:true,dom:[],vis:[]};
    try{
      const j=JSON.parse(raw);
      const dom=Array.isArray(j.domaines)?j.domaines:Array.isArray(j.dom)?j.dom:[];
      const vis=Array.isArray(j.visites)?j.visites:Array.isArray(j.vis)?j.vis:[];
      return{ok:true,dom,vis};
    }catch(e){return{ok:false,why:"illisible"}}
  },
  write(dom,vis){
    if(this.locked)return false;
    try{localStorage.setItem(LSK,JSON.stringify({schema:1,domaines:dom,visites:vis}));return true}catch(e){return false}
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
    st.dom=r.dom;st.vis=r.vis;
    if(migrate(st.dom))store.write(st.dom,st.vis);
  }
  else{store.locked=true;banner(r.why==="acces"?"Le stockage de cet appareil est inaccessible : rien ne pourra être enregistré.":"Les données enregistrées sont illisibles. Par sécurité, l’appli ne modifiera rien tant que le problème n’est pas réglé.")}
  st.ready=true;render();
  try{if(navigator.storage&&navigator.storage.persist)await navigator.storage.persist()}catch(e){}
}

/* ---------- navigation ---------- */
function go(v,push=true){
  if(!VIEWS[v])v="accueil";
  document.querySelectorAll(".view").forEach(s=>s.classList.toggle("on",s.id==="v-"+v));
  document.querySelectorAll(".nav button").forEach(b=>{if(b.dataset.go===v)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")});
  $("#title").textContent=VIEWS[v];
  if(push&&location.hash!=="#"+v)history.replaceState(null,"","#"+v);
  window.scrollTo(0,0);
}
document.addEventListener("click",e=>{const b=e.target.closest("[data-go]");if(b)go(b.dataset.go)});
window.addEventListener("hashchange",()=>go(location.hash.slice(1),false));

/* ---------- rendu ---------- */
function render(){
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
function closeSheet(){scrim.classList.remove("on");document.body.style.overflow="";openId=null;mode=null;lastFocus&&lastFocus.focus&&lastFocus.focus();lastFocus=null}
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
  const data=JSON.stringify({exporte:new Date().toISOString(),domaines:st.dom,visites:st.vis},null,2);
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
  ${sec("Effet de l’élevage et du temps",c.elevage)}
  ${sec("Pièges de dégustation classiques",c.pieges)}
  ${c.origine?sec("Origine",c.origine.texte,c.origine):""}
  ${c.sourceTexte?`<p class="src" style="margin-top:14px">Textes des rubriques : ${esc(c.sourceTexte)}.</p>`:""}`;
  openSheet(html);sheet.scrollTop=0;
}
function cepInfo(){
  const I=CEP_INFO;mode="cep";openId=null;
  const ul=a=>`<ul class="cul">${a.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`;
  openSheet(head("Repères de dégustation")+
  `<p class="src" style="margin:-6px 2px 12px">Textes repris de ta fiche Word.</p>
  <h3 class="sec">Avertissement méthodologique</h3><div class="cbox">${ul(I.avert)}<p class="nr">Ajout de l’appli : les surfaces affichées dans les fiches viennent de FranceAgriMer (2024) ou de Plantgrape (2016-2018), avec la source sur chaque fiche.</p></div>
  <h3 class="sec">Ce que l’élevage change</h3><div class="cbox"><p>${esc(I.elevageIntro)}</p>${ul(I.elevage)}</div>
  <h3 class="sec">Les trois erreurs de raisonnement</h3><div class="cbox">${ul(I.erreurs)}</div>
  <h3 class="sec">Limites et sources</h3><div class="cbox">${ul(I.limites)}${ul(I.refs)}<p>${esc(I.refsNote)}</p></div>`);
}
$("#cq").oninput=e=>{cst.q=e.target.value;renderCep()};
$("#csort").onclick=e=>{const b=e.target.closest("button");if(!b)return;cst.sort=b.dataset.s;$("#csort").querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",x===b));renderCep()};
$("#cinfo").onclick=cepInfo;
$("#cepList").addEventListener("click",e=>{const r=e.target.closest("[data-cep]");if(r)cepDetail(r.dataset.cep)});
renderCep();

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
