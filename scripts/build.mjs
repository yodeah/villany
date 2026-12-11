import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const [result, template] = await Promise.all([
  build({
    absWorkingDir: fileURLToPath(root),
    entryPoints: ['src/App.jsx'],
    outfile: 'bundle.js',
    bundle: true,
    minify: true,
    write: false,
    jsx: 'automatic',
    target: 'es2022',
    define: {'process.env.NODE_ENV': '"production"'}
  }),
  readFile(new URL('src/template.html', root), 'utf8')
]);

const script = result.outputFiles.find(file => file.path.endsWith('.js')).text;
const css = result.outputFiles.find(file => file.path.endsWith('.css')).text;
const html = template.replace('/* INLINE_CSS */', () => css)
  .replace('/* INLINE_JS */', () => script.replace(/<\/script/gi, '<\\/script'));
await writeFile(new URL('index.html', root), html);
console.log('Built index.html');
