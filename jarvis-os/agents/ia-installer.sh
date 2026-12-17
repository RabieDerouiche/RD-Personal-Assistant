#!/usr/bin/env bash
# JARVIS OS 0.201.1 — pose la bascule d'IA de l'écosystème et le partage de la connexion (root, depuis /root/rd, relançable) :
#   sudo bash /root/rd/jarvis-os/agents/ia-installer.sh           pose (ou met à jour) la commande, ses unités et /var/lib/jarvis-ia
#   sudo bash /root/rd/jarvis-os/agents/ia-installer.sh etat      ce qui est posé, le dernier état écrit
#   sudo bash /root/rd/jarvis-os/agents/ia-installer.sh retirer   retire la commande et ses unités (le dossier et le choix restent)
set -euo pipefail
ICI="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"; R="${IA_RACINE:-}"
dire() { printf '[ia] %s\n' "$*"; }
[ -n "$R" ] || [ "$(id -u)" = 0 ] || { dire "à lancer par root."; exit 1; }
case "$ICI" in /opt/rd/*) dire "les kits se lancent depuis /root/rd, jamais depuis /opt/rd."; exit 1 ;; esac
lancer() { if [ -n "$R" ]; then printf 'SIMULÉ : %s\n' "$*"; else "$@"; fi; }
case "${1:-poser}" in
  poser)
    id jarvis >/dev/null 2>&1 || [ -n "$R" ] || { dire "l'utilisateur jarvis n'existe pas."; exit 1; }
    install -d -m 0755 "$R/var/lib/jarvis-ia" "$R/usr/local/sbin" "$R/etc/systemd/system"
    [ -n "$R" ] || chown jarvis:jarvis /var/lib/jarvis-ia
    install -m 0755 "$ICI/ia-basculer" "$R/usr/local/sbin/ia-basculer"
    install -m 0755 "$ICI/ia-partager" "$R/usr/local/sbin/ia-partager"
    install -m 0644 "$ICI/ia-basculer.path" "$ICI/ia-basculer.service" "$R/etc/systemd/system/"
    # 0.201.1 : le partage. /etc/jarvis-ia (le jeton de Claude pour les services) et /var/lib/ia-partage (sa mémoire) : root seul ;
    # /var/lib/jarvis-ia/secret : à jarvis seul (le jeton qu'il a vérifié ; root le lit en tant que jarvis)
    install -d -m 0700 "$R/etc/jarvis-ia" "$R/var/lib/ia-partage"
    install -d -m 0700 "$R/var/lib/jarvis-ia/secret"; [ -n "$R" ] || chown jarvis:jarvis /var/lib/jarvis-ia/secret
    # leur jeton Claude, par systemd (le « - » : sans fichier, rien ne change). La mémoire a le sien (memoire.env : sa variable à elle,
    # posée seulement quand elle est sur Claude)
    for s in memoire:memoire.env panier:claude.env; do
      u="${s%%:*}"; [ -n "$R" ] || systemctl cat "$u.service" >/dev/null 2>&1 || continue
      install -d -m 0755 "$R/etc/systemd/system/$u.service.d"
      printf '# JARVIS OS 0.201.2 (ia-installer.sh) : le jeton de Claude partagé par JARVIS\n[Service]\nEnvironmentFile=-/etc/jarvis-ia/%s\n' "${s#*:}" > "$R/etc/systemd/system/$u.service.d/ia-partage.conf"
    done
    # le durcissement de jarvis.service (hors dépôt) ne laisse écrire qu'ailleurs : ce dossier s'ajoute (oublié au déploiement du 17/12)
    install -d -m 0755 "$R/etc/systemd/system/jarvis.service.d"
    # 0.201.2 : Codex isole chaque tâche dans un bac à sable (bubblewrap), qui crée ses espaces de noms : le durcissement les interdisait
    # (« RestrictNamespaces=true », essai du 17/12/2026 : « bwrap: No permissions to create a new namespace »). Ce fichier, lu après
    # hardening.conf, remet la liste à zéro puis autorise ces espaces de noms à JARVIS ; ses autres protections ne changent pas.
    printf '# JARVIS OS 0.201.2 (ia-installer.sh) : JARVIS écrit son choix et son jeton vérifié ici ; le bac à sable de Codex\n[Service]\nReadWritePaths=-/var/lib/jarvis-ia\nRestrictNamespaces=\nRestrictNamespaces=user mnt pid net ipc uts cgroup\n' > "$R/etc/systemd/system/jarvis.service.d/ia.conf"
    # la surveillance suit aussi la connexion de JARVIS (un jeton renouvelé repart aussitôt vers les autres)
    HJ="$( [ -n "$R" ] && echo "$R/home/jarvis" || getent passwd jarvis | cut -d: -f6 )"; HJ="${HJ#$R}"
    install -d -m 0755 "$R/etc/systemd/system/ia-basculer.path.d"
    printf '# JARVIS OS 0.201.1 (ia-installer.sh) : la connexion de JARVIS\n[Path]\nPathChanged=/var/lib/jarvis-ia/secret/claude.jeton\nPathChanged=%s/.codex/auth.json\nPathChanged=%s/.gemini/antigravity-cli/antigravity-oauth-token\nPathChanged=%s/.config/antigravity/credential-user-scope\n' "$HJ" "$HJ" "$HJ" > "$R/etc/systemd/system/ia-basculer.path.d/partage.conf"
    lancer systemctl daemon-reload; lancer systemctl enable --now ia-basculer.path
    # un passage tout de suite (le choix n'a peut-être pas changé depuis la version d'avant : la surveillance ne se réveillerait pas)
    [ -f "$R/var/lib/jarvis-ia/ecosysteme.json" ] && lancer systemctl start ia-basculer.service || true
    dire "Posé. JARVIS écrit son choix dans /var/lib/jarvis-ia/ecosysteme.json au prochain redémarrage (systemctl restart jarvis), puis à chaque choix." ;;
  etat)
    dire "commande : $( [ -x "$R/usr/local/sbin/ia-basculer" ] && echo posée || echo absente ) ; surveillance : $(systemctl is-active ia-basculer.path 2>/dev/null || echo inconnue)"
    [ -f "$R/var/lib/jarvis-ia/etat.json" ] && cat "$R/var/lib/jarvis-ia/etat.json" || dire "aucun état écrit."
    [ -f "$R/var/lib/jarvis-ia/partage.json" ] && cat "$R/var/lib/jarvis-ia/partage.json" || dire "aucun partage écrit." ;;
  retirer)
    lancer systemctl disable --now ia-basculer.path || true
    rm -f "$R/usr/local/sbin/ia-basculer" "$R/usr/local/sbin/ia-partager" "$R/etc/systemd/system/ia-basculer.path" "$R/etc/systemd/system/ia-basculer.service" \
      "$R/etc/systemd/system/ia-basculer.path.d/partage.conf" "$R/etc/systemd/system/memoire.service.d/ia-partage.conf" "$R/etc/systemd/system/panier.service.d/ia-partage.conf" \
      "$R/etc/systemd/system/jarvis.service.d/ia.conf"
    dire "Le jeton partagé reste dans /etc/jarvis-ia (root) : « rm -r /etc/jarvis-ia » pour l'effacer aussi ; les copies dans les comptes restent jusqu'à leur prochaine connexion."
    lancer systemctl daemon-reload; dire "Retiré (le dossier /var/lib/jarvis-ia et le dernier choix restent)." ;;
  *) dire "usage : ia-installer.sh [poser|etat|retirer]"; exit 2 ;;
esac
