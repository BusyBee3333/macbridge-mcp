import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp,writeFile,rm,mkdir,readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {randomBytes,createHash} from 'node:crypto';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js';
test('authenticated HTTP: no-auth denial, scopes, session ownership, bounded session churn and revocation',{timeout:20000},async()=>{
 const dir=await mkdtemp(join(tmpdir(),'engage-http-')),port=48970+Math.floor(Math.random()*100),url=new URL(`http://127.0.0.1:${port}/mcp`),token=randomBytes(32).toString('hex'),other=randomBytes(32).toString('hex');const hash=t=>createHash('sha256').update(t).digest('hex');
 const records=[{id:'reader',hash:hash(token),scopes:['files.read']},{id:'other',hash:hash(other),scopes:['files.read']}];await writeFile(join(dir,'credentials.json'),JSON.stringify(records));
 const child=spawn(process.execPath,['http-server.mjs'],{cwd:new URL('..',import.meta.url),env:{PATH:process.env.PATH,HOME:process.env.HOME,ENGAGE_STATE:dir,ENGAGE_CONFIG:join(dir,'no-config'),ENGAGE_PORT:String(port),MCP_WORKSPACE:dir,MCP_WRITE:'1',MCP_SHELL:'1'},stdio:'ignore'});const c=new Client({name:'auth-test',version:'1'});let t;
 try{
  for(let i=0;i<100;i++){try{await fetch(url);break;}catch{await new Promise(ok=>setTimeout(ok,30));}}
  assert.equal((await fetch(url)).status,401);assert.equal((await fetch(url,{headers:{Authorization:'Bearer '+token,Origin:'https://untrusted.example'}})).status,403);
  t=new StreamableHTTPClientTransport(url,{requestInit:{headers:{Authorization:'Bearer '+token}}});await c.connect(t);const list=await c.listTools();assert.ok(list.tools.length>=100);assert.ok(!(await c.callTool({name:'files_list',arguments:{}})).isError);assert.equal((await c.callTool({name:'files_write',arguments:{path:'denied',content:'no'}})).isError,true);
  assert.equal((await fetch(url,{headers:{Authorization:'Bearer '+other,'Mcp-Session-Id':t.sessionId,Accept:'text/event-stream'}})).status,403);
  // ChatGPT can initialize a fresh MCP session per invocation. Idle sessions must
  // be reclaimed without removing the bounded pool or invalidating shared PTYs.
  for(let i=0;i<36;i++){const response=await fetch(url,{method:'POST',headers:{Authorization:'Bearer '+other,'Content-Type':'application/json',Accept:'application/json, text/event-stream'},body:JSON.stringify({jsonrpc:'2.0',id:i+10,method:'initialize',params:{protocolVersion:'2025-03-26',capabilities:{},clientInfo:{name:'session-churn',version:'1'}}})});assert.equal(response.status,200);await response.text();}
  assert.equal((await fetch(url,{headers:{Authorization:'Bearer '+token,'Mcp-Session-Id':t.sessionId,Accept:'text/event-stream'}})).status,404);
  records[0].revoked=true;await writeFile(join(dir,'credentials.json'),JSON.stringify(records));assert.equal((await fetch(url,{headers:{Authorization:'Bearer '+token}})).status,401);
 }finally{await c.close().catch(()=>{});child.kill();await new Promise(ok=>child.once('exit',ok));await rm(dir,{recursive:true,force:true});}
});
