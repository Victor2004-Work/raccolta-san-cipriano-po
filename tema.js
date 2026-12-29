// Tema chiaro, scuro o automatico. Caricato prima dello stile, senza attendere il resto dell'app.
window.tema = (() => {
  const CHIAVE = 'raccolta-tema';
  const SFONDO = { chiaro: '#e8eef3', scuro: '#0e1822' };
  const telefonoScuro = matchMedia('(prefers-color-scheme: dark)');
  let scelta = 'automatico';
  try {
    const salvata = localStorage.getItem(CHIAVE);
    if (salvata === 'chiaro' || salvata === 'scuro') scelta = salvata;
  } catch { /* memoria bloccata: resta automatico */ }

  function applica() {
    const effettivo = scelta === 'automatico' ? (telefonoScuro.matches ? 'scuro' : 'chiaro') : scelta;
    document.documentElement.dataset.tema = effettivo;
    document.querySelector('meta[name="theme-color"]').content = SFONDO[effettivo];
  }
  telefonoScuro.addEventListener('change', applica);
  applica();

  return {
    get scelta() { return scelta; },
    imposta(nuova) {
      scelta = nuova;
      try { localStorage.setItem(CHIAVE, nuova); } catch { /* vale fino alla chiusura */ }
      applica();
    },
  };
})();
