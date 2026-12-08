import './lib/config.mjs';
import http from 'node:http';
import {StreamableHTTPServerTransport} from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import {createHash,randomUUID,timingSafeEqual} from 'node:crypto';
import {createServer,createRegistry} from './lib/factory.mjs';
import {fs,join,state,context} from './lib/core.mjs';
const sessions=new Map(),registry=createRegistry(),port=Number(process.env.ENGAGE_PORT||48765);
async function authenticate(req){const h=req.headers.authorization||'';if(!h.startsWith('Bearer '))return null;const hash=createHash('sha256').update(h.slice(7)).digest('hex');const records=JSON.parse(await fs.readFile(join(state,'credentials.json'),'utf8'));return records.find(r=>!r.revoked&&(!r.expiresAt||Date.parse(r.expiresAt)>Date.now())&&typeof r.hash==='string'&&r.hash.length===64&&timingSafeEqual(Buffer.from(r.hash,'hex'),Buffer.from(hash,'hex')));}
function fail(res,status,message){res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify({error:message}));}
const httpServer=http.createServer(async(req,res)=>{
 try{
  if(req.headers.host!==`127.0.0.1:${port}`&&req.headers.host!==`localhost:${port}`)return fail(res,403,'Host rejected');
  if(req.headers.origin)return fail(res,403,'Browser-origin requests rejected');
  if(req.url!=='/mcp')return fail(res,404,'Not found');
  const credential=await authenticate(req);if(!credential)return fail(res,401,'Authentication required');
  if(!['GET','POST','DELETE'].includes(req.method))return fail(res,405,'Method not allowed');
  let body;
  if(req.method==='POST'){if(!(req.headers['content-type']||'').startsWith('application/json'))return fail(res,415,'JSON required');const chunks=[];let size=0;for await(const chunk of req){size+=chunk.length;if(size>2_000_000){fail(res,413,'Request too large');return;}chunks.push(chunk);}try{body=JSON.parse(Buffer.concat(chunks).toString());}catch{return fail(res,400,'Invalid JSON');}}
  const sid=req.headers['mcp-session-id'];let session=sessions.get(sid);
  if(session&&session.principal!==credential.id)return fail(res,403,'Session principal mismatch');
  if(sid&&!session)return fail(res,404,'Session expired');
  if(!session){if(req.method!=='POST'||body?.method!=='initialize')return fail(res,400,'Initialize first');if(sessions.size>=32){const idle=[...sessions.values()].filter(s=>!s.active).sort((a,b)=>a.last-b.last)[0];if(!idle)return fail(res,429,'Session limit: all sessions busy');sessions.delete(idle.id);await idle.server.close();}const {server}=createServer(registry);session={server,principal:credential.id,last:Date.now()};const t=new StreamableHTTPServerTransport({sessionIdGenerator:randomUUID,onsessioninitialized:id=>{session.id=id;sessions.set(id,session);},enableJsonResponse:false});session.transport=t;t.onclose=()=>{if(session.id)sessions.delete(session.id);};await server.connect(t);}
  session.last=Date.now();if(req.method==='POST'){session.active=(session.active||0)+1;res.once('close',()=>{session.active--;});}await context.run({principal:credential.id,scopes:credential.scopes},()=>session.transport.handleRequest(req,res,body));
 }catch{if(!res.headersSent)fail(res,500,'Request failed');else res.end();}
});
httpServer.requestTimeout=30000;httpServer.headersTimeout=10000;httpServer.maxConnections=64;
httpServer.listen(port,'127.0.0.1',()=>console.error(`MCP Engage authenticated loopback MCP on port ${port}`));
const timer=setInterval(()=>{for(const [id,s] of sessions)if(Date.now()-s.last>30*60*1000){s.server.close();sessions.delete(id);}},60000);timer.unref();
async function close(){httpServer.close();for(const s of sessions.values())await s.server.close();await registry.close();process.exit(0);}process.on('SIGTERM',close);process.on('SIGINT',close);
