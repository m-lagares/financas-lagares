// Sincronização opcional: financas/{uid}/registros/{id} no Firestore. Só o dono lê e grava (ver regras no LEIA-ME).
import {loja} from './dados.js';
import {firebaseConfig} from './firebase-config.js';
export const nuvem={ativa:!!firebaseConfig,estado:firebaseConfig?'carregando':'local',usuario:null,erro:''};
let fb,auth,db,A,F,parar=null,enviando=false;
const avisar=()=>dispatchEvent(new Event('nuvem'));
function falha(e){
  nuvem.erro=({'permission-denied':'O Firebase recusou o acesso. Confira as regras do Firestore no LEIA-ME.',
   'auth/unauthorized-domain':'Este endereço ainda não está em "Domínios autorizados" no Firebase.',
   'auth/popup-blocked':'O navegador bloqueou a janela de login. Libere pop-ups e tente de novo.',
   'auth/network-request-failed':'Sem internet para entrar agora.'})[e.code]||('Falha na sincronização: '+(e.code||e.message));
  if(['auth/popup-closed-by-user','auth/cancelled-popup-request'].includes(e.code))nuvem.erro='';
  avisar();
}
export async function iniciar(){
  if(!firebaseConfig)return;
  try{
    [fb,A,F]=await Promise.all([import('./vendor/firebase-app.js'),import('./vendor/firebase-auth.js'),import('./vendor/firebase-firestore.js')]);
    const app=fb.initializeApp(firebaseConfig);auth=A.getAuth(app);db=F.getFirestore(app);
    A.onAuthStateChanged(auth,entrou);
  }catch(e){nuvem.estado='fora';falha(e)}
}
export async function entrar(){nuvem.erro='';try{const p=new A.GoogleAuthProvider();p.setCustomParameters({prompt:'select_account'});await A.signInWithPopup(auth,p)}catch(e){falha(e)}}
export const sair=()=>A.signOut(auth);
const col=()=>F.collection(db,'financas',nuvem.usuario.uid,'registros');
function entrou(u){
  parar?.();parar=null;
  if(!u){nuvem.usuario=null;nuvem.estado='fora';return avisar()}
  const e=loja.est();
  if(e.uid&&e.uid!==u.uid){A.signOut(auth);nuvem.erro='Este aparelho já guarda os dados de outra conta. Use a mesma conta ou apague os dados do aparelho em Ajustes.';return avisar()}
  nuvem.usuario={uid:u.uid,nome:u.displayName||u.email,email:u.email};nuvem.estado='sincronizando';
  if(!e.uid){loja.marcar({uid:u.uid,ultimo:0});loja.sujarTudo()}
  avisar();
  // só baixa o que mudou desde a última vez (com 5 min de folga)
  const q=F.query(col(),F.where('s','>',F.Timestamp.fromMillis(Math.max(0,loja.est().ultimo-3e5))));
  parar=F.onSnapshot(q,snap=>{
    const vem=[];let ult=loja.est().ultimo;
    snap.docChanges().forEach(c=>{
      if(c.type==='removed'||c.doc.metadata.hasPendingWrites)return;
      const{s,...x}=c.doc.data();vem.push(x);if(s)ult=Math.max(ult,s.toMillis());
    });
    if(vem.length)loja.mesclar(vem,true);
    if(ult>loja.est().ultimo&&!snap.metadata.fromCache)loja.marcar({ultimo:ult});
    enviar();
  },falha);
}
export async function enviar(){
  if(!nuvem.usuario||enviando)return;
  enviando=true;
  try{
    let ids;
    while((ids=Object.keys(loja.est().sujo).slice(0,400)).length){
      nuvem.estado=navigator.onLine?'sincronizando':'offline';avisar();
      const b=F.writeBatch(db),us=[];
      for(const id of ids){const x=loja.est().r[id];us.push(x?.u);if(x)b.set(F.doc(col(),id),{...x,s:F.serverTimestamp()})}
      await b.commit();loja.limpo(ids.filter((_,i)=>us[i]!=null),us.filter(u=>u!=null));
      ids.forEach((id,i)=>{if(us[i]==null)delete loja.est().sujo[id]});
    }
    nuvem.estado='ok';nuvem.erro='';avisar();
  }catch(e){nuvem.estado='erro';falha(e)}
  finally{enviando=false}
}
loja.ouvir(o=>{if(o.local)enviar()});
addEventListener('online',()=>{if(nuvem.usuario)enviar()});
addEventListener('offline',()=>{if(nuvem.usuario){nuvem.estado='offline';avisar()}});
