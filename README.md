# Raccolta differenziata San Cipriano Po, 2027

Cosa portare fuori stasera, dal telefono. Solo HTML, CSS e JavaScript: installabile sulla schermata Home e funzionante offline.

- `calendar.json`: data di ritiro -> rifiuti. Lista vuota = nessun ritiro.
- `strumenti/estrai.py IMMAGINE [--scrivi]`: confronta le due letture del calendario stampato e rigenera `calendar.json`.
- `node --test strumenti/logica.test.mjs`: test delle regole.
- Per provare un'ora qualsiasi: aggiungere `?ora=2027-01-05T20:00` all'indirizzo (ora di Roma).
- Se si aggiungono o rinominano file dell'app, aggiornare l'elenco `FILE` in `sw.js`.
