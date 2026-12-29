'use strict';
const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script\s+src="([^"]+)"/g)].map(m => m[1]);
function walk(dir) {
  return fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap(e => {
    const file = dir + '/' + e.name;
    return e.isDirectory() ? walk(file) : [file];
  });
}
const missing = scripts.filter(f => !fs.existsSync(path.join(root, f)));
const unloaded = walk('js').filter(f => f.endsWith('.js') &&
  !f.startsWith('js/modes/_template/') && !scripts.includes(f));
const duplicates = scripts.filter((f, i) => scripts.indexOf(f) !== i);
if (missing.length || unloaded.length || duplicates.length) {
  console.error({ missing, unloaded, duplicates });
  process.exit(1);
}
console.log('Script references OK:', scripts.length);
