// Dados locais: tudo fica no aparelho e, se houver login, é copiado para o Firebase.
const CH='financas-v1';
const D=(id,nome,icone,grupo,ord)=>({id:'cat-'+id,k:'cat',nome,icone,grupo,ord,meta:0,u:0});
const PADRAO=[
 D('alimentacao','Alimentação','utensils','despesa',1),D('bugigangas','Bugigangas','toy-brick','despesa',2),
 D('lar','Lar','house','despesa',3),D('lazer','Lazer','party-popper','despesa',3.5),D('mercado','Mercado','shopping-cart','despesa',4),D('pa','P&A','fish','despesa',5),
 D('pessoais','Pessoais','user','despesa',6),D('presentes','Presentes','gift','despesa',7),D('taxas','Taxas','landmark','despesa',8),
 D('transporte','Transporte','bus','despesa',9),D('viagem','Viagem','plane','despesa',10),
 D('salario','Salário','banknote','receita',1),D('renda-extra','Renda extra','hand-coins','receita',2),
 D('outros','Outros','circle-ellipsis','receita',3),
 ...['Nu crédito','Nu débito','C6','Pix','Neon','Conta','Dinheiro'].map((nome,i)=>({id:'met-'+slug(nome),k:'met',nome,ord:i+1,u:0}))];
export function slug(s){return s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')}
export const novoId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);

let est;const ouvintes=new Set();
function carregar(){
  try{est=JSON.parse(localStorage.getItem(CH))}catch{est=null}
  if(!est||!est.r)est={r:{},sujo:{},uid:null,ultimo:0};
  if(est.r['cat-cofrinho']?.u===0)delete est.r['cat-cofrinho'];
  if(!est.r.cfg)est.r.cfg={id:'cfg',k:'cfg',u:0};
  for(const p of PADRAO)if(!est.r[p.id])est.r[p.id]={...p};
}
carregar();
function gravar(){
  try{localStorage.setItem(CH,JSON.stringify(est));return true}
  catch(e){dispatchEvent(new CustomEvent('aviso',{detail:'Não consegui salvar: o armazenamento deste navegador está cheio ou bloqueado. Baixe um backup em Ajustes.'}));return false}
}
function avisar(o){ouvintes.forEach(f=>f(o))}
// outra aba do mesmo navegador mudou os dados
addEventListener('storage',e=>{if(e.key===CH){carregar();avisar({local:false})}});

export const loja={
  est:()=>est,
  ouvir(f){ouvintes.add(f)},
  tudo:k=>Object.values(est.r).filter(x=>x.k===k&&!x.del),
  um:id=>{const x=est.r[id];return x&&!x.del?x:null},
  salvar(lista){
    const t=Date.now();
    for(const x of [].concat(lista)){const v=est.r[x.id];const n={...x,u:Math.max(t,(v?.u||0)+1)};est.r[x.id]=n;est.sujo[x.id]=1}
    const ok=gravar();avisar({local:true});return ok;
  },
  apagar(ids){this.salvar([].concat(ids).map(id=>({...est.r[id],del:true})))},
  restaurar(ids){this.salvar([].concat(ids).map(id=>{const{del,...x}=est.r[id];return x}))},
  // registros vindos da nuvem ou de um backup: vence o mais recente
  mesclar(lista,daNuvem){
    let n=0;
    for(const x of lista){
      if(!x||typeof x.id!=='string'||!['lanc','fixa','cat','met','cfg'].includes(x.k))continue;
      const v=est.r[x.id];
      if(!v||(x.u||0)>(v.u||0)){est.r[x.id]=x;n++;if(daNuvem)delete est.sujo[x.id];else est.sujo[x.id]=1}
    }
    if(n){gravar();avisar({local:!daNuvem})}
    return n;
  },
  limpo(ids,us){ids.forEach((id,i)=>{if(est.r[id]?.u===us[i])delete est.sujo[id]});gravar()},
  marcar(p){Object.assign(est,p);gravar()},
  sujarTudo(){for(const[id,x]of Object.entries(est.r))if(x.u>0)est.sujo[id]=1;gravar()},
  zerar(){localStorage.removeItem(CH);carregar();avisar({local:false})},
  backup:()=>({app:'financas',versao:1,geradoEm:new Date().toISOString(),registros:Object.values(est.r).filter(x=>x.u>0||x.k==='cat'||x.k==='met')})
};

// ---------- preferências (sincronizam junto com os dados) ----------
export const CFG={tema:'auto',marca:'petroleo',rec:'verde',desp:'laranja',ano:'colunas',canto:'normal',texto:'normal',somaCofre:false,cofreIni:0,ordem:['ritmo','ano','cofre','cat','met','rec','parc'],oculto:[]};
export const cfg=()=>({...CFG,...est.r.cfg});
export const mudarCfg=p=>loja.salvar({...est.r.cfg,...p});

// ---------- contas ----------
// Reembolso abate a despesa da categoria; nunca entra como receita.
export function somar(lista){
  const s={cofre:0,rec:0,desp:0,fixa:0,reemb:0,cat:{},met:{},catRec:{}};
  for(const x of lista){
    if(x.tipo==='cofre'){s.cofre+=x.dir*x.cents;continue}
    if(x.tipo==='receita'){s.rec+=x.cents;s.catRec[x.cat]=(s.catRec[x.cat]||0)+x.cents;continue}
    const v=x.tipo==='reembolso'?-x.cents:x.cents;
    s.desp+=v;if(x.fixa)s.fixa+=v;if(v<0)s.reemb-=v;
    s.cat[x.cat]=(s.cat[x.cat]||0)+v;s.met[x.met]=(s.met[x.met]||0)+v;
  }
  // o que vai para o cofrinho sai do saldo, mas não é gasto
  s.saldo=s.rec-s.desp-s.cofre;return s;
}
// quanto há guardado até o fim de um período ('2026', '2026-12')
export const noCofre=ate=>loja.tudo('lanc').reduce((a,x)=>a+(x.tipo==='cofre'&&(!ate||x.data.slice(0,ate.length)<=ate)?x.dir*x.cents:0),cfg().cofreIni);
// 264,46 em 4x = 66,12 + 66,12 + 66,11 + 66,11 (a soma sempre fecha)
export function dividir(cents,n){const b=Math.floor(cents/n),r=cents-b*n;return Array.from({length:n},(_,i)=>b+(i<r?1:0))}
export function somaMes(iso,n){
  const[a,m,d]=iso.split('-').map(Number);const t=new Date(a,m-1+n,1);
  const u=new Date(t.getFullYear(),t.getMonth()+1,0).getDate();
  return `${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,'0')}-${String(Math.min(d,u)).padStart(2,'0')}`;
}
export const hoje=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
export const brl=(c,sin)=>{const s=(Math.abs(c)/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}).replace(/\u00a0/g,' ');return(c<0?'−':sin&&c>0?'+':'')+s};
export const curto=c=>{const v=Math.abs(c)/100,s=c<0?'−':'';return s+(v>=1e6?(v/1e6).toLocaleString('pt-BR',{maximumFractionDigits:1})+' mi':v>=1000?(v/1000).toLocaleString('pt-BR',{maximumFractionDigits:1})+' mil':Math.round(v))};
export const MESES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
