import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
const dir=await mkdtemp(join(tmpdir(),'engage-direct-'));
const client=new Client({name:'direct-acceptance',version:'2.0.0'});
const call=async(name,args={})=>{const r=await client.callTool({name,arguments:args});assert.ok(!r.isError,`${name} failed`);return r;};
try{
 await client.connect(new StdioClientTransport({command:process.execPath,args:['server.mjs'],env:{...process.env,MCP_WORKSPACE:dir,ENGAGE_STATE:join(dir,'state'),MCP_WRITE:'1',MCP_SHELL:'1',MCP_CODEX:'0',MCP_GUI:'0',MCP_BROWSER:'0'}}));
 await call('files_write',{path:'direct-check.txt',content:'DIRECT_MCP_OK'});
 assert.equal((await call('files_read',{path:'direct-check.txt'})).content[0].text,'DIRECT_MCP_OK');
 assert.equal((await client.callTool({name:'files_read',arguments:{path:'../../etc/passwd'}})).isError,true);
 assert.equal(JSON.parse((await call('terminal_exec',{command:'printf DIRECT_TERMINAL_OK'})).content[0].text).stdout,'DIRECT_TERMINAL_OK');
 const {id}=JSON.parse((await call('pty_start',{command:'/bin/zsh -f'})).content[0].text);
 await call('pty_input',{id,input:"printf 'DIRECT_%s\\n' PTY_OK\n"});
 let output='',offset=0;for(let i=0;i<10&&!output.includes('DIRECT_PTY_OK');i++){const result=JSON.parse((await call('pty_read',{id,offset,waitMs:1000})).content[0].text);output+=result.output;offset=result.nextOffset;}
 assert.match(output,/DIRECT_PTY_OK/);await call('pty_stop',{id});
 console.log('PASS: real MCP transport, file write/read, traversal denial, direct terminal and persistent PTY; Codex disabled.');
}finally{await client.close();await rm(dir,{recursive:true,force:true});}
