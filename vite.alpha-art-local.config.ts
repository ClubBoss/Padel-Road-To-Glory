import { defineConfig } from 'vite';
import base from './vite.config';

// Separate explicit config: even a leaked PADEL_ALPHA_ART_LOCAL env var
// cannot affect the ordinary release config or its output directory.
export default defineConfig(env=>{
  if(env.command!=='build'||env.mode!=='release'||process.env.PADEL_ALPHA_ART_LOCAL!=='1')
    throw Error('Use npm run build:alpha-art-local for the isolated visual TEST');
  const config=typeof base==='function'?base(env):base;
  // Preserve release mode and release-page/offline plugins, including
  // existing canonical profile/save namespace; only art availability differs.
  return {...config,define:{...config.define,__PADEL_ALPHA_ART_LOCAL__:'true'},build:{...config.build,outDir:'dist-alpha-art-local'}};
});
