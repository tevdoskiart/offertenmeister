// Meldet alle Adressen aus sitemap.xml an IndexNow (Bing und weitere). Läuft in der Pipeline nach der Veröffentlichung.
// Der Schlüssel ist öffentlich: Er liegt als <schlüssel>.txt auf der Website und beweist nur, dass die Meldung von uns kommt.
// Google nimmt nicht an IndexNow teil; dafür braucht es die Search Console.
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.join(__dirname, '..');
const key = fs.readdirSync(ROOT).find((f) => /^[0-9a-f]{32}\.txt$/.test(f)).replace('.txt', '');
const urlList = [...fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);

module.exports = { key, urlList };

if (require.main === module) {
  fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: 'offertenmeister.ch', key, keyLocation: `https://offertenmeister.ch/${key}.txt`, urlList }),
  }).then((r) => { console.log(`IndexNow: ${r.status} für ${urlList.length} Adressen`); if (!r.ok) process.exit(1); })
    .catch((e) => { console.error(e.message); process.exit(1); });
}
