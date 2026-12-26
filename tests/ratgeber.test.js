// Ratgeber-Seiten: SEO-Angaben, Schema, Links, Sitemap, llms.txt und IndexNow.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { ROOT, read, exists, parse } = require('./helpers');
const { key, urlList } = require('../tools/indexnow');

const BASE = 'https://offertenmeister.ch';
const ARTIKEL = fs.readdirSync(path.join(ROOT, 'ratgeber'), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => `ratgeber/${d.name}/index.html`);
const SEITEN = ['ratgeber/index.html', ...ARTIKEL];
const schema = (d) => [...d.querySelectorAll('script[type="application/ld+json"]')].map((s) => JSON.parse(s.textContent));
const datei = (u) => (u.endsWith('/') ? u + 'index.html' : u).replace(/^\//, '');

test('Es gibt vier Ratgeber', () => assert.equal(ARTIKEL.length, 4));

for (const f of SEITEN) {
  const url = `${BASE}/${f.replace('index.html', '')}`;
  const d = parse(f);

  test(`[${f}] Titel, Beschreibung, canonical, indexierbar, eine h1`, () => {
    assert.ok(d.title.length >= 30 && d.title.length <= 62, `Titel ${d.title.length} Zeichen`);
    const desc = d.querySelector('meta[name=description]').content;
    assert.ok(desc.length >= 100 && desc.length <= 160, `Beschreibung ${desc.length} Zeichen`);
    assert.equal(d.querySelector('link[rel=canonical]').href, url);
    assert.equal(d.querySelector('meta[property="og:url"]').content, url);
    assert.equal(d.querySelector('meta[name=robots]'), null);
    assert.equal(d.querySelectorAll('h1').length, 1);
    assert.equal(d.documentElement.lang, 'de-CH');
    assert.ok(urlList.includes(url), 'fehlt in sitemap.xml');
  });

  test(`[${f}] CSP streng, kein Script, kein Inline-Style, kein ß`, () => {
    const csp = d.querySelector('meta[http-equiv="Content-Security-Policy"]').content;
    assert.ok(csp.includes("script-src 'none'") && csp.includes("default-src 'self'"));
    assert.equal(d.querySelectorAll('style, [style], script:not([type="application/ld+json"])').length, 0);
    assert.ok(!read(f).includes('ß'));
  });

  test(`[${f}] Interne Links, Anker und Bilder existieren`, () => {
    for (const a of d.querySelectorAll('a[href^="/"]')) {
      const [p, anker] = a.getAttribute('href').split('#');
      assert.ok(exists(datei(p)), `fehlt: ${p}`);
      if (anker) assert.ok(parse(datei(p)).getElementById(anker), `Anker fehlt: ${p}#${anker}`);
    }
    for (const i of d.querySelectorAll('img')) {
      assert.ok(i.hasAttribute('alt') && i.getAttribute('width') && i.getAttribute('height'));
      for (const u of [i.getAttribute('src'), ...(i.getAttribute('srcset') || '').split(',').map((x) => x.trim().split(' ')[0]).filter(Boolean)]) assert.ok(exists(u.slice(1)), `fehlt: ${u}`);
    }
  });
}

for (const f of ARTIKEL) {
  test(`[${f}] Article-Schema passt zur sichtbaren Seite, fremde Preise haben Quellen`, () => {
    const d = parse(f);
    const a = schema(d).find((x) => x['@type'] === 'Article');
    assert.equal(a.headline, d.querySelector('h1').textContent);
    assert.equal(a.dateModified, d.querySelector('time').getAttribute('datetime'));
    assert.equal(a.author.name, 'Mihajlo Tevdoski');
    assert.ok(exists(a.image.replace(BASE + '/', '')));
    assert.ok(schema(d).some((x) => x['@type'] === 'BreadcrumbList'));
    assert.ok(d.querySelectorAll('.quellen a[href^="https://"]').length >= 2);
    assert.ok(d.querySelector('.kurz p').textContent.length > 150);
    const angebot = d.querySelector('.angebot').textContent;
    assert.ok(angebot.includes('CHF 990 einmalig'));
  });
}

test('Startseiten verlinken alle Ratgeber', () => {
  for (const s of ['index.html', 'en/index.html']) {
    const hrefs = [...parse(s).querySelectorAll('#ratgeber a')].map((a) => a.getAttribute('href')).sort();
    assert.deepEqual(hrefs, ARTIKEL.map((f) => '/' + f.replace('index.html', '')).sort());
  }
});

test('Sitemap: nur Adressen, die es gibt und die Google zeigen darf', () => {
  for (const u of urlList) {
    const f = datei(u.replace(BASE, ''));
    assert.ok(exists(f), u);
    assert.ok(!/<meta name="robots" content="noindex/.test(read(f)), `noindex: ${u}`);
  }
});

test('llms.txt nennt dieselben Preise und Kontakte, Links existieren', () => {
  const t = read('llms.txt');
  for (const x of ['CHF 990', 'CHF 500', 'CHF 490', 'info@offertenmeister.ch', '+389 78 338 208']) assert.ok(t.includes(x), x);
  for (const m of t.matchAll(/\(https:\/\/offertenmeister\.ch(\/[^)]*)\)/g)) assert.ok(exists(datei(m[1])), m[1]);
});

test('IndexNow: Schlüsseldatei enthält ihren eigenen Namen', () => assert.equal(read(`${key}.txt`).trim(), key));

test('Startseiten-Schema: Preis und Adresse wie auf der Seite', () => {
  for (const s of ['index.html', 'en/index.html']) {
    const d = parse(s);
    const p = schema(d).find((x) => x['@type'] === 'ProfessionalService');
    assert.equal(p.makesOffer.price, '990');
    assert.ok(d.querySelector('#impressum').textContent.includes(p.address.streetAddress));
  }
});
