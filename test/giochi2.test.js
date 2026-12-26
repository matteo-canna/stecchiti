import test from 'node:test';
import { giro } from './aiuti/giro.js';

test('ogni gioco e difficoltà arriva in fondo, da 2 a 8 giocatori (2 di 2)', () => giro(1));
