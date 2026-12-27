// Diario tecnico delle partite, da copiare e mandare a chi regola il gioco. Niente nomi: solo numeri.
const MAX = 40;
const armaDi = (k) => (/^mia\d+$/.test(k) ? 'mia' : k);
const r1 = (v) => Math.round(v * 10) / 10;

export class Diario {
  constructor(saved, guai) { this.list = []; this.guai = []; try { const g = JSON.parse(guai); if (Array.isArray(g)) this.guai = g.filter((x) => x && typeof x.m === 'string').slice(-8); } catch { /* nessun guaio */ } try { const a = JSON.parse(saved); if (Array.isArray(a)) this.list = a.filter((m) => m && typeof m === 'object').slice(-MAX); } catch { /* vuoto */ } this.reset(); }
  reset() { this.round = []; this.armi = {}; this.ko = { colpo: 0, vuoto: 0, solo: 0 }; this.held = new Map(); this.arene = {};this.esiti=[]; }

  on(e, match) {
    if (match.phase !== 'fight') return;
    if (e.type === 'pickup') { const a = (this.armi[armaDi(e.weapon)] ||= [0, 0]); a[0]++; }
    if (e.type === 'shoot' || e.type === 'swing') this.held.set(e.slot, armaDi(e.weapon || 'mani'));
    if (e.type === 'hit' && e.by !== null && e.by !== e.slot) { const k = e.fury ? 'furia' : this.held.get(e.by) || 'altro'; (this.armi[k] ||= [0, 0])[1] += e.dealt; }
    if (e.type === 'ko') this.ko[e.cause === 'vuoto' ? (e.by === null ? 'solo' : 'vuoto') : 'colpo']++;
  }
  endRound(match) { this.round.push(r1(match.sim.time)); const n = match.sim.arena.name; this.arene[n] = r1(match.sim.time);
    if(typeof match.isWinner==='function'){
      const h=match.players.filter(p=>p.type!=='bot');
      if(h.length)this.esiti.push([n,h.filter(p=>match.isWinner(p.slot)).length,h.length]);
    } }

  /** net: [{ rtt medio, massimo }] dei telefoni; ms: millisecondi medi per fotogramma. */
  endMatch(match, net, ms, now = new Date()) {
    this.list.push({ q: now.toISOString().slice(0, 16), esiti:this.esiti,g: match.festa?.id||match.gioco, d: match.mode, p: match.players.filter((p) => p.type === 'phone').length, b: match.players.filter((p) => p.type === 'bot').length, r: this.round, a: this.arene, w: Object.fromEntries(Object.entries(this.armi).map(([k, [n, d]]) => [k, [n, Math.round(d)]])), k: this.ko, n: net.map((x) => [Math.round(x.avg), Math.round(x.max)]), ms: r1(ms), m: [...(match.sim.mut || [])], ...(match.coop && { v: match.bossWon ? 1 : 0, c: match.gioco === 'anno' ? match.mese + 1 : match.profKind }) });
    this.list = this.list.slice(-MAX); this.reset();
  }

  /** Un errore del programma: messaggio e punto del codice, una volta sola. Ritorna true se è nuovo. */
  guaio(e, dove, now = new Date()) {
    const riga = String(e?.stack || '').split('\n').find((r) => /\.m?js/.test(r)) || '', m = `${dove}: ${String(e?.message ?? e).slice(0, 140)} (${riga.replace(/^.*\/([\w.-]+\.m?js:\d+:\d+).*$/, '$1').trim().slice(0, 60)})`, old = this.guai.find((g) => g.m === m);
    if (old) { old.n++; return false; } this.guai.push({ q: now.toISOString().slice(0, 16), m, n: 1 }); this.guai = this.guai.slice(-8); return true;
  }

  text() {
    const guai = this.guai.length ? '\nErrori: ' + this.guai.map((g) => `${g.q} ${g.m} x${g.n}`).join('; ') : '';
    if (!this.list.length) return guai.trim();
    const avg = (a) => (a.length ? r1(a.reduce((x, y) => x + y, 0) / a.length) : 0), out = [`Stecchiti, riepilogo di ${this.list.length} ${this.list.length === 1 ? 'partita' : 'partite'} (${this.list[0].q.slice(0, 10)} / ${this.list.at(-1).q.slice(0, 10)})`];
    for (const m of this.list) out.push(`${m.q} ${m.g}${m.c ? ' ' + m.c : ''} ${m.d}, telefoni ${m.p}, bot ${m.b}, round ${m.r.length} da ${avg(m.r)} s${m.v !== undefined ? (m.v ? ', vinta' : ', persa') : ''}${m.m.length ? ', mutatori ' + m.m.join('+') : ''}, KO ${m.k.colpo} colpi ${m.k.vuoto} spinti ${m.k.solo} da soli, ritardo ${m.n.map(([a, b]) => `${a}/${b}`).join(' ') || '-'} ms, fotogramma ${m.ms} ms`);
    const w = {}; for (const m of this.list) for (const [k, [n, d]] of Object.entries(m.w)) { const a = (w[k] ||= [0, 0]); a[0] += n; a[1] += d; }
    out.push('Armi (raccolte, danno, danno a raccolta): ' + Object.entries(w).sort((a, b) => b[1][1] - a[1][1]).map(([k, [n, d]]) => `${k} ${n} ${d}${n ? ' ' + r1(d / n) : ''}`).join('; '));
    const a = {}; for (const m of this.list) for (const [k, s] of Object.entries(m.a)) (a[k] ||= []).push(s);
    out.push('Arene (secondi a round): ' + Object.entries(a).map(([k, v]) => `${k} ${avg(v)}`).join('; '));
    for(const campo of ['g','arena']){
      const tab=new Map();
      for(const m of this.list)for(const [arena,w,n] of Array.isArray(m.esiti)?m.esiti:[]){
        const nome=campo==='g'?m.g:arena, r=tab.get(nome)||[0,0];r[0]+=w;r[1]+=n;tab.set(nome,r);
      }
      if(tab.size)out.push('Vittorie umane per '+(campo==='g'?'gioco':'arena')+' · '+[...tab].map(([k,[w,n]])=>k+' '+Math.round(w/n*100)+'% ('+w+'/'+n+')').join(', '));
    }
    return out.join('\n') + guai;
  }
}
