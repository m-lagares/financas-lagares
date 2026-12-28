// Gráficos em SVG puro, com dica ao passar o mouse ou tocar.
import {brl,curto,MESES} from './dados.js';
const L=360;
export const dica=document.createElement('div');dica.className='dica';dica.setAttribute('role','status');document.body.append(dica);
export function ligarDicas(raiz){
  raiz.querySelectorAll('[data-dica]').forEach(el=>{
    const abre=()=>{const r=el.getBoundingClientRect();dica.textContent='';el.dataset.dica.split('|').forEach((t,i)=>{const d=document.createElement(i?'span':'b');d.textContent=t;dica.append(d)});
      dica.classList.add('on');const w=dica.offsetWidth,h=dica.offsetHeight;
      dica.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left+r.width/2-w/2))+'px';dica.style.top=Math.max(8,r.top-h-6)+'px'};
    el.addEventListener('pointerenter',abre);el.addEventListener('focus',abre);
    el.addEventListener('pointerleave',()=>dica.classList.remove('on'));el.addEventListener('blur',()=>dica.classList.remove('on'));
  });
}
addEventListener('scroll',()=>dica.classList.remove('on'),true);
function escala(max,min=0){
  if(max-min<100)max=min<0?0:10000;
  const f=Math.max(max-min,100),p=10**Math.floor(Math.log10(f/3)),q=[1,2,2.5,5,10].map(k=>k*p).find(k=>f/k<=4)||10*p;
  const a=Math.floor(min/q)*q,t=[];for(let v=a;;v+=q){t.push(v);if(v>=max)break}return t;
}
const topo=(x,y,w,h,r=3)=>h<.5?'':`M${x} ${y+h}V${y+Math.min(r,h)}q0 ${-Math.min(r,h)} ${Math.min(r,w/2)} ${-Math.min(r,h)}h${w-2*Math.min(r,w/2)}q${Math.min(r,w/2)} 0 ${Math.min(r,w/2)} ${Math.min(r,h)}V${y+h}z`;
export function colunasAno(meses,ano,sel,larg){
  const W=larg||L,H=190,e=44,b=22,t=escala(Math.max(...meses.flatMap(m=>[m.rec,m.desp]),0)),M=t.at(-1);
  const y=v=>8+(H-b-8)*(1-Math.max(0,v)/M),p=(W-e)/12,w=Math.min(14,(p-6)/2);
  let s=t.map(v=>`<line class="grade" x1="${e}" x2="${W}" y1="${y(v)}" y2="${y(v)}"/><text x="${e-6}" y="${y(v)+4}" text-anchor="end">${curto(v)}</text>`).join('');
  meses.forEach((m,i)=>{const c=e+p*i+p/2,z=y(0);
    s+=`<path class="rec" d="${topo(c-w-1,y(m.rec),w,z-y(m.rec))}"/><path class="desp" d="${topo(c+1,y(m.desp),w,z-y(m.desp))}"/>
    <text x="${c}" y="${H-6}" text-anchor="middle" class="${i===sel?'forte':''}">${W<520?MESES[i][0].toUpperCase():MESES[i].slice(0,3)}</text>
    <rect class="alvo" tabindex="0" role="button" data-act="ir-mes" data-mes="${ano}-${String(i+1).padStart(2,'0')}" x="${e+p*i}" y="0" width="${p}" height="${H}" aria-label="${MESES[i]}: receitas ${brl(m.rec)}, despesas ${brl(m.desp)}" data-dica="${MESES[i][0].toUpperCase()+MESES[i].slice(1)}|Receitas ${brl(m.rec)}|Despesas ${brl(m.desp)}|Saldo ${brl(m.saldo)}"/>`});
  return `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="group" aria-label="Receitas e despesas por mês">${s}</svg>`;
}
export function linhas(series,rot,larg,desc,H=180){
  const W=larg||L,e=44,b=22,vs=series.flatMap(s=>s.v.filter(v=>v!=null));
  const t=escala(Math.max(0,...vs),Math.min(0,...vs)),a=t[0],M=t.at(-1),y=v=>8+(H-b-8)*(1-(v-a)/(M-a)),n=rot.length,x=i=>e+6+(W-e-14)*(n<2?0:i/(n-1));
  let s=t.map(v=>`<line class="${v===0?'zero':'grade'}" x1="${e}" x2="${W}" y1="${y(v)}" y2="${y(v)}"/><text x="${e-6}" y="${y(v)+4}" text-anchor="end">${curto(v)}</text>`).join('');
  const passo=Math.ceil(n/(W<520?6:12));rot.forEach((r,i)=>{if(i%passo===0&&(n-1-i>=passo||i===n-1)||i===n-1)s+=`<text x="${x(i)}" y="${H-6}" text-anchor="${i===n-1?'end':'middle'}">${r.c}</text>`});
  for(const z of series){let d='',ab=false,u=-1;z.v.forEach((v,i)=>{if(v==null){ab=false;return}d+=`${ab?'L':'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`;ab=true;u=i});
    s+=`<path class="linha ${z.cls}" d="${d}"/>`;if(u>=0&&!z.fundo)s+=`<circle class="ponto ${z.cls}" cx="${x(u)}" cy="${y(z.v[u])}" r="4"/>`}
  rot.forEach((r,i)=>{const w=(W-e)/n;s+=`<rect class="alvo" x="${x(i)-w/2}" y="0" width="${w}" height="${H-b}" data-dica="${r.l}${series.map(z=>z.v[i]==null?'':`|${z.n} ${brl(z.v[i])}`).join('')}"/>`});
  return `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="${desc}">${s}</svg>`;
}
