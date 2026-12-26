import test from 'node:test';
import assert from 'node:assert/strict';
import { leggiQR } from '../web/js/scansiona.js';

test('QR: si accettano solo le partite di questo sito o di un computer di casa', () => {
  const qui = 'https://matteo-canna.github.io/stecchiti/pad.html', q = (t) => leggiQR(t, qui);
  assert.deepEqual(q('https://matteo-canna.github.io/stecchiti/pad.html#BCDFG'), { code: 'BCDFG' }); assert.deepEqual(q('https://matteo-canna.github.io/stecchiti/guarda.html#bcdfg'), { code: 'BCDFG' }); assert.deepEqual(q(' bcdfg '), { code: 'BCDFG' });
  assert.deepEqual(q('http://192.168.1.20:3000/pad.html#BCDFG'), { url: 'http://192.168.1.20:3000/pad.html#BCDFG' }); assert.deepEqual(q('http://10.0.0.4:3000/guarda.html#BCDFG'), { url: 'http://10.0.0.4:3000/pad.html#BCDFG' });
  for (const t of [null, '', 'ciao a tutti', 'https://example.com/pad.html#BCDFG', 'http://192.168.1.20.example.com/pad.html#BCDFG', 'http://10.evil.com/pad.html#BCDFG', 'javascript:alert(1)//pad.html#BCDFG', 'https://matteo-canna.github.io/stecchiti/#arena=abcdef', 'https://matteo-canna.github.io/stecchiti/pad.html', 'WIFI:T:WPA;S:casa;P:segreta;;', 'http://192.168.1.20/altro.html#BCDFG']) assert.equal(q(t), null, String(t));
});
