// node --test strumenti/logica.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { oggiARoma, leggiGiorno, situazione, prossimiGiorni } from '../logica.js';

const radice = new URL('../', import.meta.url);
const leggi = nome => readFileSync(new URL(nome, radice), 'utf8');
const cal = JSON.parse(leggi('calendar.json'));

test('5/1/2027 -> UMIDO, ritiro il 6', () => {
  const s = situazione(cal, '2027-01-05');
  assert.equal(s.tipo, 'raccolta');
  assert.deepEqual(s.rifiuti, ['UMIDO']);
  assert.equal(s.ritiro, '2027-01-06');
});
test('7/1/2027 -> CARTA', () => {
  assert.deepEqual(situazione(cal, '2027-01-07').rifiuti, ['CARTA']);
});
test('1/1/2027 -> niente, prossimo UMIDO la sera del 5', () => {
  const s = situazione(cal, '2027-01-01');
  assert.equal(s.tipo, 'niente');
  assert.deepEqual(s.prossimo, { sera: '2027-01-05', ritiro: '2027-01-06', rifiuti: ['UMIDO'] });
});

test('stesso risultato per tutto il giorno, si cambia a mezzanotte di Roma', () => {
  const alle = istante => situazione(cal, oggiARoma(new Date(istante))).rifiuti;
  // 7 gennaio: 00:00, 05:00, 12:00, 23:59 (Roma = UTC+1)
  for (const t of ['2027-01-06T23:00:00Z', '2027-01-07T04:00:00Z', '2027-01-07T11:00:00Z', '2027-01-07T22:59:59Z']) {
    assert.deepEqual(alle(t), ['CARTA'], t);
  }
  assert.deepEqual(alle('2027-01-06T22:59:59Z'), ['INDIFFERENZIATO']);
  assert.deepEqual(alle('2027-01-07T23:00:00Z'), ['UMIDO']);
});
test('mezzanotte di Roma con l’ora legale', () => {
  assert.equal(oggiARoma(new Date('2027-07-06T21:59:59Z')), '2027-07-06');
  assert.equal(oggiARoma(new Date('2027-07-06T22:00:00Z')), '2027-07-07');
  assert.equal(oggiARoma(new Date('2027-03-28T21:59:59Z')), '2027-03-28');
  assert.equal(oggiARoma(new Date('2027-10-31T22:59:59Z')), '2027-10-31');
});

test('prima del 2027: si parte il 5 gennaio con UMIDO', () => {
  for (const g of ['2026-12-29', '2026-12-31']) {
    const s = situazione(cal, g);
    assert.equal(s.tipo, 'inizio');
    assert.equal(s.prossimo.sera, '2027-01-05');
    assert.deepEqual(s.prossimo.rifiuti, ['UMIDO']);
  }
});
test('fine del calendario: il 31/12/2027 non dice "niente"', () => {
  assert.deepEqual(situazione(cal, '2027-12-30').rifiuti, ['PLASTICA']);
  assert.equal(situazione(cal, '2027-12-31').tipo, 'fine');
});
test('più rifiuti la stessa sera restano tutti', () => {
  const s = situazione({ '2027-01-01': [], '2027-01-02': ['INDIFFERENZIATO', 'UMIDO'] }, '2027-01-01');
  assert.deepEqual(s.rifiuti, ['INDIFFERENZIATO', 'UMIDO']);
});

test('prossimi giorni: 7 sere, quelle vuote di fila diventano una sola voce', () => {
  assert.deepEqual(prossimiGiorni(cal, '2027-02-25', 7), [
    { dal: '2027-02-25', al: '2027-02-25', rifiuti: ['PLASTICA'] },
    { dal: '2027-02-26', al: '2027-02-26', rifiuti: ['UMIDO'] },
    { dal: '2027-02-27', al: '2027-03-01', rifiuti: [] },
    { dal: '2027-03-02', al: '2027-03-02', rifiuti: ['UMIDO'] },
    { dal: '2027-03-03', al: '2027-03-03', rifiuti: ['INDIFFERENZIATO'] },
  ]);
});
test('prossimi giorni: si ferma dove finiscono i dati', () => {
  assert.deepEqual(prossimiGiorni(cal, '2027-12-30', 7).map(g => g.al), ['2027-12-30']);
  assert.deepEqual(prossimiGiorni(cal, '2027-12-31', 7), []);
});
test('leggiGiorno rifiuta date non valide', () => {
  assert.equal(leggiGiorno('2027-01-05'), '2027-01-05');
  for (const t of [null, '', 'ciao', '2027-13-01', '2027-02-30', '2027-01-05T20:00']) assert.equal(leggiGiorno(t), null);
});

test('calendar.json: 365 giorni, solo rifiuti previsti', () => {
  assert.equal(Object.keys(cal).length, 365);
  const ok = new Set(['UMIDO', 'INDIFFERENZIATO', 'CARTA', 'PLASTICA', 'VERDE']);
  for (const v of Object.values(cal)) assert.ok(v.every(x => ok.has(x)));
});
test('nessun orario nei testi e nelle regole', () => {
  for (const f of ['index.html', 'app.js', 'logica.js', 'manifest.webmanifest']) {
    assert.doesNotMatch(leggi(f), /\b\d{1,2}:\d{2}\b|\bore \d/, f);
  }
});
test('offline: sw.js salva tutti i file dell’app', () => {
  const file = readdirSync(radice, { recursive: true, withFileTypes: true })
    .filter(d => d.isFile())
    .map(d => `${d.parentPath}/${d.name}`.replaceAll('//', '/').slice(radice.pathname.length))
    .filter(f => !/^(\.|strumenti\/|README|sw\.js|index\.html)|LICENZA/.test(f));
  const salvati = [...leggi('sw.js').match(/const FILE = \[([^\]]*)\]/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
  assert.deepEqual(salvati.filter(f => f !== './').sort(), file.sort());
});
