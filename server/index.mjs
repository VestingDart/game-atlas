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
const open = async () => {
  if (!args.includes('--no-open')) await openUrl(address).catch(() => console.log('Öffne die Adresse selbst im Browser.'));
};
const server = createApp();

/** Someone double-clicked twice: the atlas on that port is this one, so just show it. */
async function alreadyHere() {
  try {
    const status = await (await fetch(`${address}/api/status`, { signal: AbortSignal.timeout(3000) })).json();
    return typeof status.version === 'string' && 'steam' in status;
  } catch {
    return false;
  }
}

server.on('error', async (error) => {
  if (error.code === 'EADDRINUSE' && await alreadyHere()) {
    console.log(`Der Atlas läuft schon auf ${address}.`);
    return open();
  }
  console.error(error.code === 'EADDRINUSE'
    ? `Der Port ${port} ist von einem anderen Programm belegt. Mit --port 4748 nimmt der Atlas einen anderen.`
    : `Der Server konnte nicht starten (${error.code}).`);
  process.exit(1);
});

server.listen(port, '127.0.0.1', () => {
  console.log(`Der Atlas läuft auf ${address}. Zum Beenden Strg+C drücken.`);
  void open();
});

process.on('SIGINT', () => process.exit(0));
