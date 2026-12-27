// Test isolato su Realtime Database Emulator. Non connettere mai a un database remoto.
import { readFile } from 'node:fs/promises';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { ref, get, set, remove, serverTimestamp } from 'firebase/database';
import assert from 'node:assert/strict';
import { giornoN } from '../web/js/mondiale.js';

const rules = await readFile(new URL('./regole.json', import.meta.url), 'utf8');
const env = await initializeTestEnvironment({
  projectId: 'demo-stecchiti',
  database: { host: '127.0.0.1', port: 19007, rules },
});
try {
  await env.clearDatabase();
  const id = 'a'.repeat(28), g = giornoN(), path = 'giorno/' + g + '/' + id;
  const self = env.authenticatedContext(id).database();
  const other = env.authenticatedContext('b'.repeat(28)).database();
  const guest = env.unauthenticatedContext().database();
  const voce = { g, p: 100, a: 1, b: 2, n: 3, t: serverTimestamp() };
  const write = (db, p, extra = {}) => set(ref(db, path), { ...voce, p, ...extra });
  await assertFails(write(guest, 99));
  await assertFails(write(other, 99));
  await assertSucceeds(write(self, 100));
  await assertFails(write(other, 200));
  await assertFails(write(self, 100));
  await assertFails(write(self, 50));
  await assertFails(write(self, 3201));
  await assertFails(write(self, 101, { n: 9 }));
  await assertFails(write(self, 101, { g: g - 5 }));
  await assertFails(write(self, 101, { testo: 'inatteso' }));
  await assertFails(write(self, 101, { t: 1 }));
  await assertFails(remove(ref(self, path)));
  await assertSucceeds(write(self, 120));
  assert.equal((await get(ref(guest, path))).val().p, 120);
  console.log('OK: 14 verifiche su proprietario, punteggi, campi, data e lettura pubblica');
} finally { await env.cleanup(); }
