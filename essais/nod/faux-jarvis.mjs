// Banc de Nod — faux serveur MCP de JARVIS, profil « Veilleur » : tools/list et tools/call, jeton exigé.
// Usage : node faux-jarvis.mjs <ip> <port> <jeton> <journal.jsonl>
import http from 'node:http';
import fs from 'node:fs';
const [ip, port, jeton, journal] = process.argv.slice(2);
const outils = ['pilotage_lire', 'pilotage_ajouter', 'pilotage_etat', 'prix_relever', 'sorties_contexte', 'agenda_libre', 'jarvis_meteo', 'jarvis_notifier', 'routine_fin', 'digest_deja_dit']
  .map((name) => ({ name, description: `Outil ${name} (faux JARVIS)`, inputSchema: { type: 'object', properties: { onglet: { type: 'string' } } } }));
http.createServer((req, res) => {
  let b = '';
  req.on('data', (d) => (b += d)).on('end', () => {
    const ok = req.headers.authorization === `Bearer ${jeton}`;
    let j = {}; try { j = JSON.parse(b || '{}'); } catch {}
    fs.appendFileSync(journal, JSON.stringify({ at: new Date().toISOString(), method: j.method, tool: j.params?.name, auth: ok }) + '\n');
    if (!ok) { res.writeHead(401); return res.end(); }
    if (req.method !== 'POST') { res.writeHead(405); return res.end(); }
    const r = (result) => { res.writeHead(200, { 'content-type': 'application/json', 'mcp-session-id': 's1' }); res.end(JSON.stringify({ jsonrpc: '2.0', id: j.id, result })); };
    if (j.method === 'initialize') return r({ protocolVersion: j.params?.protocolVersion || '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: 'jarvis-os', version: 'banc' } });
    if (j.method === 'notifications/initialized') { res.writeHead(202); return res.end(); }
    if (j.method === 'tools/list') return r({ tools: outils });
    if (j.method === 'tools/call') return r({ content: [{ type: 'text', text: `ok ${j.params?.name}` }] });
    r({});
  });
}).listen(Number(port), ip, () => console.log(`faux JARVIS sur ${ip}:${port}`));
