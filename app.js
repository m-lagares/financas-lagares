import {loja,cfg,mudarCfg,noCofre,novoId,slug,somar,dividir,somaMes,hoje,brl,MESES} from './dados.js';
import {ico} from './icones.js';
import {colunasAno,linhas,ligarDicas,dica} from './graficos.js';
import {vestir,cor,MARCAS,CORES} from './tema.js';
import {nuvem,iniciar,entrar,sair,enviar} from './sync.js';

const VERSAO='4';
const $=s=>document.querySelector(s),tela=$('#tela'),folha=$('#folha');
const h=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cap=s=>s[0].toUpperCase()+s.slice(1);
const v={aba:'inicio',mes:hoje().slice(0,7),modo:'mes',busca:'',tipo:'',cat:'',met:'',sub:'geral'};
let F=null,instalar=null;

// ---------- consultas ----------
const lancs=()=>loja.tudo('lanc');
const doMes=m=>lancs().filter(x=>x.data.startsWith(m));
const cats=g=>loja.tudo('cat').filter(c=>!g||c.grupo===g).sort((a,b)=>a.ord-b.ord||a.nome.localeCompare(b.nome));
const mets=()=>loja.tudo('met').sort((a,b)=>a.ord-b.ord||a.nome.localeCompare(b.nome));
const cat=id=>loja.est().r[id]||{nome:'Sem categoria',icone:'tag'};
const met=id=>loja.est().r[id]?.nome||'Sem método';
const nomeMes=(m,ano=true)=>{const[a,b]=m.split('-');return MESES[b-1]+(ano?' de '+a:'')};
const dataCurta=d=>`${d.slice(8)}/${d.slice(5,7)}`;
const fixas=()=>loja.tudo('fixa').sort((a,b)=>a.dia-b.dia);
const situacao=(f,m)=>lancs().find(x=>x.fid===f.id&&x.data.startsWith(m));
const aReceber=()=>lancs().filter(x=>x.pr).sort((a,b)=>a.data<b.data?-1:1);

// ---------- telas ----------
const ABAS=[['inicio','Início','layout-dashboard'],['lista','Lançamentos','list'],['novo','Lançar','plus'],['fixas','Fixas','repeat'],['ajustes','Ajustes','settings']];
function navegar(){
  $('#nav').innerHTML=ABAS.map(([id,n,i])=>id==='novo'?`<button class="mais" data-act="novo" aria-label="Lançar">${ico(i)}<span>${n}</span></button>`
   :`<button data-act="aba" data-aba="${id}" ${v.aba===id?'aria-current="page"':''}>${ico(i)}<span>${n}</span></button>`).join('');
}
const seletorMes=()=>`<button class="seta" data-act="mes" data-n="-1" aria-label="${v.modo==='ano'&&v.aba==='inicio'?'Ano':'Mês'} anterior">${ico('chevron-left')}</button>
 <h1 class="mes">${v.modo==='ano'&&v.aba==='inicio'?v.mes.slice(0,4):v.mes.slice(0,4)===hoje().slice(0,4)?cap(nomeMes(v.mes,false)):cap(MESES[v.mes.slice(5)-1].slice(0,3))+' '+v.mes.slice(0,4)}</h1>
 <button class="seta" data-act="mes" data-n="1" aria-label="${v.modo==='ano'&&v.aba==='inicio'?'Próximo ano':'Próximo mês'}">${ico('chevron-right')}</button>`;
function desenhar(){
  vestir();navegar();dica.classList.remove('on');
  tela.innerHTML=({inicio:telaInicio,lista:telaLista,fixas:telaFixas,ajustes:telaAjustes})[v.aba]();
  document.title={inicio:'Início',lista:'Lançamentos',fixas:'Contas fixas',ajustes:'Ajustes'}[v.aba]+' | Finanças Lagares';
  if(v.aba==='inicio'||v.aba==='ajustes'&&v.sub==='visual')graficos();
}
function barras(mapa,total,o={}){
  const l=Object.entries(mapa).filter(([,x])=>x).sort((a,b)=>b[1]-a[1]);if(!l.length)return '<p class="v">Nada por aqui neste período.</p>';
  const mx=Math.max(...l.map(([id,x])=>Math.max(x,o.meta&&cat(id).meta||0)),1);
  return `<div class="barras">${l.map(([id,x])=>{const c=o.met?{nome:met(id),icone:'credit-card'}:cat(id),m=o.meta&&c.meta||0;
    return `<button class="barra" data-act="filtrar" data-${o.met?'met':'cat'}="${h(id)}">${ico(c.icone)}<span>${h(c.nome)}</span><span class="num">${brl(x)}</span>
     <span class="trilho ${o.r?'r':''}"><i style="width:${Math.max(0,x/mx*100)}%"></i>${m?`<u style="left:calc(${m/mx*100}% - 1px)"></u>`:''}</span>
     ${m?`<small class="${x>m?'ruim':''}">${x>m?`Passou ${brl(x-m)} do limite de ${brl(m)}`:`Restam ${brl(m-x)} do limite de ${brl(m)}`}</small>`
        :total>0&&x>0?`<small>${Math.round(x/total*100)}% do total</small>`:''}</button>`}).join('')}</div>`;
}
function telaInicio(){
  const ano=v.mes.slice(0,4),anual=v.modo==='ano',per=anual?lancs().filter(x=>x.data.startsWith(ano)):doMes(v.mes),s=somar(per);
  const topo=`<div class="topo">${seletorMes()}<div class="seg dir" role="group" aria-label="Período"><button data-act="modo" data-modo="mes" aria-pressed="${!anual}">Mês</button><button data-act="modo" data-modo="ano" aria-pressed="${anual}">Ano</button></div></div>`;
  const login=nuvem.ativa&&!nuvem.usuario&&nuvem.estado!=='carregando'?`<button class="aviso" data-act="entrar">${ico('cloud')}<span><b>Entrar com Google</b><br><span class="peq v">${nuvem.erro?h(nuvem.erro):'Para ver aqui os mesmos dados do celular e do computador'}</span></span>${ico('chevron-right','dir')}</button>`:'';
  const pend=aReceber(),mAtual=hoje().slice(0,7),falta=fixas().filter(f=>f.ativa&&!situacao(f,mAtual)&&f.dia<=+hoje().slice(8)+5);
  const avisos=login+(pend.length?`<button class="aviso" data-act="reembolsos">${ico('clock')}<span><b>${brl(pend.reduce((a,x)=>a+x.cents,0))}</b> a receber de reembolso<br><span class="peq v">${pend.length} ${pend.length>1?'lançamentos':'lançamento'}</span></span>${ico('chevron-right','dir')}</button>`:'')
   +(falta.length?`<button class="aviso" data-act="aba" data-aba="fixas">${ico('repeat')}<span>${falta.length>1?`${falta.length} contas fixas para lançar`:`${h(falta[0].desc)} para lançar`}<br><span class="peq v">Vencidas ou com vencimento nos próximos 5 dias</span></span>${ico('chevron-right','dir')}</button>`:'');
  if(!lancs().length&&nuvem.usuario&&nuvem.estado==='sincronizando')return topo+'<div class="bloco vazio"><p class="v">Buscando seus dados...</p></div>';
  if(!lancs().length)return topo+avisos+`<div class="bloco vazio" style="margin-top:12px"><h2>Seu painel aparece aqui</h2><p class="v">Lance a primeira despesa ou receita. Leva uns segundos: valor, descrição e categoria.</p><button class="bt" data-act="novo">${ico('plus')}Lançar</button></div>`;
  const C=cfg(),guard=noCofre(anual?ano:v.mes),tem=guard!==0||lancs().some(x=>x.tipo==='cofre'),soma=C.somaCofre&&tem,saldo=s.saldo+(soma?guard:0);
  const base=Math.max(s.rec,s.desp,1),vari=s.desp-s.fixa,quando=anual?ano:nomeMes(v.mes,false);
  const hero=`<section class="saldo"><div><p>${soma?`Saldo de ${quando} com o cofrinho`:`${s.saldo<0?'Faltou':'Sobrou'} em ${quando}`}</p><p class="num">${brl(saldo)}</p>
   ${tem?`<button class="chave" role="switch" aria-checked="${soma}" data-act="soma-cofre">Somar cofrinho (${brl(guard)})</button>`:''}</div>
   <div><div class="fita" role="img" aria-label="Despesas usaram ${s.rec?Math.round(s.desp/s.rec*100):0}% das receitas"><i style="width:${Math.max(0,s.fixa/base*100)}%"></i><i style="width:${Math.max(0,vari/base*100)}%"></i></div>
   <div class="partes"><div><span>Receitas</span><b class="num">${brl(s.rec)}</b></div><div><span>Fixas</span><b class="num">${brl(s.fixa)}</b></div><div><span>Variáveis</span><b class="num">${brl(vari)}</b></div></div></div></section>`;
  const nada=!per.length?`<p class="aviso">Nenhum lançamento em ${anual?ano:nomeMes(v.mes)}.</p>`:'';
  const prox=lancs().filter(x=>x.n>1&&x.data.slice(0,7)>v.mes),porMes={};prox.forEach(x=>porMes[x.data.slice(0,7)]=(porMes[x.data.slice(0,7)]||0)+x.cents);
  const parc=Object.entries(porMes).sort().slice(0,6);
  const B=(t,c,l)=>`<section class="bloco${l?' largo':''}"><header><h2>${t}</h2></header>${c}</section>`;
  const blocos={
   ritmo:()=>anual?B(soma?'Saldo acumulado no ano, com o cofrinho':'Saldo acumulado no ano','<div class="graf" id="g-saldo"></div>',1)
     :B('Ritmo dos gastos',`<div class="leg"><span><i class="desp"></i>${cap(nomeMes(v.mes,false))}</span><span><i class="ant"></i>${cap(nomeMes(somaMes(v.mes+'-01',-1).slice(0,7),false))}</span></div><div class="graf" id="g-ritmo"></div>`),
   ano:()=>B(`Receitas e despesas em ${ano}`,legenda()+'<div class="graf" id="g-ano"></div>',anual),
   cofre:()=>B('Cofrinho',`<p class="num cofre">${brl(guard)}</p><p class="v">${s.cofre?`${s.cofre>0?'Guardou':'Retirou'} ${brl(Math.abs(s.cofre))} em ${quando}.`:`Nada guardado em ${quando}.`}</p><div class="bts"><button class="bt s mini" data-act="cofre" data-dir="1">${ico('plus')}Guardar</button>${guard>0?`<button class="bt s mini" data-act="cofre" data-dir="-1">Retirar</button>`:''}</div>`),
   cat:()=>B('Despesas por categoria',barras(s.cat,s.desp,{meta:!anual})+(s.reemb?`<p class="peq v" style="margin-top:8px">Já descontados ${brl(s.reemb)} de reembolsos.</p>`:'')),
   met:()=>B('Despesas por método',barras(s.met,s.desp,{met:1})),
   rec:()=>B('De onde veio',barras(s.catRec,s.rec,{r:1})),
   parc:()=>parc.length&&!anual?B('Parcelas que ainda vêm',`<table><tbody>${parc.map(([m,c])=>`<tr><td>${cap(nomeMes(m))}</td><td class="num">${brl(c)}</td></tr>`).join('')}</tbody></table>`):''};
  const vis=ordemBlocos().filter(k=>!C.oculto.includes(k)).map(k=>blocos[k]()).filter(Boolean);
  return topo+hero+avisos+nada+`<div class="grade2">${vis.join('')}
   ${anual?B('Mês a mês',`<div class="rolar"><table><thead><tr><th>Mês</th><th>Receitas</th><th>Despesas</th>${tem?'<th>Cofrinho</th>':''}<th>Saldo</th></tr></thead><tbody>${anoTodo(ano).map((m,i)=>`<tr><td>${cap(MESES[i])}</td><td>${brl(m.rec)}</td><td>${brl(m.desp)}</td>${tem?`<td>${brl(m.cofre)}</td>`:''}<td class="${m.saldo<0?'ruim':''}">${brl(m.saldo)}</td></tr>`).join('')}</tbody></table></div>`,1):''}
  </div>`;
}
const NOMES={ritmo:'Ritmo dos gastos e saldo acumulado',ano:'Receitas e despesas do ano',cofre:'Cofrinho',cat:'Despesas por categoria',met:'Despesas por método',rec:'De onde veio',parc:'Parcelas que ainda vêm'};
const ordemBlocos=()=>{const o=cfg().ordem.filter(k=>NOMES[k]);return[...o,...Object.keys(NOMES).filter(k=>!o.includes(k))]};
const legenda=()=>'<div class="leg"><span><i class="rec"></i>Receitas</span><span><i class="desp"></i>Despesas</span></div>';
const anoTodo=a=>MESES.map((_,i)=>somar(doMes(`${a}-${String(i+1).padStart(2,'0')}`)));
function graficos(){
  const larg=el=>Math.max(260,Math.floor(el.clientWidth)),ano=v.mes.slice(0,4),t=anoTodo(ano),A=$('#g-ano'),S=$('#g-saldo'),R=$('#g-ritmo');
  if(A&&cfg().ano==='linhas')A.innerHTML=linhas([{n:'Receitas',v:t.map(m=>m.rec),cls:'rec'},{n:'Despesas',v:t.map(m=>m.desp),cls:'desp'}],MESES.map(m=>({c:m.slice(0,3),l:cap(m)})),larg(A),'Receitas e despesas por mês',190);
  else if(A)A.innerHTML=colunasAno(t,ano,v.modo==='mes'?+v.mes.slice(5)-1:-1,larg(A));
  if(S){let a=0;const ult=Math.max(-1,...t.map((m,i)=>m.rec||m.desp?i:-1));const ac=t.map((m,i)=>{if(i>ult)return null;a+=m.saldo;return a+(cfg().somaCofre?noCofre(`${ano}-${String(i+1).padStart(2,'0')}`):0)});
    S.innerHTML=linhas([{n:'Saldo',v:ac,cls:'marca'}],MESES.map(m=>({c:m.slice(0,3),l:cap(m)})),larg(S),'Saldo acumulado no ano')}
  if(R){const ant=somaMes(v.mes+'-01',-1).slice(0,7),nd=Math.max(...[v.mes,ant].map(m=>new Date(m.slice(0,4),m.slice(5),0).getDate()));
    const ac=(m,fim)=>{const d=Array(nd).fill(0);doMes(m).forEach(x=>{if(x.tipo!=='receita'&&x.tipo!=='cofre')d[+x.data.slice(8)-1]+=x.tipo==='reembolso'?-x.cents:x.cents});let a=0;const u=new Date(m.slice(0,4),m.slice(5),0).getDate();return d.map((c,i)=>{a+=c;return i<Math.min(u,fim)?a:null})};
    const at=hoje().slice(0,7),fim=v.mes===at?+hoje().slice(8):99;
    R.innerHTML=linhas([{n:cap(nomeMes(ant,false)),v:ac(ant,99),cls:'ant',fundo:1},{n:cap(nomeMes(v.mes,false)),v:ac(v.mes,fim),cls:'desp'}],Array.from({length:nd},(_,i)=>({c:i+1,l:'Até o dia '+(i+1)})),larg(R),'Despesas acumuladas dia a dia, comparadas ao mês anterior',190)}
  ligarDicas(tela);
}
function valorItem(x){return x.tipo==='cofre'?`<span class="num v">${x.dir>0?'−':'+'}${brl(x.cents)}</span>`:x.tipo==='despesa'?`<span class="num">${brl(x.cents)}</span>`:`<span class="num bom">+${brl(x.cents)}</span>`}
function item(x){if(x.tipo==='cofre')return `<button class="item" data-act="abrir" data-id="${h(x.id)}">${ico('piggy-bank')}<div><span class="t">${h(x.desc||(x.dir>0?'Guardado':'Retirado'))}</span><span class="peq v">${x.dir>0?'Guardado no':'Retirado do'} cofrinho, ${h(met(x.met))}</span></div><div class="dir">${valorItem(x)}</div></button>`;
  const c=cat(x.cat);return `<button class="item" data-act="abrir" data-id="${h(x.id)}">${ico(x.tipo==='reembolso'?'undo-2':c.icone)}<div><span class="t">${h(x.desc||c.nome)}</span><span class="peq v">${x.tipo==='reembolso'?'Reembolso em ':''}${h(c.nome)}, ${h(met(x.met))}${x.n>1?`, parcela ${x.p} de ${x.n}`:''}${x.pr?', a reembolsar':''}</span></div><div class="dir">${valorItem(x)}</div></button>`}
function resultados(){
  const q=slug(v.busca);let l=q?lancs():doMes(v.mes);
  l=l.filter(x=>(!q||slug(`${x.desc} ${x.nota||''} ${x.tipo==='cofre'?'cofrinho':cat(x.cat).nome} ${met(x.met)}`).includes(q))&&(!v.tipo||(v.tipo==='fixa'?x.fixa:x.tipo===v.tipo))&&(!v.cat||x.cat===v.cat)&&(!v.met||x.met===v.met));
  if(!l.length)return `<div class="vazio v"><p>${v.busca||v.tipo||v.cat||v.met?'Nada encontrado com esses filtros.':`Nenhum lançamento em ${nomeMes(v.mes)}.`}</p><button class="bt s" data-act="${v.busca||v.tipo||v.cat||v.met?'limpar':'novo'}">${v.busca||v.tipo||v.cat||v.met?'Limpar filtros':'Lançar'}</button></div>`;
  l.sort((a,b)=>a.data<b.data?1:a.data>b.data?-1:b.u-a.u);const s=somar(l),g={};l.forEach(x=>(g[x.data]??=[]).push(x));
  return `<p class="peq v" style="padding:2px 4px">${l.length} ${l.length>1?'lançamentos':'lançamento'}${v.busca?' em todos os meses':''}. Receitas ${brl(s.rec)}, despesas ${brl(s.desp)}.</p>`
   +Object.entries(g).map(([d,xs])=>{const t=somar(xs).saldo,w=cap(new Date(d+'T12:00').toLocaleDateString('pt-BR',{weekday:'long'}));return `<div class="dia"><span>${dataCurta(d)}${v.busca?'/'+d.slice(0,4):''}, ${w}</span><span class="num">${brl(t,1)}</span></div><div class="lista">${xs.map(item).join('')}</div>`}).join('');
}
function telaLista(){
  const f=(k,val,n,i)=>`<button class="ficha" data-act="ficha" data-k="${k}" data-v="${h(val)}" aria-pressed="${v[k]===val}">${i?ico(i):''}${h(n)}</button>`;
  return `<div class="topo">${seletorMes()}</div><label class="busca">${ico('search')}<input id="busca" type="search" placeholder="Buscar em todos os meses" aria-label="Buscar lançamentos" value="${h(v.busca)}"></label>
  <div class="fichas" role="group" aria-label="Filtrar">${f('tipo','despesa','Despesas')}${f('tipo','receita','Receitas')}${f('tipo','reembolso','Reembolsos')}${f('tipo','fixa','Fixas')}${f('tipo','cofre','Cofrinho')}${mets().map(m=>f('met',m.id,m.nome,'credit-card')).join('')}${cats().map(c=>f('cat',c.id,c.nome,c.icone)).join('')}</div><div id="res">${resultados()}</div>`;
}
function telaFixas(){
  const l=fixas(),falta=l.filter(f=>f.ativa&&!situacao(f,v.mes)),pronta=falta.filter(f=>f.cents);
  const tot=t=>l.filter(f=>f.ativa&&f.tipo===t).reduce((a,f)=>a+(situacao(f,v.mes)?.cents??f.cents??0),0);
  return `<div class="topo">${seletorMes()}</div>`+(l.length?`<p class="v" style="margin:0 4px 12px">Contas fixas: ${brl(tot('despesa'))}${tot('receita')?`. Receitas fixas: ${brl(tot('receita'))}`:''}.</p>
  <div class="lista">${l.map(f=>{const s=situacao(f,v.mes);return `<div class="item">${ico(cat(f.cat).icone)}<div><button class="t" style="text-align:left" data-act="fixa" data-id="${h(f.id)}">${h(f.desc)}</button><span class="peq v">Dia ${f.dia}, ${f.cents?brl(f.cents):'valor varia'}${f.ativa?'':', pausada'}</span></div>
   <div class="dir">${s?`<button class="bt s mini" data-act="abrir" data-id="${h(s.id)}">${ico('check')}${brl(s.cents)}</button>`:f.ativa?`<button class="bt mini" data-act="lancar-fixa" data-id="${h(f.id)}" aria-label="Lançar ${h(f.desc)}">Lançar</button>`:''}</div></div>`}).join('')}</div>
  <div class="bts">${pronta.length>1?`<button class="bt" data-act="lancar-todas">Lançar as ${pronta.length} que faltam</button>`:''}<button class="bt s" data-act="fixa">${ico('plus')}Nova conta fixa</button></div>`
  :`<div class="bloco vazio"><h2>Cadastre uma vez, lance com um toque</h2><p class="v">Condomínio, financiamento, DAS, academia, salário. Todo mês elas aparecem aqui prontas para lançar.</p><button class="bt" data-act="fixa">${ico('plus')}Nova conta fixa</button></div>`);
}
function telaAjustes(){
  const n=nuvem,est={ok:'Tudo sincronizado.',sincronizando:'Sincronizando...',offline:'Sem internet. O que você lançar sobe quando a conexão voltar.',erro:'',carregando:'Abrindo a sincronização...',fora:''}[n.estado]||'';
  const linha=(c,i)=>`<button class="item" data-act="${c.k==='cat'?'categoria':'metodo'}" data-id="${h(c.id)}">${ico(i)}<div><span class="t">${h(c.nome)}</span>${c.meta?`<span class="peq v">Limite de ${brl(c.meta)} por mês</span>`:''}</div>${ico('pencil','dir')}</button>`;
  const c=cfg(),abas=[['geral','Geral'],['visual','Aparência'],['listas','Categorias']];
  const seg=(k,op)=>`<div class="seg" role="group">${op.map(([id,n])=>`<button data-act="cfg" data-k="${k}" data-v="${id}" aria-pressed="${c[k]===id}">${n}</button>`).join('')}</div>`;
  const op=(t,x)=>`<div class="op"><span>${t}</span>${x}</div>`;
  const cores=(k,mapa,outra)=>{const livre=!mapa[c[k]];return `<div class="cores">${Object.keys(mapa).map(id=>`<button class="cor" style="--c:${cor(mapa,id)}" data-act="cfg" data-k="${k}" data-v="${id}" aria-label="${mapa[id][0]}" title="${mapa[id][0]}" aria-pressed="${c[k]===id}" ${outra===id?'disabled':''}>${ico('check')}</button>`).join('')}<label class="cor livre" ${livre?`style="--c:${h(cor(mapa,c[k]))}"`:''} title="Outra cor" ${livre?'aria-pressed="true"':''}>${ico('check')}<input type="color" data-k="${k}" value="${h(cor(mapa,c[k]))}" aria-label="Escolher outra cor"></label></div>`};
  const ord=ordemBlocos(),chave=(on,t,at)=>`<button class="chave" role="switch" aria-checked="${on}" ${at}>${t}</button>`;
  const geral=`<div class="ajuste" style="align-content:start"><section class="bloco"><header><h2>Sincronização</h2></header>
   ${!n.ativa?`<p>${ico('cloud-off')} Os dados estão só neste aparelho.</p><p class="v peq">Para ver os mesmos dados no computador e no celular, ligue o Firebase. O passo a passo está no LEIA-ME.</p>`
   :n.usuario?`<p>Conectado como <b>${h(n.usuario.email)}</b></p><p class="v">${est}</p><div class="bts"><button class="bt s" data-act="sair">Sair</button></div>`
   :`<p class="v">${est||'Entre com sua conta Google para ver os mesmos dados em todos os aparelhos.'}</p>${n.estado==='carregando'?'':`<div class="bts"><button class="bt" data-act="entrar">${ico('cloud')}Entrar com Google</button></div>`}`}
   ${n.erro?`<p class="ruim">${h(n.erro)}</p>`:''}</section>
   <section class="bloco"><header><h2>Cofrinho</h2></header><p class="v">O que você guarda sai do saldo e fica separado aqui, sem contar como gasto.</p>${chave(c.somaCofre,'Somar o cofrinho ao saldo','data-act="soma-cofre"')}<div class="lin"><span>Já tinha guardado antes: <b class="num">${brl(c.cofreIni)}</b></span><button class="bt s mini" data-act="cofre-ini">Alterar</button></div></section></div>
   <div class="ajuste" style="align-content:start"><section class="bloco" ${matchMedia('(display-mode:standalone)').matches?'hidden':''}><header><h2>Instalar como aplicativo</h2></header>${instalar?`<button class="bt" data-act="instalar">${ico('smartphone')}Instalar</button>`:'<p class="v">No Android: menu do Chrome, "Instalar aplicativo". No iPhone: abra no Safari, toque em Compartilhar e "Adicionar à Tela de Início".</p>'}</section>
   <section class="bloco"><header><h2>Importar planilha</h2></header><p class="v">Preencha o modelo no Excel ou no Google Planilhas e envie aqui em .xlsx ou .csv. Você confere tudo antes de gravar.</p><div class="bts"><button class="bt s" data-act="importar">${ico('upload')}Importar</button><a class="bt s" href="./modelo-importacao.xlsx" download>${ico('file-spreadsheet')}Baixar modelo</a></div></section>
   <section class="bloco"><header><h2>Seus dados</h2></header><p class="v">${lancs().length} lançamentos guardados.</p><div class="bts"><button class="bt s" data-act="backup">${ico('download')}Baixar backup</button><button class="bt s" data-act="restaurar">${ico('upload')}Restaurar backup</button><button class="bt s" data-act="csv">${ico('download')}Planilha (CSV)</button><button class="bt x" data-act="zerar">${ico('trash-2')}Apagar deste aparelho</button></div></section><section class="bloco"><header><h2>Atualização</h2></header><p class="v">Versão ${VERSAO}. Quando sair uma nova, aparece um aviso para atualizar.</p><button class="bt s" data-act="verificar">${ico('download')}Verificar atualização</button></section></div>`;
  const visual=`<div class="ajuste" style="align-content:start"><section class="bloco"><header><h2>Tema</h2></header>${op('Claro ou escuro',seg('tema',[['auto','Do aparelho'],['claro','Claro'],['escuro','Escuro']]))}${op('Cor do aplicativo',cores('marca',MARCAS))}${op('Cantos',seg('canto',[['reto','Retos'],['normal','Suaves'],['redondo','Redondos']]))}${op('Tamanho do texto',seg('texto',[['pequeno','Menor'],['normal','Normal'],['grande','Maior']]))}</section></div>
   <div class="ajuste" style="align-content:start"><section class="bloco"><header><h2>Gráficos</h2></header>${op('Cor das receitas',cores('rec',CORES,c.desp))}${op('Cor das despesas',cores('desp',CORES,c.rec))}${op('Receitas e despesas do ano em',seg('ano',[['colunas','Colunas'],['linhas','Linhas']]))}${legenda()}<div class="graf" id="g-ano"></div></section>
   <section class="bloco"><header><h2>Blocos do painel</h2></header><p class="v peq">Escolha o que aparece no Início e em que ordem.</p>${ord.map((k,i)=>`<div class="lin" style="flex-wrap:nowrap;gap:4px">${chave(!c.oculto.includes(k),NOMES[k],`data-act="bloco" data-v="${k}"`)}<div class="mover"><button data-act="mover" data-v="${k}" data-n="-1" aria-label="Subir ${NOMES[k]}" ${i?'':'disabled'}>${ico('chevron-left')}</button><button data-act="mover" data-v="${k}" data-n="1" aria-label="Descer ${NOMES[k]}" ${i<ord.length-1?'':'disabled'}>${ico('chevron-right')}</button></div></div>`).join('')}</section>
   <button class="bt s" data-act="cfg-padrao">Voltar à aparência original</button></div>`;
  const listas=`<div class="ajuste" style="align-content:start"><section><div class="dia"><h2>Categorias de despesa</h2></div><p class="peq v" style="margin:0 4px 8px">Toque para mudar nome e ícone ou definir um limite mensal.</p><div class="lista">${cats('despesa').map(c=>linha(c,c.icone)).join('')}</div></section></div>
   <div class="ajuste" style="align-content:start"><section><div class="dia"><h2>Categorias de receita</h2></div><div class="lista">${cats('receita').map(c=>linha(c,c.icone)).join('')}</div><div class="bts"><button class="bt s" data-act="categoria">${ico('plus')}Nova categoria</button></div></section>
   <section><div class="dia"><h2>Cartões e métodos</h2></div><div class="lista">${mets().map(m=>linha(m,'credit-card')).join('')}</div><div class="bts"><button class="bt s" data-act="metodo">${ico('plus')}Novo método</button></div></section></div>`;
  return `<div class="topo" style="margin-left:0"><h1>Ajustes</h1></div><div class="seg sub" role="group" aria-label="Seções">${abas.map(([id,t])=>`<button data-act="sub" data-v="${id}" aria-pressed="${v.sub===id}">${t}</button>`).join('')}</div><div class="grade2" style="margin:0">${{geral,visual,listas}[v.sub]}</div>`;
}

// ---------- folha: lançamento ----------
const mascara=c=>(c/100).toLocaleString('pt-BR',{minimumFractionDigits:2});
const cab=t=>`<div class="cab"><h2 id="folha-t">${t}</h2><button type="button" class="seta" data-act="fechar" aria-label="Fechar">${ico('x')}</button></div>`;
const campoValor=(c,rot='Valor')=>`<label class="valor"><span>R$</span><input id="valor" inputmode="numeric" autocomplete="off" aria-label="${rot}" value="${mascara(c||0)}"></label>`;
const fichasCat=(g,sel)=>cats(g).map(c=>`<button type="button" class="ficha" data-act="f-cat" data-v="${h(c.id)}" aria-pressed="${c.id===sel}">${ico(c.icone)}${h(c.nome)}</button>`).join('')+`<button type="button" class="ficha" data-act="nova-cat">${ico('plus')}Nova</button>`;
const fichasMet=sel=>mets().map(m=>`<button type="button" class="ficha" data-act="f-met" data-v="${h(m.id)}" aria-pressed="${m.id===sel}">${h(m.nome)}</button>`).join('')+`<button type="button" class="ficha" data-act="nova-met">${ico('plus')}Novo</button>`;
const TOR=$('#torrada');
function abrirFolha(html){document.body.append(TOR);folha.innerHTML=html;folha.append(TOR);if(!folha.open)TOR.classList.remove('on');if(!folha.open){folha.showModal();folha.scrollTop=0}}
function formLanc(x){
  const ultimo=lancs().sort((a,b)=>b.u-a.u)[0];
  F={tipo:'despesa',cents:0,desc:'',cat:'',met:ultimo?.met||'',data:hoje(),nota:'',n:1,pr:false,dir:1,novo:true,...x};
  if(!x?.data&&v.aba==='lista'&&v.mes!==hoje().slice(0,7))F.data=v.mes+'-01';
  pintarLanc();
  if(F.novo)$('#valor').focus();
}
function pintarLanc(){
  const e=!F.novo,g=F.tipo==='receita'?'receita':'despesa';
  abrirFolha(`<form id="f-lanc" novalidate>${cab(e?'Editar lançamento':F.fid?'Lançar conta fixa':'Novo lançamento')}
  <div class="seg tipos" role="group" aria-label="Tipo">${[['despesa','Despesa'],['receita','Receita'],['reembolso','Reembolso'],['cofre','Cofrinho']].map(([k,n])=>`<button type="button" data-act="f-tipo" data-v="${k}" aria-pressed="${F.tipo===k}">${n}</button>`).join('')}</div>
  ${F.novo&&!F.fid&&!F.ref&&!F.cents&&!F.desc?`<div class="bts lerb"><button type="button" class="bt s" data-act="ler">${ico('camera')}Ler print ou cupom</button>${matchMedia('(pointer:coarse)').matches?`<button type="button" class="bt s" data-act="foto">Tirar foto</button>`:''}</div>`:''}
  ${F.tipo==='reembolso'?'<p class="peq v">Digite o valor positivo. O app desconta da despesa da categoria escolhida.</p>':''}
  ${F.tipo==='cofre'?`<div class="seg" role="group" aria-label="Movimento">${[[1,'Guardar'],[-1,'Retirar']].map(([k,n])=>`<button type="button" style="flex:1" data-act="f-dir" data-v="${k}" aria-pressed="${F.dir===k}">${n}</button>`).join('')}</div><p class="peq v">No cofrinho: ${brl(noCofre())}. ${F.dir>0?'O valor sai do saldo e fica guardado.':'O valor volta para o saldo.'}</p>`:''}
  ${campoValor(F.cents)}
  <label class="campo"><span>Descrição</span><input id="desc" autocomplete="off" enterkeyhint="done" value="${h(F.desc)}" placeholder="${{despesa:'Ex.: almoço, Uber, ração',receita:'Ex.: salário, venda',reembolso:'Ex.: reembolso do campo',cofre:'Opcional'}[F.tipo]}"></label>
  <div class="sug" id="sug" hidden></div>
  <div class="campo" ${F.tipo==='cofre'?'hidden':''}><span id="rc">${F.tipo==='reembolso'?'Desconta de':'Categoria'}</span><div class="quebra" id="fc" role="group" aria-labelledby="rc">${fichasCat(g,F.cat)}</div></div>
  <div class="campo"><span id="rm">${F.tipo==='cofre'?(F.dir>0?'Saiu de':'Voltou para'):F.tipo==='despesa'?'Pago com':'Recebido em'}</span><div class="quebra" id="fm" role="group" aria-labelledby="rm">${fichasMet(F.met)}</div></div>
  <div class="dois"><label class="campo"><span>${F.tipo==='despesa'&&F.n>1&&!e?'Data da 1ª parcela':'Data'}</span><input id="data" type="date" value="${F.data}" required></label>
  <label class="campo"><span>Nome na fatura</span><input id="nota" autocomplete="off" value="${h(F.nota)}" placeholder="Opcional"></label></div>
  ${F.tipo==='despesa'?`${e?(F.n>1?`<p class="v">Parcela ${F.p} de ${F.n}. A alteração vale só para esta parcela.</p>`:''):F.fid?'':`<div class="lin"><div><span class="rot">Parcelas</span><p class="peq v" id="dp"></p></div><div class="passo"><button type="button" data-act="f-parc" data-n="-1" aria-label="Menos parcelas">−</button><output id="np">${F.n===1?'À vista':F.n+'x'}</output><button type="button" data-act="f-parc" data-n="1" aria-label="Mais parcelas">+</button></div></div>`}
  <label class="check"><input type="checkbox" id="pr" ${F.pr?'checked':''}> Vou receber reembolso disso</label>`:''}
  <p class="ruim" id="erro" role="alert" hidden></p>
  ${e?`<div class="bts" style="margin:0">${F.tipo==='despesa'?`<button type="button" class="bt s mini" data-act="virar-reemb">${ico('undo-2')}Registrar reembolso</button>`:''}<button type="button" class="bt s mini" data-act="repetir">Lançar de novo</button><button type="button" class="bt x mini" data-act="excluir">${ico('trash-2')}Excluir</button></div>`:''}
  <div class="salvar"><button class="bt">${e?'Salvar alterações':'Salvar'}</button>${e||F.fid?'':'<button type="button" class="bt s" data-act="salvar-outro">Salvar e lançar outro</button>'}</div></form>`);
  resumoParc();sugestoes();
}
function lerLanc(){if(!$('#f-lanc'))return;F.desc=$('#desc').value.trim();F.data=$('#data').value;F.nota=$('#nota').value.trim();if($('#pr'))F.pr=$('#pr').checked}
function resumoParc(){
  const o=$('#dp');if(!o)return;$('#np').textContent=F.n===1?'À vista':F.n+'x';
  if(F.n===1||!F.cents){o.textContent=F.n===1?'':'Digite o valor total da compra';return}
  const p=dividir(F.cents,F.n);o.textContent=`${F.n}x de ${brl(p[0])}, última em ${nomeMes(somaMes(F.data||hoje(),F.n-1).slice(0,7))}`;
}
// sugere descrições já usadas e preenche o resto
function sugestoes(){
  const s=$('#sug'),q=slug($('#desc').value);if(!s)return;
  if(!F.novo||F.fid||q.length<2){s.hidden=true;return}
  const viu={};lancs().filter(x=>x.tipo===F.tipo&&slug(x.desc).includes(q)).sort((a,b)=>b.u-a.u).forEach(x=>viu[slug(x.desc)]??=x);
  const l=Object.values(viu).filter(x=>slug(x.desc)!==q||!F.cat).slice(0,4);s.hidden=!l.length;
  s.innerHTML=l.map(x=>`<button type="button" data-act="sugerir" data-id="${h(x.id)}">${ico(cat(x.cat).icone)}<b>${h(x.desc)}</b><small>${h(met(x.met))}</small></button>`).join('');
}
function erro(t,foco){const e=$('#erro');e.textContent=t;e.hidden=false;e.scrollIntoView({block:'nearest'});$(foco)?.focus()}
function salvarLanc(outro){
  lerLanc();
  if(!F.cents)return erro('Digite o valor.','#valor');
  if(F.tipo==='cofre'){F.cat='';const antes=F.novo?0:(o=>o?.tipo==='cofre'?o.dir*o.cents:0)(loja.um(F.id));if(noCofre()-antes+F.dir*F.cents<0)return erro(`O cofrinho tem só ${brl(noCofre()-antes)}.`,'#valor')}
  else if(!F.cat)return erro('Escolha uma categoria.','#fc button');
  if(!F.met)return erro('Escolha o método.','#fm button');
  if(!F.data)return erro('Escolha a data.','#data');
  const{novo,n,...b}=F;b.k='lanc';if(b.tipo!=='cofre')delete b.dir;if(b.tipo!=='despesa')b.pr=false;
  let regs;
  if(!novo)regs=[{...b,n}];
  else if(n>1&&b.tipo==='despesa'){const gid=novoId();regs=dividir(b.cents,n).map((c,i)=>({...b,id:novoId(),cents:c,data:somaMes(b.data,i),gid,p:i+1,n}))}
  else regs=[{...b,id:novoId(),n:1}];
  if(b.tipo==='reembolso'&&novo&&b.ref){const o=loja.um(b.ref);if(o?.pr)regs.push({...o,pr:false})}
  const ids=novo?regs.filter(r=>!loja.est().r[r.id]).map(r=>r.id):null;
  if(!loja.salvar(regs))return;
  const msg=novo?(n>1&&b.tipo==='despesa'?`${n} parcelas lançadas`:b.tipo==='cofre'?`${brl(b.cents)} ${b.dir>0?'guardado no':'retirado do'} cofrinho`:`${brl(b.cents)} lançado em ${cat(b.cat).nome}`):'Alteração salva';
  const refAnt=novo&&b.ref&&regs.length>1?b.ref:null;
  torrada(msg,novo&&(()=>{loja.apagar(ids);if(refAnt)loja.salvar({...loja.um(refAnt),pr:true})}));
  if(outro)formLanc({met:b.met,data:b.data,tipo:b.tipo,dir:b.dir});else{if(novo&&v.aba!=='ajustes'&&v.aba!=='fixas'&&!v.busca)v.mes=b.data.slice(0,7);folha.close();desenhar()}
}
// ---------- outras folhas ----------
function formFixa(id){
  F={k:'fixa',tipo:'despesa',cents:0,desc:'',cat:'',met:'',dia:5,nota:'',ativa:true,...(id?loja.um(id):{}),novo:!id};pintarFixa();
}
function pintarFixa(){
  abrirFolha(`<form id="f-fixa" novalidate>${cab(F.novo?'Nova conta fixa':'Editar conta fixa')}
  <div class="seg" role="group" aria-label="Tipo">${[['despesa','Despesa'],['receita','Receita']].map(([k,n])=>`<button type="button" style="flex:1" data-act="f-tipo" data-v="${k}" aria-pressed="${F.tipo===k}">${n}</button>`).join('')}</div>
  ${campoValor(F.cents)}<p class="peq v">Se o valor muda todo mês, deixe zerado. O app pergunta na hora de lançar.</p>
  <label class="campo"><span>Descrição</span><input id="desc" autocomplete="off" value="${h(F.desc)}" placeholder="Ex.: condomínio"></label>
  <label class="campo"><span>Dia do mês</span><input id="dia" type="number" inputmode="numeric" min="1" max="31" value="${F.dia}"></label>
  <div class="campo"><span>Categoria</span><div class="quebra" id="fc">${fichasCat(F.tipo,F.cat)}</div></div>
  <div class="campo"><span>Método</span><div class="quebra" id="fm">${fichasMet(F.met)}</div></div>
  <label class="check"><input type="checkbox" id="ativa" ${F.ativa?'checked':''}> Ativa</label><p class="ruim" id="erro" role="alert" hidden></p>
  ${F.novo?'':`<div><button type="button" class="bt x mini" data-act="excluir-fixa">${ico('trash-2')}Excluir</button></div>`}
  <div class="salvar"><button class="bt">Salvar</button></div></form>`);
}
function lerFixa(){F.desc=$('#desc').value.trim();F.dia=+$('#dia').value;F.ativa=$('#ativa').checked}
function deFixa(f,m){const u=new Date(m.slice(0,4),m.slice(5),0).getDate();return{tipo:f.tipo,cents:f.cents||0,desc:f.desc,cat:f.cat,met:f.met,nota:f.nota||'',data:`${m}-${String(Math.min(f.dia,u)).padStart(2,'0')}`,fixa:true,fid:f.id,n:1,pr:false}}
function formNome(k,id){
  const x=id?loja.um(id):{k,nome:'',grupo:'despesa',meta:0,icone:'tag',ord:99};F={...x,novo:!id};
  const usos=id?lancs().filter(l=>l[k]===id).length+fixas().filter(l=>l[k]===id).length:0;
  const icones='tag party-popper ticket popcorn gamepad-2 coffee book-open pill baby utensils shopping-cart house car bus plane heart-pulse graduation-cap shirt dumbbell wrench fish gift user landmark toy-brick smartphone credit-card banknote hand-coins piggy-bank circle-ellipsis'.split(' ');
  abrirFolha(`<form id="f-nome" novalidate>${cab(k==='cat'?(id?'Editar categoria':'Nova categoria'):(id?'Editar método':'Novo método'))}
  <label class="campo"><span>Nome</span><input id="nome" autocomplete="off" value="${h(F.nome)}"></label>
  ${k==='cat'?`${id?'':`<div class="seg" role="group" aria-label="Tipo"><button type="button" style="flex:1" data-act="f-grupo" data-v="despesa" aria-pressed="true">Despesa</button><button type="button" style="flex:1" data-act="f-grupo" data-v="receita" aria-pressed="false">Receita</button></div>`}
  <div class="campo"><span>Ícone</span><div class="quebra" id="fi">${icones.map(i=>`<button type="button" class="ficha" data-act="f-icone" data-v="${i}" aria-label="${i}" aria-pressed="${F.icone===i}">${ico(i)}</button>`).join('')}</div></div>
  <div id="lim" ${F.grupo==='despesa'?'':'hidden'}><span class="rot">Limite por mês (zero para não ter)</span>${campoValor(F.meta,'Limite por mês')}</div>`:''}
  <p class="ruim" id="erro" role="alert" hidden></p>${id?(usos?`<p class="peq v">Usada em ${usos} ${usos>1?'registros':'registro'}, por isso não pode ser excluída.</p>`:`<div><button type="button" class="bt x mini" data-act="excluir-nome">${ico('trash-2')}Excluir</button></div>`):''}
  <div class="salvar"><button class="bt">Salvar</button></div></form>`);
}
function folhaReembolsos(){
  const l=aReceber();if(!l.length){folha.close();return desenhar()}
  abrirFolha(`<div class="corpo">${cab('A receber de reembolso')}<p class="v">Quando o dinheiro cair, toque em Recebi. O valor é descontado da categoria da despesa.</p>
  <div class="lista" style="background:var(--sup2)">${l.map(x=>`<div class="item">${ico(cat(x.cat).icone)}<div><span class="t">${h(x.desc||cat(x.cat).nome)}</span><span class="peq v">${dataCurta(x.data)}, ${brl(x.cents)}</span></div><button class="bt mini dir" data-act="recebi" data-id="${h(x.id)}">Recebi</button></div>`).join('')}</div>
  ${l.length>1?`<button class="bt s" data-act="recebi-tudo">Recebi tudo, ${brl(l.reduce((a,x)=>a+x.cents,0))}</button>`:''}<p class="peq v">Se vier um valor diferente, abra a despesa e use Registrar reembolso.</p></div>`);
}
function receber(l){
  const novos=l.map(x=>({k:'lanc',id:novoId(),tipo:'reembolso',cents:x.cents,desc:'Reembolso: '+(x.desc||cat(x.cat).nome),cat:x.cat,met:x.met,data:hoje(),nota:'',n:1,pr:false,ref:x.id,fixa:!!x.fixa}));
  loja.salvar([...novos,...l.map(x=>({...x,pr:false}))]);
  torrada('Reembolso registrado',()=>{loja.apagar(novos.map(x=>x.id));loja.salvar(l.map(x=>({...loja.um(x.id),pr:true})));if(folha.open)folhaReembolsos()});folhaReembolsos();
}
// ---------- leitura de imagens ----------
let G=null;
const escolher=(aceita,varios,camera)=>new Promise(ok=>{const i=document.createElement('input');i.type='file';i.accept=aceita;i.multiple=!!varios;if(camera)i.capture='environment';i.onchange=()=>ok([...i.files]);i.oncancel=()=>ok([]);i.click()});
async function lerImagens(arqs){
  arqs=arqs.filter(f=>f.type.startsWith('image/'));if(!arqs.length)return;
  F=null;G={itens:[],textos:[]};const eu=G;
  abrirFolha(`<div class="corpo">${cab('Lendo a imagem')}<p class="v" id="lp">Preparando o leitor. Na primeira vez ele baixa cerca de 5 MB.</p><progress id="lb" max="1"></progress><p class="peq v">A imagem é lida no próprio aparelho e não é enviada para lugar nenhum.</p></div>`);
  try{
    const{lerImagem,pista}=await import('./leitura.js');
    for(let i=0;i<arqs.length;i++){
      const r=await lerImagem(arqs[i],(p,prep)=>{if(G!==eu||prep)return;const b=$('#lb'),t=$('#lp');if(b){b.value=(i+p)/arqs.length;t.textContent=arqs.length>1?`Lendo a imagem ${i+1} de ${arqs.length}`:'Lendo o texto'}});
      if(G!==eu)return;
      G.textos.push(r.texto);
      for(const x of r.itens){
        const g=x.tipo==='receita'?'receita':'despesa',k=slug(x.nota),ant=k&&lancs().filter(l=>(slug(l.nota||'')===k||slug(l.desc)===slug(x.desc))&&l.cat&&cat(l.cat).grupo===g).sort((a,b)=>b.u-a.u)[0];
        const p=pista(x),mm=mets(),s=slug(x.metodo),M=s&&(mm.find(m=>slug(m.nome)===s)||mm.find(m=>slug(m.nome).split('-').includes(s))||mm.find(m=>slug(m.nome).includes(s)));
        G.itens.push({...x,desc:ant?.desc||x.desc,cat:ant?.cat||(p&&loja.um(p)?p:''),met:M?.id||'',ok:!lancs().some(l=>l.cents===x.cents&&l.data===x.data&&l.tipo===x.tipo)});
      }
    }
    pintarLeitura();
  }catch(e){if(G!==eu)return;console.warn(e);abrirFolha(`<div class="corpo">${cab('Não consegui ler')}<p>${navigator.onLine?'O leitor não abriu neste navegador ou a imagem não pôde ser aberta. Tente um print em JPG ou PNG.':'O leitor ainda não foi baixado neste aparelho. Conecte à internet uma vez e tente de novo.'}</p><div class="bts"><button class="bt" data-act="ler">Escolher outra imagem</button><button class="bt s" data-act="novo">Digitar</button></div></div>`)}
}
function pintarLeitura(){
  const n=G.itens.filter(x=>x.ok).length,op=(l,s,v)=>`<option value="">${v}</option>`+l.map(c=>`<option value="${h(c.id)}" ${c.id===s?'selected':''}>${h(c.nome)}</option>`).join('');
  const bruto=`<details class="peq"><summary>Ver o texto lido</summary><pre>${h(G.textos.join('\n----\n'))}</pre></details>`;
  if(!G.itens.length)return abrirFolha(`<div class="corpo">${cab('Nenhum valor encontrado')}<p class="v">Não reconheci nenhuma compra ou Pix nesta imagem. Funciona melhor com o print inteiro da notificação aberta, ou com o cupom esticado e bem iluminado.</p>${bruto}<div class="bts"><button class="bt" data-act="ler">Escolher outra imagem</button><button class="bt s" data-act="novo">Digitar</button></div></div>`);
  const y=folha.scrollTop;
  abrirFolha(`<form id="f-leit" novalidate>${cab(G.itens.length>1?`Encontrei ${G.itens.length} lançamentos`:'Encontrei 1 lançamento')}<p class="v peq">Confira os valores e complete o que faltar.</p>
  ${G.itens.map((x,i)=>`<fieldset class="lido" data-i="${i}"><label class="check"><input type="checkbox" data-c="ok" ${x.ok?'checked':''}> <b>${brl(x.cents)}</b> <span class="v">${h(x.nota||'')}</span></label>
   ${!x.ok&&x.rep!==0?'<p class="peq ruim">Parece já lançado. Marque se quiser lançar mesmo assim.</p>':''}
   <div class="lcampos" ${x.ok?'':'hidden'}><div class="dois"><label class="campo"><span>Tipo</span><select data-c="tipo">${[['despesa','Despesa'],['receita','Receita'],['reembolso','Reembolso']].map(([k,t])=>`<option value="${k}" ${x.tipo===k?'selected':''}>${t}</option>`).join('')}</select></label><label class="campo"><span>Valor</span><input data-c="cents" data-moeda inputmode="numeric" value="${mascara(x.cents)}"></label></div>
   <label class="campo"><span>Descrição</span><input data-c="desc" autocomplete="off" value="${h(x.desc)}"></label>
   <div class="dois"><label class="campo"><span>Categoria</span><select data-c="cat">${op(cats(x.tipo==='receita'?'receita':'despesa'),x.cat,'Escolha')}</select></label><label class="campo"><span>Método</span><select data-c="met">${op(mets(),x.met,'Escolha')}</select></label></div>
   <label class="campo"><span>Data</span><input type="date" data-c="data" value="${x.data}"></label><p class="ruim peq" data-e hidden></p></div></fieldset>`).join('')}
  ${bruto}<div class="salvar"><button class="bt" ${n?'':'disabled'}>${n>1?`Salvar ${n} lançamentos`:'Salvar lançamento'}</button><button type="button" class="bt s" data-act="ler">Outra imagem</button></div></form>`);folha.scrollTop=y;
}
function salvarLeitura(){
  let ruim=null;const regs=[];
  G.itens.forEach((x,i)=>{if(!x.ok)return;const e=folha.querySelector(`[data-i="${i}"] [data-e]`),t=!x.cents?'Digite o valor.':!x.cat?'Escolha a categoria.':!x.met?'Escolha o método.':!x.data?'Escolha a data.':'';
    e.textContent=t;e.hidden=!t;if(t){ruim??=e;return}
    regs.push({k:'lanc',id:novoId(),tipo:x.tipo,cents:x.cents,desc:x.desc.trim(),cat:x.cat,met:x.met,data:x.data,nota:x.nota||'',n:1,pr:false})});
  if(ruim)return ruim.closest('fieldset').scrollIntoView({block:'center'});
  if(!regs.length||!loja.salvar(regs))return;
  v.mes=regs[0].data.slice(0,7);G=null;folha.close();desenhar();
  torrada(regs.length>1?`${regs.length} lançamentos salvos`:`${brl(regs[0].cents)} lançado em ${cat(regs[0].cat).nome}`,()=>loja.apagar(regs.map(r=>r.id)));
}
async function recebidas(){
  if(!('caches'in window))return;const c=await caches.open('financas-recebidas'),ks=await c.keys(),fs=[];
  for(const k of ks){const r=await c.match(k);fs.push(new File([await r.blob()],decodeURIComponent(r.headers.get('x-nome')||'')||'imagem.jpg',{type:r.headers.get('content-type'),lastModified:+r.headers.get('x-data')}));await c.delete(k)}
  if(fs.length)lerImagens(fs);
}
// ---------- importação de planilha ----------
let IMP=null;
async function importar(){
  const[f]=await escolher('.xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');if(!f)return;
  try{IMP=await(await import('./importar.js')).lerPlanilha(f)}catch(e){return perguntar('Não consegui importar',e.message||'O arquivo não pôde ser lido.',[])}
  const R=IMP,s=somar(R.novos),lista=(t,l)=>l.length?`<div><p><b>${t}</b></p><ul class="erros">${l.slice(0,30).map(x=>`<li>${h(x)}</li>`).join('')}${l.length>30?`<li>e mais ${l.length-30}</li>`:''}</ul></div>`:'';
  const criar=[...R.criar.values()].filter(c=>R.novos.some(x=>x.cat===c.id||x.met===c.id)).map(c=>`${c.k==='cat'?(c.grupo==='receita'?'Categoria de receita':'Categoria de despesa'):'Método'}: ${c.nome}`);
  F=null;abrirFolha(`<div class="corpo">${cab('Conferir importação')}
   <p>${R.novos.length?`<b>${R.novos.length}</b> ${R.novos.length>1?'lançamentos prontos':'lançamento pronto'}, de ${R.linhas} ${R.linhas>1?'linhas':'linha'} da planilha.`:'Nenhum lançamento novo para importar.'}</p>
   ${R.novos.length?`<table><tbody><tr><td>Receitas</td><td>${brl(s.rec)}</td></tr><tr><td>Despesas, já com reembolsos</td><td>${brl(s.desp)}</td></tr>${s.cofre?`<tr><td>Cofrinho</td><td>${brl(s.cofre)}</td></tr>`:''}</tbody></table>`:''}
   ${lista(`${R.erros.length} ${R.erros.length>1?'linhas ficam':'linha fica'} de fora:`,R.erros)}${lista('Vou criar:',criar)}
   ${R.repetidos.length?`<label class="check"><input type="checkbox" id="rep"> Importar também ${R.repetidos.length} que ${R.repetidos.length>1?'parecem já lançados':'parece já lançado'}</label>`:''}
   <div class="salvar"><button class="bt" data-act="importar-ok" ${R.novos.length||R.repetidos.length?'':'disabled'}>Importar</button><button class="bt s" data-act="fechar">Cancelar</button></div></div>`);
}
function perguntar(t,p,bts){return new Promise(ok=>{const d=document.createElement('dialog');d.innerHTML=`<div class="corpo"><h2>${h(t)}</h2><p class="v">${h(p)}</p><div class="bts" style="margin:0">${bts.map(([k,n,c])=>`<button class="bt ${c||''}" value="${k}">${h(n)}</button>`).join('')}<button class="bt s" value="">Cancelar</button></div></div>`;
  document.body.append(d);d.onclick=e=>{const b=e.target.closest('button');if(b){d.returnValue=b.value;d.close()}};d.onclose=()=>{d.remove();ok(d.returnValue)};d.showModal()})}
let tt;function torrada(t,desfazer){
  const e=TOR;e.textContent='';const s=document.createElement('span');s.textContent=t;e.append(s);
  if(desfazer){const b=document.createElement('button');b.textContent='Desfazer';b.onclick=()=>{desfazer();e.classList.remove('on')};e.append(b)}
  if(folha.open)folha.append(e);else document.body.append(e);
  e.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>e.classList.remove('on'),desfazer?6000:3500);
}
function baixar(nome,txt,tipo){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:tipo}));a.download=nome;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2e3)}

// ---------- ações ----------
// cria categoria ou método sem sair do lançamento
async function criarRapido(k){
  const fixa=!!$('#f-fixa'),G=F;fixa?lerFixa():lerLanc();
  const nome=await pedirTexto(k==='cat'?'Nova categoria':'Novo cartão ou método',k==='cat'?'Ex.: Farmácia':'Ex.: Cartão Inter');if(!nome)return;
  const grupo=G.tipo==='receita'?'receita':'despesa';
  const ja=loja.tudo(k).find(x=>slug(x.nome)===slug(nome)&&(k==='met'||x.grupo===grupo));
  const x=ja||{id:k+'-'+novoId(),k,nome,ord:99,...(k==='cat'?{grupo,icone:'tag',meta:0}:{})};
  F=G;F[k]=x.id;if(!ja)loja.salvar(x);fixa?pintarFixa():pintarLanc();
}
function pedir(t,campo,ler){return new Promise(ok=>{const d=document.createElement('dialog');d.innerHTML=`<form class="corpo" novalidate><h2>${h(t)}</h2>${campo}<div class="bts" style="margin:0"><button class="bt">Salvar</button><button type="button" class="bt s">Cancelar</button></div></form>`;
  document.body.append(d);let r=null;d.querySelector('form').onsubmit=e=>{e.preventDefault();e.stopPropagation();r=ler(d);d.close()};d.querySelector('.bt.s').onclick=()=>d.close();d.onclose=()=>{d.remove();ok(r)};d.showModal();d.querySelector('input').focus()})}
const pedirTexto=(t,ph)=>pedir(t,`<label class="campo"><span>Nome</span><input autocomplete="off" maxlength="40" placeholder="${ph}"></label>`,d=>d.querySelector('input').value.trim());
const ACOES={
  async foto(){const f=await escolher('image/*',0,1);if(f.length)lerImagens(f)},
  atualizar(){location.reload()},
  async verificar(){try{const r=await navigator.serviceWorker?.getRegistration();if(!r)throw 0;await r.update();if(!r.installing&&!r.waiting&&!document.querySelector('#nova'))torrada(`Você já está na versão mais nova (${VERSAO})`);else torrada('Baixando a versão nova')}catch{torrada('Não consegui verificar. Confira a internet e tente de novo.')}},
  async ler(){const f=await escolher('image/*',1);if(f.length)lerImagens(f)},
  importar(){importar()},
  'importar-ok'(){const R=IMP,l=[...R.novos,...($('#rep')?.checked?R.repetidos:[])];if(!l.length)return torrada('Nada para importar');
    const cr=[...R.criar.values()].filter(c=>l.some(x=>x.cat===c.id||x.met===c.id));if(!loja.salvar([...cr,...l]))return;
    IMP=null;v.mes=l.map(x=>x.data).filter(d=>d<=hoje()).sort().at(-1)?.slice(0,7)||v.mes;v.aba='lista';folha.close();desenhar();torrada(`${l.length} lançamentos importados`,()=>loja.apagar([...l,...cr].map(x=>x.id)))},
  'nova-cat'(){criarRapido('cat')},'nova-met'(){criarRapido('met')},
  cofre(b){formLanc({tipo:'cofre',dir:+b.dataset.dir})},
  'f-dir'(b){lerLanc();F.dir=+b.dataset.v;pintarLanc()},
  'soma-cofre'(){mudarCfg({somaCofre:!cfg().somaCofre})},
  async 'cofre-ini'(){const c=await pedir('Quanto você já tinha guardado?',`<p class="v">Entra no cofrinho sem descontar do saldo de nenhum mês.</p><label class="valor"><span>R$</span><input data-moeda inputmode="numeric" aria-label="Valor já guardado" value="${mascara(cfg().cofreIni)}"></label>`,d=>+d.querySelector('input').value.replace(/\D/g,''));if(c!=null)mudarCfg({cofreIni:c})},
  sub(b){v.sub=b.dataset.v;desenhar();scrollTo(0,0)},
  cfg(b){mudarCfg({[b.dataset.k]:b.dataset.v})},
  'cfg-padrao'(){const{tema,marca,rec,desp,ano,canto,texto,ordem,oculto}=cfg();const antes={tema,marca,rec,desp,ano,canto,texto,ordem,oculto};mudarCfg({tema:'auto',marca:'petroleo',rec:'verde',desp:'laranja',ano:'colunas',canto:'normal',texto:'normal',ordem:Object.keys(NOMES),oculto:[]});torrada('Aparência original de volta',()=>mudarCfg(antes))},
  bloco(b){const o=cfg().oculto,k=b.dataset.v;mudarCfg({oculto:o.includes(k)?o.filter(x=>x!==k):[...o,k]})},
  mover(b){const o=ordemBlocos(),i=o.indexOf(b.dataset.v),j=i+ +b.dataset.n;[o[i],o[j]]=[o[j],o[i]];mudarCfg({ordem:o});$(`[data-act=mover][data-v="${b.dataset.v}"][data-n="${b.dataset.n}"]`)?.focus()},
  aba(b){v.aba=b.dataset.aba;desenhar();scrollTo(0,0);tela.focus({preventScroll:true})},
  novo(){formLanc()},fechar(){folha.close()},
  mes(b){const n=+b.dataset.n*(v.modo==='ano'&&v.aba==='inicio'?12:1);v.mes=somaMes(v.mes+'-01',n).slice(0,7);desenhar();tela.querySelector(`[data-act=mes][data-n="${b.dataset.n}"]`)?.focus({preventScroll:true})},
  modo(b){v.modo=b.dataset.modo;desenhar()},
  'ir-mes'(b){v.mes=b.dataset.mes;v.modo='mes';desenhar()},
  filtrar(b){Object.assign(v,{aba:'lista',busca:'',tipo:'',cat:b.dataset.cat||'',met:b.dataset.met||''});if(v.modo==='ano')v.modo='mes';desenhar();scrollTo(0,0)},
  ficha(b){const{k,v:x}=b.dataset;v[k]=v[k]===x?'':x;const s=b.parentNode.scrollLeft;desenhar();$('.fichas').scrollLeft=s},
  limpar(){Object.assign(v,{busca:'',tipo:'',cat:'',met:''});desenhar()},
  abrir(b){formLanc({...loja.um(b.dataset.id),novo:false})},
  'f-tipo'(b){if($('#f-fixa')){lerFixa();if(F.tipo!==b.dataset.v)F.cat='';F.tipo=b.dataset.v;return pintarFixa()}
    lerLanc();const g=t=>t==='receita'?1:t==='cofre'?2:0;if(g(F.tipo)!==g(b.dataset.v))F.cat='';F.tipo=b.dataset.v;if(F.tipo!=='despesa'&&F.novo)F.n=1;pintarLanc()},
  'f-cat'(b){F.cat=b.dataset.v;marcar('#fc',b)},'f-met'(b){F.met=b.dataset.v;marcar('#fm',b)},
  'f-icone'(b){F.icone=b.dataset.v;marcar('#fi',b)},
  'f-grupo'(b){F.grupo=b.dataset.v;b.parentNode.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));$('#lim').hidden=F.grupo!=='despesa'},
  'f-parc'(b){F.n=Math.max(1,Math.min(48,F.n+ +b.dataset.n));F.data=$('#data').value;resumoParc()},
  sugerir(b){const x=loja.um(b.dataset.id);lerLanc();Object.assign(F,{desc:x.desc,cat:x.cat,met:x.met,nota:x.nota||''});pintarLanc()},
  'salvar-outro'(){salvarLanc(true)},
  repetir(){const{tipo,cents,desc,cat,met,nota,dir}=F;formLanc({tipo,cents,desc,cat,met,nota,dir})},
  'virar-reemb'(){const{id,cents,desc,cat,met,fixa}=F;formLanc({tipo:'reembolso',cents,desc:'Reembolso: '+desc,cat,met,ref:id,fixa:!!fixa})},
  async excluir(){
    let ids=[F.id];const x=loja.um(F.id);
    if(x.gid){const irm=lancs().filter(y=>y.gid===x.gid),prox=irm.filter(y=>y.p>=x.p);
      const r=await perguntar('Excluir parcela?',`Esta é a parcela ${x.p} de ${x.n}.`,[['uma','Só esta','x'],...(prox.length>1&&prox.length<irm.length?[['prox','Esta e as próximas','x']]:[]),...(irm.length>1?[['todas','Todas as parcelas','x']]:[])]);
      if(!r)return;ids=(r==='todas'?irm:r==='prox'?prox:[x]).map(y=>y.id)}
    loja.apagar(ids);folha.close();desenhar();torrada(ids.length>1?`${ids.length} parcelas excluídas`:'Lançamento excluído',()=>loja.restaurar(ids))},
  fixa(b){formFixa(b.dataset.id)},
  'excluir-fixa'(){const id=F.id;loja.apagar(id);folha.close();desenhar();torrada('Conta fixa excluída',()=>loja.restaurar(id))},
  'lancar-fixa'(b){const f=loja.um(b.dataset.id),d=deFixa(f,v.mes);if(!f.cents)return formLanc(d);const x={...d,k:'lanc',id:novoId()};loja.salvar(x);torrada(`${f.desc}: ${brl(f.cents)} lançado`,()=>loja.apagar(x.id))},
  'lancar-todas'(){const l=fixas().filter(f=>f.ativa&&f.cents&&!situacao(f,v.mes)).map(f=>({...deFixa(f,v.mes),k:'lanc',id:novoId()}));loja.salvar(l);torrada(`${l.length} contas lançadas`,()=>loja.apagar(l.map(x=>x.id)))},
  reembolsos(){folhaReembolsos()},recebi(b){receber([loja.um(b.dataset.id)])},'recebi-tudo'(){receber(aReceber())},
  categoria(b){formNome('cat',b.dataset.id)},metodo(b){formNome('met',b.dataset.id)},
  'excluir-nome'(){const id=F.id;loja.apagar(id);folha.close();desenhar();torrada('Excluído',()=>loja.restaurar(id))},
  entrar(){entrar()},sair(){sair()},
  async instalar(){instalar.prompt();await instalar.userChoice;instalar=null;desenhar()},
  backup(){baixar(`financas-backup-${hoje()}.json`,JSON.stringify(loja.backup()),'application/json')},
  restaurar(){const i=document.createElement('input');i.type='file';i.accept='.json,application/json';i.onchange=async()=>{try{const j=JSON.parse(await i.files[0].text());if(j.app!=='financas'||!Array.isArray(j.registros))throw 0;const n=loja.mesclar(j.registros);torrada(n?`${n} registros restaurados`:'Este backup não tem nada mais novo')}catch{torrada('Este arquivo não é um backup do app')}};i.click()},
  csv(){const q=s=>{s=String(s??'');if(/^[=+\-@\t]/.test(s))s="'"+s;return `"${s.replace(/"/g,'""')}"`};const l=lancs().sort((a,b)=>a.data<b.data?-1:1);
    baixar(`financas-${hoje()}.csv`,'\ufeff'+['Data;Descrição;Valor;Movimento;Categoria;Tipo;Método;Fatura;Parcela',...l.map(x=>[x.data.split('-').reverse().join('/'),q(x.desc),((x.tipo==='despesa'?-1:x.tipo==='cofre'?-x.dir:1)*x.cents/100).toFixed(2).replace('.',','),x.tipo==='cofre'?'cofrinho':x.tipo,q(x.tipo==='cofre'?(x.dir>0?'Guardado':'Retirado'):cat(x.cat).nome),x.fixa?'fixa':'variável',q(met(x.met)),q(x.nota),x.n>1?q(`${x.p} de ${x.n}`):''].join(';'))].join('\r\n'),'text/csv')},
  async zerar(){const r=await perguntar('Apagar os dados deste aparelho?',nuvem.usuario?'Os dados continuam na sua conta Google e voltam quando você entrar de novo.':'Não há cópia na nuvem. Baixe um backup antes se quiser guardar.',[['sim','Apagar','x']]);if(r!=='sim')return;
    if(nuvem.usuario){await enviar();if(Object.keys(loja.est().sujo).length)return torrada('Há lançamentos que ainda não subiram. Conecte à internet e tente de novo.');await sair()}loja.zerar();torrada('Dados apagados deste aparelho')}
};
function marcar(g,b){document.querySelectorAll(g+' button').forEach(x=>x.setAttribute('aria-pressed',x===b));$('#erro').hidden=true}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b)ACOES[b.dataset.act]?.(b);else if(e.target===folha&&F==null)folha.close()});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('rect[data-act]')){e.preventDefault();ACOES[e.target.dataset.act](e.target)}
  if(e.key==='n'&&!folha.open&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.target.closest('input')&&v.aba){e.preventDefault();formLanc()}});
document.addEventListener('input',e=>{
  const t=e.target;
  const li=t.closest('.lido');
  if(li&&!('moeda'in t.dataset)){if(t.tagName==='INPUT'&&t.dataset.c==='desc')G.itens[li.dataset.i].desc=t.value;return}
  if('moeda'in t.dataset){t.value=mascara(Math.min(+t.value.replace(/\D/g,'')||0,99999999999));t.setSelectionRange(99,99);if(li)G.itens[li.dataset.i].cents=+t.value.replace(/\D/g,'')}
  else if(t.id==='valor'){const c=Math.min(+t.value.replace(/\D/g,'')||0,99999999999);t.value=mascara(c);t.setSelectionRange(99,99);if($('#f-nome'))F.meta=c;else{F.cents=c;resumoParc();$('#erro').hidden=true}}
  else if(t.id==='desc'&&$('#f-lanc'))sugestoes();
  else if(t.id==='data'){F.data=t.value;resumoParc()}
  else if(t.id==='busca'){v.busca=t.value;$('#res').innerHTML=resultados()}
});
// campo de valor: os dígitos entram pelos centavos, como em app de banco. Ao tocar num valor já preenchido, digitar substitui.
let foco=0;const ehValor=e=>e.target.id==='valor'||e.target.dataset?.moeda!=null,fim=t=>t.setSelectionRange(99,99),entra=t=>/[1-9]/.test(t.value)?t.select():fim(t);
document.addEventListener('focusin',e=>{if(ehValor(e)){foco=Date.now();entra(e.target)}});
document.addEventListener('click',e=>{if(ehValor(e))Date.now()-foco<600?entra(e.target):fim(e.target)});
document.addEventListener('keydown',e=>{if(ehValor(e)&&e.target.selectionStart===e.target.selectionEnd)fim(e.target)});
document.addEventListener('change',e=>{const t=e.target,li=t.closest('.lido');
  if(li){const x=G.itens[li.dataset.i],k=t.dataset.c;if(k==='ok'){x.ok=t.checked;x.rep=0;pintarLeitura()}else if(k==='tipo'){if((x.tipo==='receita')!==(t.value==='receita'))x.cat='';x.tipo=t.value;pintarLeitura()}else if(k!=='cents')x[k]=t.value;return}
  if(e.target.type==='color')mudarCfg({[e.target.dataset.k]:e.target.value})});
document.addEventListener('submit',e=>{
  e.preventDefault();
  if(e.target.id==='f-lanc')salvarLanc();
  if(e.target.id==='f-leit')salvarLeitura();
  if(e.target.id==='f-fixa'){lerFixa();if(!F.desc)return erro('Dê um nome para a conta.','#desc');if(!(F.dia>=1&&F.dia<=31))return erro('O dia vai de 1 a 31.','#dia');if(!F.cat)return erro('Escolha uma categoria.','#fc button');if(!F.met)return erro('Escolha o método.','#fm button');
    const{novo,...x}=F;if(novo)x.id=novoId();loja.salvar(x);folha.close();desenhar();torrada('Conta fixa salva')}
  if(e.target.id==='f-nome'){F.nome=$('#nome').value.trim();if(!F.nome)return erro('Dê um nome.','#nome');
    if(loja.tudo(F.k).some(x=>x.id!==F.id&&slug(x.nome)===slug(F.nome)))return erro('Já existe um item com esse nome.','#nome');
    const{novo,...x}=F;if(novo)x.id=x.k+'-'+novoId();loja.salvar(x);folha.close();desenhar();torrada('Salvo')}
});
folha.addEventListener('close',()=>{if(folha.open)return;document.body.append(TOR);folha.innerHTML='';F=G=null});
loja.ouvir(()=>{if(v.aba==='lista'&&document.activeElement?.id==='busca')$('#res').innerHTML=resultados();else desenhar()});
let nv='';addEventListener('nuvem',()=>{const k=nuvem.estado+!!nuvem.usuario+nuvem.erro;if(k===nv)return;nv=k;if(v.aba==='ajustes'||v.aba==='inicio')desenhar()});
addEventListener('aviso',e=>torrada(e.detail));
addEventListener('beforeinstallprompt',e=>{e.preventDefault();instalar=e;if(v.aba==='ajustes')desenhar()});
let lg=innerWidth;addEventListener('resize',()=>{if(innerWidth!==lg){lg=innerWidth;if(!folha.open&&(v.aba==='inicio'||v.sub==='visual'))graficos()}});
desenhar();iniciar();navigator.storage?.persist?.();
// colar um print com Ctrl+V
addEventListener('paste',e=>{const f=[...e.clipboardData?.files||[]].filter(x=>x.type.startsWith('image/'));if(f.length){e.preventDefault();lerImagens(f)}});
// versão nova: baixa sozinha em segundo plano e avisa; o toque recarrega o app já atualizado
const avisarNova=()=>{if(document.querySelector('#nova'))return;const b=document.createElement('button');b.id='nova';b.dataset.act='atualizar';b.setAttribute('role','status');b.innerHTML='<span><b>Nova versão disponível</b>Seus lançamentos continuam salvos.</span><i>Atualizar</i>';document.body.append(b)};
if('serviceWorker'in navigator&&location.protocol!=='file:'){
  let tinha=!!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!tinha){tinha=true;return}avisarNova()});
  navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(r=>{const ver=()=>{if(!document.hidden)r.update().catch(()=>{})};document.addEventListener('visibilitychange',ver);setInterval(ver,18e5)}).catch(()=>{});
}
{const q=new URLSearchParams(location.search);if(q.size)history.replaceState(null,'','./');if(q.has('novo'))formLanc();if(q.has('imagem')){formLanc()}recebidas().catch(()=>{})}
