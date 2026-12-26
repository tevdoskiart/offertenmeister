# Offertenmeister – Entwickler-Dokumentation

Technische Referenz für https://offertenmeister.ch. Projektregeln (Preise, Design, Ablauf beim Ändern) stehen in `CLAUDE.md`; diese Datei beschreibt, **wie der Code zusammenhängt**. Beide Dateien werden per `_config.yml` nicht veröffentlicht.

> **Es gibt keine Server-API.** Die Website ist statisch (GitHub Pages), ohne Backend, Datenbank, Cookies oder Tracking. Die einzigen «Schnittstellen» sind:
> 1. HTML-Attribute, die `js/site.js` liest (Abschnitt 3),
> 2. der WhatsApp-Link `wa.me` für Anfragen (Abschnitt 4),
> 3. strukturierte Daten für Google (Abschnitt 6),
> 4. die Daten-Arrays in den Demos (Abschnitt 7) und die Test-Hilfen (Abschnitt 8).

---

> **Stand 17.12.2026:** nur noch ein Angebot (CHF 990). Preis-Schalter (`data-abo`/`data-kauf`), `data-plan`, `#paket`, Paket- und Social-Karten sind entfernt; Abschnitte dazu weiter unten gelten nur für Stände bis Commit 1a841c1.

## 1. Dateien

| Pfad | Inhalt |
| --- | --- |
| `index.html` | Startseite Deutsch (`lang="de-CH"`) |
| `en/index.html` | Startseite Englisch (`lang="en"`), gleicher Aufbau wie DE |
| `css/site.css` | Gemeinsames Design beider Startseiten |
| `js/site.js` | Gemeinsames Script beider Startseiten |
| `404.html` | Fehlerseite DE + EN, eigenes kleines CSS |
| `demo/basic/index.html` | Demo «Basic» (hell), CSS und JS in der Datei, DE/EN umschaltbar |
| `demo/premium/index.html` | Demo «Premium» (dunkel, 3D), CSS und JS in der Datei, nur DE |
| `img/` | Bilder (WebP), Teilen-Bilder `og-de-v4.jpg` / `og-en-v4.jpg` (1200×630) |
| `fonts/` | Archivo (Startseiten), Inter, Inter Tight, JetBrains Mono (Demos) |
| `ratgeber/`, `css/ratgeber.css` | Vier Ratgeber (nur DE) und Übersicht, ohne Script |
| `sitemap.xml`, `robots.txt`, `CNAME` | SEO und Domain |
| `llms.txt` | Kurzbeschreibung für KI-Dienste (Google wertet sie nicht) |
| `<32 Zeichen>.txt`, `tools/indexnow.js` | IndexNow: meldet die Adressen der Sitemap nach jeder Veröffentlichung an Bing und weitere |
| `_config.yml` | Jekyll: schliesst interne Dateien von der Website aus |
| `tests/`, `package.json` | Unit-Tests (nicht auf der Website) |
| `.github/workflows/pipeline.yml` | Pipeline: Tests → Website bauen → veröffentlichen (nur wenn alles grün ist) |

**Cache:** `css/site.css` und `js/site.js` werden mit `?v=<zahl>` eingebunden. Nach jeder Änderung die Zahl in **beiden** Startseiten erhöhen. Ersetzte Bilder bekommen einen neuen Dateinamen.

---

## 2. Aufbau der Startseite

Abschnitte in dieser Reihenfolge (IDs sind Sprungziele im Menü und in DE/EN identisch; ein Test prüft das):

| ID | Abschnitt |
| --- | --- |
| `#top` | `<main>`, Hero mit `.hero-bild` |
| `#leistungen` | Website, Google-Profil, WhatsApp, Online-Termin |
| `#wer` | Zitat «Ich bin selbst Maler» (Fassaden-Band) |
| `#vergleich` | «Offertenportal oder eigene Website?»: `.v-portal` (5 Minuspunkte) gegen `.v-eigen` (6 Pluspunkte, Knopf zu `#kontakt`). Keine Konkurrenz mit Namen nennen. |
| `#ablauf` | 4 Schritte |
| `#demos` | Links zu den Demos |
| `#pakete` | Das eine Angebot: Website CHF 990 (`#startangebot`) |
| `#faq` | Häufige Fragen (`<details>`) |
| `#kontakt` | Formular, das WhatsApp öffnet |
| `#impressum`, `#datenschutz` | im Footer |

---

## 3. HTML-Schnittstellen für `js/site.js`

`js/site.js` ist ein einzelner Block ohne globale Variablen. Er erwartet diese Elemente; fehlt eines, bricht das Script ab (die Tests merken es).

### 3.1 Sprache und Texte

```js
const EN = document.documentElement.lang.startsWith('en');
const TX = EN ? { … } : { … };
```

| Schlüssel | Typ | Zweck |
| --- | --- | --- |
| `TX.leer` | `string` | Fehlertext, wenn der Firmenname fehlt |
| `TX.betreff(firma)` | `(string) => string` | Betreff der E-Mail (Link `#mail`) |
| `TX.nachricht(firma, ort, web)` | `(string, string, string) => string` | Text der WhatsApp-Nachricht. Leeres `ort` → `-`, leeres `web` → `keine` / `none` |

Neue sprachabhängige Texte im Script immer in **beide** Zweige von `TX` schreiben.

### 3.2 Preis-Schalter (Monatlich / Einmalig)

```html
<div class="schalter" role="group">
  <button type="button" aria-pressed="true"  data-m="abo">Monatlich</button>
  <button type="button" aria-pressed="false" data-m="kauf">Einmalig</button>
</div>

<span data-abo="CHF 190" data-kauf="CHF 1'990">CHF 190</span>
```

| Attribut | Wo | Wirkung |
| --- | --- | --- |
| `data-m="abo"` / `data-m="kauf"` | Knöpfe in `.schalter` | Klick setzt `aria-pressed` und schreibt in **jedes** Element mit `data-abo` den Wert aus `data-<m>` |
| `data-abo`, `data-kauf` | beliebiges Element | Text für den jeweiligen Modus. Der Anfangstext im Element muss gleich `data-abo` sein |

Neue umschaltbare Texte: einfach `data-abo` und `data-kauf` setzen, kein JS nötig.

### 3.3 Paket-Knöpfe → Formular

```html
<a href="#kontakt" data-plan="Premium">Premium anfragen</a>
<select id="paket"><option>Weiss ich noch nicht</option><option>Basic</option><option>Premium</option><option>Social Media</option></select>
```

Klick auf ein Element mit `data-plan` setzt `#paket` auf diesen Wert. Der Wert muss genau einer `<option>` entsprechen (DE und EN verwenden dieselben Werte `Basic`, `Premium`, `Social Media`).

### 3.4 Kontaktformular

| Element | Pflicht | Verwendung |
| --- | --- | --- |
| `form#f` | ja | `submit` wird abgefangen, nichts wird gesendet oder gespeichert |
| `#firma` | ja | leer (nach `trim`) → `TX.leer` in `#hinweis`, Fokus zurück auf `#firma` |
| `#ort`, `#web` | nein | gehen in `TX.nachricht` |
| `#hinweis` | ja | `role="status"`, zeigt Fehler an |

### 3.5 Handy-Menü

```html
<header class="kopf">
  <nav class="menu">
    <div class="links" id="hauptmenu">…Links…<a class="sprache-m">English</a></div>
    <a class="sprache">EN</a>
    <a class="btn btn-rot" href="#kontakt">Gratis Entwurf</a>
    <button class="burger" aria-expanded="false" aria-controls="hauptmenu">…</button>
  </nav>
</header>
```

| Aktion | Ergebnis |
| --- | --- |
| Klick auf `.burger` | Klasse `offen` auf `.kopf` umschalten, `aria-expanded` setzen |
| Klick auf einen Link in `.links` | Menü schliessen |
| `Escape` im Kopf | Menü schliessen, Fokus auf `.burger` |

Sichtbarkeit regelt nur CSS: Burger ab `max-width:640px`, `.sprache` wandert unter `480px` als `.sprache-m` ins Menü.

### 3.6 Hero-Bewegung

`.hero-bild` bekommt nach dem Laden die Klasse `da` (startet die Wisch-Animation in CSS). Parallax per Maus und Scroll nur bei `min-width:901px`, feinem Zeiger und ohne `prefers-reduced-motion`. Gesteuert über die CSS-Variablen `--px` / `--py`.

---

## 4. WhatsApp-Anfrage

```
https://wa.me/38978338208?text=<encodeURIComponent(TX.nachricht(...))>
```

Geöffnet mit `window.open(url, '_blank', 'noopener')`. Beispiel (DE):

```
Grüezi Herr Tevdoski

Firma: Maler Muster AG
Ort: Uster ZH
Website: www.maler-muster.ch
Interesse: Premium

Bitte schicken Sie mir einen kostenlosen Website-Check.
```

Nummer ändern: in `js/site.js` (Link), im Kontakt-Text und Impressum beider Seiten und im JSON-LD (`telephone`).

---

## 5. CSS

**Farben** (`:root` in `css/site.css`): `--putz #F3ECE4`, `--rot #C8261B`, `--rot-dunkel #A31D14`, `--graphit #2B2723`, `--beton #CFC8BF`, `--weiss #FFFFFF`, `--text-2 #5A534C`.

**Bausteine:** `.wrap` (Breite 1240 px), `.teil` (Abschnitt mit Abstand), `.putz` / `.sozial` / `.kontakt` (Hintergründe), `.split` (+ `.umgekehrt`), `.btn` (+ `.btn-rot`, `.btn-weiss`), `.paket` (+ `.premium`), `.s-karten` (+ `li.top`), `.s-punkte`, `.bedingungen`.

**Breakpoints:**

| Breite | Änderung |
| --- | --- |
| ≤ 980 px | Spalten untereinander |
| ≤ 900 px | Hero-Bild über dem Text |
| ≤ 640 px | Burger-Menü, Logo 40 px, Social-Karten einspaltig |
| ≤ 480 px | Sprachwechsel im Menü statt in der Leiste |
| ≤ 420 px | kleinerer Knopf «Gratis Entwurf» |

Jede Animation hat einen `prefers-reduced-motion: reduce`-Fall.

---

### 5.1 Bilder und Ladezeit

Jedes Inhaltsbild ≥ 800 px Breite hat eine kleinere Version für Handys und wird so eingebunden:

```html
<img src="/img/fassade-schweiz-v3.webp"
     srcset="/img/fassade-schweiz-v3-720.webp 720w, /img/fassade-schweiz-v3.webp 1072w"
     sizes="(max-width: 1240px) calc(100vw - 36px), 1240px"
     width="1072" height="808" alt="…" loading="lazy">
```

| Bild | Kleine Version | `sizes` |
| --- | --- | --- |
| `hero-3d-maler-v3` | 800w | `100vw` (Preload mit `imagesrcset`, `fetchpriority="high"`, nicht lazy) |
| Split-Bilder (`anfrage-offerte-v3`, `sieben-stufen-v3`, `demo-geraete-v4`) | 720w | `(max-width: 980px) calc(100vw - 36px), 600px` |
| `vergleich-portal-website` (seit 27.11.2026, Bild über dem Vergleich Portal/eigene Website) | 720w | `(max-width: 1076px) calc(100vw - 36px), 1040px` |
| `fassade-schweiz-v3` | 720w | `(max-width: 1240px) calc(100vw - 36px), 1240px` |
| `paket-basic-v3`, `paket-premium-v3` | 720w | `(max-width: 980px) calc(100vw - 36px), 620px` |
| `faq-maler-v3` | 720w | `(max-width: 980px) calc(100vw - 36px), 480px` |
| `kontakt-whatsapp-v3` | 600w | `(max-width: 980px) 340px, 460px` |
| `social-maler-v2` | 600w | `(max-width: 980px) min(480px, calc(100vw - 36px)), 600px` |
| `demo-basic`, `demo-premium` | 640w | `(max-width: 980px) calc(100vw - 60px), 290px` |

720 px deckt Handys bis Pixeldichte 2 ab. Erstellen mit Pillow (`LANCZOS`, WebP Qualität 78).

Messung: `lighthouse` gegen eine lokale Kopie mit gzip (GitHub Pages komprimiert ebenfalls). Stand 24.11.2026, Handy: Performance 99, Barrierefreiheit 100, LCP ≈ 2.2 s, 255 KB.

## 6. SEO-Daten (für Google)

| Was | Wo | Regel |
| --- | --- | --- |
| `ProfessionalService` (JSON-LD) | `<head>` | Name, URL, Logo, Adresse wie im Impressum, `makesOffer` mit CHF 990, `telephone`, `email: info@offertenmeister.ch` |
| `WebSite` (JSON-LD) | `<head>` DE | Name der Website für Google |
| `Article` + `BreadcrumbList` | `/ratgeber/…` | `headline` = h1, `dateModified` = sichtbares Datum (Test) |
| `FAQPage` (JSON-LD) | `<head>` | **Gleiche Fragen und Antworten, gleiche Reihenfolge** wie die sichtbaren `<details>` in `#faq` (Test prüft das Wort für Wort) |
| `canonical` | `<head>` | DE `/`, EN `/en/` |
| `hreflang` | `<head>` | `de-CH` → `/`, `en` → `/en/`, `x-default` → `/` (auf beiden Seiten gleich) |
| Open Graph | `<head>` | `og:image` = `og-de-v4.jpg` / `og-en-v4.jpg`, `og:locale`, `twitter:card` |
| `sitemap.xml` | Root | beide Startseiten mit `xhtml:link`-Alternativen und alle Ratgeber; `lastmod` bei jeder inhaltlichen Änderung anpassen |
| Demos | `<meta name="robots" content="noindex">` | **nicht** in `robots.txt` sperren |

---

## 7. Daten in den Demos

Die Demos sind auch Vorlagen für Kunden-Websites. Inhalte stehen in Arrays am Anfang des Scripts; das HTML wird daraus erzeugt.

### 7.1 Preisrechner (beide Demos)

```js
// [kategorie, CHF min, CHF max, einheit]
// kategorie: 0 = Innen, 1 = Fassade, 2 = Fugenlos
// einheit:   0 = m² (im Rechner), 1 = Stk. (nur in der Preistabelle)
const P = [[0, 24, 34, 0], [0, 32, 45, 0], …];
```

- Rechner: `#seg` (Kategorie-Knöpfe `data-c`), `#cwork` (Arbeit), `#carea` (Fläche, Schieber 5–400 m²).
- Ergebnis in `#cres`: `CHF <min × m²>–<max × m²>`, Zahlen mit `toLocaleString('de-CH')`.
- `#ptab`: Preistabelle aus allen Einträgen von `P`.
- Positionsnamen: Basic in `T.de.prices` / `T.en.prices`, Premium in `PR` (gleiche Reihenfolge wie `P`).

### 7.2 Demo Basic: Texte `T`

```js
const T = { de: { h1: '…', prices: [...], wo: [...], steps: [...], tiles: [...], revs: [...], faq: [...], … },
            en: { …gleiche Schlüssel… } };
```

- Elemente mit `data-t="<schlüssel>"` bekommen den Text `T[L][schlüssel]` (51 Stellen).
- Listen: `prices` (Rechner/Tabelle), `wo` (Formular Schritt 1), `steps` `[titel, text]`, `tiles` `[titel, text]`, `revs` `[name, wann, text]`, `faq` `[frage, antwort]`.
- `thx(name, arbeit)` = Dankestext (Name wird vorher von `<>&"` befreit).
- Sprache wechseln: `.lang button[data-l="de|en"]`, setzt auch `<html lang>`.
- Weitere Daten: `PJ` (Vorher/Nachher-Bilder), Einsatzgebiet direkt in `$('areas')`.

### 7.3 Demo Premium

| Array | Format | Wofür |
| --- | --- | --- |
| `TW` | `[ort, x, y, farbe, 'start'|'end']` | Radar-Karte und Einsatzgebiet (erster Eintrag = Firmensitz) |
| `PR`, `P`, `U` | wie 7.1 | Rechner und Preistabelle |
| `BA` | `[vorher.webp, nachher.webp]` | Vorher/Nachher-Galerie |
| `MO` | `[svg-pfad, titel, text]` | Leistungs-Module |
| `ST` | `[titel, text]` | Ablauf |
| `RE` | `[name, wann, text]` | Bewertungen |
| `SS` | `{schlüssel: [label, farbe]}` | Status in der Anfragen-Übersicht (`neu`, `bes`, `off`, `auf`) |
| `D` | `[zeit, name, arbeit, ort, m², status]` | Beispiel-Anfragen im Dashboard |
| `FQ` | `[frage, antwort]` | FAQ |
| `WO` | `string[]` | Arbeiten im Formular, Schritt 1 |
| `BL` | `string[]` | Text der Start-Animation |

**3D-Icons der Leistungs-Module** (`#mods`, nur Demo): echte 3D-Renderings aus Higgsfield (`gpt_image_2_6`, ein 3×2-Raster), freigestellt (dunkler Hintergrund → Alpha) und als `demo/premium/img/modul-<name>.webp` (192×192, je 6–10 KB) gespeichert: farbroller, haus, spachtel, badewanne, tapete, wohnblock. `MO[i][0]` = Name, `ico3d(name)` setzt das `<img>` (dekorativ, `alt=""`, `aria-hidden` am Wrapper). Bewegung nur CSS: beim Einblenden (`.mod.in`, gestaffelt über `--n`) drehen sie sich aus `rotateY(-38deg)` und landen; bei Hover heben und drehen sie sich mit Cyan-Schimmer. Bei `prefers-reduced-motion` statisch. Neues Icon = neuer Dateiname.

**Rechner-Bild** (`#rk` oben im `#calc`, nur Demo): echte Fotos (Higgsfield) Vorher/Nachher je Kategorie: `img/rk-innen|fassade|fugenlos-v|n.webp` (1200×546, dazu `-720`). `.rk-n` (Nachher) wischt per `clip-path` über das Vorher-Bild, mit Cyan-Linie (`@keyframes rkWisch`/`rkLinie`, 7 s). `raum(a)` setzt `--z` auf `#rkFoto` (Zoom 1–1.14: kleine Fläche = näher), tauscht bei Kategorie-Wechsel die Bilder (`RKI`) und schreibt `rkM2`, `rkDim`, `rkArt`. Bei `prefers-reduced-motion` nur das Nachher-Bild. `aria-hidden`, weil alle Werte im Rechner selbst stehen.

**3D-Explosionsansicht** (`#schichten`, nur Demo): Higgsfield-Bild `demo/premium/img/haus-schichten.webp` (+ `-720`) eines Hauses in Schichten. Bei Hover (nur `hover:hover`) oder Klick/Tippen (`#xp`, `aria-pressed`) zoomt das Bild leicht, leuchtet, und die Beschriftungen `.xp-tag.t1`–`.t4` (Boden, Wände, Decke, Dach) fahren ein; Position per `top:%`. Ohne Bibliothek, bei `prefers-reduced-motion` ohne Übergang. Für einen echten Kunden später ausbauen (z. B. Video geschlossen → offen oder Three.js mit Farbwahl).

**Online-Termin** (`#termin`, beide Demos): nächste 10 Arbeitstage (`TAGE`, Mo–Fr ab morgen) und Zeiten `ZT` (07:30–16:30). Belegte Zeiten sind fest berechnet (`(tag*7+zeit*3)%5===0`), damit die Demo voll wirkt. Ohne Zeit oder ohne Name/Telefon erscheint ein Hinweis in `#tok`. Eine Buchung belegt die Zeit; in Premium landet sie zusätzlich als `Besichtigung` mit Status `bes` vorne in `D`, danach `renderD()` und `hdr()` (KPI + Filter). In Basic stehen die Texte in `T.de/T.en` (`tb…`), `tbRender()` läuft bei jedem Sprachwechsel. Beim echten Kunden: Termin per WhatsApp-Link an den Betrieb (wie Anfrage-Formular).

Eine abgeschickte Demo-Anfrage wird vorne in `D` eingefügt und erscheint im Dashboard (Eingaben werden von `<>&"` befreit).

### 7.4 Demo → Kunden-Website (Kurzanleitung)

1. Demo-Ordner kopieren, `noindex` und den Demo-Hinweis entfernen.
2. Firmenname, Telefon, Adresse, Zeiten im HTML ersetzen.
3. `P` mit den Preisen des Kunden füllen, Namen in `prices` / `PR`.
4. Einsatzgebiet (`areas` / `TW`), Bewertungen (`revs` / `RE`), Fotos (`PJ` / `BA`) ersetzen.
5. WhatsApp-Knöpfe (`.walink`) und Formular auf die Nummer des Kunden umstellen, statt der Demo-Meldung.
6. Daten für Google: JSON-LD `HousePainter` in den `<head>` (Name, Telefon, Adresse, `areaServed`, Leistungen; Muster: Funktion `schema()` in `tools/entwurf-bauen.js`). `url` und `@id` auf die Domain des Kunden. Keine Bewertungen, Öffnungszeiten oder Preise eintragen, die nicht stimmen.
7. Ortsseiten: je Ort eine Seite `/maler-<ort>/` nach `tools/ort-vorlage.html`, mit eigenem Inhalt (Projektfoto, Bewertung, Anfahrt aus dem Ort), in `sitemap.xml` eintragen. Ohne eigenen Inhalt keine Ortsseite (Google wertet kopierte Seiten mit ausgetauschtem Ortsnamen als Spam).

---

## 8. Tests

```bash
npm install   # einmal (installiert jsdom)
npm test      # node --test tests/*.test.js
```

| Datei | Prüft |
| --- | --- |
| `tests/site.test.js` | `js/site.js` auf DE und EN: Schalter, Paket-Knöpfe, Formular, WhatsApp-Text, Menü |
| `tests/ratgeber.test.js` | Ratgeber: Titel, Schema, Quellen, Links, Sitemap, llms.txt, IndexNow |
| `tests/content.test.js` | Preise (`PRICES`), Rabatt, keine alten Angebote, FAQ = JSON-LD, Bilder, Links, hreflang, sitemap/robots/_config |
| `tests/entwurf.test.js` | Entwurf-Seiten `/e/<kürzel>/`: aktuell, persönlich, noindex, Rechner, Eingaben entschärft |
| `tests/demo.test.js` | Rechner, Kategorien, Preistabelle, Formular-Schritte, HTML-Schutz, Sprachwechsel, Dashboard |

### Hilfen in `tests/helpers.js`

| Funktion | Rückgabe | Zweck |
| --- | --- | --- |
| `loadSite(rel)` | `window` | Startseite laden und `js/site.js` ausführen. `window.open` ist ersetzt: geöffnete URLs stehen in `window.__opened` |
| `loadDemo(rel)` | `window` | Demo mit ihrem eigenen Script laden (`prefers-reduced-motion` aktiv, keine Animationen) |
| `parse(rel)` | `document` | HTML ohne Script, für Inhalts-Prüfungen |
| `read(rel)` / `exists(rel)` | `string` / `boolean` | Datei lesen / prüfen |
| `chf(n)` | `string` | `'CHF ' + n` im Schweizer Zahlenformat, wie auf der Website |

Neuer Test, Beispiel:

```js
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadSite } = require('./helpers');

test('Social-Media-Knopf füllt das Formular', (t) => {
  const w = loadSite('index.html'); t.after(() => w.close());
  w.document.querySelector('[data-plan="Social Media"]').click();
  assert.equal(w.document.getElementById('paket').value, 'Social Media');
});
```

Die Pipeline (`.github/workflows/pipeline.yml`) läuft bei jedem Push auf `main`:

1. **Tests** – `npm test` und `node --check js/site.js`
2. **Website bauen** – Jekyll mit `_config.yml`, danach Prüfung, dass `CLAUDE.md`, `README.md`, `tests/` usw. nicht im Ergebnis sind
3. **Veröffentlichen** – nur wenn 1 und 2 grün sind

Pages-Quelle seit 24.11.2026 auf «GitHub Actions» (der alte Ablauf «pages build and deployment» läuft nicht mehr). Bei Pull Requests laufen nur die Tests. Manuell starten: Actions → Pipeline → «Run workflow». Ist ein Schritt rot, bleibt die letzte gute Version online.

---

## 8a. Sicherheit

| Schutz | Wo | Regel |
| --- | --- | --- |
| Content-Security-Policy | `<meta http-equiv>` direkt nach `charset` in jeder Seite | Startseiten: `script-src 'self'; style-src 'self'` → **kein** `<style>`, `style="…"`, Inline-Script oder `onclick` im HTML. Design gehört in `css/site.css` |
| CSP-Hash 404 | `404.html` | `style-src 'sha256-…'` für das eingebettete `<style>` |
| CSP-Hash Demos | `demo/*/index.html` | `script-src 'sha256-…'` für das eingebettete `<script>`. **Nach jeder Änderung am Demo-Script neu berechnen**, sonst läuft das Script nicht mehr (Test meldet es) |
| Referrer | `<meta name="referrer" content="strict-origin-when-cross-origin">` | jede Seite |
| Eingaben | `js/site.js` nur `textContent` und `encodeURIComponent`; Demos entfernen `<>&"` vor `innerHTML` | kein `innerHTML` mit Eingaben ohne Escaping |
| Fremde Ressourcen | keine (Schriften, Bilder, Script alles lokal) | Test prüft das |
| GitHub Actions | `permissions: contents: read`, nur der Deploy-Job hat `pages: write` | geringste Rechte pro Schritt |

Hash neu berechnen (Demo-Script oder 404-Style):

```bash
python3 -c "import re,hashlib,base64,sys;s=open(sys.argv[1]).read();print([\"'sha256-\"+base64.b64encode(hashlib.sha256(x.encode()).digest()).decode()+\"'\" for x in re.findall(r'<script>(.*?)</script>',s,re.S)])" demo/basic/index.html
```

Den Wert in der CSP derselben Datei bei `script-src` ersetzen.

Nicht im Code lösbar (Konto-Einstellungen beim Inhaber): «Enforce HTTPS» in GitHub Pages, 2-Faktor-Login bei GitHub und Infomaniak, Branch-Schutz für `main`, CAA-Eintrag im DNS. GitHub Pages erlaubt keine eigenen HTTP-Header; `frame-ancestors` und HSTS-Einstellungen sind deshalb nicht möglich.

## 9. Häufige Änderungen

| Aufgabe | Wo ändern |
| --- | --- |
| **Preis ändern** | Preiskarten (`data-abo` / `data-kauf` und Anfangstext), FAQ-Antwort und `FAQPage`-JSON-LD, Social-Karten – in `index.html` **und** `en/index.html`; dazu `CLAUDE.md` und `PRICES` in `tests/content.test.js` |
| **Neue FAQ-Frage** | `<details>` in `#faq` und gleicher Eintrag im `FAQPage`-JSON-LD, beide Sprachen |
| **Text im Formular-Script** | `TX` in `js/site.js` (beide Sprachen), Version `?v=` erhöhen |
| **Design** | `css/site.css`, Version `?v=` in beiden Seiten erhöhen |
| **Neuer Menüpunkt** | Link in `.links` beider Seiten, Ziel-ID muss existieren |
| **Bild ersetzen** | neue Datei mit neuem Namen in `img/`, alte mit `git rm` löschen, `width`/`height`/`alt` setzen |
| **Neue Option «Interesse»** | `<option>` in `#paket` (beide Sprachen, gleicher Wert) und ggf. `data-plan` |

Vor jedem Push: `npm test` grün, Desktop 1366 px und Handy 390 px ansehen, kein horizontales Scrollen.


## Intro-Banner (Startseite DE + EN)
`<dialog id="intro">` vor dem Script, Bild `img/intro-banner-start990.webp` (+ `-600`). `js/site.js` öffnet ihn 0,7 s nach `load`, nur einmal pro Besucher (`localStorage` Schlüssel `om-intro-start990`), nicht wenn die URL einen `#anker` hat. Schliessen: ×, Esc, Klick daneben oder Klick auf Bild/Knopf (springt zu `#kontakt`). Neuer Banner = neuer Dateiname UND neuer Schlüssel, damit ihn alle wieder sehen. Entfernen: beide `<dialog>` löschen, Script bleibt harmlos.


**3D-Karte unter dem Radar** (`#scope`, nur Premium-Demo): `img/karte-zuerich-3d.webp` (Higgsfield, 720 px, rund zugeschnitten mit `clip-path`) liegt in `.scope-3d` unter dem SVG. Kippt beim Einblenden (`.scope.on`, IntersectionObserver) und stärker bei Hover, langsamer Zoom `@keyframes karte`. Bei `prefers-reduced-motion` flach und ohne Animation. Orte in `TW` passen zur Karte (Uster, Thalwil, Horgen verschoben). Script geändert → CSP-Hash neu (README 8a).

**3D-Objekte im Formular** (`#wopts`, nur Premium-Demo): `img/form-<name>.webp` (160 px, transparent, aus einem Higgsfield-Bogen mit 6 Objekten geschnitten). Reihenfolge in `WI` = `WO` (streichen, fassade, spachteln, bad, tapezieren, anderes). Leicht gedreht; bei Hover drehen und heben sie sich mit Cyan-Schein, gewählt = grüner Schein. Bei `prefers-reduced-motion` statisch.

## Angebotsseiten (für E-Mail und WhatsApp)

`angebot/website/` und `angebot/social/`: kurze Seiten (noindex) mit dem Angebotsbild als `og:image` (`angebot/angebot-website-v1.jpg`, `angebot-social-v1.jpg`, 1080×1350). Wer den Link in WhatsApp oder in eine E-Mail setzt, bekommt das Paketbild als Vorschau. Eigene CSS `css/angebot.css`, CSP ohne Script. Preise ändern = Bild neu erstellen (neuer Dateiname `-v2`), Text der Seite und Test «Angebotsseiten» in `tests/content.test.js` anpassen.
Treppen-Video (seit 27.11.2026): im Abschnitt «In 7 Tagen online» liegt über dem Standbild `img/sieben-stufen-v3.webp` (= letztes Videobild) das Video `img/sieben-stufen-v1.mp4` (800×600, ohne Ton, ca. 6 s, Higgsfield Seedance 2.0 mit Start- und Endbild). `js/site.js` startet es per IntersectionObserver, nur ohne `prefers-reduced-motion`; sonst bleibt das Bild. Gleiche Bauart für die Demo-Geräte: `img/demo-geraete-v4.webp` (= erstes Videobild) + `img/demo-geraete-v1.mp4` (960×720, Schleife). Blockiert das Handy den Autostart (iPhone im Stromsparmodus), startet das Video beim ersten Tippen.
Ebenso die Paketbilder: `img/paket-basic-v3.webp` + `paket-basic-v1.mp4`, `img/paket-premium-v3.webp` + `paket-premium-v1.mp4` (960×540, Schleife, Standbild = erstes Videobild).
`beispiel/<betrieb>/` (seit 27.11.2026): Seite mit 3 Beispiel-Beiträgen für einen Interessenten am Social-Media-Paket (noindex, eigenes `beispiel/beispiel.css`). Erste: `beispiel/abegg/` für Abeggmalerei AG, Flawil. Bilder 1080×1350 mit PIL gesetzt (Farben und Leitsatz des Betriebs, Fotos aus `demo/basic/img`, als «Beispielbild» markiert).
`angebot/jetzt/` (seit 27.11.2026): gleiche Bauart, Aktion «Jetzt ist Zeit für Ihr Webdesign», Bild `angebot/angebot-jetzt-v1.jpg` (mit PIL aus dem früheren Hero `hero-3d-maler-v2.webp`, Logo und Archivo gesetzt). Für WhatsApp-Akquise.
`entwurf.html` + `entwurf.css` + `entwurf.js` im Hauptordner (seit 27.11.2026): persönliche Entwurf-Seite für Betriebe ohne Website, Aufruf `/entwurf.html?f=<kürzel>`, Betriebsdaten im Objekt `F` in `entwurf.js` (Firma, Ort, Ansprache, Mobile). noindex. Diese alte Form bleibt nur bestehen, weil die Links am 27.11.2026 verschickt wurden; neue Betriebe NICHT mehr dort eintragen.

## Persönliche Entwurf-Seiten `/e/<kürzel>/` (seit 28.11.2026)

Für die Akquise: jeder Betrieb bekommt einen eigenen Link, z. B. `https://offertenmeister.ch/e/grueter/`. Im Unterschied zur alten Form sind es fertige HTML-Dateien: Firmenname steht im Titel und in der Link-Vorschau von WhatsApp (`og:title` «Entwurf für <Firma>»), und die Seite funktioniert auch ohne Script.

| Datei | Zweck |
| --- | --- |
| `tools/betriebe.json` | Daten je Betrieb (Kürzel → Felder) |
| `tools/entwurf-vorlage.html` | Vorlage mit Platzhaltern `%NAME%` |
| `tools/entwurf-bauen.js` | erzeugt `e/<kürzel>/index.html`; Katalog `LEISTUNGEN` (Karte + Rechner-Zeile mit Beispielpreis pro m²) und `FARBEN` |
| `tools/ort-vorlage.html` | Vorlage der Ortsseiten `e/<kürzel>/maler-<ort>/` (eine je Eintrag in `orte`) |
| `e/e.js` | Preisrechner; liest `data-firma`, `data-ort`, `data-wa` vom `<body>` |
| `entwurf.css` | Design wie die Startseite (Archivo mit Breite 125, Putz, Graphit, runde Knöpfe), gemeinsam mit der alten Seite. Eine Akzentfarbe je Betrieb: Variable `--akzent`, Klasse `t-<farbe>`; der Block `.om` bleibt immer rot. Abstände nur 8 / 12 / 16 / 24 / 32 px. Überschriften ohne Silbentrennung |

Felder in `betriebe.json`: `firma`, `ort`, `mobile` («079 123 45 67») sind Pflicht. Optional: `ansprache` («Herr Muster»), `leistungen` (2 bis 4 Schlüssel: `innen`, `fassade`, `tapeten`, `renovation`, `dekor`, `lack`, `gips`; die erste steht im Rechner vorne), `orte` (weitere Orte des Einsatzgebiets, höchstens 6, ohne den Hauptort; jeder bekommt eine Ortsseite und einen Link im Feld «Einsatzgebiet»), `farbe` (Akzentfarbe: `rot` = Standard wie die Startseite, `petrol`, `blau`, `gruen`, `weinrot`, `graphit`), `logo` (Dateiname in `e/<kürzel>/`).

**Neuer Betrieb:** `npm run neu -- "Firma" "Ort" "079 123 45 67"` (siehe «Werkzeuge») → `npm test` → `npm run schau` → committen und pushen. Von Hand geht es weiterhin: Eintrag in `tools/betriebe.json` → `npm run entwurf` → `npm run og`. Der Test «Jeder Betrieb hat eine aktuelle Seite» wird rot, wenn `npm run entwurf` vergessen wurde. Vorlage oder `e/e.js` geändert → ebenfalls `npm run entwurf`, bei `e/e.js` und `entwurf.css` die Zahl `?v=` in der Vorlage erhöhen. `tools/` wird nicht veröffentlicht (`_config.yml`, Pipeline prüft es). Die Preise der Angebots-Box (CHF 490 / 190 / 1'990) stehen in der Vorlage: bei Preisänderung dort mitziehen.

**Ortsseiten und Daten für Google (seit 28.11.2026):** Jede Entwurf- und Ortsseite trägt ein JSON-LD `HousePainter` (`schema()`): Firma, Telefon, Ort, `areaServed` = Hauptort + `orte`, Leistungen aus dem Rechner. Die Ortsseite setzt `data-ort` auf den Ort, die WhatsApp-Anfrage enthält darum «Ort: <Ort>». Adresse: `ortSlug()` («Wangen bei Olten» → `maler-wangen-bei-olten`). Die Orte in `betriebe.json` sind Beispiele aus der Nachbarschaft und auf der Seite so beschriftet. Ort aus `orte` entfernt → den Ordner `e/<kürzel>/maler-<ort>/` von Hand löschen.

## Werkzeuge: vier Befehle (seit 28.11.2026)

Alle liegen in `tools/` (wird nicht veröffentlicht) und brauchen `npm install`. `schau` und `og` brauchen ausserdem Chrome; steht es an einem ungewohnten Ort, `CHROME_PATH` setzen.

| Befehl | Was er tut |
| --- | --- |
| `npm run neu -- "Firma" "Ort" "079 123 45 67"` | Neuer Betrieb aus einer Zeile: Eintrag in `betriebe.json`, Entwurf, Ortsseiten, Teilen-Bild, dazu die fertige E-Mail und WhatsApp-Nachricht im Terminal. Optionen: `--ansprache "Herr Muster"`, `--orte "A, B"`, `--farbe blau`, `--kuerzel name`, `--leistungen innen,fassade`. Ohne `--orte` kommen Beispiel-Orte aus `tools/nachbarn.json` (wenn der Ort dort steht). **Verschickt nichts.** In der E-Mail steht ein Platzhalter für den persönlichen Satz zur Website des Betriebs; ohne ihn nicht verschicken. Vorher auf local.ch prüfen: kein Stern («wünscht keine Werbung»). |
| `npm run entwurf` | Baut alle Entwurf- und Ortsseiten neu (nach Änderung an Vorlage oder `betriebe.json`). |
| `npm run og` | Teilen-Bild je Betrieb `e/<kürzel>/og-v1.jpg` (1200×630) aus `tools/og-vorlage.html`: Firmenname, Ort, Rechner. Baut nur fehlende; `-- --alle` baut alle neu, `-- grueter` nur einen. Firmenname geändert → für diesen Betrieb neu bauen. Neues Aussehen → `OG_BILD` in `tools/entwurf-bauen.js` auf `og-v2.jpg` setzen (WhatsApp merkt sich Bilder je Adresse), alte Bilder eine Woche liegen lassen. |
| `npm run schau` | Sichtprüfung vor dem Push: öffnet Startseite DE/EN, 404, Demos, Angebotsseiten, alte Entwurf-Seite und drei Entwürfe (erster, längster Firmenname, längster Ortsname) bei 1366 px und 390 px. Meldet horizontales Scrollen, Fehler in der Konsole (auch CSP), fehlende Dateien, kaputte Bilder und Überschriften über dem Rand; Bilder landen in `schau/` (nicht im Git). Einzelne Seiten: `npm run schau -- /e/grueter/`. Läuft nicht in der Pipeline. |

**Ein Design für alles:** `tests/design.test.js` prüft, dass `css/site.css`, `entwurf.css` und `tools/og-vorlage.html` dieselben Farben (Werte aus CLAUDE.md «Design») und Archivo mit Breite 125 verwenden, dass `entwurf.css` keine Farbe ausserhalb der Palette enthält und dass jeder Betrieb ein Teilen-Bild hat. Farbe ändern = in CLAUDE.md, `css/site.css`, `entwurf.css`, `tools/og-vorlage.html` und im Test ändern, dann `npm run og -- --alle`. Die Demos haben absichtlich ein eigenes Aussehen.

## Kontaktformular: WhatsApp oder E-Mail (seit 28.11.2026)

Neben dem Knopf «Per WhatsApp senden» gibt es den Link `a#mail` «Per E-Mail senden». Beim Klick prüft `js/site.js` den Firmennamen wie beim WhatsApp-Knopf und setzt `href` auf `mailto:info@offertenmeister.ch?subject=<TX.betreff(firma)>&body=<TX.nachricht(...)>`; das E-Mail-Programm des Besuchers öffnet sich mit der fertigen Nachricht. Weiterhin kein Server, nichts wird gespeichert. Die erste Option von `#paket` heisst DE «Weiss ich noch nicht» (früher «Noch offen»), EN «Not sure yet».
