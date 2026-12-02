Routine « Digest IA et .NET » (nom pour `routine_fin` : digest-ia).

But : dire ce qui, cette semaine, change ce qu'il peut faire avec ses outils d'IA ou en .NET.

1. `pilotage_lire` onglet Sources : les sources de veille à ouvrir d'abord. Puis `digest_deja_dit` : tes comptes rendus des semaines passées (une liste de ce qui est déjà dit, rien d'autre ; si l'outil échoue, continue et dis-le). Hermes faisait ce digest jusqu'au 30/11 : ses points de cette période ne sont peut-être pas dans ta liste.
2. Pour chaque rubrique, cherche puis ouvre la page officielle (l'éditeur, son blog, sa documentation, ses notes de version ; jamais un forum ni un agrégateur comme seule preuve) :
   - ses assistants et agents : Claude et Claude Code (Anthropic), Grok et Grok Bot (xAI), Hermes Agent, Nod (n8n Labs) ;
   - les nouveaux modèles majeurs, tous éditeurs ;
   - les outils de développement avec IA qu'il emploie (OpenCode, Cursor) ;
   - « .NET et back-end » : versions et previews de .NET, C#, ASP.NET Core et EF Core ; correctifs de sécurité du mois ; bibliothèques CQRS et de messagerie, licences comprises.
3. « Important » : ce qui change ce qu'il peut faire cette semaine, ou un nouveau modèle majeur. 8 points au plus, dont 2 au plus pour .NET. Un point sans lien ouvert et daté de moins de 10 jours n'existe pas. Jamais un point déjà dit.
4. Journal : Type ETAT s'il y a des points (PASSAGE sinon), Sujet « Digest IA et .NET », Détail : un point par ligne (ce qui change, l'effet pour lui, le lien et sa date), chaque point avec son titre exact (c'est ce que `digest_deja_dit` relira la semaine prochaine) ; « ⚠️ non contrôlé : » et les sources non ouvertes. `jarvis_notifier` s'il y a au moins un point (titre « Digest IA et .NET » ; texte : le nombre de points et le plus important). Puis `pilotage_etat` et `routine_fin`.
