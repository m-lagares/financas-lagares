// Aparência: tema, cores e formas escolhidas em Ajustes. Cada cor tem um tom para o tema claro e outro para o escuro.
import {cfg} from './dados.js';
export const MARCAS={petroleo:['Petróleo','#0B5C52','#6FD0BE'],azul:['Azul','#1B4F9C','#8DB8FF'],roxo:['Roxo','#5B3A9E','#C0A6FF'],vinho:['Vinho','#8A1F3D','#F59BB0'],cobre:['Cobre','#8F3F10','#F2AE80'],grafite:['Grafite','#33413C','#C3D0CB']};
export const CORES={verde:['Verde-água','#00a07f','#00a888'],laranja:['Laranja','#f47230','#e76624'],azul:['Azul','#257de0','#338ced'],amarelo:['Amarelo','#f2a600','#d28e05'],rosa:['Rosa','#ee7fac','#e24d8b'],folha:['Verde','#008a17','#0aac23'],violeta:['Violeta','#6a4ce2','#9887ef'],vermelho:['Vermelho','#ec4647','#eb6263']};
const mq=matchMedia('(prefers-color-scheme:dark)');
export const escuro=()=>{const t=cfg().tema;return t==='escuro'||(t!=='claro'&&mq.matches)};
const hex=/^#[0-9a-f]{6}$/i;
export const cor=(mapa,k)=>mapa[k]?.[escuro()?2:1]||(hex.test(k)?k:Object.values(mapa)[0][1]);
// texto preto ou branco sobre a cor escolhida, o que ler melhor
function sobre(c){const l=[1,3,5].map(i=>parseInt(c.substr(i,2),16)/255).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*l[0]+.7152*l[1]+.0722*l[2]>.19?'#0A1512':'#fff'}
export function vestir(){
  const c=cfg(),r=document.documentElement,m=cor(MARCAS,c.marca);
  Object.assign(r.dataset,{t:escuro()?'escuro':'claro',canto:c.canto,texto:c.texto});
  r.style.setProperty('--marca',m);r.style.setProperty('--sobre',sobre(m));
  r.style.setProperty('--rec',cor(CORES,c.rec));r.style.setProperty('--desp',cor(CORES,c.desp));
  document.querySelector('meta[name=theme-color]').content=getComputedStyle(document.body).backgroundColor;
}
mq.addEventListener('change',vestir);
