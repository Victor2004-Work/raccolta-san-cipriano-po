# Raccolta differenziata San Cipriano Po, 2027

Cosa portare fuori stasera, dal telefono. Solo HTML, CSS e JavaScript: installabile sulla schermata Home e funzionante offline.

- `calendar.json`: data di ritiro -> rifiuti. Lista vuota = nessun ritiro.
- `strumenti/estrai.py IMMAGINE [--scrivi]`: confronta le due letture del calendario stampato e rigenera `calendar.json`.
- `node --test strumenti/logica.test.mjs`: test delle regole.
- Per provare un giorno qualsiasi: aggiungere `?giorno=2027-01-05` all'indirizzo.
- Dopo ogni modifica all'app aumentare il numero di `CACHE` in `sw.js`: i telefoni si aggiornano da soli.
- Se si aggiungono o rinominano file dell'app, aggiornare l'elenco `FILE` in `sw.js`.
