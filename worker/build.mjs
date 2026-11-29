import { build } from 'esbuild';
await build({ entryPoints: ['worker/worker.js'], bundle: true, format: 'esm', outfile: 'dist/_worker.js', loader: { '.html': 'text', '.sql': 'text' }, minify: true, target: 'es2022' });
console.log('worker built');
