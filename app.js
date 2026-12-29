import { oggiARoma, piuGiorni, leggiGiorno, situazione, prossimiGiorni } from './logica.js';

const $ = id => document.getElementById(id);
const parametroProva = new URLSearchParams(location.search).get('giorno');
const prova = leggiGiorno(parametroProva);

let calendario = null;
let seraScelta = null;
let ultimaVista = '';

function el(tag, attributi = {}, ...figli) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attributi)) e.setAttribute(k, v);
  e.append(...figli);
  return e;
}

function icona(nome) {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS(NS, 'use');
  use.setAttribute('href', `#i-${nome}`);
  svg.append(use);
  return svg;
}

const formato = opzioni => {
  const f = new Intl.DateTimeFormat('it-IT', { timeZone: 'UTC', ...opzioni });
  return data => f.format(new Date(`${data}T00:00:00Z`));
};
const giornoSettimana = formato({ weekday: 'long' });
const giornoEMese = formato({ day: 'numeric', month: 'long' });
const giornoMese = data => giornoEMese(data).replace(' ', '\u00a0');
const dataEstesa = data => `${giornoSettimana(data)} ${giornoMese(data)}`;
const maiuscola = t => t[0].toUpperCase() + t.slice(1);
const nomeRifiuto = r => maiuscola(r.toLowerCase());

const parola = testo => el('span', { class: 'nome', style: `--n:${testo.length}` }, testo);
const disegno = nome => el('div', { class: 'disegno' }, icona(nome));

function voce(r, quando, tag = 'div') {
  return el(tag, { class: 'voce', 'data-rifiuto': r },
    el('div', { class: 'mini' }, el('span', {}, icona(r))),
    el('div', {},
      el('span', { class: 'quando' }, quando), ' ',
      el('strong', { class: 'cosa' }, nomeRifiuto(r))));
}

function bidone(classe, rifiuto, ...corpo) {
  const b = el('div', { class: `bidone ${classe}` },
    el('div', { class: 'coperchio' }), el('div', { class: 'corpo' }, ...corpo));
  if (rifiuto) b.dataset.rifiuto = rifiuto;
  return b;
}

function cardRaccolta(azione, rifiuti, nota) {
  const titolo = el('span', { class: 'azione' }, azione);
  const testoNota = el('p', { class: 'nota' }, nota);
  if (rifiuti.length === 1) {
    const [r] = rifiuti;
    const h1 = el('h1', { 'aria-label': `${azione}: ${nomeRifiuto(r)}` }, titolo);
    return bidone('raccolta', r, el('div', { class: 'scomparto' }, h1, disegno(r), parola(nomeRifiuto(r)), testoNota));
  }
  const h1 = el('h1', { class: 'titolo-piu', 'aria-label': `${azione}: ${rifiuti.map(nomeRifiuto).join(' e ')}` }, titolo);
  return bidone('raccolta piu', rifiuti[0], h1,
    ...rifiuti.map(r => el('div', { class: 'scomparto', 'data-rifiuto': r }, disegno(r), parola(nomeRifiuto(r)))),
    testoNota);
}

function card(s) {
  const scelta = seraScelta !== null;
  if (s.tipo === 'raccolta') {
    return cardRaccolta(
      scelta ? `La sera di ${dataEstesa(s.sera)} porta fuori` : 'Stasera porta fuori',
      s.rifiuti,
      `Ritiro ${scelta ? '' : 'domani, '}${dataEstesa(s.ritiro)}`);
  }
  if (s.tipo === 'inizio' && !scelta) {
    return cardRaccolta(`Si parte ${dataEstesa(s.prossimo.sera)}`, s.prossimo.rifiuti,
      'Fino al 31 dicembre vale il calendario 2026');
  }
  const contenuto = el('div', { class: 'scomparto' }, disegno('niente'));
  if (s.tipo === 'fine') {
    contenuto.append(
      el('h1', { class: 'azione' }, 'Il calendario 2027 è finito'),
      el('p', { class: 'nota' }, 'Serve il calendario 2028 del Comune.'));
  } else if (scelta) {
    contenuto.append(el('h1', {}, el('span', { class: 'azione' }, `La sera di ${dataEstesa(s.sera)} `), parola('niente')));
  } else {
    contenuto.append(el('h1', {}, parola('Stasera niente')));
  }
  if (s.prossimo) {
    contenuto.append(el('div', { class: 'volta' },
      el('p', {}, scelta ? 'La volta dopo:' : 'La prossima volta:'),
      ...s.prossimo.rifiuti.map(r => voce(r, `${maiuscola(giornoSettimana(s.prossimo.sera))} sera, ${giornoMese(s.prossimo.sera)}`))));
  }
  return bidone('neutro', null, contenuto);
}

function disegnaProssimi(dallaSera, oggi) {
  const domani = piuGiorni(oggi, 1);
  const nome = g => (g === domani ? 'Domani' : g === oggi ? 'Stasera' : maiuscola(giornoSettimana(g)));
  const voci = prossimiGiorni(calendario, dallaSera, 7);
  $('prossimi').hidden = !voci.length;
  $('lista').replaceChildren(...voci.flatMap(({ dal, al, rifiuti }) => {
    if (rifiuti.length) {
      const sera = dal === oggi ? 'Stasera' : `${nome(dal)} sera, ${giornoMese(dal)}`;
      return rifiuti.map(r => voce(r, sera, 'li'));
    }
    const numero = g => Number(g.slice(8));
    const testo = dal === al ? `${nome(dal)} sera niente`
      : dal === domani ? `Da domani a ${giornoSettimana(al)} ${numero(al)} niente`
      : `Da ${giornoSettimana(dal)} ${numero(dal)} a ${giornoSettimana(al)} ${numero(al)} niente`;
    return [el('li', { class: 'vuota' }, testo)];
  }));
}

function aggiorna() {
  if (!calendario) return;
  const oggi = prova ?? oggiARoma(new Date());
  if (seraScelta === oggi) seraScelta = null;
  const s = situazione(calendario, seraScelta ?? oggi);
  // Ridisegna solo quando cambia il giorno o la scelta: niente animazioni o annunci ripetuti.
  const vista = `${oggi} ${seraScelta}`;
  if (vista === ultimaVista) return;
  ultimaVista = vista;

  $('oggi').replaceChildren(`Oggi è ${giornoSettimana(oggi)} `, el('b', {}, giornoMese(oggi)));
  $('principale').replaceChildren(card(s));
  const inizio = s.tipo === 'inizio' && !seraScelta;
  disegnaProssimi(piuGiorni(inizio ? s.prossimo.sera : s.sera, 1), oggi);

  $('torna').hidden = !seraScelta;
  const campo = $('data');
  campo.value = s.sera < campo.min ? campo.min : s.sera > campo.max ? campo.max : s.sera;
  $('fonte').hidden = $('comandi').hidden = false;
}

function scegli(sera) {
  seraScelta = sera || null;
  aggiorna();
  scrollTo(0, 0);
}

async function carica() {
  try {
    const risposta = await fetch('calendar.json');
    if (!risposta.ok) throw new Error(risposta.status);
    calendario = await risposta.json();
  } catch {
    const riprova = el('button', { type: 'button', style: 'margin-top:1.2rem;min-height:3.6rem' }, 'Riprova');
    riprova.addEventListener('click', carica);
    $('principale').replaceChildren(bidone('neutro', null, el('div', { class: 'scomparto' },
      el('h1', { class: 'azione' }, 'Il calendario non si è caricato'),
      el('p', { class: 'nota' }, 'Controlla la connessione a internet e riprova.'),
      riprova)));
    return;
  }
  const date = Object.keys(calendario).sort();
  $('data').min = piuGiorni(date[0], -1);
  $('data').max = piuGiorni(date.at(-1), -1);
  aggiorna();
}

if (parametroProva !== null) {
  $('prova').hidden = false;
  $('prova').textContent = prova ? `Prova: ${giornoMese(prova)} ${prova.slice(0, 4)}` : 'Prova: data non valida, vedi il giorno vero';
}

$('data').addEventListener('change', e => scegli(e.target.value));
$('data').addEventListener('click', e => {
  // Sui computer il calendario si apre solo dall'iconcina, che qui è invisibile.
  if (matchMedia('(pointer: fine)').matches) try { e.target.showPicker(); } catch { /* resta la tastiera */ }
});
$('torna').addEventListener('click', () => { scegli(null); $('data').focus({ preventScroll: true }); });

const finestraTema = $('scelta-tema');
function segnaTema() {
  for (const b of finestraTema.querySelectorAll('[data-scelta]')) {
    b.setAttribute('aria-pressed', b.dataset.scelta === window.tema.scelta);
  }
}
$('apri-tema').addEventListener('click', () => { segnaTema(); finestraTema.showModal(); });
finestraTema.addEventListener('click', e => {
  const b = e.target.closest('[data-scelta]');
  if (b) window.tema.imposta(b.dataset.scelta);
  if (b || e.target === finestraTema) finestraTema.close(); // anche toccando fuori
});

const registrazione = navigator.serviceWorker?.register('sw.js').catch(() => {});

// Chi riapre l'app deve vedere sempre stasera, non l'ultima data cercata.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  if (seraScelta) scegli(null); else aggiorna();
  registrazione?.then(r => r?.update()).catch(() => {});
});
setInterval(aggiorna, 15_000);

carica();
