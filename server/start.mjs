// What the start files run: checks Node, fetches the parts once, builds the interface when it is missing or older
// than its sources, then starts the server. All of it lives here and not in the start files, so that Windows, macOS
// and Linux go the same way. Old Node versions have to get as far as the first message, hence the plain syntax.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { needsBuild, needsParts, tooOld } from './ready.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

function stop(message) {
  console.error(`\n${message}`);
  process.exit(1);
}

/** Through the shell, because npm is a script and not a program under Windows. Only fixed commands come in here. */
function run(command, failed) {
  if (spawnSync(command, { cwd: ROOT, stdio: 'inherit', shell: true }).status !== 0) stop(failed);
}

if (tooOld(process.versions.node)) {
  stop(`Der Atlas braucht Node.js 22.18 oder neuer, hier läuft ${process.versions.node}. Hol dir die neue Fassung unter https://nodejs.org und starte dann noch einmal.`);
}
if (needsBuild(ROOT)) {
  if (needsParts(ROOT)) {
    console.log('Beim ersten Start werden die Bausteine geladen. Das dauert einen Moment.');
    run('npm install --no-fund --no-audit', 'Das Laden ist fehlgeschlagen. Prüf deine Internetverbindung und starte noch einmal.');
  }
  console.log('Die Oberfläche wird gebaut.');
  run('npm run build', 'Das Bauen ist fehlgeschlagen. Die Meldung darüber sagt, woran es liegt.');
}
import('./index.mjs').catch((error) => stop(`Der Atlas konnte nicht starten: ${error.message}`));
