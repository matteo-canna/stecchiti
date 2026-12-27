// La regia vive sullo schermo. Ogni telefono riceve solo la propria scheda.
export const prove = {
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
const speciali = ['bomba','lava','royal','quiz','vento'];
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
    m.setGioco(speciali.includes(id) ? 'botte' : id); m.setTeams(m.teamGame,false);
    if (m.teams) { bilancia(m.players,this.punti); m.syncTeams(); }
    m.guida = false;
    for (const p of m.players) this.mine.set(p.slot, (p.slot + this.turno)%3);
    return m.start();
  }
  chiudi(m) {
    const max = Math.max(...this.punti);
    for (const p of m.players) {
      const k = p.slot;
      if (m.isChamp(p)) this.punti[k] += (this.ultima ? 6 : 3) + +(max-this.punti[k]>=6);
      if (this.bonus.has(k)) this.punti[k]++;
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
    if(m.phase==='final') return this.ultima ? null : {turno:this.turno,v:this.opzioni?.map(x=>prove[x][0]),i:this.voti.get(k)};
    if(!['count','fight'].includes(m.phase)) return null;
    const quiz = this.id==='quiz'&&!this.risposte.has(k);
    return {msg:this.bonus.has(k)?'Missione riuscita +1':['Para alla perfezione','Fai un KO','Infliggi 15 danni in un colpo'][this.mine.get(k)],
      q:quiz?this.a+' × '+this.b+' = ?':null, r:quiz?[0,1,2].map(i=>this.a*this.b+i-this.sol):null,
      carta:!quiz&&!this.usate.has(k)&&m.phase==='fight', turno:this.turno};
  }
  azione(m,k,msg) {
    const i=msg.i;
    if(msg.turno!==this.turno || !Number.isInteger(i)||i<0||i>2||m.paused) return;
    if(m.phase==='final'){if(!this.ultima)this.voti.set(k,i);return;}
    const f=m.sim.fighters.find(x=>x.slot===k&&x.alive);
    if(!f||m.phase!=='fight') return;
    if(this.id==='quiz'&&!this.risposte.has(k)){
      this.risposte.add(k); if(i===this.sol) f.invuln=3; else f.stun=Math.max(f.stun,0.5);
    } else if(msg.carta&&!this.usate.has(k)){
      this.usate.add(k);
      if(i===0) f.invuln=Math.max(f.invuln,1.2);
      if(i===1) f.hp=Math.min(f.hpMax,f.hp+15);
      if(i===2) f.fury=Math.min(99,f.fury+30);
    }
  }
  step(s,events,dt) {
    this.left=Math.max(0,this.left-dt);
    for(const e of events){
      const k=e.type==='parry'?e.slot:e.by;
      if(['parry','ko','hit'][this.mine.get(k)]===e.type && (e.type!=='hit'||e.dealt>=15)) this.bonus.add(k);
    }
    const t=s.time, vivi=s.alive();
    if(this.id==='bomba'&&vivi.length>1){
      if(!vivi.includes(this.bomba)){this.bomba=vivi[Math.floor(this.rng()*vivi.length)];this.scoppio=t+10;}
      for(const e of events) if(e.type==='hit'&&e.by===this.bomba.slot) this.bomba=vivi.find(f=>f.slot===e.slot)||this.bomba;
      if(t>=this.scoppio) s.kill(this.bomba,'bomba');
    }
    if(this.id==='lava'&&t>4) s.inkY=Math.min(s.inkY??s.H,Math.max(180,s.H-(t-4)*24));
    if(this.id==='vento') for(const f of vivi) f.vx+=Math.sin(t*1.3)*dt*1100;
    if(this.id==='royal'){
      this.bordo=Math.min(s.W*.46,Math.max(0,t-3)*14);
      for(const f of vivi) if(f.x<this.bordo||f.x>s.W-this.bordo) s.hurt(f,null,6,f.x<s.W/2?280:-280,-130,{unblockable:true});
    }
  }
  disegna(c,s) {
    c.save();
    if(this.id==='royal'){c.fillStyle='#ff342c55';for(const x of [0,s.W-this.bordo]) c.fillRect(x,0,this.bordo,s.H);}
    if(this.id==='bomba'&&this.bomba?.alive){
      const f=this.bomba; c.fillStyle='#bc1633';c.beginPath();c.arc(f.x,f.y-f.BH-85,24,0,Math.PI*2);c.fill();
      c.fillStyle='white';c.font='bold 28px sans-serif';c.textAlign='center';c.fillText(Math.ceil(this.scoppio-s.time),f.x,f.y-f.BH-75);
    }
    c.restore();
  }
}
