import { defineConfig, type Plugin, type ViteDevServer } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';

/**
 * En desarrollo (`npm run dev` / `vite preview`) atiende /api/sync con la misma
 * lógica de la Netlify Function, pero sobre un Bin local (.dev-bin.json).
 * Si existen JSONBIN_MASTER_KEY y JSONBIN_BIN_ID en el entorno, usa el Bin real.
 */
function devSyncApi(): Plugin {
  const attach = (server: Pick<ViteDevServer, 'middlewares'>, load: () => Promise<typeof import('./server/handler.ts')>) => {
    server.middlewares.use(async (req, res, next) => {
      if (!req.url?.startsWith('/api/sync')) return next();
      const mod = await load();
      const file = path.resolve(process.env.LM_DEV_BIN ?? '.dev-bin.json');
      const store =
        process.env.JSONBIN_MASTER_KEY && process.env.JSONBIN_BIN_ID
          ? mod.jsonBinStore(process.env.JSONBIN_BIN_ID, process.env.JSONBIN_MASTER_KEY)
          : {
              async read() {
                return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
              },
              async write(doc: unknown) {
                fs.writeFileSync(file, JSON.stringify(doc, null, 2));
              },
            };
      const chunks: Buffer[] = [];
      for await (const c of req) chunks.push(c as Buffer);
      const headers = new Headers();
      for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v);
      const request = new Request(`http://localhost${req.url}`, {
        method: req.method,
        headers,
        body: req.method === 'GET' || req.method === 'HEAD' ? undefined : Buffer.concat(chunks),
      });
      const response = await mod.handleSync(request, store);
      res.statusCode = response.status;
      response.headers.forEach((v, k) => res.setHeader(k, v));
      res.end(await response.text());
    });
  };
  return {
    name: 'lm-dev-sync-api',
    configureServer(server) {
      attach(server, () => server.ssrLoadModule('/server/handler.ts') as Promise<typeof import('./server/handler.ts')>);
    },
    configurePreviewServer(server) {
      attach(server, () => import('./server/handler.ts'));
    },
  };
}

export default defineConfig({
  plugins: [react(), devSyncApi()],
  base: process.env.VITE_PREVIEW === '1' ? './' : '/',
  build: { target: 'es2022', chunkSizeWarningLimit: 900 },
});
