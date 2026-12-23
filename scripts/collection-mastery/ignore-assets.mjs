import { registerHooks } from 'node:module';
registerHooks({ load(url, ctx, next) { return /\.(css|png|jpg|webp|svg|gif|mp3|ogg)(\?.*)?$/.test(url) ? { format: 'module', shortCircuit: true, source: `export default ${JSON.stringify(url)}` } : next(url, ctx); } });
