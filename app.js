// LÓGICA DO SITE (busca, filtros e abas)
const norm=s=>s.normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
D.forEach(d=>d.k=norm([d.pat,d.nome,d.marca,d.modelo,d.cls,d.local,d.resp,d.valor].join(" ")));
const $=id=>document.getElementById(id);
let loc="";
const T=[["Cromatografia",/cromatogr|hplc|uflc|uplc|fplc|\bgc\b|gc-|\bic\b|lc-|akta|fracoes/],
["Espectrometria de massas",/massas|\bms\b|-ms\b|icp|qtof/],
["Espectroscopia",/espectrof|espectrosc|fluorim|fluorom|raman|uv-vis|rmn|ressonancia|dicroismo|reflectancia|fotometr|luminom|leitor|leitura|absorcao|fluorescencia/],
["Eletroquímica",/eletroquim|potenciostato|combustivel/],
["Microscopia",/microscop|\bmev\b|\bafm\b|sputter|metalizacao|\bbam\b/],
["Centrifugação",/centrifug/],
["Análise térmica e reologia",/termogr|\btga|dsc|calorim|reometr|umidade|karl|tratamento termico/],
["Partículas e superfícies",/zeta|\bdls\b|trps|tamanho de particulas|tensiom|langmuir/],
["Raios X e radiação",/raio-x|\bdrx\b|radiometria|radiografia|radiacao/]];
D.forEach(d=>{const n=norm(d.nome+" "+d.cls+" "+d.modelo);d.tec=T.filter(t=>t[1].test(n)).map(t=>t[0]);if(!d.tec.length)d.tec=["Outras técnicas"];d.k+=" "+norm(d.tec.join(" "))});
const tecs=[...T.map(t=>t[0]),"Outras técnicas"];
function chips(){$("chips").innerHTML=["Todas",...tecs].map(l=>`<button class="chip ${(l==="Todas"?"":l)===loc?"on":""}" data-l="${l==="Todas"?"":l}">${l}</button>`).join("")}
const esc=s=>s.replace(/[&<>]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[c]));
// PAGINAÇÃO: 100 resultados por página
const POR_PAG=100;
const fmtN=n=>n.toLocaleString("pt-BR");
function pager(id,total,atual,ir){
  const el=$(id),P=Math.ceil(total/POR_PAG);
  if(P<=1){el.innerHTML="";return}
  const ns=[...new Set([1,atual-1,atual,atual+1,P])].filter(n=>n>=1&&n<=P).sort((a,b)=>a-b);
  let h=`<button data-p="${atual-1}" ${atual===1?"disabled":""}>‹ Anterior</button>`,ant=0;
  for(const n of ns){if(n-ant>1)h+=`<span>…</span>`;h+=`<button data-p="${n}" class="${n===atual?"on":""}">${n}</button>`;ant=n}
  h+=`<button data-p="${atual+1}" ${atual===P?"disabled":""}>Próxima ›</button>`;
  el.innerHTML=h;
  el.onclick=e=>{const p=+e.target.dataset.p;if(p&&!e.target.disabled&&p!==atual)ir(p)};
}
const faixa=(t,p)=>t>POR_PAG?` · mostrando ${fmtN((p-1)*POR_PAG+1)}–${fmtN(Math.min(p*POR_PAG,t))}`:"";
let pg=1,rpg=1;
function render(manter){
if(!manter)pg=1;
const t=norm($("q").value).split(/\s+/).filter(Boolean);
const r=D.filter(d=>(!loc||d.tec.includes(loc))&&t.every(x=>d.k.includes(x)));
pg=Math.min(pg,Math.max(1,Math.ceil(r.length/POR_PAG)));const vis=r.slice((pg-1)*POR_PAG,pg*POR_PAG);
$("count").textContent=fmtN(r.length)+(r.length===1?" equipamento encontrado":" equipamentos encontrados")+faixa(r.length,pg);
$("grid").innerHTML=r.length?vis.map(d=>`<article class="card"><h2>${esc(d.nome)}</h2><div class="m">${esc(d.marca)} · ${esc(d.modelo)}</div><div class="tags"><span class="tag y">${esc(d.cls)}</span><span class="tag" style="background:var(--c);color:var(--b)">${esc(d.tec[0])}</span><span class="tag">${esc(d.local)}</span></div><div class="row"><b>Responsável:</b> ${esc(d.resp)}</div><div class="row"><b>Patrimônio:</b> ${esc(d.pat)}</div><div class="price">${esc(d.valor)}</div></article>`).join(""):'<div class="empty" style="grid-column:1/-1">Nenhum equipamento encontrado. Tente outro termo.</div>';
pager("pager",r.length,pg,p=>{pg=p;render(true);$("count").scrollIntoView({behavior:"smooth"})});
}
$("q").addEventListener("input",()=>render());
$("clr").onclick=()=>{$("q").value="";loc="";chips();render();$("q").focus()};
$("chips").onclick=e=>{if(e.target.dataset.l!==undefined){loc=e.target.dataset.l;chips();render()}};
chips();render();
// Converte a fórmula (ex.: CuSO4·5H2O) para o formato de Hill usado pelo PubChem (ex.: CuH10O9S)
const EL=new Set("H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U".split(" "));
function hill(f){
  if(!f||/[^A-Za-z0-9()\[\]·]/.test(f))return null;
  const tot={};
  for(let part of f.split("·")){
    if(/^[xn]/.test(part))continue;
    const m=part.match(/^(\d+)(.*)$/);let mult=1;if(m){mult=+m[1];part=m[2]}
    if(/[nx]/.test(part.replace(/[A-Z][a-z]?/g,"")))return null;
    const st=[{}];const re=/([A-Z][a-z]?)(\d*)|([(\[])|([)\]])(\d*)/g;let t,pos=0;
    while((t=re.exec(part))){
      if(t.index!==pos)return null;pos=re.lastIndex;
      if(t[1]){if(!EL.has(t[1]))return null;const c=st[st.length-1];c[t[1]]=(c[t[1]]||0)+(+t[2]||1)}
      else if(t[3])st.push({});
      else{if(st.length<2)return null;const g=st.pop(),c=st[st.length-1],q=+t[5]||1;for(const e in g)c[e]=(c[e]||0)+g[e]*q}
    }
    if(pos!==part.length||st.length!==1)return null;
    for(const e in st[0])tot[e]=(tot[e]||0)+st[0][e]*mult;
  }
  const ks=Object.keys(tot);if(!ks.length)return null;
  const o=tot.C?["C",...(tot.H?["H"]:[]),...ks.filter(e=>e!=="C"&&e!=="H").sort()]:ks.sort();
  return o.map(e=>e+(tot[e]>1?tot[e]:"")).join("");
}
const info=o=>o.includes(OWN)?"Pertence à SQJr.":"Docente: "+o.join(", ")+" · Laboratório: "+o.map(x=>LAB[x]).join(", ");
// Fórmulas aceitas na busca exata: a fórmula como escrita, a de Hill e cada parte de um hidrato ou sal duplo
function formulas(f){
  if(!f)return[];
  const out=new Set([norm(f)]);const h=hill(f);if(h)out.add(norm(h));
  for(const p of f.split("·")){const q=p.replace(/^\d+/,"");if(!q)continue;out.add(norm(q));const hq=hill(q);if(hq)out.add(norm(hq))}
  return[...out];
}
const RE=REAGENTES.map(a=>({nome:a[0],vars:a[1],docs:a[2].join(", "),info:info(a[2]),labs:a[2].map(x=>LAB[x]).join(", "),f:a[3],pc:hill(a[3]),note:a[4]||"",k:norm(info(a[2])+" "+a[0]+" "+a[1].map(v=>v[0]).join(" ")+" "+a[2].join(" ")+" "+a[2].map(x=>LAB[x]).join(" ")+" "+a[3]+" "+(a[4]||"")+" "+(a[5]||[]).join(" ")+" "+(hill(a[3])||"")),fk:formulas(a[3])}));
const TODAS_FORMULAS=new Set(RE.flatMap(d=>d.fk));
const ehFormula=x=>/^[a-z0-9()\[\]·]+$/.test(x)&&/\d/.test(x)&&/[a-z]/.test(x);
const bate=(d,x)=>ehFormula(x)&&TODAS_FORMULAS.has(x)?d.fk.includes(x):d.k.includes(x);
const sub=f=>esc(f).replace(/([A-Za-z)\]])(\d+)/g,"$1<sub>$2</sub>");
function rrender(manter){
if(!manter)rpg=1;
const t=norm($("rq").value).split(/\s+/).filter(Boolean);
const r=RE.filter(d=>(!rlab||d.labs.includes(rlab))&&t.every(x=>bate(d,x)));
rpg=Math.min(rpg,Math.max(1,Math.ceil(r.length/POR_PAG)));const vis=r.slice((rpg-1)*POR_PAG,rpg*POR_PAG);
$("rcount").textContent=fmtN(r.length)+(r.length===1?" reagente encontrado":" reagentes encontrados")+faixa(r.length,rpg);
$("rgrid").innerHTML=r.length?vis.map(d=>{const v=d.vars.filter(x=>x[0]||x[1]>1||d.vars.length>1);return`<article class="rw"><div class="rn"><b>${esc(d.nome)}${d.f?`<span class="fm">${sub(d.f)}</span>`:""}${d.note?`<span class="fm nt"><em>${esc(d.note)}</em></span>`:""}</b><small>${esc(d.info)}</small>${d.pc?`<a class="pc" href="https://pubchem.ncbi.nlm.nih.gov/#query=${d.pc}" target="_blank" rel="noopener">PubChem ↗</a>`:""}</div><div class="rv">${v.map(x=>`<span class="spec">${esc(x[0]||"—")}${x[1]>1?` <i>×${x[1]}</i>`:""}</span>`).join("")}</div></article>`}).join(""):'<div class="empty">Nenhum reagente encontrado. Tente outro termo.</div>';
pager("rpager",r.length,rpg,p=>{rpg=p;rrender(true);$("rcount").scrollIntoView({behavior:"smooth"})});
}
let rlab="";
const LABS=[...new Set(RE.flatMap(d=>d.labs.split(", ")))].sort();
function rchips(){$("rchips").innerHTML=["Todos",...LABS].map(l=>`<button class="chip ${(l==="Todos"?"":l)===rlab?"on":""}" data-l="${l==="Todos"?"":l}">${l==="Todos"?"Todos os laboratórios":l}</button>`).join("")}
$("rchips").onclick=e=>{if(e.target.dataset.l!==undefined){rlab=e.target.dataset.l;rchips();rrender()}};
$("rq").addEventListener("input",()=>rrender());
$("rclr").onclick=()=>{$("rq").value="";rlab="";rchips();rrender();$("rq").focus()};
document.querySelectorAll(".tab").forEach(b=>b.onclick=()=>{
document.querySelectorAll(".tab").forEach(x=>x.classList.toggle("on",x===b));
const re=b.dataset.t==="re";$("eq").hidden=re;$("re").hidden=!re;
$("ttl").textContent=re?"REAGENTES":"EQUIPAMENTOS"});
rchips();rrender();
