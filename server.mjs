import './lib/config.mjs';
import {StdioServerTransport} from '@modelcontextprotocol/sdk/server/stdio.js';
import {createServer} from './lib/factory.mjs';
const {server,registry}=createServer();
await server.connect(new StdioServerTransport());
let closing=false;async function close(){if(closing)return;closing=true;await registry.close();await server.close();process.exit(0);}
process.on('SIGTERM',close);process.on('SIGINT',close);process.stdin.on('end',close);
