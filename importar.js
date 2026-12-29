// Importa lançamentos de uma planilha .xlsx ou .csv (modelo em modelo-importacao.xlsx).
import {loja,slug,novoId,dividir,somaMes} from './dados.js';
const COL={data:'data',descricao:'desc',valor:'valor','valor-total':'valor',movimento:'mov',categoria:'cat',tipo:'tipo','fixa-ou-variavel':'tipo',metodo:'met','metodo-de-pagamento':'met','cartao-ou-metodo':'met',fatura:'nota','nome-na-fatura':'nota',parcelas:'parc',parcela:'parc'};
async function zip(buf){
  const d=new DataView(buf),u=new Uint8Array(buf);let e=buf.byteLength-22;while(e>=0&&d.getUint32(e,true)!==0x06054b50)e--;
  if(e<0)throw Error('Este arquivo não é uma planilha .xlsx válida.');
  const m={};let p=d.getUint32(e+16,true);
  for(let i=d.getUint16(e+10,true);i--;){const n=d.getUint16(p+28,true);m[new TextDecoder().decode(u.subarray(p+46,p+46+n))]=[d.getUint16(p+10,true),d.getUint32(p+20,true),d.getUint32(p+42,true)];p+=46+n+d.getUint16(p+30,true)+d.getUint16(p+32,true)}
  return async nome=>{const x=m[nome];if(!x)return null;const[k,t,o]=x,i=o+30+d.getUint16(o+26,true)+d.getUint16(o+28,true),b=u.subarray(i,i+t);
    const r=k===0?b:new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
    return new DOMParser().parseFromString(new TextDecoder().decode(r),'application/xml')};
}
async function lerXlsx(buf){
  const abre=await zip(buf),wb=await abre('xl/workbook.xml'),rel=await abre('xl/_rels/workbook.xml.rels');
  if(!wb)throw Error('Este arquivo não é uma planilha .xlsx válida.');
  const abas=[...wb.getElementsByTagName('sheet')],ab=abas.find(s=>slug(s.getAttribute('name')).startsWith('lancamento'))||abas[0];
  const id=ab.getAttribute('r:id'),alvo=[...rel.getElementsByTagName('Relationship')].find(r=>r.getAttribute('Id')===id).getAttribute('Target');
  const ss=await abre('xl/sharedStrings.xml'),txt=n=>[...n.getElementsByTagName('t')].filter(x=>x.parentNode.nodeName!=='rPh').map(x=>x.textContent).join('');
  const S=ss?[...ss.getElementsByTagName('si')].map(txt):[],f=await abre(alvo.startsWith('/')?alvo.slice(1):'xl/'+alvo),L=[];
  for(const r of f.getElementsByTagName('row')){const l=[];for(const c of r.getElementsByTagName('c')){
    const k=[...c.getAttribute('r').replace(/\d/g,'')].reduce((a,x)=>a*26+x.charCodeAt(0)-64,0)-1,t=c.getAttribute('t'),w=c.getElementsByTagName('v')[0]?.textContent;
    l[k]=t==='s'?S[+w]:t==='inlineStr'?txt(c):t==='str'||t==='d'?w:w==null||w===''||t==='e'?'':+w}
    L[+r.getAttribute('r')-1]=l}
  return L;
}
function lerCsv(buf){
  let t;try{t=new TextDecoder('utf-8',{fatal:true}).decode(buf)}catch{t=new TextDecoder('windows-1252').decode(buf)}
  t=t.replace(/^\ufeff/,'');const c1=t.split('\n').slice(0,30).join('\n'),sep=[';','\t',','].sort((a,b)=>c1.split(b).length-c1.split(a).length)[0],L=[[]];let q=false,c='';
  for(let i=0;i<t.length;i++){const x=t[i];if(q){if(x==='"'){if(t[i+1]==='"'){c+='"';i++}else q=false}else c+=x}
    else if(x==='"')q=true;else if(x===sep){L.at(-1).push(c);c=''}else if(x==='\n'){L.at(-1).push(c.replace(/\r$/,''));c='';L.push([])}else c+=x}
  L.at(-1).push(c);return L;
}
function data(v){
  if(typeof v==='number'){if(v<20000||v>80000)return null;return new Date(Math.round((v-25569)*864e5)).toISOString().slice(0,10)}
  let m=String(v).trim().match(/^(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{4}|\d{2})$/),a,b,d;
  if(m)[d,b,a]=[+m[1],+m[2],+m[3]<100?2000+ +m[3]:+m[3]];else if(m=String(v).trim().match(/^(\d{4})-(\d\d)-(\d\d)/))[a,b,d]=[+m[1],+m[2],+m[3]];else return null;
  const x=new Date(Date.UTC(a,b-1,d));return x.getUTCMonth()===b-1&&x.getUTCDate()===d?x.toISOString().slice(0,10):null;
}
export function dinheiro(v){
  if(typeof v==='number')return Math.round(v*100);
  let s=String(v).replace(/[R$\s\u00a0]/g,'').replace('−','-');if(!/^-?[\d.,]+$/.test(s))return null;
  if(s.includes(','))s=s.lastIndexOf(',')>s.lastIndexOf('.')?s.replace(/\./g,'').replace(',','.'):s.replace(/,/g,'');else if(/^-?\d{1,3}(\.\d{3})+$/.test(s))s=s.replace(/\./g,'');
  const n=Number(s);return Number.isFinite(n)?Math.round(n*100):null;
}
const MOV={despesa:['despesa'],gasto:['despesa'],receita:['receita'],renda:['receita'],reembolso:['reembolso'],estorno:['reembolso'],guardar:['cofre',1],guardado:['cofre',1],retirar:['cofre',-1],retirado:['cofre',-1]};
export async function lerPlanilha(arq){
  const buf=await arq.arrayBuffer(),u=new Uint8Array(buf,0,Math.min(4,buf.byteLength));
  if(u[0]===0xD0&&u[1]===0xCF)throw Error('Este é o formato antigo .xls. Abra no Excel e salve como .xlsx ou .csv.');
  const L=u[0]===0x50&&u[1]===0x4B?await lerXlsx(buf):lerCsv(buf);
  let h=-1,mapa={};
  for(let i=0;i<Math.min(L.length,40)&&h<0;i++){const m={};(L[i]||[]).forEach((c,k)=>{const n=COL[slug(String(c??''))];if(n&&!(n in m))m[n]=k});if('data'in m&&'valor'in m&&'cat'in m){h=i;mapa=m}}
  if(h<0)throw Error('Não achei a linha de títulos. A planilha precisa ter pelo menos as colunas Data, Valor e Categoria.');
  const R={novos:[],erros:[],repetidos:[],criar:new Map(),linhas:0};
  const chave=x=>[x.data,x.cents,x.tipo,slug(x.desc||''),x.met].join('|'),tem=new Set(loja.tudo('lanc').map(chave));
  const acha=(k,nome,grupo)=>{const s=slug(nome),x=loja.tudo(k).find(c=>slug(c.nome)===s&&(!grupo||c.grupo===grupo));if(x)return x.id;
    const c=k+grupo+s;if(!R.criar.has(c))R.criar.set(c,{id:k+'-'+novoId(),k,nome,ord:99,...(k==='cat'?{grupo,icone:'tag',meta:0}:{})});return R.criar.get(c).id};
  for(let i=h+1;i<L.length;i++){
    const l=L[i]||[],g=n=>{const v=l[mapa[n]];return v==null?'':typeof v==='string'?v.trim():v};
    if(['data','valor','desc','cat'].every(n=>g(n)===''))continue;R.linhas++;
    const er=t=>R.erros.push(`Linha ${i+1}: ${t}`),dt=data(g('data')),v=dinheiro(g('valor'));
    if(!dt){er(g('data')===''?'falta a data.':`não entendi a data "${g('data')}". Use dia/mês/ano.`);continue}
    if(v==null){er(g('valor')===''?'falta o valor.':`não entendi o valor "${g('valor')}".`);continue}
    if(!v){er('o valor está zerado.');continue}
    const ns=slug(String(g('cat'))),tp=slug(String(g('tipo'))),mv=slug(String(g('mov')));let M=MOV[mv];
    if(mv&&!M){er(`movimento "${g('mov')}" não existe. Use Despesa, Receita, Reembolso, Guardar ou Retirar.`);continue}
    const ehRec=loja.tudo('cat').some(c=>c.grupo==='receita'&&slug(c.nome)===ns);
    M??=v<0?['reembolso']:tp==='receita'||ehRec?['receita']:['despesa'];
    const[tipo,dir]=M;
    if(!g('met')){er('falta o cartão ou método.');continue}
    if(tipo!=='cofre'&&!ns){er('falta a categoria.');continue}
    if(tipo==='reembolso'&&ehRec&&!loja.tudo('cat').some(c=>c.grupo==='despesa'&&slug(c.nome)===ns)){er(`reembolso precisa de uma categoria de despesa, e "${g('cat')}" é de receita.`);continue}
    const p=String(g('parc')).trim();let n=1,um=null;
    if(p&&!/^(à|a) vista$/i.test(p)){const m=p.match(/^(\d{1,2})\s*(?:de|\/)\s*(\d{1,2})$/i);if(m&&+m[1]>=1&&+m[1]<=+m[2]){um=+m[1];n=+m[2]}else if(/^\d{1,2}x?$/i.test(p)&&parseInt(p)>=1)n=parseInt(p);else{er(`não entendi as parcelas "${p}". Use só o número, como 3.`);continue}}
    if(n>48){er('o máximo são 48 parcelas.');continue}
    if(n>1&&tipo!=='despesa'){er('só despesa pode ser parcelada.');continue}
    const b={k:'lanc',tipo,cents:Math.abs(v),desc:String(g('desc')),cat:tipo==='cofre'?'':acha('cat',String(g('cat')),tipo==='receita'?'receita':'despesa'),met:acha('met',String(g('met')),''),data:dt,nota:String(g('nota')),fixa:tp.startsWith('fixa')||tp==='fixo',n:1,pr:false};
    if(tipo==='cofre')b.dir=dir;
    const gid=n>1?novoId():0,regs=n>1&&!um?dividir(b.cents,n).map((c,j)=>({...b,cents:c,data:somaMes(dt,j),gid,p:j+1,n})):[um?{...b,p:um,n}:b];
    for(const r of regs){r.id=novoId();(tem.has(chave(r))?R.repetidos:R.novos).push(r)}
  }
  return R;
}
