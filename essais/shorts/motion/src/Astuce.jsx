// Un Short « astuce du jour » en motion design : cinq scènes calées sur la voix (minutage.json).
import React, { useEffect, useState } from 'react';
import { AbsoluteFill, Audio, Sequence, continueRender, delayRender, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { evolvePath, getLength, getPointAtLength } from '@remotion/paths';
import { Check, Cpu, FileText, Hash, Info, Lock, Scale, Search, Split, Zap } from 'lucide-react';
import m from './minutage.json';

const C = { nuit: '#0B1020', encre: '#141A33', blanc: '#F5F7FF', gris: '#9AA4C7', lime: '#C6FF3D', corail: '#FF5C6C', violet: '#7C5CFF', or: '#FFD23F' };
const TITRE = 'Unbounded, sans-serif', TEXTE = '"Space Grotesk", sans-serif';
const borne = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' };
const img = (s) => Math.round(s * m.ips);

// Un ressort qui part à « delai » (en images) : 0 → 1.
const useRessort = (delai = 0, config = { damping: 13, stiffness: 170, mass: 0.8 }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig();
  return spring({ frame: f - delai, fps, config });
};

// ---------- Décor ---------------------------------------------------------------------------------------------------
const Fond = () => {
  const f = useCurrentFrame();
  const formes = [[130, 420, 90, 'rond'], [940, 300, 70, 'plus'], [880, 1180, 110, 'carre'], [160, 1330, 80, 'plus'], [560, 1700, 120, 'rond']];
  return (
    <AbsoluteFill style={{ background: `radial-gradient(1300px 1000px at ${30 + 12 * Math.sin(f / 70)}% ${12 + 6 * Math.cos(f / 90)}%, #232C66 0%, ${C.nuit} 62%)` }}>
      <AbsoluteFill style={{ opacity: 0.22, backgroundImage: 'linear-gradient(rgba(255,255,255,.5) 2px, transparent 2px), linear-gradient(90deg, rgba(255,255,255,.5) 2px, transparent 2px)', backgroundSize: '120px 120px', backgroundPosition: `${f * 0.9}px ${f * 1.4}px`, maskImage: 'radial-gradient(900px 1300px at 50% 45%, #000 0%, transparent 100%)', WebkitMaskImage: 'radial-gradient(900px 1300px at 50% 45%, #000 0%, transparent 100%)' }} />
      {formes.map(([x, y, t, genre], i) => {
        const dy = 26 * Math.sin(f / 38 + i * 1.7), rot = f * (i % 2 ? 0.5 : -0.4) + i * 30;
        const base = { position: 'absolute', left: x - t / 2, top: y - t / 2 + dy, width: t, height: t, opacity: 0.2, transform: `rotate(${rot}deg)` };
        if (genre === 'rond') return <div key={i} style={{ ...base, borderRadius: '50%', border: `8px solid ${C.violet}` }} />;
        if (genre === 'carre') return <div key={i} style={{ ...base, borderRadius: 18, border: `8px solid ${C.lime}` }} />;
        return (<div key={i} style={base}><div style={{ position: 'absolute', left: t / 2 - 5, top: 0, width: 10, height: t, background: C.corail, borderRadius: 5 }} /><div style={{ position: 'absolute', top: t / 2 - 5, left: 0, height: 10, width: t, background: C.corail, borderRadius: 5 }} /></div>);
      })}
    </AbsoluteFill>
  );
};

const Entete = () => {
  const f = useCurrentFrame(), s = useRessort(4);
  return (
    <>
      <div style={{ position: 'absolute', left: 60, right: 60, top: 70, height: 10, borderRadius: 10, background: 'rgba(255,255,255,.14)', overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${(100 * f) / m.images}%`, background: C.lime, borderRadius: 10 }} />
      </div>
      <div style={{ position: 'absolute', left: 60, top: 112, display: 'flex', alignItems: 'center', gap: 14, padding: '16px 26px 16px 20px', borderRadius: 18, background: C.lime, color: C.nuit, font: `700 30px ${TITRE}`, letterSpacing: '.04em', transform: `translateY(${(1 - s) * -160}px) rotate(${(1 - s) * -8}deg)` }}>
        <Zap size={34} strokeWidth={3} fill={C.nuit} /> ASTUCE DU JOUR
      </div>
    </>
  );
};

// Volets de couleur qui balaient l'écran à chaque changement de scène.
const Volets = () => {
  const f = useCurrentFrame();
  return m.scenes.slice(1).map((s, i) => {
    const b = img(s.t0), p = (f - (b - 8)) / 16;
    if (p <= 0 || p >= 1) return null;
    const x = (k) => interpolate(p - k * 0.1, [0, 0.5, 1], [-110, 0, 110], borne);
    return (
      <AbsoluteFill key={i}>
        <AbsoluteFill style={{ background: [C.violet, C.lime, C.corail, C.violet][i % 4], transform: `translateX(${x(0)}%) skewX(-8deg) scaleX(1.3)` }} />
        <AbsoluteFill style={{ background: C.nuit, transform: `translateX(${x(1)}%) skewX(-8deg) scaleX(1.3)` }} />
      </AbsoluteFill>
    );
  });
};

// ---------- Sous-titres : le groupe en cours, le mot dit dans un bloc de couleur ---------------------------------------
const Sous = () => {
  const f = useCurrentFrame(), { fps } = useVideoConfig(), t = f / fps;
  const g = m.groupes.find((x) => t >= x.t0 && t < x.t1);
  if (!g) return null;
  const entree = spring({ frame: f - img(g.t0), fps, config: { damping: 12, stiffness: 220, mass: 0.6 } });
  return (
    <div style={{ position: 'absolute', left: 50, right: 150, top: 1235, height: 230, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '10px 14px', transform: `scale(${0.8 + 0.2 * entree})`, opacity: Math.min(1, entree * 1.5) }}>
        {g.mots.map((w, i) => {
          const actif = t >= w.t0 && t < w.t1, dit = t >= w.t1;
          const pop = actif ? spring({ frame: f - img(w.t0), fps, config: { damping: 9, stiffness: 260, mass: 0.5 } }) : 1;
          return (
            <span key={i} style={{ font: `700 84px/1 ${TEXTE}`, textTransform: 'uppercase', letterSpacing: '-.01em', padding: '12px 20px 14px', borderRadius: 20, whiteSpace: 'nowrap', color: actif ? C.nuit : C.blanc, opacity: actif || dit ? 1 : 0.6, background: actif ? C.lime : 'transparent', textShadow: actif ? 'none' : '0 6px 0 rgba(0,0,0,.55), 0 0 28px rgba(0,0,0,.7)', transform: `scale(${actif ? 0.86 + 0.2 * pop : 1}) rotate(${actif ? -2 : 0}deg)` }}>{w.m}</span>
          );
        })}
      </div>
    </div>
  );
};

const Mention = () => {
  const f = useCurrentFrame(), fin = img(m.scenes[m.scenes.length - 1].t0);
  const o = interpolate(f, [20, 40, fin - 10, fin], [0, 0.72, 0.72, 0], borne);
  return (
    <div style={{ position: 'absolute', left: 60, right: 190, top: 1490, opacity: o, display: 'flex', gap: 14, alignItems: 'center', font: `500 28px/1.25 ${TEXTE}`, color: C.gris }}>
      <Info size={30} color={C.gris} style={{ flex: 'none' }} /> Mesuré sur notre projet. Chez toi, le résultat peut différer.
    </div>
  );
};

// ---------- Pièces communes ----------------------------------------------------------------------------------------
const Piece = ({ x, y, taille = 84, rot = 0, opacite = 1 }) => (
  <div style={{ position: 'absolute', left: x - taille / 2, top: y - taille / 2, width: taille, height: taille, borderRadius: '50%', background: `radial-gradient(circle at 35% 30%, #FFF2A8, ${C.or} 55%, #E0A800)`, border: `${taille * 0.07}px solid #B98200`, display: 'flex', alignItems: 'center', justifyContent: 'center', font: `700 ${taille * 0.5}px ${TEXTE}`, color: '#8A5E00', transform: `rotate(${rot}deg)`, opacity: opacite, boxShadow: '0 10px 24px rgba(0,0,0,.35)' }}>€</div>
);

const Puce = ({ x, y, taille, couleur, nom, etiquette, Icone = Cpu, choc = 0, apparition = 1, texteSombre = false }) => {
  const f = useCurrentFrame(), broche = taille * 0.09, e = 1 + 0.035 * Math.sin(f / 9) + 0.12 * choc;
  const broches = [0.22, 0.5, 0.78];
  return (
    <div style={{ position: 'absolute', left: x - taille / 2, top: y - taille / 2, width: taille, height: taille, transform: `scale(${apparition * e})`, opacity: Math.min(1, apparition * 2) }}>
      {broches.flatMap((p, i) => [
        <div key={'h' + i} style={{ position: 'absolute', left: taille * p - broche / 2, top: -broche * 1.5, width: broche, height: broche * 1.9, borderRadius: broche / 2, background: couleur, opacity: 0.75 }} />,
        <div key={'b' + i} style={{ position: 'absolute', left: taille * p - broche / 2, bottom: -broche * 1.5, width: broche, height: broche * 1.9, borderRadius: broche / 2, background: couleur, opacity: 0.75 }} />,
        <div key={'g' + i} style={{ position: 'absolute', top: taille * p - broche / 2, left: -broche * 1.5, height: broche, width: broche * 1.9, borderRadius: broche / 2, background: couleur, opacity: 0.75 }} />,
        <div key={'d' + i} style={{ position: 'absolute', top: taille * p - broche / 2, right: -broche * 1.5, height: broche, width: broche * 1.9, borderRadius: broche / 2, background: couleur, opacity: 0.75 }} />,
      ])}
      <div style={{ position: 'absolute', inset: 0, borderRadius: taille * 0.2, background: `linear-gradient(145deg, ${couleur}, color-mix(in srgb, ${couleur} 62%, #000))`, boxShadow: `0 0 ${taille * 0.5}px color-mix(in srgb, ${couleur} ${40 + 40 * choc}%, transparent), inset 0 0 0 ${taille * 0.03}px rgba(255,255,255,.35)`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Icone size={taille * 0.5} color={texteSombre ? C.nuit : C.blanc} strokeWidth={1.8} />
      </div>
      <div style={{ position: 'absolute', left: '50%', top: taille + broche * 2.4, transform: 'translateX(-50%)', whiteSpace: 'nowrap', textAlign: 'center' }}>
        <div style={{ font: `700 ${Math.max(30, taille * 0.115)}px ${TITRE}`, color: C.blanc, letterSpacing: '.02em' }}>{nom}</div>
        {etiquette ? <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, marginTop: 12, padding: '8px 18px', borderRadius: 999, background: 'rgba(255,255,255,.12)', border: `2px solid ${couleur}`, font: `700 28px ${TEXTE}`, color: C.blanc }}>{etiquette}</div> : null}
      </div>
    </div>
  );
};

const Tampon = ({ children, x, y, delai, couleur, taille = 96, rot = -6, sombre = true }) => {
  const s = useRessort(delai, { damping: 10, stiffness: 190, mass: 0.9 });
  const f = useCurrentFrame();
  if (f < delai) return null;
  return (
    <div style={{ position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) scale(${interpolate(s, [0, 1], [3, 1])}) rotate(${interpolate(s, [0, 1], [rot - 14, rot])}deg)`, opacity: Math.min(1, s * 3), padding: `${taille * 0.2}px ${taille * 0.42}px`, borderRadius: taille * 0.28, background: couleur, color: sombre ? C.nuit : C.blanc, font: `900 ${taille}px/1 ${TITRE}`, whiteSpace: 'nowrap', boxShadow: `${taille * 0.1}px ${taille * 0.1}px 0 rgba(0,0,0,.45)` }}>{children}</div>
  );
};

const Carte = ({ Icone, texte, couleur, style }) => (
  <div style={{ position: 'absolute', display: 'flex', alignItems: 'center', gap: 22, padding: '20px 30px 20px 20px', borderRadius: 30, background: C.blanc, color: C.nuit, font: `700 42px ${TEXTE}`, whiteSpace: 'nowrap', boxShadow: '0 18px 40px rgba(0,0,0,.4)', ...style }}>
    <div style={{ width: 78, height: 78, borderRadius: 20, background: couleur, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icone size={44} color={C.nuit} strokeWidth={2.6} /></div>
    {texte}
  </div>
);

// ---------- Scène 1 : l'accroche ------------------------------------------------------------------------------------
const Accroche = () => {
  const f = useCurrentFrame();
  const s = useRessort(2, { damping: 10, stiffness: 150, mass: 1 });
  const secousse = f < 16 ? Math.sin(f * 2.6) * (16 - f) * 1.6 : 0;
  const flash = interpolate(f, [0, 8], [0.85, 0], borne);
  const pieces = Array.from({ length: 18 }, (_, i) => {
    const a = (i / 18) * Math.PI * 2 + (i % 3) * 0.3, d = (300 + (i % 5) * 95) * spring({ frame: f - 3 - (i % 4), fps: 30, config: { damping: 16, stiffness: 90 } });
    const chute = Math.max(0, f - 22) ** 2 * 0.22;
    return <Piece key={i} x={540 + Math.cos(a) * d} y={640 + Math.sin(a) * d * 0.9 + chute} taille={64 + (i % 3) * 22} rot={f * (6 + (i % 4) * 3)} opacite={interpolate(f, [60, 85], [1, 0.35], borne)} />;
  });
  const bloc = (delai) => interpolate(f, [delai, delai + 9], [100, 0], { ...borne, easing: (x) => 1 - (1 - x) ** 3 });
  return (
    <AbsoluteFill style={{ transform: `translate(${secousse}px, ${secousse * 0.6}px)` }}>
      {pieces}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 380, textAlign: 'center', transform: `scale(${interpolate(s, [0, 1], [3.4, 1])}) rotate(${interpolate(s, [0, 1], [-20, -6])}deg)`, opacity: Math.min(1, s * 4) }}>
        <span style={{ font: `900 400px/1 ${TITRE}`, color: C.corail, textShadow: `14px 14px 0 ${C.blanc}, 28px 28px 0 rgba(0,0,0,.35)`, letterSpacing: '-.04em' }}>×10</span>
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 890, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18 }}>
        {[['TROP CHER ?', C.violet, C.blanc, 18, -3], ['TON AGENT IA', C.lime, C.nuit, 26, 2]].map(([txt, fond, coul, delai, rot], i) => (
          <div key={i} style={{ clipPath: `inset(0 ${bloc(delai)}% 0 0)`, transform: `rotate(${rot}deg)`, padding: '18px 40px 20px', borderRadius: 24, background: fond, color: coul, font: `900 ${i ? 62 : 96}px/1 ${TITRE}`, order: i ? 0 : 1, boxShadow: '12px 12px 0 rgba(0,0,0,.4)' }}>{txt}</div>
        ))}
      </div>
      <AbsoluteFill style={{ background: C.corail, opacity: flash }} />
    </AbsoluteFill>
  );
};

// ---------- Scène 2 : le problème -----------------------------------------------------------------------------------
const Probleme = ({ scene }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig();
  const taches = [[Search, 'chercher un fichier', C.lime], [FileText, 'lire un journal', C.or], [Hash, 'compter des lignes', C.corail]];
  const cx = 540, cy = 560, pas = 40, trajet = 30, t2 = img(scene.phrases[1].t0 - scene.t0);
  const arrivees = taches.map((_, i) => 10 + i * pas + trajet);
  const choc = Math.max(...arrivees.map((a) => (f >= a ? Math.max(0, 1 - (f - a) / 12) : 0)));
  const apparition = useRessort(0);
  return (
    <AbsoluteFill>
      {/* le tapis roulant */}
      <svg width="1080" height="1920" style={{ position: 'absolute' }}>
        <line x1="0" y1={cy} x2={cx - 220} y2={cy} stroke="rgba(255,255,255,.35)" strokeWidth="8" strokeDasharray="26 22" strokeDashoffset={-f * 5} strokeLinecap="round" />
      </svg>
      <Puce x={cx} y={cy} taille={380} couleur={C.violet} nom="GROS MODÈLE" choc={choc} apparition={apparition} />
      {taches.map(([Icone, texte, couleur], i) => {
        const p = interpolate(f, [10 + i * pas, 10 + i * pas + trajet], [0, 1], borne);
        if (p <= 0 || p >= 1) return null;
        const e = p * p;
        return <Carte key={i} Icone={Icone} texte={texte} couleur={couleur} style={{ left: interpolate(e, [0, 1], [-620, cx - 250]), top: cy - 60, transform: `scale(${interpolate(p, [0.6, 1], [1, 0.25], borne)}) rotate(${interpolate(p, [0.6, 1], [0, 12], borne)}deg)`, opacity: interpolate(p, [0.8, 1], [1, 0], borne) }} />;
      })}
      {/* les piles de pièces : chaque petite tâche coûte */}
      {arrivees.map((a, i) => Array.from({ length: 3 + i * 2 }, (_, k) => {
        const d = a + 4 + k * 3, s = spring({ frame: f - d, fps, config: { damping: 11, stiffness: 200, mass: 0.6 } });
        if (f < d) return null;
        return <Piece key={i + '-' + k} x={250 + i * 290 + (k % 2 ? 6 : -6)} y={interpolate(s, [0, 1], [cy + 60, 1175 - k * 24])} taille={92} rot={(k % 2 ? 8 : -6)} />;
      }))}
      <Tampon x={540} y={1010} delai={t2 + 14} couleur={C.corail} taille={92} sombre={false}>PRIX FORT</Tampon>
    </AbsoluteFill>
  );
};

// ---------- Scène 3 : l'astuce --------------------------------------------------------------------------------------
const Astuce3 = ({ scene }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig();
  const t2 = img(scene.phrases[1].t0 - scene.t0);
  const entree = 'M 0 700 L 300 700', haut = 'M 300 700 C 520 700, 480 450, 690 450', bas = 'M 300 700 C 520 700, 480 950, 690 950';
  const trace = interpolate(f, [8, 34], [0, 1], { ...borne, easing: (x) => 1 - (1 - x) ** 3 });
  const trait = (d, couleur) => { const e = evolvePath(trace, d); return <path d={d} fill="none" stroke={couleur} strokeWidth="10" strokeLinecap="round" strokeDasharray={e.strokeDasharray} strokeDashoffset={e.strokeDashoffset} />; };
  const sur = (d, p) => getPointAtLength(d, getLength(d) * p);
  // Un jeton parcourt l'entrée (40 % du temps) puis sa branche.
  const jeton = (Icone, couleur, depart, branche, cle) => {
    const p = interpolate(f, [depart, depart + 34], [0, 1], borne);
    if (p <= 0 || p >= 1) return null;
    const pt = p < 0.4 ? sur(entree, p / 0.4) : sur(branche, (p - 0.4) / 0.6);
    return (<div key={cle} style={{ position: 'absolute', left: pt.x - 46, top: pt.y - 46, width: 92, height: 92, borderRadius: 24, background: C.blanc, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: `0 0 0 6px ${couleur}, 0 14px 30px rgba(0,0,0,.45)`, transform: `scale(${interpolate(p, [0, 0.1, 0.9, 1], [0.3, 1, 1, 0.3])}) rotate(${Math.sin(p * 9) * 8}deg)` }}><Icone size={52} color={C.nuit} strokeWidth={2.6} /></div>);
  };
  const petits = [[Search, 40], [FileText, 62], [Hash, 84], [Search, 106]];
  const chocPetit = Math.max(...petits.map(([, d]) => (f >= d + 34 ? Math.max(0, 1 - (f - d - 34) / 12) : 0)));
  const dGros = t2 + 6, chocGros = f >= dGros + 34 ? Math.max(0, 1 - (f - dGros - 34) / 14) : 0;
  const sGros = useRessort(14), sPetit = useRessort(22), sAig = useRessort(10, { damping: 9, stiffness: 200 });
  return (
    <AbsoluteFill>
      <Tampon x={300} y={330} delai={2} couleur={C.lime} taille={74} rot={-5}>L’ASTUCE</Tampon>
      <svg width="1080" height="1920" style={{ position: 'absolute' }}>
        {trait(entree, 'rgba(255,255,255,.55)')}{trait(haut, C.violet)}{trait(bas, C.lime)}
      </svg>
      <Puce x={830} y={450} taille={230} couleur={C.violet} nom="GROS MODÈLE" etiquette={<><Scale size={28} /> décide</>} choc={chocGros} apparition={sGros} />
      <Puce x={830} y={950} taille={190} couleur={C.lime} nom="PETIT MODÈLE" etiquette={<><Lock size={26} /> lecture seule</>} choc={chocPetit} apparition={sPetit} texteSombre />
      {/* l'aiguillage */}
      <div style={{ position: 'absolute', left: 300 - 62, top: 700 - 62, width: 124, height: 124, borderRadius: 30, background: C.blanc, transform: `rotate(45deg) scale(${sAig})`, boxShadow: '0 16px 36px rgba(0,0,0,.45)' }} />
      <div style={{ position: 'absolute', left: 300 - 34, top: 700 - 34, transform: `scale(${sAig}) rotate(90deg)` }}><Split size={68} color={C.nuit} strokeWidth={2.6} /></div>
      {petits.map(([I, d], i) => jeton(I, C.lime, d, bas, 'p' + i))}
      {jeton(Scale, C.violet, dGros, haut, 'g')}
      {/* une seule pièce part du petit modèle, à chaque tâche */}
      {petits.map(([, d], i) => { const a = d + 34, p = interpolate(f, [a, a + 22], [0, 1], borne); return p > 0 && p < 1 ? <Piece key={'c' + i} x={830 + 150 * p} y={950 - 190 * Math.sin(p * Math.PI) + 60 * p} taille={46} rot={f * 14} opacite={1 - p * p} /> : null; })}
    </AbsoluteFill>
  );
};

// ---------- Scène 4 : la preuve -------------------------------------------------------------------------------------
const Preuve = ({ scene }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig();
  const t2 = img(scene.phrases[1].t0 - scene.t0), sol = 1130;
  const hG = 520 * spring({ frame: f - 8, fps, config: { damping: 15, stiffness: 70, mass: 1.2 } });
  const hP = 60 * spring({ frame: f - 22, fps, config: { damping: 9, stiffness: 160 } });
  const compte = Math.round(interpolate(hG, [0, 520], [0, 10]));
  const etiq = (txt, x, y, delai, couleur = C.blanc, fond = 'rgba(255,255,255,.12)') => { const s = spring({ frame: f - delai, fps, config: { damping: 10, stiffness: 200, mass: 0.6 } }); return f < delai ? null : <div style={{ position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) scale(${s}) rotate(${(1 - s) * 20}deg)`, padding: '14px 28px', borderRadius: 999, background: fond, border: `3px solid ${couleur}`, font: `700 38px ${TEXTE}`, color: couleur, whiteSpace: 'nowrap' }}>{txt}</div>; };
  const onde = interpolate(f, [t2 + 2, t2 + 26], [0, 1], borne);
  return (
    <AbsoluteFill>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 268, textAlign: 'center', font: `700 34px ${TITRE}`, letterSpacing: '.1em', color: C.gris, opacity: interpolate(f, [0, 12], [0, 1], borne) }}>MESURÉ SUR NOTRE PROJET</div>
      <div style={{ position: 'absolute', left: 110, right: 110, top: sol, height: 8, borderRadius: 8, background: 'rgba(255,255,255,.3)' }} />
      {/* la barre du gros modèle */}
      <div style={{ position: 'absolute', left: 200, top: sol - hG, width: 250, height: hG, borderRadius: '28px 28px 0 0', background: `linear-gradient(180deg, ${C.corail}, #B3243A)`, boxShadow: `0 0 80px color-mix(in srgb, ${C.corail} 45%, transparent)` }} />
      <div style={{ position: 'absolute', left: 200, width: 250, top: sol - hG - 150, textAlign: 'center', font: `900 120px/1 ${TITRE}`, color: C.corail }}>{compte}</div>
      <div style={{ position: 'absolute', left: 150, width: 350, top: sol + 26, textAlign: 'center', font: `700 36px ${TEXTE}`, color: C.blanc }}>gros modèle</div>
      {/* la barre du petit modèle */}
      <div style={{ position: 'absolute', left: 630, top: sol - hP, width: 250, height: hP, borderRadius: '20px 20px 0 0', background: `linear-gradient(180deg, ${C.lime}, #7FBF00)`, boxShadow: `0 0 80px color-mix(in srgb, ${C.lime} 45%, transparent)` }} />
      <div style={{ position: 'absolute', left: 630, width: 250, top: sol - hP - 150, textAlign: 'center', font: `900 120px/1 ${TITRE}`, color: C.lime, opacity: Math.min(1, hP / 30) }}>1</div>
      <div style={{ position: 'absolute', left: 580, width: 350, top: sol + 26, textAlign: 'center', font: `700 36px ${TEXTE}`, color: C.blanc }}>petit modèle</div>
      {etiq('même question', 755, 380, 46)}{etiq('même réponse', 755, 465, 60)}
      {/* le tampon ÷10 et son onde */}
      {onde > 0 && onde < 1 ? <div style={{ position: 'absolute', left: 540 - 500 * onde, top: 790 - 500 * onde, width: 1000 * onde, height: 1000 * onde, borderRadius: '50%', border: `${24 * (1 - onde)}px solid ${C.lime}`, opacity: 1 - onde }} /> : null}
      <Tampon x={540} y={790} delai={t2} couleur={C.lime} taille={215} rot={-8}>÷10</Tampon>
      {etiq('mais un peu plus lent', 755, 550, t2 + 10, C.gris, 'rgba(11,16,32,.85)')}
    </AbsoluteFill>
  );
};

// ---------- Scène 5 : à toi --------------------------------------------------------------------------------------------
const Fin = ({ scene }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig();
  const ph = scene.phrases[0], t2 = img(ph.t0 - scene.t0 + (ph.t1 - ph.t0) * 0.4); // « Teste sur une vraie tâche » : vers 40 % de la phrase
  const s = useRessort(2, { damping: 14, stiffness: 120 });
  const lignes = ['Un agent en lecture seule', 'Le petit modèle pour chercher', 'Le gros modèle pour décider'];
  const av = spring({ frame: f - 6, fps, config: { damping: 12, stiffness: 160 } });
  return (
    <AbsoluteFill>
      {/* l'avertissement, en grand */}
      <div style={{ position: 'absolute', left: 70, right: 70, top: 262, padding: '26px 30px', borderRadius: 30, background: 'rgba(255,255,255,.08)', border: `3px solid ${C.or}`, display: 'flex', gap: 22, alignItems: 'center', transform: `scale(${av}) rotate(${(1 - av) * -6}deg)` }}>
        <Info size={62} color={C.or} style={{ flex: 'none' }} />
        <div style={{ font: `700 40px/1.18 ${TEXTE}`, color: C.blanc }}>Résultat variable selon ton projet et ton installation.</div>
      </div>
      <div style={{ position: 'absolute', left: 70, right: 70, top: 500, padding: '44px 44px 30px', borderRadius: 46, background: C.blanc, color: C.nuit, transform: `translateY(${(1 - s) * 900}px) rotate(${(1 - s) * 6}deg)`, boxShadow: '0 30px 80px rgba(0,0,0,.5)' }}>
        <div style={{ font: `900 54px/1 ${TITRE}`, marginBottom: 34 }}>À TESTER<br />CHEZ TOI</div>
        {lignes.map((l, i) => {
          const d = t2 - 6 + i * 13, c = spring({ frame: f - d, fps, config: { damping: 9, stiffness: 220, mass: 0.6 } });
          return (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 24, padding: '20px 0', borderTop: '3px solid rgba(11,16,32,.1)' }}>
              <div style={{ width: 74, height: 74, borderRadius: '50%', background: f >= d ? C.lime : 'rgba(11,16,32,.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${f >= d ? 0.6 + 0.4 * c : 1})`, flex: 'none' }}>{f >= d ? <Check size={46} color={C.nuit} strokeWidth={4} /> : null}</div>
              <div style={{ font: `700 44px/1.1 ${TEXTE}` }}>{l}</div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

const SCENES = { accroche: Accroche, probleme: Probleme, astuce: Astuce3, preuve: Preuve, fin: Fin };

export const Astuce = () => {
  const [attente] = useState(() => delayRender('polices'));
  useEffect(() => {
    Promise.all([document.fonts.load('900 100px Unbounded'), document.fonts.load('700 100px Unbounded'), document.fonts.load('700 100px "Space Grotesk"'), document.fonts.load('500 100px "Space Grotesk"')])
      .then(() => document.fonts.ready).then(() => continueRender(attente));
  }, [attente]);
  return (
    <AbsoluteFill style={{ background: C.nuit }}>
      <Fond />
      {m.scenes.map((s, i) => { const S = SCENES[s.nom]; return (<Sequence key={i} from={img(s.t0)} durationInFrames={Math.max(1, img(s.t1) - img(s.t0))}><S scene={s} /></Sequence>); })}
      <Volets />
      <Entete />
      <Mention />
      <Sous />
      <Audio src={staticFile('voix.wav')} />
    </AbsoluteFill>
  );
};
