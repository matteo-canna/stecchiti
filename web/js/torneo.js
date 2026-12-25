// Classifica che resta tra una partita e l'altra, e tornei di più partite.
// Punti: uno per ogni avversario che ti finisce dietro, due in più a chi vince.
export const WIN_BONUS = 2;
const MAX_ROWS = 60;
const num = (v) => (Number.isFinite(v) && v > 0 ? Math.round(v) : 0);
const order = (a, b) => b.pts - a.pts || b.won - a.won || b.kos - a.kos || b.dmg - a.dmg;

/** players: [{id, name, ink, bot, team, champ, wins, kos, dmg}] -> stessi, con `gain` e `won`. */
export function score(players) {
  const s = [...players].sort((a, b) => b.champ - a.champ || b.wins - a.wins || b.kos - a.kos || b.dmg - a.dmg);
  return s.map((p, i) => {
    const beaten = p.team !== null && p.team !== undefined ? (p.champ ? s.filter((q) => q.team !== p.team).length : 0) : s.length - 1 - i;
    return { ...p, won: !!p.champ, gain: beaten + (p.champ ? WIN_BONUS : 0) };
  });
}

const cleanRow = (r) => ({ id: String(r?.id ?? '').slice(0, 60), name: String(r?.name ?? '').slice(0, 12), ink: num(r?.ink), pts: num(r?.pts), won: num(r?.won), kos: num(r?.kos), dmg: num(r?.dmg), games: num(r?.games) });
const cleanRows = (v) => (Array.isArray(v) ? v.slice(0, MAX_ROWS).map(cleanRow).filter((r) => r.id && r.name) : []);

export class Season {
  constructor(saved) {
    let s = null; try { s = JSON.parse(saved); } catch { /* si parte da zero */ }
    this.rows = cleanRows(s?.rows); this.since = num(s?.since) || null;
    this.tour = s?.tour && num(s.tour.total) ? { total: num(s.tour.total), n: Math.min(num(s.tour.n), num(s.tour.total)), rows: cleanRows(s.tour.rows) } : null;
  }
  toJSON() { return { rows: this.rows, since: this.since, tour: this.tour }; }
  get over() { return !!this.tour && this.tour.n >= this.tour.total; }

  /** Comincia una partita: se serve apre un torneo nuovo. */
  begin(total) { if (!total) this.tour = null; else if (!this.tour || this.over || this.tour.total !== total) this.tour = { total, n: 0, rows: [] }; }

  /** Partita finita. I bot giocano nei tornei, ma non entrano nella classifica generale. */
  close(players, now = Date.now()) {
    const res = score(players);
    if (this.tour && !this.over) { this.tour.n++; this.tour.rows = this.add(this.tour.rows, res); }
    const people = res.filter((r) => !r.bot);
    if (people.length) { this.since ||= now; this.rows = this.add(this.rows, people).slice(0, MAX_ROWS); }
    return new Map(res.map((r) => [r.id, r.gain]));
  }
  add(rows, res) {
    const m = new Map(rows.map((r) => [r.id, { ...r }]));
    for (const p of res) {
      const r = m.get(p.id) || { id: p.id, pts: 0, won: 0, kos: 0, dmg: 0, games: 0 };
      Object.assign(r, { name: p.name, ink: p.ink, pts: r.pts + p.gain, won: r.won + (p.won ? 1 : 0), kos: r.kos + p.kos, dmg: r.dmg + Math.round(p.dmg), games: r.games + 1 });
      m.set(p.id, r);
    }
    return [...m.values()].sort(order);
  }
  /** La classifica che conta adesso: quella del torneo se ce n'è uno. */
  get table() { return this.tour ? this.tour.rows : this.rows; }
  place(id) { const i = this.table.findIndex((r) => r.id === id); return i < 0 ? null : { pos: i + 1, pts: this.table[i].pts }; }
  clear() { this.rows = []; this.tour = null; this.since = null; }
}
