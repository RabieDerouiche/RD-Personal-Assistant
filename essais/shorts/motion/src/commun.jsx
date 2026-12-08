// Pièces communes aux cinq styles : temps, ressorts lents, sous-titres, mention, boucle de fin.
import React from 'react';
import { AbsoluteFill, Easing, Freeze, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';

export const borne = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' };
// Rythme posé : un mouvement met entre 0,7 et 1 seconde à se poser (le premier essai allait trop vite).
export const LENT = { damping: 200, stiffness: 55, mass: 1 }; // sans rebond
export const DOUX = { damping: 15, stiffness: 70, mass: 1 }; // un seul petit rebond
export const POSE = { damping: 22, stiffness: 120, mass: 1 }; // un objet qui se pose

export const useRessort = (delai = 0, config = LENT) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig();
  return spring({ frame: f - delai, fps, config });
};
// Interpolation bornée, adoucie aux deux bouts.
export const entre = (f, a, b, x = 0, y = 1, e = Easing.inOut(Easing.cubic)) => interpolate(f, [a, b], [x, y], { ...borne, easing: e });

// Les images où commence chaque phrase d'une scène (repère local à la scène), et sa fin.
export const reperes = (scene, ips) => ({
  p: scene.phrases.map((x) => Math.round((x.t0 - scene.t0) * ips)),
  q: scene.phrases.map((x) => Math.round((x.t1 - scene.t0) * ips)),
  fin: Math.round((scene.t1 - scene.t0) * ips),
});

// Un bloc qui arrive doucement (glisse et se révèle), sans jamais sauter.
export const Arrive = ({ delai = 0, dx = 0, dy = 36, config = LENT, echelle = 1, style, children }) => {
  const r = useRessort(delai, config);
  return <div style={{ ...style, opacity: Math.min(1, r * 1.4), transform: `${style?.transform || ''} translate(${dx * (1 - r)}px, ${dy * (1 - r)}px) scale(${echelle + (1 - echelle) * r})` }}>{children}</div>;
};

// Sous-titres : le groupe en cours ; le mot dit est surligné. L'entrée est un fondu court, pas un saut.
export const Sous = ({ m, haut = 1240, hauteur = 220, police, taille = 78, graisse = 700, couleur = '#fff', actif = { fond: '#000', texte: '#fff' }, ombre = 'none', casse = 'uppercase', rayon = 16, contour, gauche = 50, droite = 150, penche = 0, souligne = false }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig(), t = f / fps;
  const g = m.groupes.find((x) => t >= x.t0 && t < x.t1);
  if (!g) return null;
  const k = f - Math.round(g.t0 * fps), o = entre(k, 0, 5), y = (1 - entre(k, 0, 8)) * 14;
  return (
    <div style={{ position: 'absolute', left: gauche, right: droite, top: haut, height: hauteur, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: `${taille * 0.12}px ${taille * 0.14}px`, opacity: o, transform: `translateY(${y}px) rotate(${penche}deg)` }}>
        {g.mots.map((w, i) => {
          const a = t >= w.t0 && t < w.t1, dit = t >= w.t1;
          return (
            <span key={i} style={{ font: `${graisse} ${taille}px/1 ${police}`, textTransform: casse, padding: `${taille * 0.13}px ${taille * 0.22}px ${taille * 0.16}px`, borderRadius: rayon, whiteSpace: 'nowrap', color: a && !souligne ? actif.texte : couleur, opacity: a || dit ? 1 : 0.62, background: a && !souligne ? actif.fond : 'transparent', boxShadow: a && souligne ? `inset 0 -${taille * 0.1}px 0 ${actif.fond}` : 'none', textShadow: a && !souligne ? 'none' : ombre, WebkitTextStroke: contour && !(a && !souligne) ? contour : undefined, paintOrder: 'stroke fill' }}>{w.m}</span>
          );
        })}
      </div>
    </div>
  );
};

// La mention permanente, dite aussi à la fin du script : le résultat dépend du projet de chacun.
export const Mention = ({ m, texte = 'Mesuré sur notre projet. Chez toi, le résultat peut différer.', haut = 1482, style }) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [18, 40, m.images - 24, m.images - 12], [0, 1, 1, 0], borne);
  return <div style={{ position: 'absolute', left: 60, right: 190, top: haut, ...style, opacity: o * (style?.opacity ?? 0.7) }}>{texte}</div>;
};

// Boucle : sur les dernières images, la toute première image revient en fondu. Quand YouTube relance le Short,
// la fin et le début sont la même image, et la dernière phrase du script se termine par la première.
export const Boucle = ({ m, duree = 12, children }) => {
  const f = useCurrentFrame();
  if (f < m.images - duree) return null;
  return <AbsoluteFill style={{ opacity: entre(f, m.images - duree, m.images - 2) }}><Freeze frame={0}>{children}</Freeze></AbsoluteFill>;
};

// Petit balancement lent et continu (un personnage qui respire, un objet qui flotte).
export const flotte = (f, periode = 150, ampli = 1, phase = 0) => Math.sin((f / periode) * Math.PI * 2 + phase) * ampli;
// Clignement : les yeux se ferment 4 images toutes les ~3,5 secondes.
export const cligne = (f, tous = 105, decal = 0) => { const k = (f + decal) % tous; return k < 2 ? 1 - k / 2 : k < 4 ? (k - 2) / 2 : 1; };

// Une scène entre et sort en fondu glissé, lentement ; la dernière ne sort pas (la boucle s'en charge).
// La première scène n'entre pas : la toute première image doit déjà être complète (accroche, vignette, retour de boucle).
const Premiere = React.createContext(false);
export const Scene = ({ fin, sortie = true, dy = 30, style, children }) => {
  const f = useCurrentFrame(), premiere = React.useContext(Premiere);
  const o = Math.min(premiere ? 1 : entre(f, 0, 12), sortie ? 1 - entre(f, fin - 10, fin - 1) : 1), y = premiere ? 0 : (1 - entre(f, 0, 16)) * dy;
  return <AbsoluteFill style={{ opacity: o, transform: `translateY(${y}px)`, ...style }}>{children}</AbsoluteFill>;
};
// Les scènes d'un Short, chacune dans sa séquence.
export const Scenes = ({ m, table }) => m.scenes.map((s, i) => {
  const Scn = table[s.nom], de = Math.round(s.t0 * m.ips);
  return <Sequence key={i} from={de} durationInFrames={Math.round(s.t1 * m.ips) - de}><Premiere.Provider value={i === 0}><Scn scene={s} m={m} /></Premiere.Provider></Sequence>;
});
