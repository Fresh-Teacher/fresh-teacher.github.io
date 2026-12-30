import { readFileSync, writeFileSync } from 'node:fs';
import { buildImportedCatalog } from './maasokulutimbe-catalog';
const [source, checkFile, formatFile] = process.argv.slice(2);
const skipChecks = checkFile === '--skip-checks';
if (!source || (!skipChecks && (!checkFile || !formatFile))) throw new Error('Provide source and --skip-checks, or link-check and format-check JSON paths');
const read = (path: string) => JSON.parse(readFileSync(path, 'utf8'));
const imported = skipChecks ? read('src/data/freshflix/maasokulutimbe-movies.json') : { translated: [], original: [] };
const result = buildImportedCatalog(read(source), {
  translated: [...read('src/data/freshflix/luganda-movies.json'), ...imported.translated],
  original: [...read('src/data/freshflix/non-translated-movies.json'), ...imported.original],
}, skipChecks ? [] : read(checkFile!), skipChecks ? [] : read(formatFile!), { skipChecks });
result.translated.unshift(...imported.translated);
result.original.unshift(...imported.original);
writeFileSync('src/data/freshflix/maasokulutimbe-movies.json', JSON.stringify({ translated: result.translated, original: result.original }) + '\n');
writeFileSync('/tmp/freshflix-import/report.json', JSON.stringify({ translated: result.translated.length, original: result.original.length, rejectedSources: result.rejectedSources, duplicateSources: result.duplicateSources }, null, 2));
console.log({ translated: result.translated.length, original: result.original.length, rejectedSources: result.rejectedSources, duplicateSources: result.duplicateSources });
const { buildCatalogSummary } = await import('../src/lib/freshflix/luganda-movies');
writeFileSync('src/data/freshflix/catalog-summary.json', JSON.stringify(buildCatalogSummary(), null, 2) + '\n');
const { getAllCategories } = await import('../src/lib/freshflix/categories');
writeFileSync('src/data/freshflix/category-slugs.json', JSON.stringify(getAllCategories().map(category => category.slug), null, 2) + '\n');
