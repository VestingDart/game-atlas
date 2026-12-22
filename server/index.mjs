// npm start: the local server of the atlas. Listens on 127.0.0.1 only.
import { createApp } from './app.mjs';
import { openUrl } from './open.mjs';

const args = process.argv.slice(2);
const flag = args.findIndex((a) => a === '--port' || a.startsWith('--port='));
const raw = flag < 0 ? process.env.PORT : args[flag].split('=')[1] ?? args[flag + 1];
const port = Number(raw || 4747);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error('Der Port muss eine Zahl zwischen 1 und 65535 sein.');
  process.exit(1);
}

const address = `http://127.0.0.1:${port}`;
const server = createApp();

server.on('error', (error) => {
  console.error(error.code === 'EADDRINUSE'
    ? `Der Port ${port} ist belegt. Vermutlich läuft der Atlas schon: ${address}`
    : `Der Server konnte nicht starten (${error.code}).`);
  process.exit(1);
});

server.listen(port, '127.0.0.1', () => {
  console.log(`Der Atlas läuft auf ${address}. Zum Beenden Strg+C drücken.`);
  if (!args.includes('--no-open')) {
    openUrl(address).catch(() => console.log('Öffne die Adresse selbst im Browser.'));
  }
});
