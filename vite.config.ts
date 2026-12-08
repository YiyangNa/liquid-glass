import {defineConfig, type Plugin} from 'vite';
import react from '@vitejs/plugin-react';
import {readFileSync, rmSync, writeFileSync} from 'node:fs';
import {join, resolve} from 'node:path';

const external = ["react","react-dom","react/jsx-runtime","@base-ui/react","@floating-ui/react"];
const siteIndex = (): Plugin => {
  let out = 'dist-site';
  return {name: 'site-index', apply: 'build', configResolved(c) { out = resolve(c.root, c.build.outDir); }, closeBundle() {
    const url = (process.env.SITE_URL ?? "https://liquid-glass.robinwongm.workers.dev").replace(/\/$/, ''), html = readFileSync(join(out, 'site.html'), 'utf8');
    writeFileSync(join(out, 'index.html'), url ? html.replace(/(property="og:image" content=")\//, '$1' + url + '/') : html);
    rmSync(join(out, 'site.html'));
  }};
};
export default defineConfig(({mode}) => mode === 'site'
  ? {plugins: [react(), siteIndex()], build: {target: 'esnext', outDir: 'dist-site', rollupOptions: {input: 'site.html'}}}
  : {plugins: [react()], build: {target: 'esnext', copyPublicDir: false, cssCodeSplit: false,
      lib: {entry: 'src/glass/index.ts', formats: ['es'], fileName: () => 'index.js', cssFileName: 'style'},
      rollupOptions: {external: (id) => external.some((e) => id === e || id.startsWith(e + '/'))}}});
