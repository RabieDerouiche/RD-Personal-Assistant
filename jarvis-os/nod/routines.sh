#!/bin/bash
# JARVIS OS — poser dans Nod les routines du web, en double avec Hermes (docs/nod.md).
#
#   sudo bash /root/rd/jarvis-os/nod/routines.sh            pose ou remplace les routines de routines.conf
#   sudo bash /root/rd/jarvis-os/nod/routines.sh --liste    ce que Nod a comme routines (titre, horaire, prochain passage)
#   sudo bash /root/rd/jarvis-os/nod/routines.sh --retirer  retire les routines « JARVIS : … » de Nod
#
# Chaque routine = le texte commun (routines/_commun.md : ce que la routine a le droit de faire, cité par le
# contrôleur d'actions de Nod) + son texte (routines/<nom>.md). Une routine posée par ce script remplace celle du
# préfixe « JARVIS : » (rien d'autre n'est touché dans Nod).
# 0.155.0 : l'horaire choisi dans JARVIS (fichier nod-horaires.json de JARVIS, cron simple vérifié ici) remplace celui de routines.conf,
# et une routine en pause dans Nod le reste une fois reposée.
set -uo pipefail
[ "$(id -u)" = 0 ] || { echo "À lancer en root : sudo bash $0"; exit 1; }
ICI=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
SH=/opt/nod/src/deployment/self-host
[ "${NOD_BANC:-0}" = 1 ] && SH=${NOD_BANC_SH:?}
HORAIRES=${NOD_HORAIRES:-/home/jarvis/.jarvis/nod-horaires.json}
[ -f "$SH/.env" ] || { echo "Nod n'est pas installé."; exit 1; }
valeur() { sed -n "s/^$1=//p" "$SH/.env" | tail -1; }
api() {   # méthode chemin [fichier du corps]
  { printf 'url = "http://localhost:%s%s"\nsilent\nmax-time = 60\nrequest = "%s"\n' "$(valeur PORT)" "$2" "$1"
    printf 'header = "authorization: Bearer %s"\n' "$(valeur NOD_AUTH_TOKEN)"
    [ -n "${3:-}" ] && printf 'header = "content-type: application/json"\ndata-binary = "@%s"\n' "$3"
    printf 'write-out = "\\n%%{http_code}"\n'; } | curl -K -
}
corps_de() { local r=$1; printf '%s' "${r%$'\n'*}"; }
code_de() { local r=$1; printf '%s' "${r##*$'\n'}"; }

liste=$(api GET /api/schedules); [ "$(code_de "$liste")" = 200 ] || { echo "Nod ne répond pas (code $(code_de "$liste"))."; exit 1; }
# id<TAB>titre<TAB>cron<TAB>prochain<TAB>active, pour les routines « JARVIS : »
nos=$(corps_de "$liste" | node -e '
  let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const j=JSON.parse(s);
  const l=Array.isArray(j)?j:(j.schedules||j.items||[]);
  for(const x of l) if(String(x.title||"").startsWith("JARVIS : ")) console.log([x.id,x.title,x.cron||"",x.nextRun||"",x.enabled===false?"en pause":"active"].join("\t"))})')

case "${1:-}" in
--liste) printf '%s\n' "${nos:-aucune routine « JARVIS : » dans Nod}"; exit 0 ;;
--retirer)
  while IFS=$'\t' read -r id titre _; do [ -n "$id" ] || continue
    r=$(api DELETE "/api/schedules/$id"); echo "Retirée : $titre ($(code_de "$r"))"; done <<< "$nos"
  exit 0 ;;
esac

tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
# les titres en pause (gardés en pause une fois reposés)
printf '%s\n' "$nos" | awk -F'\t' '$5=="en pause"{print $2}' > "$tmp/pauses"
# toutes les routines « JARVIS : » partent d'abord (celles d'un ancien titre comprises), puis routines.conf est reposé
while IFS=$'\t' read -r id _; do [ -n "$id" ] && api DELETE "/api/schedules/$id" >/dev/null; done <<< "$nos"
grep -v '^\s*#' "$ICI/routines.conf" | grep -v '^\s*$' | while IFS='|' read -r nom cron titre; do
  nom=$(echo "$nom" | xargs); cron=$(echo "$cron" | xargs); titre=$(echo "$titre" | xargs)
  [ -f "$ICI/routines/$nom.md" ] || { echo "Texte absent : routines/$nom.md"; exit 1; }
  # l'horaire choisi dans JARVIS : minute, heure, puis jours du mois et de la semaine en chiffres, virgules et tirets seulement
  choisi=$(node -e 'try{const h=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8"))[process.argv[2]];
    if(typeof h==="string"&&/^[0-5]?\d (1?\d|2[0-3]) (\*|[0-9,]{1,40}) \* (\*|[0-6](-[0-6])?(,[0-6])*)$/.test(h))console.log(h)}catch{}' "$HORAIRES" "$nom" 2>/dev/null)
  [ -n "$choisi" ] && [ "$choisi" != "$cron" ] && { echo "Horaire choisi dans JARVIS pour $nom : $choisi (au lieu de $cron)"; cron=$choisi; }
  node -e '
    const fs=require("fs");const [titre,cron,a,b,out]=process.argv.slice(1);
    const prompt=fs.readFileSync(b,"utf8").trim()+"\n\n"+fs.readFileSync(a,"utf8").trim();
    fs.writeFileSync(out,JSON.stringify({title:titre,prompt,kind:"recurring",cron,timeZone:"Europe/Paris"}));
  ' "$titre" "$cron" "$ICI/routines/_commun.md" "$ICI/routines/$nom.md" "$tmp/$nom.json"
  r=$(api POST /api/schedules "$tmp/$nom.json")
  if [ "$(code_de "$r")" = 200 ]; then
    echo "Posée : $titre ($cron, heure de Paris)"
    if grep -qxF -- "$titre" "$tmp/pauses"; then
      corps_de "$r" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const j=JSON.parse(s);
        require("fs").writeFileSync(process.argv[1],JSON.stringify({enabled:false,expectedRevision:Number(j.revision)||0}));console.log(j.id)})' "$tmp/$nom.pause" > "$tmp/$nom.id"
      p=$(api PATCH "/api/schedules/$(cat "$tmp/$nom.id")" "$tmp/$nom.pause")
      [ "$(code_de "$p")" = 200 ] && echo "  remise en pause, comme avant" || echo "  ATTENTION : pas remise en pause (code $(code_de "$p")) : à mettre en pause dans JARVIS"
    fi
  else
    echo "Refusée : $titre (code $(code_de "$r")) : $(corps_de "$r" | head -c 300)"; exit 1
  fi
done
