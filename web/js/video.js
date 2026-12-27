// Il KO più bello della partita diventa un video breve, da salvare o mandare nel gruppo.
import { Renderer } from './render.js';
import { Replay } from './replay.js';
import { DT } from './sim.js';
import { tr } from './lingua.js';

const TIPI = ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4;codecs=avc1.42E01F,opus', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
export const tipoVideo = () => (typeof MediaRecorder === 'undefined' || !HTMLCanvasElement.prototype.captureStream ? null : TIPI.find((t) => MediaRecorder.isTypeSupported(t)) || null);
export function didascalia(best) { const { a, b, rec } = best; return a ? tr(rec.ko.cause === 'presa' ? `${a} prende al volo ${b}` : `${a} stende ${b}`) : tr(`${b} fa tutto da sé`); }

/** Rigira il replay su un foglio a parte e lo registra: dura circa cinque secondi. Ritorna un Blob. */
export async function filmaKO(best, sfx = null, verticale = false, altri = []) {
  const mime = tipoVideo(); if (!mime) return null; await document.fonts?.ready;
  const cv = document.createElement('canvas'), r = new Renderer(cv);
  let replay = new Replay(best.rec);
  const coda=altri.slice(0,2);
  const get = (s) => best.people.get(s) ?? null;
  const match = { phase: 'replay', replay, view: replay.view, sim: best.rec.sim, players: [...best.people.values()].filter((p) => p.slot < 90), get, isWinner: () => false, coop: best.coop, gioco: 'botte', sfida: null, paused: null, ballot: null, wait: 0, umano: null, didascalia: didascalia(best) };
  r.resize(1280, 720, 1); r.setSim(best.rec.sim); r.calm = false;
  const out=verticale?document.createElement('canvas'):cv;
  if(verticale){out.width=720;out.height=1280;}
  function monta(){
    if(!verticale)return;
    const c=out.getContext('2d');
    c.fillStyle='#fffcf0';c.fillRect(0,0,720,1280);
    c.fillStyle='#c2daf0';for(let y=0;y<1280;y+=36)c.fillRect(0,y,720,2);
    c.textAlign='center';c.fillStyle='#2044ac';c.font='900 96px "Londrina Solid",sans-serif';
    c.fillText('Stecchiti!',360,195);
    c.fillStyle='#20253b';c.font='bold 34px sans-serif';c.fillText(didascalia(best),360,280,680);
    const x=Math.min(640,Math.max(0,((replay.view.fighters.find(f=>f.slot===best.rec.ko.slot)?.x??best.rec.ko.x)*1280/best.rec.sim.W-320)));
    c.drawImage(cv,x,0,640,720,0,324,720,810);
    c.fillText('matteo-canna.github.io/stecchiti',360,1210,680);
  }
  const stream = out.captureStream(30); let s = null;
  let rec, t, timeout;
  try {
    if (sfx?.ctx?.state === 'running') { const d = sfx.ctx.createMediaStreamDestination(); s = sfx.clip(d); for (const t of d.stream.getAudioTracks()) stream.addTrack(t); }
    const parts = [];
    rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 2.6e6 }); rec.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
    const end = new Promise((ok) => {
      rec.onstop = () => ok(parts.length > 0);
      rec.onerror = () => ok(false);
    });
    const card = (k) => { // cartellino finale
      const c = r.ctx, y = 720 - 150 * Math.min(1, k * 5); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#fbfdff'; c.fillRect(0, y, 1280, 160); c.fillStyle = '#222736'; c.fillRect(0, y - 5, 1280, 5);
      c.nomi = true; c.textAlign = 'left'; c.fillStyle = '#1d3fc4'; c.font = '900 96px "Londrina Solid", Impact, sans-serif'; c.fillText('Stecchiti!', 48, y + 108); c.textAlign = 'right'; c.fillStyle = '#222736'; c.font = '38px "Patrick Hand", cursive'; c.fillText('matteo-canna.github.io/stecchiti', 1232, y + 92); c.nomi = false; c.restore();
    };
    r.draw(match, 0, 0); monta(); rec.start(500);
    await new Promise((ok, no) => {
      let last = performance.now(), acc = 0, over = 0;
      const step = () => {
        const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now; acc += dt;
        while (acc >= DT) { acc -= DT; if (!over && !replay.step((e) => { r.onEvent(e, match); s?.play(e); })) over = 1e-6; }
        if(over>0.14&&coda.length){
          best=coda.shift();replay=new Replay(best.rec);
          Object.assign(match,{replay,sim:best.rec.sim,players:[...best.people.values()].filter(p=>p.slot<90),didascalia:didascalia(best)});
          r.clearFx();r.setSim(match.sim);over=0;
        }
        match.view = replay.view; if (over) { over += dt; replay.frac = 0; }
        r.draw(match, dt, over ? 1 : replay.frac); if (!verticale && over > 0.35) card(over - 0.35); monta();
        if (over > 1.9) { clearInterval(t); ok(); }
      };
      t = setInterval(() => {
        try { step(); } catch (e) { no(e); }
      }, 1000 / 30);
      timeout = setTimeout(() => no(new Error('video')), 18000 + altri.length*6000);
    });
    clearTimeout(timeout);
    if (rec.state !== 'inactive') rec.stop();
    if (!await Promise.race([end, new Promise((ok) => { timeout = setTimeout(() => ok(false), 3500); })])) return null;
    return new Blob(parts, { type: mime.split(';')[0] });
  } finally {
    clearInterval(t); clearTimeout(timeout);
    for (const track of stream.getTracks()) track.stop();
  }
}
