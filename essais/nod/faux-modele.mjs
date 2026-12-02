// Banc de Nod — faux serveur « OpenAI-compatible » (à la place d'OCP) : note chaque requête (modèle, nombre
// d'outils, présence d'un en-tête d'autorisation) dans un fichier, répond un texte court ou, sur demande, un appel
// d'outil. Usage : node faux-modele.mjs <ip> <port> <journal.jsonl> <clé attendue>
import http from 'node:http';
import fs from 'node:fs';
const [ip, port, journal, cle] = process.argv.slice(2);
http.createServer((req, res) => {
  let b = '';
  req.on('data', (d) => (b += d)).on('end', () => {
    const auth = req.headers.authorization || '';
    const ok = auth === `Bearer ${cle}`;
    let j = {}; try { j = JSON.parse(b || '{}'); } catch {}
    fs.appendFileSync(journal, JSON.stringify({ at: new Date().toISOString(), url: req.url, method: req.method, auth: ok,
      model: j.model, tools: (j.tools || []).map((t) => t.function?.name).slice(0, 80), stream: !!j.stream }) + '\n');
    if (!ok) { res.writeHead(401, { 'content-type': 'application/json' }); return res.end('{"error":{"message":"bad key"}}'); }
    if (req.url.endsWith('/models')) {
      res.writeHead(200, { 'content-type': 'application/json' });
      return res.end(JSON.stringify({ object: 'list', data: ['claude-sonnet-5-5', 'claude-opus-5-5', 'claude-haiku-5-5'].map((id) => ({ id, object: 'model', owned_by: 'anthropic' })) }));
    }
    const texte = 'Réponse du faux modèle (banc).';
    if (j.stream) {
      res.writeHead(200, { 'content-type': 'text/event-stream' });
      const base = { id: 'c1', object: 'chat.completion.chunk', created: Math.floor(Date.now() / 1000), model: j.model };
      res.write(`data: ${JSON.stringify({ ...base, choices: [{ index: 0, delta: { role: 'assistant', content: texte }, finish_reason: null }] })}\n\n`);
      res.write(`data: ${JSON.stringify({ ...base, choices: [{ index: 0, delta: {}, finish_reason: 'stop' }], usage: { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 } })}\n\n`);
      return res.end('data: [DONE]\n\n');
    }
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ id: 'c1', object: 'chat.completion', created: Math.floor(Date.now() / 1000), model: j.model,
      choices: [{ index: 0, message: { role: 'assistant', content: texte }, finish_reason: 'stop' }],
      usage: { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 } }));
  });
}).listen(Number(port), ip, () => console.log(`faux modèle sur ${ip}:${port}`));
