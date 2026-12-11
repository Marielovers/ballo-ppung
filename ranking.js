(()=>{'use strict';
const config={"apiKey": "AIzaSyB5lHhwpQgyPqzLRkUBa0ROkNxKVLAG-Y8", "authDomain": "exit-bol.firebaseapp.com", "projectId": "exit-bol", "appId": "1:259374629685:web:56bdb417ef6269c1b5827c", "storageBucket": "exit-bol.firebasestorage.app", "messagingSenderId": "259374629685"};
const base='https://www.gstatic.com/firebasejs/11.10.0/';
const collectionName='kidian_scores'; let connection;
async function connect(){
 if(!connection) connection=(async()=>{const [a,f]=await Promise.all([import(base+'firebase-app.js'),import(base+'firebase-firestore.js')]);return {f,db:f.getFirestore(a.initializeApp(config,'kidian-crash'))};})().catch(e=>{connection=null;throw e});
 return connection;
}
// Korean calendar day; Firestore timestamps remain UTC/server-generated.
function dayBounds(now=Date.now()){
 const offset=9*60*60*1000, day=24*60*60*1000;
 const start=Math.floor((now+offset)/day)*day-offset;
 return {start:new Date(start),end:new Date(start+day)};
}
window.KidianRank={
 async list(scope='all',now=Date.now()){
  const {f,db}=await connect(), col=f.collection(db,collectionName);
  if(scope!=='today'){
   const s=await f.getDocsFromServer(f.query(col,f.orderBy('meters','desc'),f.limit(30)));
   return s.docs.map(d=>({...d.data(),id:d.id}));
  }
  const {start,end}=dayBounds(now);
  // Single-field range query needs no new composite index. Read today's scores only,
  // page through them, and retain the best 30 to keep memory bounded.
  const constraints=[f.where('createdAt','>=',start),f.where('createdAt','<',end),f.orderBy('createdAt','desc')];
  const compare=(a,b)=>Number(b.meters)-Number(a.meters)||((a.createdAt?.toMillis?.()??0)-(b.createdAt?.toMillis?.()??0))||a.id.localeCompare(b.id);
  let top=[],cursor=null;
  for(;;){
   const page=await f.getDocsFromServer(f.query(col,...constraints,...(cursor?[f.startAfter(cursor)]:[]),f.limit(200)));
   top=top.concat(page.docs.map(d=>({...d.data(),id:d.id}))).sort(compare).slice(0,30);
   if(page.docs.length<200)break;
   cursor=page.docs[page.docs.length-1];
  }
  return top;
 },
 async save(id,name,meters){const {f,db}=await connect();const ref=f.doc(db,collectionName,id);try{await f.setDoc(ref,{name,meters,createdAt:f.serverTimestamp(),version:1});}catch(e){try{const old=await f.getDocFromServer(ref);if(old.exists()&&old.data().name===name&&old.data().meters===meters)return;}catch{}throw e;}}
};
})();