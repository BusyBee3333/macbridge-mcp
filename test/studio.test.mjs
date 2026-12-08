import {test,after} from 'node:test';import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,rm,symlink} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';import {InMemoryTransport} from '@modelcontextprotocol/sdk/inMemory.js';
const dir=await mkdtemp(join(tmpdir(),'engage-studio-'));process.env.MCP_WORKSPACE=dir;process.env.ENGAGE_STATE=join(dir,'state');
const {createServer}=await import('../lib/factory.mjs');const {context}=await import('../lib/core.mjs');const {server,registry}=createServer();const client=new Client({name:'studio-test',version:'1'});const [a,b]=InMemoryTransport.createLinkedPair();await server.connect(a);await client.connect(b);
after(async()=>{await client.close();await server.close();await registry.close();await rm(dir,{recursive:true,force:true});});
test('studio tools expose UI resource and reusable data; private HTML is outside model summary',async()=>{
 await mkdir(join(dir,'upwork-deliverables/sample'),{recursive:true});await writeFile(join(dir,'upwork-deliverables/sample/brief.json'),JSON.stringify({title:'Sample job',source:'Synthetic test',outcome:'Book a lead'}));await writeFile(join(dir,'upwork-deliverables/sample/index.html'),'<button>DEMO_PAYLOAD</button>');await writeFile(join(dir,'upwork-deliverables/sample/PROPOSAL.md'),'DRAFT_PAYLOAD');
 const tools=(await client.listTools()).tools;const open=tools.find(t=>t.name==='studio_open');assert.equal(open.annotations.readOnlyHint,true);assert.equal(open._meta.ui.resourceUri,'ui://engage/studio/v1.html');assert.ok(!tools.find(t=>t.name==='studio_read')._meta.ui.resourceUri);
 const result=await client.callTool({name:'studio_open',arguments:{project:'sample'}});assert.ok(!result.isError,JSON.stringify(result));assert.equal(result.structuredContent.selected.title,'Sample job');assert.match(result._meta.studio.html,/DEMO_PAYLOAD/);assert.equal(result._meta.studio.documents['PROPOSAL.md'],'DRAFT_PAYLOAD');assert.ok(!JSON.stringify(result.structuredContent).includes('DEMO_PAYLOAD'));
 const resource=await client.readResource({uri:open._meta.ui.resourceUri});assert.equal(resource.contents[0].mimeType,'text/html;profile=mcp-app');assert.match(resource.contents[0].text,/Upwork Studio/);assert.ok(resource.contents[0].text.includes('<script type="module">'));
});
test('studio respects scope, path bounds, errors and the current saved file',async()=>{
 assert.equal((await registry.call('studio_open',{project:'../outside'})).isError,true);assert.equal((await registry.call('studio_visual',{path:'/etc/passwd'})).isError,true);
 await symlink('/etc/passwd',join(dir,'escape.html'));assert.equal((await registry.call('studio_visual',{path:'escape.html'})).isError,true);
 await context.run({scopes:[]},async()=>assert.equal((await registry.call('studio_open',{})).isError,true));
 await writeFile(join(dir,'upwork-deliverables/sample/PROPOSAL.md'),'CHANGED_DRAFT');const fresh=await registry.call('studio_read',{project:'sample'});assert.equal(fresh._meta.studio.documents['PROPOSAL.md'],'CHANGED_DRAFT');assert.equal((await registry.call('studio_read',{project:'missing'})).isError,true);
 const visual=await registry.call('studio_visual',{path:'upwork-deliverables/sample/index.html',title:'Sample visual'});assert.equal(visual.structuredContent.selected.title,'Sample visual');assert.equal(visual._meta.studio.visualOnly,true);
});
