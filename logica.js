// Regole del calendario. Le date sono testi "AAAA-MM-GG".
// Per tutto il giorno vale la sera di oggi, cioè il ritiro di domani. Si cambia a mezzanotte, ora di Roma.

const formatoRoma = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit',
});

export function oggiARoma(istante) {
  const p = Object.fromEntries(formatoRoma.formatToParts(istante).map(x => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
}

export function piuGiorni(data, n) {
  const d = new Date(`${data}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function leggiGiorno(testo) {
  if (!/^\d{4}-\d\d-\d\d$/.test(testo ?? '') || Number.isNaN(Date.parse(testo))) return null;
  return piuGiorni(testo, 0) === testo ? testo : null;
}

// tipo: 'raccolta' | 'niente' | 'inizio' (calendario non ancora partito) | 'fine' (dati esauriti)
export function situazione(calendario, sera) {
  const date = Object.keys(calendario).sort();
  const ritiro = piuGiorni(sera, 1);
  const rifiuti = calendario[ritiro] ?? [];
  const seguente = date.find(d => d > ritiro && calendario[d].length);
  return {
    tipo: rifiuti.length ? 'raccolta' : sera < date[0] ? 'inizio' : ritiro > date.at(-1) ? 'fine' : 'niente',
    sera, ritiro, rifiuti,
    prossimo: seguente
      ? { sera: piuGiorni(seguente, -1), ritiro: seguente, rifiuti: calendario[seguente] }
      : null,
  };
}

// Le sere senza raccolta, una di seguito all'altra, diventano una voce sola.
export function prossimiGiorni(calendario, dallaSera, quante) {
  const voci = [];
  for (let i = 0; i < quante; i++) {
    const sera = piuGiorni(dallaSera, i);
    const rifiuti = calendario[piuGiorni(sera, 1)];
    if (!rifiuti) break;
    const ultima = voci.at(-1);
    if (ultima && !rifiuti.length && !ultima.rifiuti.length) ultima.al = sera;
    else voci.push({ dal: sera, al: sera, rifiuti });
  }
  return voci;
}
