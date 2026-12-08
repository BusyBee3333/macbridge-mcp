import {chmod} from 'node:fs/promises';
// node-pty 1.1.0 ships the prebuilt helper without its executable bit.
await chmod(new URL(`../node_modules/node-pty/prebuilds/${process.platform}-${process.arch}/spawn-helper`,import.meta.url),0o755);
