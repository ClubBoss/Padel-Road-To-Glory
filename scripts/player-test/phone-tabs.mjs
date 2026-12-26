// На телефоне видна одна вкладка, остальные скрыты и ничего не пишут. В проверочном браузере живут обе, и карьера в них
// «меняется в другой вкладке» по кругу (так же и в прежних архивах). Правит временную копию career-file.mjs: node phone-tabs.mjs <файл>
import { readFileSync, writeFileSync } from 'node:fs';
const file = process.argv[2], from = "const follows = async (other, name) => {\n", s = readFileSync(file, 'utf8');
if (s.split(from).length !== 2) { console.error('career-file.mjs изменился: поправьте phone-tabs.mjs'); process.exit(1); }
const set = v => `for (const p of other.context().pages()) if (p !== other) await p.evaluate(v => Object.defineProperty(document, 'hidden', { configurable: true, get: () => v }), ${v});`;
const end = "await other.close();\n};";
if (s.split(end).length !== 2) { console.error('career-file.mjs изменился: поправьте phone-tabs.mjs'); process.exit(1); }
writeFileSync(file, s.replace(from, from + '  ' + set(true) + '\n').replace(end, set(false) + ' ' + end));
