const fs = require('fs');
const path = require('path');

const localesDir = path.join(__dirname, '..', 'src', 'i18n', 'locales');
const baseLang = 'en';
const langs = ['en', 'hi', 'hinglish', 'mr', 'gu'];

function flattenKeys(obj, prefix = '') {
  const keys = [];
  for (const [k, v] of Object.entries(obj)) {
    const nextKey = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...flattenKeys(v, nextKey));
    } else {
      keys.push(nextKey);
    }
  }
  return keys.sort();
}

const parsed = {};
for (const lang of langs) {
  const filePath = path.join(localesDir, `${lang}.json`);
  parsed[lang] = JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

const baseKeys = flattenKeys(parsed[baseLang]);
let hasFailure = false;

for (const lang of langs) {
  const keys = flattenKeys(parsed[lang]);
  const missing = baseKeys.filter((k) => !keys.includes(k));
  const extra = keys.filter((k) => !baseKeys.includes(k));
  if (missing.length || extra.length) {
    hasFailure = true;
    console.error(`[${lang}] Missing: ${missing.join(', ') || 'none'} | Extra: ${extra.join(', ') || 'none'}`);
  } else {
    console.log(`[${lang}] OK (${keys.length} translation keys)`);
  }
}

if (hasFailure) {
  process.exit(1);
}
console.log('All 5 languages passed 100% key parity.');
