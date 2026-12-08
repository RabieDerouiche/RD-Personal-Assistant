// Une composition par script passé dans voix.mjs (src/minutage/<id>.json) ; le style vient du script.
import React, { useEffect, useState } from 'react';
import { registerRoot, Composition, AbsoluteFill, Audio, staticFile, delayRender, continueRender } from 'remotion';
import '@fontsource/fraunces/600.css';
import '@fontsource/fraunces/900.css';
import '@fontsource/fraunces/900-italic.css';
import '@fontsource/dm-sans/500.css';
import '@fontsource/dm-sans/700.css';
import '@fontsource/playfair-display/700.css';
import '@fontsource/playfair-display/900.css';
import '@fontsource/playfair-display/700-italic.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/700.css';
import '@fontsource/lilita-one/400.css';
import '@fontsource/rubik/500.css';
import '@fontsource/rubik/800.css';
import '@fontsource/unbounded/700.css';
import '@fontsource/unbounded/900.css';
import '@fontsource/space-grotesk/500.css';
import '@fontsource/space-grotesk/700.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/jetbrains-mono/700.css';
import { Boucle } from './commun';
import { Papier } from './styles/Papier';
import { Editorial } from './styles/Editorial';
import { Pop } from './styles/Pop';
import { Espace } from './styles/Espace';
import { Verre } from './styles/Verre';

const STYLES = { papier: Papier, editorial: Editorial, pop: Pop, espace: Espace, verre: Verre };
const POLICES = ['600 40px Fraunces', '900 40px Fraunces', 'italic 900 40px Fraunces', '500 40px "DM Sans"', '700 40px "DM Sans"', '700 40px "Playfair Display"', '900 40px "Playfair Display"', 'italic 700 40px "Playfair Display"', '500 40px Inter', '700 40px Inter', '400 40px "Lilita One"', '500 40px Rubik', '800 40px Rubik', '700 40px Unbounded', '900 40px Unbounded', '500 40px "Space Grotesk"', '700 40px "Space Grotesk"', '500 40px "JetBrains Mono"', '700 40px "JetBrains Mono"'];

const Short = ({ m }) => {
  const Corps = STYLES[m.style];
  const [attente] = useState(() => delayRender('polices'));
  useEffect(() => { Promise.all(POLICES.map((p) => document.fonts.load(p, 'éàçù0'))).then(() => document.fonts.ready).then(() => continueRender(attente)); }, [attente]);
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <Corps m={m} />
      <Boucle m={m}><Corps m={m} /></Boucle>
      <Audio src={staticFile(m.id + '.wav')} />
    </AbsoluteFill>
  );
};

const lot = require.context('./minutage', false, /\.json$/);
const Racine = () => lot.keys().map((k) => lot(k)).filter((m) => STYLES[m.style]).map((m) => (
  <Composition key={m.id} id={m.id} component={Short} defaultProps={{ m }} width={1080} height={1920} fps={m.ips} durationInFrames={m.images} />
));
registerRoot(Racine);
