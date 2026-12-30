# Bonseki

[Esplora i diorami](https://enuzzo.github.io/bonseki/)

Otto paesaggi in miniatura generati nel browser. Inizia da Punta Corallo, entra in un vicolo di Tokyo o segui le rapide nella Forra. **Luoghi** cambia paesaggio. **Vedute** porta la camera vicino a un dettaglio. Il pulsante dell’altoparlante o il tasto **M** attiva i suoni ambientali.

Apri **Strumenti** per modificare una copia della scena. I progetti restano nel browser. Per portarli su un altro dispositivo, esporta un file `.isola.json` e aprilo dall’editor.

## Sviluppo

Servono Node.js 24 e un browser con WebGL 2.

```sh
npm ci
npm test
npm run test:tratti
npm run build
npm run dev -- --host 127.0.0.1 --port 5186
```

- [Tokyo di notte](http://127.0.0.1:5186/?acqua&luogo=neon) apre i vicoli sotto la pioggia.
- [Punta Corallo](http://127.0.0.1:5186/?acqua&luogo=corallo) apre la costa.
- [Il laboratorio](http://127.0.0.1:5186/?acqua) apre il progetto locale.
- La radice del server di sviluppo mantiene accessibile l’editor originale.

## Riprodurre la visita pubblica

```sh
npm run sito
npm run verifica
```

Il primo comando ricrea `docs/`. Il secondo confronta tutti i file con una nuova build e controlla i percorsi nell’indice Git. Per il collaudo nel browser, `npm run test:sito` usa una sessione isolata di Chrome su macOS con controllo della temperatura della GPU.

GitHub Pages serve **main /docs** su `/bonseki/`. Il sito si apre direttamente su Punta Corallo. I comandi locali non inviano modifiche a GitHub.

## Crediti del software

Le licenze dei componenti distribuiti si trovano in [licenze.txt](docs/licenze.txt), [Vita Ignota](public/Vita-Ignota-LICENSE.txt) e [avvisi del motore](public/ultra/THIRD_PARTY_NOTICES.md).
