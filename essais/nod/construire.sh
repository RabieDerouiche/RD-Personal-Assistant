#!/bin/bash
# Construit les images du banc de Nod (nod-server:banc, nod-browser:banc, nod-workspace:banc) au commit de versions.conf.
#   bash essais/nod/construire.sh <dossier de travail>     puis   NOD_BANC_SRC=<dossier>/nod bash essais/nod/banc.sh
# Au banc seulement (jamais sur le serveur) : images de base par mirror.gcr.io à la même empreinte (Docker Hub répond 429 à la
# session), autorité et proxy du relais de la session, Debian en HTTPS ; le relais refuse les archives de GitHub : rtk précompilé
# (vérifié par son sha256) au lieu de sa source, et copie des voix locales sautée.
set -euo pipefail
D=${1:?dossier de travail}; KIT=$(cd "$(dirname "${BASH_SOURCE[0]}")/../../jarvis-os/nod" && pwd)
C=$(sed -n 's/^NOD_COMMIT=\([0-9a-f]\{40\}\).*/\1/p' "$KIT/versions.conf"); mkdir -p "$D"; D=$(cd "$D" && pwd); B=$D/nod
[ -d "$B/.git" ] || git init -q "$B"; cd "$B"
git fetch -q --depth 1 https://github.com/n8n-io/nod "$C"; git -c advice.detachedHead=false checkout -q --force "$C"
[ -f "$D/rtk-LICENSE" ] || { R=$(grep -o 'rtk/archive/[0-9a-f]\{40\}' src/providers/docker/install-rtk.sh | cut -d/ -f3); git init -q "$D/rtk"
  git -C "$D/rtk" fetch -q --depth 1 https://github.com/rtk-ai/rtk "$R"; git -C "$D/rtk" show FETCH_HEAD:LICENSE > "$D/rtk-LICENSE"; }
cp /root/.ccr/ca-bundle.crt banc-bundle.crt; cp /root/.ccr/agent-proxy-ca.crt banc-ca.crt; cp "$D/rtk-LICENSE" banc-rtk-LICENSE
for i in .dockerignore *.dockerignore deployment/self-host/*.dockerignore; do if [ -f "$i" ]; then printf '\n!banc-bundle.crt\n!banc-ca.crt\n!banc-rtk-LICENSE\n' >> "$i"; fi; done
python3 -I - <<'PY'
import re
F=['deployment/self-host/Dockerfile','Dockerfile.browser','Dockerfile.workspace']
CA=('COPY banc-bundle.crt /etc/ssl/certs/ca-certificates.crt\nCOPY banc-bundle.crt /usr/local/share/banc-bundle.pem\nCOPY banc-ca.crt /usr/local/share/ca-certificates/banc-ca.crt\n'
    'ENV NODE_EXTRA_CA_CERTS=/usr/local/share/banc-bundle.pem NODE_USE_ENV_PROXY=1 CURL_CA_BUNDLE=/usr/local/share/banc-bundle.pem COREPACK_ENABLE_DOWNLOAD_PROMPT=0')
for f in F:
    s=open(f).read()
    s=re.sub(r'^FROM (node|rust|docker):[^@\s]+@(sha256:[0-9a-f]+)',r'FROM mirror.gcr.io/library/\1@\2',s,flags=re.M)
    s=re.sub(r'^(FROM .*)$',lambda m:m.group(1)+'\n'+CA,s,flags=re.M)
    s=re.sub(r'^RUN apt-get update',r'RUN sed -i "s|http://deb.debian.org|https://deb.debian.org|g" /etc/apt/sources.list.d/debian.sources \&\& apt-get update'.replace(r'\&','&'),s,flags=re.M)
    if f=='Dockerfile.workspace':
        s=s.replace('COPY src/providers/docker/install-rtk.sh','COPY banc-rtk-LICENSE /tmp/banc-rtk-LICENSE\nCOPY src/providers/docker/install-rtk.sh',1)
        n=s.replace('RUN sh /tmp/install-rtk.sh\n','RUN sh /tmp/install-rtk.sh prebuilt\n'); assert n!=s,'rtk : Dockerfile.workspace a changé'; s=n
    open(f,'w').write(s)
def ch(p,motif,par,quoi):
    s=open(p).read(); n,k=re.subn(motif,par,s,count=1,flags=re.S|re.M); assert k==1,quoi+' : '+p+' a changé'; open(p,'w').write(n)
ch('src/providers/docker/install-rtk.sh',r'curl -fsSL https://github\.com/rtk-ai/rtk/archive/.*?--strip-components=1\n','mkdir /tmp/rtk\ncp /tmp/banc-rtk-LICENSE /tmp/rtk/LICENSE\n','rtk')
ch('desktop/scripts/engine-dependencies.mjs',r'^(\s*)await copySpeechSources\(',r'\1if (0) await copySpeechSources(','voix')
p='deployment/self-host/compose.yaml'; s=open(p).read(); open(p,'w').write(re.sub(r'image: (postgres|node|caddy):[^@\s]+@(sha256:[0-9a-f]+)',r'image: mirror.gcr.io/library/\1@\2',s))
PY
P=${HTTPS_PROXY:-${https_proxy:-}}; A=(--network host); for v in http_proxy https_proxy HTTP_PROXY HTTPS_PROXY; do A+=(--build-arg "$v=$P"); done; A+=(--build-arg no_proxy=localhost,127.0.0.1 --build-arg NO_PROXY=localhost,127.0.0.1)
pids=(); docker build -q "${A[@]}" -f deployment/self-host/Dockerfile -t nod-server:banc . & pids+=($!)
docker build -q "${A[@]}" -f Dockerfile.browser -t nod-browser:banc . & pids+=($!)
docker build -q "${A[@]}" -f Dockerfile.workspace -t nod-workspace:banc . & pids+=($!)
rc=0; for p in "${pids[@]}"; do wait "$p" || rc=1; done; exit "$rc"
