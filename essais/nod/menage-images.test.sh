#!/bin/bash
# Banc du ménage des images de Nod (jarvis-os/nod/menage-images.sh) : faux docker et faux df, rien de réel n'est touché.
set -uo pipefail
RACINE=$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd); M=$RACINE/jarvis-os/nod/menage-images.sh; I=$RACINE/jarvis-os/nod/install.sh
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT; ok=0; ko=0
t() { if eval "$2"; then echo "  ✓ $1"; ok=$((ok+1)); else echo "  ✗ $1"; ko=$((ko+1)); fi; }
cat > "$T/docker" <<'D'
#!/bin/bash
echo "$*" >> "$FAUX/appels"
case "$1" in images) cat "$FAUX/images" ;; rmi) [ "$2" != "nod-server:0.10.9" ] ;; esac
D
printf '#!/bin/bash\necho "Filesystem 1048576-blocks Used Available Capacity Mounted on"\necho "/dev/x 72000 1 $LIBRE 1%% /"\n' > "$T/df"
chmod +x "$T/docker" "$T/df"; export FAUX=$T PATH="$T:$PATH" LIBRE=5000
printf '%s\n' nod-{browser,server,workspace}:{0.10.6,0.10.9,0.11.1,0.11.4} nod-server:banc postgres:17-alpine 'node:<none>' autre-nod-server:0.10.6 > "$T/images"

s=$(bash "$M" menage 0.11.4 0.11.1); c=$?
t "les images des deux vieilles versions s'effacent, une par une" '[ $c = 0 ] && [ "$(grep -c "^rmi nod-[a-z]*:0\.10\.[69]$" "$T/appels")" = 6 ]'
t "la version neuve, celle d'avant et les autres outils restent" '[ "$(grep -c "^rmi " "$T/appels")" = 6 ]'
t "jamais de force, ni volume, ni conteneur" '! grep -qE -- " -f|--force|volume|system|container| rm " "$T/appels"'
t "une image en service est gardée, et c'est dit" 'printf "%s" "$s" | grep -q "gardée.*nod-server:0.10.9"'
: > "$T/appels"; bash "$M" menage >/dev/null; bash "$M" menage "" "n'importe" >/dev/null
t "sans version à garder : rien n'est effacé" '! grep -q "^rmi" "$T/appels"'
s=$(bash "$M" place 10000); c=$?
t "disque trop plein : refus, et c'est dit" '[ $c = 1 ] && printf "%s" "$s" | grep -q "5000 Mo libres"'
LIBRE=12000 bash "$M" place 10000 >/dev/null; c=$?
t "assez de place : on continue" '[ $c = 0 ]'
ligne() { grep -n -F "$1" "$I" | head -1 | cut -d: -f1; }
t "install.sh : ménage, puis place, avant la construction ; cache vidé après" '[ "$(ligne "menage-images.sh\" menage")" -lt "$(ligne "menage-images.sh\" place")" ] && [ "$(ligne "menage-images.sh\" place")" -lt "$(ligne "build -q")" ] && [ "$(ligne "build -q")" -lt "$(ligne "builder prune -f")" ]'
echo "Images de Nod : $ok passés, $ko en échec"; [ "$ko" = 0 ]
