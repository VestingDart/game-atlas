import { mount } from 'svelte';
import './ui/app.css';
import App from './ui/App.svelte';
import { atlas } from './ui/state.svelte';

const boot = document.getElementById('boot')!;
const bar = boot.querySelector('b')!;
const line = boot.querySelector('span')!;

atlas.onProgress = (done, all) => {
  bar.style.transform = `scaleX(${Math.max(0.02, done / all)})`;
  line.textContent = `${done} von ${all} Welten gezeichnet`;
};

try {
  await atlas.start(document.getElementById('scene') as HTMLCanvasElement);
  mount(App, { target: document.getElementById('ui')! });
  boot.classList.add('weg');
  setTimeout(() => boot.remove(), 900);
} catch (e) {
  console.error(e);
  line.textContent = 'Dein Browser kann die 3D-Karte nicht zeichnen. Der Atlas braucht WebGL 2: Schalte die Hardwarebeschleunigung ein oder nimm einen aktuellen Browser.';
}
