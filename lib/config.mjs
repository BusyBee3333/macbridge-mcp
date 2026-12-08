import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {homedir} from 'node:os';
const config=process.env.ENGAGE_CONFIG||join(process.env.ENGAGE_STATE||join(homedir(),'Library/Application Support/MCP Engage Remote'),'config.json');
try{const c=JSON.parse(readFileSync(config,'utf8'));for(const [k,v] of Object.entries(c.env||{})){if(!/^(MCP_|ENGAGE_|CODEX_BIN$)/.test(k))throw Error('Unsupported config key '+k);if(process.env[k]===undefined)process.env[k]=String(v);}}catch(e){if(e.code!=='ENOENT')throw e;}
