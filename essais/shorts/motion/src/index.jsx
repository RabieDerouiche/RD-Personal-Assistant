import { registerRoot, Composition } from 'remotion';
import '@fontsource/unbounded/700.css';
import '@fontsource/unbounded/900.css';
import '@fontsource/space-grotesk/500.css';
import '@fontsource/space-grotesk/700.css';
import { Astuce } from './Astuce';
import minutage from './minutage.json';

const Racine = () => (
  <Composition id="Astuce" component={Astuce} width={1080} height={1920} fps={minutage.ips} durationInFrames={minutage.images} />
);
registerRoot(Racine);
