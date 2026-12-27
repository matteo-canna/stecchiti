// Effetti condivisi da Botte e Festa, una nuova istanza a ogni round.
export class Ambiente {
  constructor(id,rng){
    this.id=id;this.rng=rng;this.libri=[];this.pulse=0;this.moto=new Map();
  }
  step(s,dt){
    const t=s.time,vivi=s.alive();
    const tick=Math.floor(t/(this.id==='bus'?5:3)), scatta=tick!==this.pulse;this.pulse=tick;
    if(this.id==='mensa'&&scatta)s.pickups.push(s.pickup('merenda',1,s.W*this.rng(),-30));
    this.onda=(t%5)/5*s.W;
    this.limite=Math.min(s.W-100,t*27);
    this.zona=s.W*(0.2+0.3*(tick%3));
    for(const f of vivi){
      if(this.id==='bus'&&scatta)f.vx+=(tick%2?1:-1)*980;
      if(this.id==='palestra'&&f.onGround&&Math.abs(f.x-s.W/2)<185)f.vy=-1150;
      if(this.id==='mensa'&&f.onGround)f.vx=this.moto.has(f.slot)?this.moto.get(f.slot)*.90+f.vx*.12:f.vx;
      if(this.id==='mensa')this.moto.set(f.slot,Math.max(-600,Math.min(600,f.vx)));
      if(this.id==='laboratorio'&&scatta&&Math.abs(f.x-s.W*(.2+.3*((tick-1)%3)))<135)s.hurt(f,null,22,150,-780);
      if(this.id==='corridoio'&&Math.abs(f.x-this.onda)<42&&f.onGround&&f.stun<=0)s.hurt(f,null,12,550,-350);
      if(this.id==='quaderno'&&f.x<this.limite&&f.stun<=0)s.hurt(f,null,15,650,-260);
      if(this.id==='bagno'&&f.y>s.H-Math.min(s.H*.75,t*18))f.vy=Math.min(f.vy,-220);
      if(this.id==='biblioteca'&&scatta)this.libri.push({x:f.x,y:-30});
    }
    if(this.id==='biblioteca'){
      this.libri=this.libri.filter(b=>{
        b.y+=dt*490;
        const colpito=vivi.find(f=>Math.abs(f.x-b.x)<32&&b.y>f.y-f.BH&&b.y<f.y);
        if(colpito)s.hurt(colpito,null,10,70,-220);
        return !colpito&&b.y<s.H;
      });
    }
    if(this.id==='vento') for(const f of vivi) f.vx+=Math.sin(t*1.3)*dt*1100;

  }
  disegna(c,s){
    c.save();
    for(const b of this.libri){
      c.fillStyle='#a32835';c.fillRect(b.x-22,b.y,44,22);c.fillStyle='#fff9dc';c.fillRect(b.x-16,b.y+4,38,14);
    }
    c.fillStyle='#ff494436';
    if(this.id==='laboratorio')c.fillRect(this.zona-135,0,270,s.H);
    if(this.id==='quaderno')c.fillRect(0,0,this.limite,s.H);
    if(this.id==='corridoio')c.fillRect(this.onda-42,0,84,s.H);
    if(this.id==='bagno'){c.fillStyle='#248bed50';c.fillRect(0,s.H-Math.min(s.H*.75,s.time*18),s.W,s.H);}
    if(this.id==='palestra'){c.fillStyle='#14bd722b';c.fillRect(s.W/2-185,0,370,s.H);}

    const t=s.time;
    c.lineWidth=4;c.strokeStyle='#21334d';c.fillStyle='#ffce38';
    if(this.id==='bus'&&t%5>3.7){
      c.font='bold 54px sans-serif';c.textAlign='center';
      const msg=this.pulse%2?'→ → →':'← ← ←';c.strokeText(msg,s.W/2,232);c.fillText(msg,s.W/2,232);
    }
    if(this.id==='vento'){
      c.strokeStyle='#5e6da880';c.lineWidth=3;
      for(let i=0;i<16;i++){
        const x=((i*267+1100-480*Math.cos(t*1.3))%s.W),y=230+i*31;
        c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.sin(t*1.3)*100,y);c.stroke();
      }
    }
    if(this.id==='corridoio'){
      for(const q of [...s.plats,...s.arena.solids]){
        if(this.onda<q.x||this.onda>q.x+q.w||q.y<0)continue;
        c.save();c.translate(this.onda,q.y);c.strokeStyle='#8c2436';c.lineWidth=6;
        c.beginPath();c.arc(8,-79,14,0,Math.PI*2);c.moveTo(6,-64);c.lineTo(-5,-28);
        for(const k of [-1,1]){c.moveTo(-5,-28);c.lineTo(k*Math.cos(16*t)*27,0);c.moveTo(4,-55);c.lineTo(k*Math.sin(16*t)*28,-38);}
        c.stroke();c.restore();
      }
    }
    if(this.id==='quaderno'){
      c.fillStyle='#ef839b';c.fillRect(this.limite-46,105,46,s.H-105);c.strokeRect(this.limite-46,105,46,s.H-105);
      c.fillStyle='#fff9e2';c.fillRect(this.limite-46,265,46,200);
    }
    if(this.id==='laboratorio'){
      const x=this.zona;
      c.beginPath();c.moveTo(x,183);c.lineTo(x-39,250);c.lineTo(x+39,250);c.closePath();c.fill();c.stroke();
      c.fillStyle='#21334d';c.font='bold 36px sans-serif';c.textAlign='center';c.fillText(3-Math.floor(t%3),x,240);
    }
    if(this.id==='palestra'){
      const y=s.arena.solids[0].y;
      c.fillStyle='#54d8af';c.fillRect(s.W/2-185,y-12,370,19);c.strokeRect(s.W/2-185,y-12,370,19);
    }
    c.restore();
  }
}
