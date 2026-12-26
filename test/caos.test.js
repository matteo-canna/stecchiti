import test from 'node:test';
import { caos } from './caos.mjs';

test('caos: partite impazzite senza un errore', () => { for (let i = 1; i <= 70; i++) caos(i, 1800); });
