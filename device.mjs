// SSH deployment entry point: keep private runtime state beside this deployment,
// including on an external volume. Never commit .state/.
import {fileURLToPath} from 'node:url';
process.env.ENGAGE_STATE ||= fileURLToPath(new URL('./.state',import.meta.url));
await import('./server.mjs');
