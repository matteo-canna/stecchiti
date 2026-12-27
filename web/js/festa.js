// La regia vive sullo schermo. Ogni telefono riceve solo la propria scheda.
export const prove = {
  traditore:['Il traditore','Il traditore deve stendere il bersaglio prima di essere scoperto'],
  nascondino:['Nascondino','Resta fermo per sembrare una cassa. Il cercatore ha 30 secondi'],
  infiltrato:['Infiltrato','Leggi la regola segreta sul telefono. Un giocatore non la conosce'],
  proteggi:['Proteggi il secchione','Difendete il compagno con la stella per 30 secondi'],
  disegno:['Disegna e combatti','Disegna la tua arma sul telefono prima di iniziare'],
  ondate:['Sopravvivenza','Sconfiggete insieme tre ondate di bulli'],
  bus:['Scuolabus','Preparati alla frenata ogni cinque secondi'],
  palestra:['Palestra elastica','Salta sui tappeti per rimbalzare'],
  mensa:['Mensa','Scivola sul pavimento e raccogli le merende'],
  laboratorio:['Laboratorio','Evita le esplosioni nelle zone segnate'],
  biblioteca:['Biblioteca','Rompi i ripari e schiva i libri che cadono'],
  corridoio:['Corridoio','Salta per evitare gli studenti in corsa'],
  bagno:['Bagno','L’acqua sale, salta per restare a galla'],
  quaderno:['Quaderno','Il cancellino avanza da sinistra'],
  botte: ['Botte','Resta in piedi'], bomba: ['Passa la bomba','Colpisci per passare la bomba prima dello scoppio'],
  lava: ['Pavimento di lava','Sali sulle piattaforme prima che salga la lava'],
  royal: ['Ultimo banco','Resta al centro, il campo si restringe'],
  quiz: ['Verifica a sorpresa','Rispondi sul telefono per ottenere uno scudo'],
  vento: ['Sul tetto','Resisti alle raffiche alternate'],
  palla: ['Palla avvelenata','Para la palla per far rientrare un compagno'],
  scorta: ['Scorta la gemma','Porta la gemma alla tua base'],
  zaino: ['Ruba lo zaino','Riporta a casa lo zaino avversario'],
  corsa: ['Corsa','Raggiungi la campanella'], caccia: ['Caccia all’eroe','Tutti contro uno'],
  contagio: ['Contagio','Resta sano fino alla fine']
};
const speciali = ['traditore','nascondino','infiltrato','proteggi','disegno','bus','palestra','mensa','laboratorio','biblioteca','corridoio','bagno','quaderno','bomba','lava','royal','quiz','vento'];
export function bilancia(players, punti) {
  const somma = [0,0], n = [0,0];
  for (const p of [...players].sort((a,b)=>punti[b.slot]-punti[a.slot])) {
    const t = n[0] === n[1] ? +(somma[0] > somma[1]) : +(n[0] > n[1]);
    p.team = t; n[t]++; somma[t] += punti[p.slot];
  }
}
export class Festa {
  constructor(min, rng = Math.random) {
    this.rng = rng; this.left = min * 60; this.punti = Array(8).fill(0);
    this.turno = 0; this.viste = new Set(); this.voti = new Map();
  }
  avvia(m, id) {
    this.turno++; this.id = id; this.viste.add(id); this.voti.clear();
    this.ultima = this.left <= 60; this.bonus = new Set(); this.usate = new Set();
    this.risposte = new Set(); this.mine = new Map(); this.bomba = null;
    this.a = 2+Math.floor(this.rng()*8); this.b = 2+Math.floor(this.rng()*8);
    this.sol = Math.floor(this.rng()*3);
    this.pulse=0;this.svelato=false;
    const pool=m.players.filter(p=>p.type==='phone'), possibili=pool.length?pool:m.players;
    this.ruolo=possibili[Math.floor(this.rng()*possibili.length)].slot;
    this.bersaglio=m.players.find(p=>p.slot!==this.ruolo).slot;
    this.regola=Math.floor(this.rng()*2);
    m.setGioco(id==='ondate'?'anno':speciali.includes(id) ? 'botte' : id); m.setTeams(m.teamGame,false);
    if (m.teams) { bilancia(m.players,this.punti); m.syncTeams(); }
    if(['proteggi','nascondino'].includes(id)){
      m.setTeams(true,false);
      for(const p of m.players)p.team=+(p.slot===this.ruolo);
      m.syncTeams();
    }
    m.guida = false;
    for (const p of m.players) this.mine.set(p.slot, (p.slot + this.turno)%3);
    if(!m.start())return false;
    m.sim.obiettivo={id,ruolo:this.ruolo,bersaglio:this.bersaglio};
    this.sorpresa=this.turno%4===0&&id==='botte';
    if(this.sorpresa)m.sim.mut.add('bagnato');
    if(id==='biblioteca'&&!m.sim.ripari.length)m.sim.mettiRipari(4);
    if(id==='proteggi'){
      const f=m.sim.fighters.find(x=>x.slot===this.ruolo);f.hp=f.hpMax*=2;
    }
    return true;
  }
  chiudi(m) {
    const max = Math.max(...this.punti);
    for (const p of m.players) {
      const k = p.slot;
      if (m.isWinner(k)) this.punti[k] += (this.ultima ? 6 : 3) + +(max-this.punti[k]>=6);
      if (this.bonus.has(k)) this.punti[k]++;
    }
    if(this.adatta){
      const persone=m.players.filter(p=>p.type!=='bot');
      if(persone.length)this.delta=Math.max(-.25,Math.min(.25,(this.delta||0)+(persone.some(p=>m.isWinner(p.slot))?.05:-.04)));
    }
    const ids = Object.keys(prove).filter(x=> !['caccia','contagio'].includes(x)||m.active().length>=3);
    let list = ids.filter(x=>!this.viste.has(x));
    if(list.length<3){this.viste.clear();this.viste.add(this.id);list=ids.filter(x=>x!==this.id);}
    this.opzioni = Array.from({length:3},()=>list.splice(Math.floor(this.rng()*list.length),1)[0]);
  }
  scelta() {
    const v = [...this.voti.values()];
    return this.opzioni.map((x,i)=>[x,v.filter(k=>k===i).length]).sort((a,b)=>b[1]-a[1])[0][0];
  }
  scheda(m,k) {
    if(m.paused)return null;
    if(m.phase==='final') return this.ultima ? null : {turno:this.turno,v:this.opzioni?.map(x=>prove[x][0]),i:this.voti.get(k)};
    if(!['count','fight'].includes(m.phase)) return null;
    const quiz = this.id==='quiz'&&!this.risposte.has(k);
    const privato=this.id==='traditore'?(k===this.ruolo?'Stendi '+m.get(this.bersaglio)?.name:'Ferma il traditore'):
      this.id==='infiltrato'?(k===this.ruolo?'Scopri la regola':this.regola?'Salta ogni 3 secondi':'Resta a terra ogni 3 secondi'):
      this.id==='nascondino'?(k===this.ruolo?'Trova gli altri':'Fermati per mimetizzarti'):null;
    const io=m.sim.fighters.find(f=>f.slot===k);
    const lato=io?Math.min(4,Math.max(0,Math.floor(5*io.x/m.sim.W))):2;
    const amici=io?.team!=null?m.sim.alive().filter(f=>f.team===io.team&&f.slot!==k).length:null;
    return {lato,amici,msg:privato||(this.bonus.has(k)?'Missione riuscita +1':['Para alla perfezione','Fai un KO','Infliggi 15 danni in un colpo'][this.mine.get(k)]),
      q:quiz?this.a+' × '+this.b+' = ?':null, r:quiz?[0,1,2].map(i=>this.a*this.b+i-this.sol):null,
      carta:!quiz&&!this.usate.has(k)&&m.phase==='fight', turno:this.turno};
  }
  azione(m,k,msg) {
    const i=msg.i;
    if(msg.turno!==this.turno || !Number.isInteger(i)||i<0||i>2||m.paused) return;
    if(m.phase==='final'){if(!this.ultima)this.voti.set(k,i);return;}
    const f=m.sim.fighters.find(x=>x.slot===k&&x.alive);
    if(!f||m.phase!=='fight') return;
    if(this.id==='quiz'&&!this.risposte.has(k)&&!msg.carta){
      this.risposte.add(k); if(i===this.sol) f.invuln=3; else f.stun=Math.max(f.stun,0.5);
    } else if(msg.carta&&(this.id!=='quiz'||this.risposte.has(k))&&!this.usate.has(k)){
      this.usate.add(k);
      if(i===0) f.invuln=Math.max(f.invuln,1.2);
      if(i===1) f.hp=Math.min(f.hpMax,f.hp+15);
      if(i===2&&f.fury<100) f.fury=Math.min(99,f.fury+30);
    }
  }
  esito(m){
    const s=m.sim, ruolo=s.fighters.find(f=>f.slot===this.ruolo), altri=s.alive().filter(f=>f!==ruolo);
    const ok={slot:this.ruolo,team:ruolo?.team??null};
    const resto={slot:altri[0]?.slot??this.bersaglio,team:altri[0]?.team??null};
    if(this.id==='traditore'){
      if(this.svelato)return ok;
      if(!s.fighters.find(f=>f.slot===this.bersaglio)?.alive){
        m.vincitori=new Set(m.players.filter(p=>p.slot!==this.ruolo).map(p=>p.slot));return resto;
      }
      if(!ruolo?.alive||s.time>=35){
        m.vincitori=new Set(m.players.filter(p=>p.slot!==this.ruolo).map(p=>p.slot));return resto;
      }
    }
    if(this.id==='nascondino'&&s.time>=30&&altri.length)return resto;
    if(this.id==='proteggi'){
      const sec=s.fighters.find(f=>f.slot===this.bersaglio);
      if(!sec?.alive&&ruolo?.alive)return ok;
      if(s.time>=30)return resto;
    }
    return null;
  }
  step(s,events,dt) {
    this.left=Math.max(0,this.left-dt);
    for(const e of events){
      const k=e.type==='parry'?e.slot:e.by;
      if(['parry','ko','hit'][this.mine.get(k)]===e.type && (e.type!=='hit'||e.dealt>=15)) this.bonus.add(k);
    }
    const t=s.time, vivi=s.alive();
    const tick=Math.floor(t/3),scatta=tick!==this.pulse;this.pulse=tick;
    if(this.id==='traditore'&&events.some(e=>e.type==='ko'&&e.by===this.ruolo&&e.slot===this.bersaglio))this.svelato=true;
      if(this.id==='infiltrato'&&scatta)for(const f of vivi)if(+(!f.onGround)!==this.regola)s.hurt(f,null,12,0,-200);
    if(this.id==='bomba'&&vivi.length>1){
      if(!vivi.includes(this.bomba)){this.bomba=vivi[Math.floor(this.rng()*vivi.length)];this.scoppio=t+10;}
      for(const e of events) if(e.type==='hit'&&e.by===this.bomba.slot) this.bomba=vivi.find(f=>f.slot===e.slot)||this.bomba;
      if(t>=this.scoppio) s.kill(this.bomba,'bomba');
    }
    if(this.id==='lava'&&t>4) s.inkY=Math.min(s.inkY??s.H,Math.max(180,s.H-(t-4)*24));
    if(this.id==='royal'){
      this.bordo=Math.min(s.W*.46,Math.max(0,t-3)*14);
      for(const f of vivi) if((f.x<this.bordo||f.x>s.W-this.bordo)&&f.stun<=0) s.hurt(f,null,6,f.x<s.W/2?280:-280,-130,{unblockable:true});
    }
  }
  disegna(c,s) {
    c.save();
    if(this.id==='proteggi'||this.id==='nascondino'){
      const f=s.fighters.find(x=>x.slot===(this.id==='proteggi'?this.bersaglio:this.ruolo));
      if(f){c.fillStyle='#e99c00';c.font='bold 44px sans-serif';c.fillText('★',f.x-20,f.y-f.BH-70);}
    }
    if(this.id==='royal'){c.fillStyle='#ff342c55';for(const x of [0,s.W-this.bordo]) c.fillRect(x,0,this.bordo,s.H);}
    if(this.id==='bomba'&&this.bomba?.alive){
      const f=this.bomba; c.fillStyle='#bc1633';c.beginPath();c.arc(f.x,f.y-f.BH-85,24,0,Math.PI*2);c.fill();
      c.fillStyle='white';c.font='bold 28px sans-serif';c.textAlign='center';c.fillText(Math.ceil(this.scoppio-s.time),f.x,f.y-f.BH-75);
    }
    c.restore();
  }
}
