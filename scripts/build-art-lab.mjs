// Bundles the isolated art/animation lab harness (esbuild is already a devDependency).
import {build} from 'esbuild';
await build({entryPoints: ['src/lab/artAnimation/lab.ts'], bundle: true, format: 'iife', target: 'es2020', outfile: 'public/lab/art-animation/lab.js', minify: false, logLevel: 'info'});
