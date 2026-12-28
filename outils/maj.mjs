// Contrôle une mise à jour des notes et des années, recalcule la note sur 20 de chaque vin et prépare la version du site.
// node outils/maj.mjs <page en ligne> <page modifiée> <dossier du site>
// Ajouter --design à la fin quand la mise en page change exprès.
// La page modifiée est réécrite avec les notes sur 20 recalculées. En cas d'erreur, rien n'est écrit.
import fs from "node:fs";import vm from "node:vm";
const [,,av,ap,site,opt]=process.argv,design=opt=="--design",avant=fs.readFileSync(av,"utf8"),apres=fs.readFileSync(ap,"utf8"),err=[],info=[];
const DATA=["PRO","CLASSIQ","SPECT","A","NV"];
const bloc=(t,n)=>{const i=t.search(new RegExp(`^const ${n}=[\\[{]`,"m"));if(i<0)throw Error("bloc introuvable : "+n);const m=/[}\]];(\n|$)/g;m.lastIndex=i;const f=m.exec(t);return[i,f.index+2]};
const lit=(t,n)=>{const[i,j]=bloc(t,n);return vm.runInNewContext("("+t.slice(t.indexOf("=",i)+1,j-1)+")")};
// hors des données, seules la ligne des sources et celle des styles d'années peuvent changer
const reste=t=>{for(const n of DATA){const[i,j]=bloc(t,n);t=t.slice(0,i)+"@"+n+t.slice(j)}return t.replace(/<p class="note">Sources pour .*/,"@sources").replace(/<div class="sty">.*/,"@styles").replace(/Relevées en ligne le .*/,"@date")};
if(!design&&reste(avant)!==reste(apres))err.push("la page a changé en dehors des notes et des années");
const B=lit(avant,"B"),O={},N={};for(const n of DATA){O[n]=lit(avant,n);N[n]=lit(apres,n)}
const dit=(ok,m)=>{if(!ok)err.push(m)},an=new Date().getFullYear(),note=x=>/^\d{2,3}(\.\d)?(-\d{2,3}|\+)?$/.test(x)&&parseFloat(x)>=70&&parseFloat(x)<=100;
const mil=e=>+(e.slice(0,e.lastIndexOf(":")).match(/(19|20)\d\d$/)?.[0]||0);
const parts={h:s=>s.split(","),w:s=>[s],d:s=>[s],j:s=>[String(s)]};
const plat=(n,D)=>{const o=new Set;for(const w in D)for(const b in D[w]){const v=D[w][b];for(const e of n=="PRO"?Object.keys(v).flatMap(k=>parts[k]?parts[k](v[k]).map(x=>k+"|"+x):[k]):n=="CLASSIQ"?v.split(";"):[v])o.add(`${w} / ${b} / ${e}`)}return o};
for(const n of["PRO","CLASSIQ","SPECT"]){
for(const w in N[n]){dit(w in B,`${n} : vin inconnu ${w}`);const noms=new Set((B[w]||"").split(/[|,]/).map(s=>s.trim()));
for(const b in N[n][w]){const v=N[n][w][b],ou=`${n} ${w} / ${b}`;dit(noms.has(b),ou+" : bouteille absente de la liste");
if(n=="PRO"){for(const k in v)dit("hwdj".includes(k),ou+" : clé "+k);
if(v.h)for(const e of v.h.split(","))dit(/:[0-3]$/.test(e),ou+" : étoiles "+e);
if(v.w)dit(note(v.w.split(":").pop()),ou+" : note "+v.w);if(v.j)dit(v.j>=10&&v.j<=20,ou+" : note "+v.j)}
else for(const e of v.split(";")){if(n=="CLASSIQ")dit(/^[DRPJV]\|/.test(e),ou+" : source "+e);const k=e.lastIndexOf(":");dit(k>0&&note(e.slice(k+1)),ou+" : note "+e);const y=mil(e);dit(!y||y<=an,ou+" : millésime "+e)}}}
const a=plat(n,O[n]),b=plat(n,N[n]);// Wine Spectator : une seule note par bouteille, un millésime plus récent peut la remplacer
const suit=x=>{const[w,c,e]=x.split(" / "),v=n=="SPECT"&&N[n][w]?.[c];return v&&mil(v)>mil(e)};
for(const x of a)if(!b.has(x)&&!suit(x))err.push(`${n} : note perdue ou modifiée, ${x}`);for(const x of b)if(!a.has(x))info.push(`+ ${n} ${x}`)}
// années
N.A.forEach((a,i)=>{dit(a.length==7&&a.slice(2).every(s=>typeof s=="string"&&s),`année ${a[0]} : textes`);dit(a[1]===null||a[1].length==9&&a[1].every(x=>Number.isInteger(x)&&x>=1&&x<=5),`année ${a[0]} : notes`);if(i)dit(a[0]==N.A[i-1][0]-1,`année ${a[0]} : ordre`);
const o=O.A.find(x=>x[0]==a[0]);if(!o)info.push(`+ année ${a[0]}`);else if(JSON.stringify(o)!=JSON.stringify(a)){dit(a[0]>=an-4,`année ${a[0]} : trop ancienne pour changer`);info.push(`~ année ${a[0]} : ${JSON.stringify(o[1])} devient ${JSON.stringify(a[1])}`)}});
for(const o of O.A)dit(N.A.some(a=>a[0]==o[0]),`année ${o[0]} perdue`);dit(N.A[0][0]<=an,"année dans le futur");
// note sur 20 : moyenne sur 100, étoiles et médaille à demi-poids, trois notes fictives à 91
const X=JSON.parse(fs.readFileSync(new URL("notes-sans-bouteille.json",import.meta.url),"utf8")),H=[87,89,91,93],NV={};
const pair=x=>{const f=Math.floor(x);return x-f==.5?f+f%2:Math.round(x)};
for(const w in B){const v=[],P=N.PRO[w]||{};for(const b in P){const p=P[b];if(p.h)p.h.split(",").forEach(e=>v.push([H[+e.at(-1)],.5]));if(p.w)v.push([+p.w.split(":").pop(),1]);if(p.d)v.push([97,.5]);if(p.j)v.push([p.j*2+61,1])}
for(const b in N.SPECT[w]||{})if(!P[b]?.w)v.push([+N.SPECT[w][b].split(":").pop(),1]);
for(const b in N.CLASSIQ[w]||{})N.CLASSIQ[w][b].split(";").forEach(e=>v.push([parseFloat(e.split(":").pop()),1]));
(X[w]?.w||[]).forEach(x=>v.push([x,1]));(X[w]?.h||[]).forEach(x=>v.push([H[x],.5]));
const m=(v.reduce((s,[a,b])=>s+a*b,0)+273)/(v.reduce((s,[,b])=>s+b,0)+3);NV[w]=[pair(Math.max(13,Math.min(19.5,14+(m-89.5)*.85))*2)/2,v.length];
dit(v.length,w+" : aucune note");const o=O.NV[w];if(o&&o[0]!=NV[w][0]){info.push(`= ${w} : ${o[0]} devient ${NV[w][0]} sur 20`);dit(Math.abs(o[0]-NV[w][0])<=1,w+" : la note bouge de plus d'un point, à vérifier")}}
if(err.length){console.log("ERREURS, rien n'est écrit\n"+err.slice(0,40).join("\n"));process.exit(1)}
const[i,j]=bloc(apres,"NV"),page=apres.slice(0,i)+"const NV={"+Object.entries(NV).map(([k,[n,c]])=>`"${k}":[${n.toFixed(1)},${c}]`).join(",")+"};"+apres.slice(j);
for(const m of page.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(m[1]);
// version du site : carte servie sur place, description et icône
let s=page;const r=(a,b)=>{if(s.split(a).length!=2)throw Error("repère introuvable : "+a);s=s.replace(a,()=>b)},d="Un atlas illustré des grands vins français : la carte des domaines, les vins par aliment, région ou prix, les millésimes et les bases de la dégustation.";
r("https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css","lib/leaflet.css");r("https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js","lib/leaflet.js");
r('<meta name="viewport"',`<meta name="description" content="${d}">\n<meta property="og:title" content="Le Tour des Grands Crus">\n<meta property="og:description" content="${d}">\n<meta property="og:type" content="website">\n<link rel="icon" href="icone.svg" type="image/svg+xml">\n<meta name="viewport"`);
fs.writeFileSync(ap,page);fs.writeFileSync(site.replace(/\/?$/,"/index.html"),s);
console.log(info.length?info.join("\n"):"aucun changement");console.log("OK");
