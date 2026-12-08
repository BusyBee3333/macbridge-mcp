import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
const c=new Client({name:'local-test',version:'0.1.0'});
await c.connect(new StdioClientTransport({command:process.execPath,args:['server.mjs'],env:{...process.env,MCP_CODEX:'1'}}));
try{const t=await c.listTools();const r=await c.callTool({name:'codex_list_threads',arguments:{limit:5}});if(r.isError)throw Error(JSON.stringify(r));console.log('Tool count:',t.tools.length);console.log('Thread count:',JSON.parse(r.content[0].text).threads.length);}finally{await c.close();}
