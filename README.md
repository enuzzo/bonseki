# Bonseki

[Esplora i diorami](https://enuzzo.github.io/bonseki/)

Sette paesaggi in miniatura generati nel browser. Inizia da Punta Corallo, entra in un vicolo di Tokyo o segui le rapide nella Forra. **Luoghi** cambia paesaggio. **Vedute** porta la camera vicino a un dettaglio. Il pulsante dell’altoparlante o il tasto **M** attiva i suoni ambientali.

Apri **Strumenti** per modificare una copia della scena. I progetti restano nel browser. Per portarli su un altro dispositivo, esporta un file `.isola.json` e aprilo dall’editor.

## Stato del progetto · 31 dicembre 2026

[Via Sakura](https://enuzzo.github.io/bonseki/?acqua&luogo=sakura) è un canale di Tokyo con i ciliegi in fiore, su una tavola di 56 × 128 metri. Le tavole ora vanno da un giardino di 10 × 10 metri a una via di 250, con palazzi fino a settanta piani. Ogni luogo ha la sua pellicola.

Nei [Vicoli al neon](https://enuzzo.github.io/bonseki/?acqua&luogo=neon) la bottega del fotografo si riconosce dalla macchina fotografica tridimensionale. A seconda dell’edificio, l’insegna si trova sul fianco o sopra la terrazza.

Il lavoro sui materiali è cominciato da massi e sassi di fiume. Seguono le foglie, i muri, l’acqua e la luce rimbalzata. Per i materiali sono in valutazione sia texture procedurali sia combinazioni con mappe già preparate. I criteri sono il realismo della miniatura e la fluidità durante l’esplorazione. I 60 fps continui in rotazione restano un obiettivo.

## Sviluppo

Servono Node.js 24 e un browser con WebGL 2.

```sh
npm ci
npm test
npm run build
npm run dev -- --host 127.0.0.1 --port 5186
```

- [Tokyo di notte](http://127.0.0.1:5186/?acqua&luogo=neon) apre i vicoli sotto la pioggia.
- [L’isola dei pirati](http://127.0.0.1:5186/?acqua&luogo=isola) apre la baia, la nave in secca e la tana.
- [Il laboratorio](http://127.0.0.1:5186/?acqua) apre il progetto locale.
- La radice del server di sviluppo mantiene accessibile l’editor originale.

I sorgenti stanno in `src/`, divisi per soggetto. `tests/unit/` prova i modelli senza browser, `tests/browser/` apre Chrome, `tools/` contiene la costruzione del sito e gli strumenti. Prima di modificare, leggi [AGENTS.md](AGENTS.md).

## Riprodurre la visita pubblica

```sh
npm run sito
npm run verifica
```

Per pubblicare, al posto del primo comando usa `npm run rilascio`: dà il numero successivo a quello in rete, scrive data e ora in `src/app/release.mjs` e poi ricrea `docs/`. Il numero si legge in basso a destra nel sito e nel tag `release` della pagina.

Il primo comando ricrea `docs/`. Il secondo confronta tutti i file con una nuova build e controlla i percorsi nell’indice Git. Per il collaudo nel browser, `npm run test:sito` usa una sessione isolata di Chrome su macOS con controllo della temperatura della GPU.

GitHub Pages serve **main /docs** su `/bonseki/`. Il sito si apre direttamente su Punta Corallo. I comandi locali non inviano modifiche a GitHub.

## Crediti del software

Le licenze dei componenti distribuiti si trovano in [licenze.txt](docs/licenze.txt), [Vita Ignota](public/Vita-Ignota-LICENSE.txt), [persone e abiti](public/people-LICENSES.txt) e [avvisi del motore](public/ultra/THIRD_PARTY_NOTICES.md).
