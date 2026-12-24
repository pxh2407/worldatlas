# World Atlas Explorer

Atlante interattivo del mondo (build **Vite/React**, router **wouter**), originariamente creato su Manus
(`https://worldatlas-dat5nx5u.manus.space/`) ed estratto come sito statico.

- **Online:** https://pxh2407.github.io/worldatlas/ (GitHub Pages, branch `main`)
- **Repo:** `pxh2407/worldatlas` · **Cartella locale:** `Desktop\CLAUDE\worldatlas`

## Struttura

```
index.html          pagina + tutte le personalizzazioni (script inline + <style>)
assets/index-*.js   bundle React compilato (con alcune patch, vedi sotto)
assets/index-*.css  CSS del bundle
data/               mappa.json (forme già calcolate) e paesi.json (dati dei Paesi)
strumenti/          prepara-dati.mjs (rigenera i due file di data/)
manus-storage/      4 immagini (hero, grid, detail, mark)
favicon.ico         icona della scheda (è un PNG: Windows non la mostra come icona di collegamento)
icona-desktop.ico   icona vera per Windows, usata dal collegamento `Desktop\World Atlas.url` (non spostarla)
```

## Dati (nel repo, cartella `data/`, dal 24/12/2026)

Prima l'app scaricava tutto a ogni avvio da dataset pubblici su GitHub; ora usa due copie locali alleggerite.
Se mancano, `localFirst()` in `index.html` ripiega da solo sugli indirizzi originali (più lento, ma funziona).

- **Confini/mappa:** `data/mappa.json`, da `datasets/geo-countries`
  (`https://raw.githubusercontent.com/datasets/geo-countries/master/data/countries.geojson`)
- **Dati Paesi:** `data/paesi.json`, da `mledoze/countries`
  (`https://raw.githubusercontent.com/mledoze/countries/master/countries.json`), solo i campi usati
- Le copie NON si aggiornano da sole. Per rigenerarle: scaricare i due file, `npm i d3-geo mapshaper`, poi
  `node strumenti/prepara-dati.mjs countries.geojson countries.json`.
- **Popolazione:** NON è nei dataset → è una tabella statica `POP` (codice ISO3 → abitanti,
  fonte World Bank 2024 + integrazioni) **incorporata in `index.html`**.

## Personalizzazioni applicate

Quasi tutto è fatto **senza toccare il bundle**, tramite lo script inline e il `<style>` in `index.html`.
Le poche patch al bundle sono elencate nella sezione seguente.

- **Percorsi relativi** (`./assets/`, `./manus-storage/`) per funzionare in sottocartella.
- **Interruttore lingua IT/EN** (pulsante in alto a destra, default italiano; preferenza in
  `localStorage.wa_lang`). In IT intercetta `window.fetch` e localizza i dati; in EN un traduttore
  DOM (`MutationObserver` + dizionario) traduce le scritte fisse dell'interfaccia.
- **Continenti** completi (mappa `window.__waCont`) → il filtro per continente funziona per tutti i Paesi.
- **Popolazione** mostrata nel dossier, formattata (es. "59 Mln", "1,4 Mld").
- **Due blocchi dati nel dossier** iniettati via `MutationObserver` (osserva `childList`+`characterData`, l'app
  aggiorna il testo in-place) leggendo il codice in `.dossier-code`. Funzionano in IT ed EN; saltano ciò che manca.
  - **DEMOGRAFIA** (blocco `.wa-demo`): densità (calcolata al volo da popolazione/superficie, `window.__waDens`),
    aspettativa di vita (Banca Mondiale), ISU con categoria (ONU) — tabella `DEMO` (ISO3 → `[vita anni, ISU 0-1]`).
    Didascalia "Fonti: Banca Mondiale, ONU".
  - **ECONOMIA** (blocco `.wa-econ`): PIL, PIL pro capite, crescita PIL, inflazione, debito pubblico (% PIL),
    debito totale (valore assoluto = PIL × debito%/100, in $), deficit/PIL —
    tabella `ECON` (ISO3 → `[PIL mld $, pro capite $, debito % PIL, saldo % PIL, crescita %, inflazione %]`, fonte
    **FMI/WEO** ~2025, 197 Paesi). Deficit con segno e parola ("−3,1% (deficit)", "+1,3% (avanzo)"); didascalia
    "Stime FMI · anno" (2025 salvo eccezioni in `YR`: Eritrea 2019, Siria 2010, Sri Lanka 2024, Palestina 2024).
  - I Paesi non coperti dal FMI (Cuba, Corea del Nord, micro-territori) mostrano solo il blocco demografico.
    Tutti i dati sono tabelle statiche incorporate in `index.html` (nessuna chiamata a internet in più).
- **Bandiere vere** (`.wa-flag`): immagine SVG sopra il nome del Paese, iniettata leggendo `window.__waFlag`
  (cca3 → cca2 minuscolo, costruita in `loadCountries`). File locali in `flags/<cca2>.svg` (249 bandiere da
  flagcdn, ~4 MB) **committati nel repo** e inclusi anche nella versione offline → funzionano senza internet.
  Scelta locale (non emoji) perché Windows non disegna le bandiere-emoji.
- **Pulsanti "Immagini" e "Descrizione"** (`.wa-azioni`, 24/12/2026): sotto nome e capitale, creati da `addAzioni()`;
  nomi da `window.__waNome` (cca3 → nome nella lingua scelta). L'app non carica nulla finché non si clicca.
  - **Immagini** (`.wa-foto`): nuova scheda di Google Immagini con "<Paese> luoghi famosi" ("<country> famous landmarks"
    in EN). I nomi ambigui (Georgia, Ciad, Jordan, Turkey, Congo) si correggono nella tabella `PRECISA`.
  - **Descrizione** (`.wa-descr`): `apriDescrizione()` apre una finestra con l'introduzione della voce di Wikipedia
    (API `action=query&prop=extracts`, licenza CC BY-SA indicata) e il link alla voce. I titoli diversi dal nome usato
    dall'app stanno in `VOCE_IT` / `VOCE_EN`, verificati con Wikidata; `null` = voce solo in inglese (3 territori).
    Se Wikipedia non risponde restano un avviso e il link. In cima alla finestra c'è il
    pulsante **"Confini"** (`.wa-desc-conf`), oppure "Nessun confine terrestre".
  - **Confini sulla mappa** (`mostraConfini(iso3)`): chiude la finestra, inquadra il Paese, colora i vicini in giallo
    (attributo `data-vicino`), scrive i nomi (`.wa-nomi`, posizioni da `puntiNome()`, mai sovrapposti) e apre in basso il
    riquadro `.wa-confini` con i nomi cliccabili (`selezionaPaese()`). Vicini da `window.__waConf` (campo `borders`).
    Si esce con ×, "Mondo intero" o scegliendo un altro Paese (`chiudiConfini()`).
- **Pulsante "Strade"** (`.wa-strade`, 24/12/2026) sotto la capitale: `addStrade()` apre Google Maps centrato sulla città
  (zoom 15). Coordinate nella tabella `COORD`, da Wikidata; chi non ha capitale non ha il pulsante.
- **Capitali, valute e lingue in italiano** (24/12/2026): tabelle `CAPITALI` (per ISO3, solo dove il nome cambia),
  `VALUTE` (per codice valuta) e `LANGN2`, applicate da `localize()` solo in IT. `VALUTA1` sceglie la valuta
  principale dove il dataset ne elenca molte in ordine alfabetico (Zimbabwe, Palestina).
- **Sfondo dossier bianco**: `aside.dossier { background:#fff }` e `aside.dossier::after { background-image:none }`
  (rimossa la texture della mappa color crema).
- **Confini della mappa = linea bianca sottile**: `.country-shape { stroke:#fff; stroke-width:0.75px;
  vector-effect:non-scaling-stroke }`. Il `non-scaling-stroke` è la chiave: prima il bordo era crema e lo
  spessore **cresceva con lo zoom** (a 150%+ le coste frastagliate diventavano una fascia bianca spessa, e nei
  Paesi piccoli il bordo copriva il colore lasciando solo un puntino). Ora è un'unica linea bianca uniforme a
  ogni ingrandimento, coste e confini interni compresi.
- **Nomi di oceani e mari** sulla mappa (`.wa-seas`): scritte SVG in blu-grigio corsivo (oceani font 11, mari 8)
  aggiunte da `addSeas()` nel gruppo SVG dei Paesi (seguono zoom/spostamenti, `pointer-events:none`). Posizioni
  calcolate con la proiezione Mercator del bundle: `x=1.445·lon+452.8`, `y=248−88.6·ln(tan(45+lat/2))` (calibrata
  sui centroidi dei Paesi). Testi IT/EN. 7 oceani (Pacifico ×2, Atlantico ×2, Indiano, Artico, Meridionale) + 5 mari.
- **Scroll alla mappa alla selezione**: quando cambi Paese, `scrollToMap()` (in `index.html`, chiamata da
  `inject()` al variare del codice, con `lastSel`) porta la `.map-frame` in vista con `scrollIntoView({block:"center"})`,
  così vedi tutta la mappa col Paese evidenziato. Sostituisce lo scroll fisso `top:260` del bundle (tolto, patch #11).
- **Freccia sul Paese selezionato** (`.wa-arrow`): quando selezioni un Paese, un piccolo triangolo stretto (tutto
  blu `#0b4fd6`, pieno, punta in giù) con la **punta sul bordo nord reale** del Paese vicino al centro
  orizzontale — dove la verticale per
  il centro della terra principale incontra il suo bordo superiore (`corpo().prima`; calcolo diretto sui vertici: il vecchio
  campionamento con `getPointAtLength` bloccava per 2 s sul Canada nei PC lenti). Lo
  indica sulla mappa — così anche i Paesi minuscoli (Kosovo, Vaticano, Singapore…), che come selezione sono solo
  un puntino, si trovano subito. Iniettata in `updateArrow()` (nello script di `index.html`): trova il path
  `.country-shape.is-selected`, ne prende la terra principale con `corpo()` e ci mette sopra la freccia, come figlia
  dello stesso gruppo SVG dei Paesi (segue zoom e trascinamenti). NON tocca il bundle.
- **La freccia blu allarga il Paese** (24/12/2026): `zoomPaese()` avvicina la mappa (animazione 700 ms, `vola()`) al riquadro
  calcolato da `corpo()` (terra principale + isole vicine; esclusi Guyana francese e simili); ogni altro clic allarga di 1,4
  volte, fino al 3000%. La sola scelta di un Paese NON ingrandisce (Filippo non vuole lo zoom automatico): `mostraScelta()`
  torna al mondo intero solo se il Paese scelto sarebbe fuori vista.
  L'animazione muove direttamente il gruppo SVG e solo alla fine allinea lo stato React con `window.__waVista` (patch 17).
  Il pulsante **"Mondo intero"** (`.wa-mondo`) compare solo da vicino.
  `adattaScala()` tiene costanti freccia e nomi dei mari oltre il 200% (variabile CSS `--k`) e toglie il planisfero
  decorativo di sfondo (classe `wa-vicino`).
- **Paesi piccoli più facili da cliccare** (24/12/2026): un clic sul mare entro 14 px da un Paese minuscolo lo seleziona
  (`piccoloVicino()`); se è già selezionato, vale come un clic sulla freccia.
- **Leggibilità dossier**: testi ingranditi (etichette, valori, nota) via CSS.
- **Mappa**: zoom iniziale 150%, vista che mostra tutto il nord tagliando solo il fondo dell'Antartide;
  la rotella scorre la pagina (zoom con i pulsanti +/−); manina del cursore più piccola;
  casella di ricerca nascosta.
- **Testi**: titolo "Esplora il mondo. / Scopri ogni Paese."; sopra l'elenco "Scegli un Paese dall'elenco.".
- **Frecce per spostare la mappa** (`.wa-pad`): `addPad()` aggiunge in basso a destra sulla mappa un tastierino
  ↑↓←→; ogni clic sposta la mappa di **50 px fissi** (a scatti, istantaneo), alternativa rapida al trascinamento (lento sui PC datati
  perché ridisegna 258 Paesi a ogni movimento). `panStep()` simula un piccolo trascinamento (eventi Pointer sul
  `.world-map`, con `setPointerCapture` neutralizzato) così lo stato pan dell'app resta sincronizzato. Modello
  "cannocchiale": la freccia mostra quella direzione (↑=nord…). NON tocca il bundle.
- **Pulsante "Come funziona"**: `addHelp()` aggiunge in basso a **sinistra** (per non coprire le frecce del `.wa-pad`
  a destra) un pulsante (`.wa-help-btn`) che apre una finestra (`.wa-help-overlay`/`.wa-help-card`) con le istruzioni
  in 6 punti (scelta Paese, come vedere la scheda scorrendo sotto la mappa, zoom, spostamento con le frecce, lingua,
  nomi mari), IT/EN. Chiusura con ×, "Ho capito" o clic fuori.
- **Credito autore**: `addCredit()` aggiunge nell'intestazione, sotto "World Atlas", la riga "A cura di Filippo
  Nuccio Russo" (`.wa-credit`, IBM Plex Mono 8px, letter-spacing 0/word-spacing -1px, blu-ardesia #4a5462; in EN
  "Curated by ..."). Rimossa la scritta decorativa "EXPLORER / 01" (`.brand-subtitle { display:none }`).
- **Decori rimossi** (su richiesta, `display:none`): `.intro-art` (foto della vecchia mappa "PLATE 01 / ORBIS
  TERRARUM" + coordinate, nella pagina iniziale); `.dossier-image` (riquadro "FIELD NOTE / ..." in fondo al dossier);
  `aside.dossier .dossier-top` ("DOSSIER SELEZIONATO" + codice ISO) e `.dossier-compass` ("NOTA APERTA" + bussola)
  in cima al dossier. NB: il codice ISO resta nel DOM (nascosto) perché lo script lo legge per capire il Paese.
- **Nota di ripiego nascosta**: i Paesi senza descrizione curata mostravano la nota "Seleziona un Paese sulla
  mappa…"; in `inject()` la `.dossier-note` viene nascosta se inizia con quel testo (le descrizioni vere di
  Italia/Giappone/ecc. restano). Il pannello è anche nascosto del tutto nello stato vuoto (code "—").

## Velocità (24/12/2026)

- **Forme precalcolate**: `mappa.json` contiene già il tracciato SVG (`d`) di ogni Paese, con la stessa proiezione
  di prima (fitSize 900×500 sul dataset completo: le posizioni dei mari restano valide). Confini semplificati di
  0,05 unità (≈1/4 di pixel a zoom 400%); Paesi piccoli al dettaglio originale; isolette tutte conservate.
- **Mappa ed elenco memorizzati** (patch 15): prima ogni passaggio del mouse, zoom o freccia riproiettava 14,6 MB.
- **Osservatore del dossier**: `inject()` gira al massimo una volta per fotogramma.
- **Immagini**: `atlas-mark` 666→12 KB, `atlas-grid` 552→91 KB (stessi nomi). Caratteri Google caricati da
  `index.html` senza bloccare la pagina (tolto l'`@import` dal CSS).
- **`?v=15`** (JS) e **`?v=14`** (CSS) in `index.html`: AUMENTARE il numero ogni volta che si modifica uno dei due file.
- Misure (Chrome con processore rallentato 4×): passaggio del mouse 3213→34 ms, freccia 2914→57 ms,
  zoom 2422→80 ms, scelta Paese 2945→113 ms. Verificati i 258 Paesi in IT ed EN: schede identiche.

## ⚠️ Patch al bundle da RIAPPLICARE se si riscarica il file da Manus

Se in futuro si sostituisce `assets/index-*.js` con una nuova build di Manus, riapplicare queste modifiche
(tutte le altre personalizzazioni sono in `index.html` e restano valide):

1. **Base del router:** `base:""` → `base:"/worldatlas"`
2. **Continenti:** `AE[l]||"Mondo"` → `AE[l]||(typeof window<"u"&&window.__waCont&&window.__waCont[l])||"Mondo"`
3. **Capitale (no ripiego a caso):** nella funzione `G`, `yt===wt||yt.includes(wt)||wt.includes(yt)` → `false`
4. **Rotella:** `onWheel:I=>{I.preventDefault(),` → `onWheel:I=>{if(!I.ctrlKey)return;I.preventDefault(),`
5. **Zoom default:** `[X,F]=_.useState(1)` → `[X,F]=_.useState(1.5)`
6. **Vista default:** `[P,Q]=_.useState({x:0,y:0})` → `[P,Q]=_.useState({x:-225,y:-80})`
7. **Reset vista:** `F(1),Q({x:0,y:0})` → `F(1.5),Q({x:-225,y:-80})`
8. **Didascalia zoom:** `ROTELLA PER ZOOM` → `PULSANTI + / - PER LO ZOOM`
9. **Testi:** "Traccia una rotta." → "Esplora il mondo."; "Apri un Paese." → "Scopri ogni Paese.";
   "Trova il tuo punto di partenza." → "Scegli un Paese dall'elenco."
10. **Elenco alfabetico:** nella `useMemo` della lista, dopo `...Vu(Rt)===u)})` e prima di `,[ct,c,u]`
    aggiungere `.sort((a,b)=>Pl(a).localeCompare(Pl(b)))` (ordina solo l'elenco `st`, non la mappa).
11. **Niente scroll al clic sulla lista:** nella `.country-row`, `onClick:()=>{w(I),window.scrollTo({top:260,behavior:"smooth"})}`
    → `onClick:()=>{w(I)}` (selezionare un Paese dall'elenco non fa più saltare la pagina).
12. **Passo dello zoom +/−:** i pulsanti erano `rt(X+.5)` / `rt(X-.5)` (±50% a clic) → `rt(X+.1)` / `rt(X-.1)`
    (±10% a clic, ingrandimento/riduzione più graduale).
13. **Elenco completo dei Paesi:** nella `.country-index`, `children:st.slice(0,80).map(` → `children:st.map(`
    (il bundle mostrava solo i primi 80 Paesi: in ordine alfabetico l'elenco si fermava prima della Francia).
14. **Forme precalcolate:** `d:nt(I)||""` → `d:I.d||nt(I)||""`.
15. **Mappa ed elenco memorizzati:** i due blocchi `ct.map(...)` (dentro `.country-layer`) e `st.map(...)` (dentro
    `.country-index`) spostati in `waMappa=_.useMemo(()=>…,[ct,st,v,h,D,E])` e `waElenco=_.useMemo(()=>…,[st,v,h])`,
    dichiarati subito prima di `return z.jsxs("main"`. Tolta la classe `is-hovered` (basta il `:hover` del CSS).
16. **Capitale mancante:** in `G`, eliminata la ricerca su tutti i nomi (dopo la patch 3 non trovava mai nulla).
17. **Vista comandabile dall'esterno:** prima di `waMappa=`, aggiungere `waVista=window.__waVista=(I,Rt)=>{F(I),Q(Rt)},`
18. **Zoom massimo:** in `pt`, `Math.min(4,` → `Math.min(30,`; passo dei pulsanti `X+.1` / `X-.1` →
    `X+(X>2?X*.1:.1)` / `X-(X>2?X*.1:.1)` (da vicino il 10% di quello attuale).
19. **Zoom verso il centro:** la funzione `rt` ora ingrandisce attorno al centro della mappa (o al puntatore) usando
    `getScreenCTM()`; prima i pulsanti +/− ingrandivano verso l'angolo in alto a sinistra.

## Aggiornare / pubblicare

Modificare i file in `Desktop\CLAUDE\worldatlas`, poi:

```bash
git add -A && git commit -m "..." && git push
```

In alternativa: doppio clic su `pubblica.bat` (fa lo stesso e prima si allinea con quanto pubblicato dal web).

Il push è già autenticato (Git Credential Manager con l'account `pxh2407`).
Dopo il push, GitHub Pages si aggiorna in ~1 minuto. Per vedere subito le modifiche nel browser:
**Ctrl + F5** (ricaricamento forzato).

**Da una conversazione cloud** (senza git sul PC): il push diretto è rifiutato; si carica con Chrome da
`github.com/pxh2407/worldatlas/upload/main/<cartella>`, una cartella per volta e `index.html` per ultimo.
La copia git sul PC resta indietro: la riallinea `pubblica.bat`.
