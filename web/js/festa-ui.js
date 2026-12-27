import { Festa, prove } from './festa.js';
import { SCUOLA, fondale } from './scuola.js';
import { tr } from './lingua.js';
function make(parent,tag,text,click){
  const el=document.createElement(tag); el.textContent=tr(text);
  if(click){el.className='btn';el.onclick=click;}
  parent.append(el);return el;
}
function foglio(parent,tag){
  const el=make(parent,tag,'');
  el.style.cssText='position:fixed;z-index:5000;background:#fff7c0;color:#172541;border:2px solid #172541;border-radius:6px;box-shadow:4px 4px #172541;padding:8px;font:bold 16px system-ui;text-align:center;max-width:92vw;pointer-events:auto;';
  return el;
}
export function regia(m,key,selezionaBotte){
  const menu=foglio(document.body,'dialog'), banner=foglio(document.body,'aside');
  banner.hidden=true;banner.style.cssText+='top:9%;left:50%;transform:translateX(-50%);font-size:clamp(12px,1.3vw,20px)';
  menu.className='festa-menu';
  const scuola=document.getElementById('b-scuola');
  scuola.onclick=()=>{
    menu.oncancel=null;menu.replaceChildren();make(menu,'h2','Arene');
    make(menu,'p','Scegli una mappa per Botte. Ogni ambiente ha una regola speciale.');
    const grid=make(menu,'div','');grid.className='mappe';
    const scegli=id=>{
      m.scuola=id;
      if(id)selezionaBotte();
      scuola.textContent=id?tr(SCUOLA[id].name):tr('Arene');menu.close();
    };
    for(const [id,a] of Object.entries(SCUOLA)){
      const b=make(grid,'button','',()=>scegli(id));b.setAttribute('aria-pressed',String(m.scuola===id));
      const cv=make(b,'canvas','');cv.width=320;cv.height=180;
      const c=cv.getContext('2d');c.scale(.2,.2);fondale(c,a);
      c.fillStyle='#213151';for(const q of [...a.plats,a.solids[0]])c.fillRect(q.x,q.y,q.w,24);
      make(b,'span',a.name);
      const hint=prove[id]?.[1]||'Usa i banchi come riparo';
      make(b,'small',hint);
    }
    make(menu,'button','Rotazione normale',()=>scegli(null));make(menu,'button','Annulla',()=>menu.close());menu.showModal();
  };
  const tempo=make(banner,'span','');
  make(banner,'button','Fine festa',()=>{m.festa.left=0;m.festa.ultima=true;if(m.phase==='final')premia();});
  menu.style.cssText+='margin:auto;max-height:85dvh;overflow:auto;width:540px;padding:20px;';
  document.getElementById('b-festa').onclick=()=>{
    menu.oncancel=null;menu.replaceChildren();make(menu,'h2','Festa');
    make(menu,'p','Scegli la prima prova. Poi votate dal telefono. Ultima prova a punti doppi.');
    const sel=make(menu,'select','');sel.setAttribute('aria-label',tr('Prima prova'));sel.style.cssText='font:inherit;padding:8px;color:#172541;background:white';
    const desc=make(menu,'p','');
    for(const [id,[nome]] of Object.entries(prove)) make(sel,'option',nome).value=id;
    sel.value="botte";sel.onchange=()=>desc.textContent=tr(prove[sel.value][1]);sel.onchange();
    const label=make(menu,'label','Bot adattivi');label.style.display='block';
    const auto=make(label,'input','');auto.type='checkbox';auto.style.cssText='width:20px;height:20px;vertical-align:middle;margin:8px';
    for(const min of [10,20,40])make(menu,'button',min+' min',()=>{
      menu.close(); if(!m.players.length)key.click();
      while(m.active().length<3&&m.addBot());
      m.festa=new Festa(min);m.festa.adatta=auto.checked; via(sel.value);
    });
    make(menu,'button','Annulla',()=>menu.close()); menu.showModal();
  };
  let timer,passaggio=false;
  function reset(){
    clearInterval(timer);menu.close();banner.hidden=true;
    const ondate=m.festa?.id==='ondate';m.festa=null;
    if(ondate&&m.phase==='final'){m.toLobby();m.setGioco('botte');}
  }
  function via(id){
    clearInterval(timer);menu.close();
    if(m.phase==='final'){passaggio=true;m.toLobby();passaggio=false;}
    while(m.active().length<3&&m.addBot());
    if(!m.festa.avvia(m,id)){reset();return;}
    banner.hidden=false;
    const aggiorna=()=>{
      const f=m.festa,t=Math.ceil(f.left);
      tempo.textContent=(f.sorpresa?tr('Pavimento bagnato')+' · ':'')+(f.ultima?'×2 · ':'')+tr(prove[id][m.phase==='count'?1:0])+' · '+Math.floor(t/60)+':'+String(t%60).padStart(2,'0')+'  ';
      banner.hidden=!!m.paused||m.phase==='replay'||m.phase==='end';
    };aggiorna();timer=setInterval(aggiorna,300);
  }
  function premia(){
    clearInterval(timer);banner.hidden=true;menu.replaceChildren();
    const f=m.festa,ordine=[...m.players].sort((a,b)=>f.punti[b.slot]-f.punti[a.slot]);
    make(menu,'h2',f.ultima?'Podio della festa':'Classifica della festa');
    for(const p of ordine)make(menu,'div',(f.punti[p.slot]===f.punti[ordine[0].slot]?'★ ':'')+p.name+' · '+f.punti[p.slot]);
    if(f.ultima) make(menu,'button',f.id==='ondate'?'Torna in classe':'Mostra pagella',reset);
    else {
      const t=make(menu,'p','');let sec=12;
      const buttons=f.opzioni.map((x,i)=>make(menu,'button',prove[x][0],()=>f.voti.set(-1,i)));
      function update(){
        t.textContent=tr('Vota la prossima prova')+' · '+sec;
        buttons.forEach((b,i)=>b.textContent=tr(prove[f.opzioni[i]][0])+' ('+[...f.voti.values()].filter(x=>x===i).length+')');
        if(sec--<=0)via(f.scelta());
      }
      update();timer=setInterval(update,1000);
      make(menu,'button','Fine festa',()=>{f.ultima=true;premia();});
    }
    menu.oncancel=e=>e.preventDefault(); if(!menu.open)menu.showModal();
  }
  m.faseFesta=p=>{
    if(!m.festa)return;
    if(p==='final'){m.festa.chiudi(m);premia();}
    if(p==='lobby'&&!passaggio)reset();
  };
}
let last,box;
export function telefono(s,send){
  const f=s.festa,j=JSON.stringify([f,s.fase]);
  if(last===j)return;last=j;
  if(!f){box?.remove();box=null;return;}
  box??=foglio(document.body,'aside');box.replaceChildren();
  if(!box.dataset.ready)box.style.cssText+='top:12%;left:50%;transform:translateX(-50%);font-size:12px;padding:4px;max-width:52vw';
  box.dataset.ready='1';  if(f.lato!==undefined){
    const posizione=make(box,'span','');
    posizione.textContent='['+'·'.repeat(f.lato)+'●'+'·'.repeat(4-f.lato)+']'+(f.amici==null?'':'  +'+f.amici);
    posizione.setAttribute('aria-label','Posizione '+(f.lato+1)+'/5');
  }
  make(box,'div',f.v?'Vota la prossima prova':f.msg);
  if(f.q)make(box,'span',f.q);
  const items=f.v||f.r||(f.carta?['Scudo','Cura','Furia']:[]);
  items.forEach((x,i)=>{
    const b=make(box,'button',String(x),()=>send({t:'festa',turno:f.turno,i,carta:!!f.carta}));
    b.style.cssText='font:inherit;padding:6px;min-height:32px;touch-action:manipulation;';
    b.disabled=i===f.i||s.fase==='count';
  });
}
