// Netlify Function: intermediario entre la app y JSONBin.io.
// Variables privadas (Netlify → Site configuration → Environment variables):
//   JSONBIN_MASTER_KEY  — Master Key de JSONBin (nunca llega al navegador)
//   JSONBIN_BIN_ID      — ID del Bin (6b131fab9ae09061bb98484c)
//   LM_SETUP_PIN        — opcional: exige este PIN para crear el espacio de trabajo
import { handleSync, jsonBinStore } from '../../server/handler.ts';

export default async (req: Request): Promise<Response> => {
  const masterKey = process.env.JSONBIN_MASTER_KEY;
  const binId = process.env.JSONBIN_BIN_ID;
  if (!masterKey || !binId) {
    return new Response(
      JSON.stringify({ ok: false, error: 'Faltan JSONBIN_MASTER_KEY o JSONBIN_BIN_ID en las variables de entorno de Netlify.' }),
      { status: 500, headers: { 'content-type': 'application/json' } },
    );
  }
  return handleSync(req, jsonBinStore(binId, masterKey));
};
