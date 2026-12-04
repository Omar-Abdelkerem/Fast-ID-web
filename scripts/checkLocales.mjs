// checkLocales.mjs: makes sure src/locales/ar.js and src/locales/en.js have the same keys,
// no empty texts, and the same {placeholders}. Run with: npm run check:i18n
import ar from "../src/locales/ar.js";
import en from "../src/locales/en.js";

const problems = [];

// Returns the list of {placeholders} inside one text, sorted, as one string.
function getPlaceholders(text) {
  const found = text.match(/\{\w+\}/g) || [];
  return found.sort().join(",");
}

for (const key of Object.keys(ar)) {
  if (!(key in en)) problems.push(`missing in en.js: ${key}`);
}
for (const key of Object.keys(en)) {
  if (!(key in ar)) {
    problems.push(`missing in ar.js: ${key}`);
    continue;
  }
  if (en[key].trim() === "" || ar[key].trim() === "") problems.push(`empty text: ${key}`);
  if (getPlaceholders(en[key]) !== getPlaceholders(ar[key])) problems.push(`different {placeholders}: ${key}`);
}

if (problems.length > 0) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(`Locales OK: ${Object.keys(en).length} keys in each language.`);
