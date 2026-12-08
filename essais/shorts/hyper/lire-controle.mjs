// Résume la sortie de `hyperframes check --json` : une ligne par règle touchée ; sort en erreur si le contrôle échoue.
let brut = ''; process.stdin.on('data', (d) => (brut += d)).on('end', () => {
  const d = JSON.parse(brut), vus = new Map();
  const va = (o) => { if (Array.isArray(o)) return o.forEach(va); if (!o || typeof o !== 'object') return; if (o.code && o.message) { const k = o.severity + ' ' + o.code; if (!vus.has(k)) vus.set(k, { n: 0, o }); vus.get(k).n++; } Object.values(o).forEach(va); };
  va(d);
  for (const [k, { n, o }] of vus) console.log(`${k} ×${n} ${o.selector || ''} : ${o.message.slice(0, 190)}`);
  console.log(d.ok ? 'contrôle : vert' : 'contrôle : ROUGE'); process.exit(d.ok ? 0 : 1);
});
