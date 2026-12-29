// Lê prints de notificação e cupons no próprio aparelho (Tesseract). Nenhuma imagem sai daqui.
import {slug,hoje} from './dados.js';
const V=new URL('./vendor/ocr/',import.meta.url).href;
let motor;
async function abrir(prog){
  motor??=(async()=>{const T=(await import('./vendor/ocr/tesseract.esm.min.js')).default;
    return T.createWorker('por',1,{workerPath:V+'worker.min.js',corePath:V+'tesseract-core-simd-lstm.wasm.js',langPath:V.slice(0,-1),gzip:true,workerBlobURL:false,logger:m=>aviso?.(m),errorHandler:()=>{}})})();
  aviso=prog;try{return await motor}catch(e){motor=null;throw e}
}
let aviso=null;
// cinza, fundo claro e tamanho bom para leitura
async function preparar(arq){
  const b=await createImageBitmap(arq,{imageOrientation:'from-image'});
  const k=Math.min(3,Math.max(.2,Math.min(1500/b.width,9000/b.height))),c=document.createElement('canvas');
  c.width=Math.round(b.width*k);c.height=Math.round(b.height*k);const x=c.getContext('2d',{willReadFrequently:true});
  x.imageSmoothingQuality='high';x.drawImage(b,0,0,c.width,c.height);b.close?.();
  const im=x.getImageData(0,0,c.width,c.height),d=im.data,h=new Uint32Array(256);let t=0;
  for(let i=0;i<d.length;i+=4){const g=(d[i]*77+d[i+1]*150+d[i+2]*29)>>8;d[i]=g;h[g]++;t+=g}
  const n=d.length/4,inv=t/n<115;let lo=0,hi=255,a=0;while((a+=h[lo])<n*.02&&lo<250)lo++;a=0;while((a+=h[hi])<n*.02&&hi>5)hi--;
  const f=255/Math.max(40,hi-lo);
  for(let i=0;i<d.length;i+=4){let g=Math.max(0,Math.min(255,(d[i]-lo)*f));if(inv)g=255-g;d[i]=d[i+1]=d[i+2]=g;d[i+3]=255}
  x.putImageData(im,0,0);return c;
}
export async function lerImagem(arq,prog){
  const w=await abrir(m=>prog?.(m.status==='recognizing text'?m.progress:0,m.status!=='recognizing text'));
  const c=await preparar(arq),{data}=await w.recognize(c);
  return {texto:data.text,itens:interpretar(data.text,quando(arq))};
}
// momento do print: nome do arquivo (Screenshot_2026-12-28-19-19...) ou data de modificação
function quando(a){
  const m=(a.name||'').match(/(20\d\d)[-_.]?(\d\d)[-_.]?(\d\d)[-_ .]+(\d\d)[-_.h]?(\d\d)/);
  if(m&&+m[2]<=12&&+m[3]<=31&&+m[4]<24)return new Date(+m[1],m[2]-1,+m[3],+m[4],+m[5]);
  return a.lastModified&&Date.now()-a.lastModified<6048e5?new Date(a.lastModified):new Date();
}
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const VAL='R\\s?[$S8]\\s*(\\d{1,3}(?:[. ]\\d{3})+,\\d{2}|\\d+,\\d{2}|\\d+)';
const cents=s=>Math.round(parseFloat(s.replace(/[. ]/g,'').replace(',','.'))*100);
export const titulo=s=>s.toLowerCase().replace(/(^|[\s*.\-/])(\p{L})/gu,(m,a,b)=>a+b.toUpperCase()).replace(/ (De|Da|Do|Das|Dos|E) /g,m=>m.toLowerCase());
function dataEm(t,base){
  let m=t.match(/(\d{2})[/.](\d{2})[/.](20\d{2}|\d{2})\b/);
  if(m){const a=m[3].length===2?2000+ +m[3]:+m[3],d=new Date(a,m[2]-1,+m[1]);if(d.getMonth()===m[2]-1&&a>=2015&&d<=new Date(Date.now()+864e5))return iso(d)}
  m=t.match(/\b(\d{2})\/(\d{2})\b/);if(m&&+m[2]>=1&&+m[2]<=12&&+m[1]>=1&&+m[1]<=31){const d=new Date(base.getFullYear(),m[2]-1,+m[1]);if(d>base)d.setFullYear(d.getFullYear()-1);return iso(d)}
  return null;
}
// "5h", "20 min", "ontem", "2 d" no topo da notificação
function atras(t,base){
  let m;if(/\bontem\b/i.test(t))return iso(new Date(+base-864e5));
  if(m=t.match(/(?:^|[\s•·.\-])(\d{1,2})\s?h\b/m))return iso(new Date(+base-m[1]*36e5));
  if(m=t.match(/(?:^|[\s•·.\-])(\d{1,2})\s?d\b/m))return iso(new Date(+base-m[1]*864e5));
  return null;
}
const BANCOS=[[/nubank|\bnu\b/i,'Nu'],[/\bc6\b/i,'C6'],[/neon/i,'Neon'],[/\binter\b/i,'Inter'],[/ita[uú]/i,'Itaú'],[/bradesco/i,'Bradesco'],[/santander/i,'Santander'],[/picpay/i,'PicPay'],[/mercado pago/i,'Mercado Pago'],[/caixa/i,'Caixa'],[/banco do brasil|\bbb\b/i,'Banco do Brasil']];
export function interpretar(txt,base=new Date()){
  const t=txt.replace(/[|]/g,' ').replace(/[ \t]+/g,' ').replace(/\r/g,'');
  const cupom=/cupom fiscal|nfc-?e|danfe|documento auxiliar|cnpj|valor a pagar|qtd\.? ?total|extrato n/i.test(t);
  const aviso=/pix (?:enviad|recebid|realizad)|compra [^\n]{0,40}aprovad|compra de r\$|voc[eê] recebeu/i.test(t)&&!/nfc-?e|danfe|cupom fiscal/i.test(t);
  return cupom&&!aviso?lerCupom(t,base):lerAvisos(t,base);
}
function lerAvisos(t,base){
  const L=t.split('\n').map(s=>s.trim()),corrido=L.join(' ').replace(/ +/g,' '),re=new RegExp(VAL,'g'),ach=[...corrido.matchAll(re)],itens=[];
  let corte=0,banco='',topo='';
  ach.forEach((m,i)=>{
    const prox=ach[i+1]?.index??corrido.length,antes=corrido.slice(corte,m.index);
    // o texto da notificação vai até o fim da frase; o resto pertence à próxima
    const resto=corrido.slice(m.index+m[0].length,prox),fim=resto.search(/\.(?:\s|$)(?!\S*\*)/),dep=fim>=0?resto.slice(0,fim+1):resto.slice(0,160);
    corte=m.index+m[0].length+dep.length;
    const bs=BANCOS.map(([r,n])=>{let u=-1,x;const g=new RegExp(r.source,'gi');while(x=g.exec(antes))u=x.index;return[u,n]}).filter(x=>x[0]>=0).sort((a,b)=>b[0]-a[0]);
    if(bs.length){banco=bs[0][1];topo=antes.slice(bs[0][0])}else if(/\d\s?h\b|ontem|min\b/.test(antes))topo=antes;
    const ctx=antes.slice(-140)+m[0]+dep,frase=(antes.slice(-90)+' '+dep).toLowerCase(),c=cents(m[1]);
    if(!c||/limite|saldo dispon|fatura (?:fechou|fechada|vence)|oferta|empr[eé]stimo|ganhe|desconto|cashback de at/.test(frase))return;
    if(/negad|recusad|n[aã]o (?:foi )?aprovad/.test(frase))return;
    let tipo='despesa';
    if(/estorn|reembols|devolu[cç]/.test(frase))tipo='reembolso';
    else if(/receb|caiu|creditad|depositad/.test(frase)&&!/pagamento recebido|recebemos (?:o )?(?:seu )?pagamento/.test(frase))tipo='receita';
    else if(/recebemos (?:o )?(?:seu )?pagamento|pagamento recebido/.test(frase))return;
    let quem='',q;
    if(q=dep.match(/\b(?:aprovad[ao]s?\s+)?(?:em|no|na)\s+(?!\d{1,2}\/)(.+?)(?:\s+(?:para o|no|com o|pelo)\s+cart[aã]o|\s+foi aprovad|\s+em \d|\s+[àa]s \d|,|\.\s|\.$|$)/i))quem=q[1];
    if(tipo!=='despesa'||!quem){if(q=dep.match(/\b(?:de|do|da|para|a)\s+(?!R\$|\d)([\p{L}][\p{L}0-9 .&*'\-]{2,}?)(?:,|\s+CPF|\s+CNPJ|\s+em \d|\s+[àa]s \d|\.\s|\.$|$)/iu))quem=q[1]}
    if(!quem&&(q=antes.match(/([\p{L}][\p{L}0-9 .&*'\-]{2,40}?)\s+(?:te enviou|enviou|transferiu|fez um pix)/iu)))quem=q[1];
    quem=quem.replace(/[”“"»«‘’~_=<>]/g,'').trim().replace(/^(?:um |uma |o |a )/i,'').replace(/[\s.,;:]+$/,'').trim();
    const pix=/\bpix\b|transfer/.test(frase),cred=/cr[eé]dito/.test(ctx.toLowerCase())&&!/creditad/.test(frase)||/cart[aã]o/.test(frase)&&!/d[eé]bito/.test(frase);
    const metodo=pix?'Pix':banco==='Nu'?(cred?'Nu crédito':'Nu débito'):banco||'';
    itens.push({tipo,cents:c,desc:pix&&quem?`Pix ${tipo==='despesa'?'para':'de'} ${titulo(quem)}`:titulo(quem.replace(/ (?:br|bra|brasil)$/i,'')),nota:quem,metodo,data:dataEm(dep,base)||atras(topo,base)||iso(base)});
  });
  // a mesma notificação costuma repetir o valor no título e no texto
  return itens.filter((x,i)=>!itens.some((y,j)=>j!==i&&y.cents===x.cents&&y.tipo===x.tipo&&(j<i?y.nota===x.nota||!x.nota:!x.nota&&y.nota)));
}
function lerCupom(t,base){
  const L=t.split('\n').map(s=>s.trim()).filter(Boolean),num='(\\d{1,3}(?:[. ]\\d{3})+[,.] ?\\d{2}|\\d+[,.] ?\\d{2})';
  const val=s=>{const m=[...s.matchAll(new RegExp(num,'g'))].at(-1);return m?Math.round(parseFloat(m[1].replace(/ /g,'').replace(/[.,](?=\d{3}(?:\D|$))/g,'').replace(',','.'))*100):0};
  let c=0;
  for(const r of [/valor\s*a\s*pagar/i,/valor\s*total|total\s*r\s?[$s]|total\s*geral/i,/^total\b(?!.*(?:itens|qtd|tribut))/i,/valor\s*pago|cart[aã]o|dinheiro|\bpix\b/i]){
    for(let i=0;i<L.length&&!c;i++)if(r.test(L[i])&&!/tribut|imposto|desconto|itens\s*\d*$/i.test(L[i]))c=val(L[i])||(L[i+1]&&!/[a-z]{4}/i.test(L[i+1])?val(L[i+1]):0);
    if(c)break;
  }
  if(!c)c=Math.max(0,...L.filter(s=>/\d[,.]\d{2}\b/.test(s)).map(val));
  const loja=L.slice(0,8).find(s=>/[\p{L}]{4,}/u.test(s)&&!/cnpj|cupom|danfe|documento|nfc|consumidor|extrato|^rua |^av|endere/i.test(s))||'';
  const nome=loja.replace(/[^\p{L}\d &.'\-]/gu,'').replace(/\s+/g,' ').trim().slice(0,60),b=t.toLowerCase();
  const metodo=/cart[aã]o\s*(?:de\s*)?cr[eé]dito|cr[eé]dito\s*[\d(]/.test(b)?'crédito':/d[eé]bito/.test(b)?'débito':/\bpix\b/.test(b)?'Pix':/dinheiro/.test(b)?'Dinheiro':'';
  return c?[{tipo:'despesa',cents:c,desc:titulo(nome.replace(/\b(ltda|s\.?a\.?|eireli|me|epp)\b\.?/gi,'').trim()),nota:nome,metodo,data:dataEm(t,base)||iso(base),cupom:true}]:[];
}
// palavras que já indicam a categoria quando não há histórico
const PISTA=[[/\buber\b|\b99\b|99 ?(ride|taxi|pop)|metr[oô]|posto|combust|estaciona|sem parar|ped[aá]gio/,'cat-transporte'],[/ifood|99food|restaur|lanch|pizz|burg|padar|a[cç]a[ií]|caf[eé]|sorvet|bar\b|adega|churrasc/,'cat-alimentacao'],[/supermerc|mercad(?!o ?livre|o ?pago)|atacad|hortifruti|carrefour|assa[ií]|p[aã]o de a[cç]/,'cat-mercado'],[/cobasi|petz|pet\b|aqu[aá]rio|aquari/,'cat-pa'],[/cinema|cinemark|ingresso|netflix|spotify|steam|show|teatro/,'cat-lazer'],[/hotel|booking|airbnb|latam|gol linhas|azul linhas/,'cat-viagem'],[/simples nacional|\bdas\b|receita federal|iptu|cpfl|sanasa/,'cat-taxas'],[/barbea|cabel|academia|totalpass|gympass/,'cat-pessoais']];
export const pista=x=>x.tipo==='receita'?'':PISTA.find(([r])=>r.test((x.nota+' '+x.desc).toLowerCase()))?.[1]||'';
