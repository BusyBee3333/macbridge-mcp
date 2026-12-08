import {z} from 'zod';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {readFile,writeFile,readdir,realpath,mkdtemp,rm,stat} from 'node:fs/promises';
import {resolve,relative,dirname,join,isAbsolute} from 'node:path';
import {tmpdir,hostname} from 'node:os';
const exec=promisify(execFile);
const root=await realpath(process.env.MCP_WORKSPACE||new URL('.',import.meta.url).pathname);
const text=x=>({content:[{type:'text',text:typeof x==='string'?x:JSON.stringify(x)}]});
function inside(p){const r=relative(root,p);if(r==='..'||r.startsWith('../')||isAbsolute(r))throw Error('Outside authorized workspace');return p;}
async function path(p,create=false){const a=inside(resolve(root,p));if(!create)return inside(await realpath(a));try{return inside(await realpath(a));}catch(e){if(e.code!=='ENOENT')throw e;return join(inside(await realpath(dirname(a))),a.split('/').pop());}}
function gate(name){if(process.env[name]!=='1')throw Error('Capability disabled by local operator');}
async function run(bin,args,opts={}){const r=await exec(bin,args,{timeout:15000,maxBuffer:262144,env:{PATH:process.env.PATH,HOME:process.env.HOME,LANG:'en_US.UTF-8'},...opts});return text({stdout:r.stdout,stderr:r.stderr});}
export function registerDirect(server){
const tool=(name,description,inputSchema,fn)=>server.registerTool(name,{description,inputSchema},async args=>{try{return await fn(args);}catch(e){return {isError:true,...text(String(e.message).slice(0,2000))};}});
tool('device_info','Identify local host and enabled capabilities',{},async()=>text({host:hostname(),root,gui:process.env.MCP_GUI==='1',shell:process.env.MCP_SHELL==='1',write:process.env.MCP_WRITE==='1'}));
tool('files_list','List authorized workspace directory',{path:z.string().default('.')},async a=>text((await readdir(await path(a.path),{withFileTypes:true})).slice(0,500).map(e=>({name:e.name,directory:e.isDirectory()}))));
tool('files_read','Read UTF-8 file within authorized workspace',{path:z.string()},async a=>{const p=await path(a.path);if((await stat(p)).size>262144)throw Error('File exceeds limit');return text(await readFile(p,'utf8'));});
tool('files_write','Write UTF-8 file in authorized workspace; local write opt-in required',{path:z.string(),content:z.string().max(262144)},async a=>{gate('MCP_WRITE');await writeFile(await path(a.path,true),a.content,{mode:0o600});return text('Written');});
tool('terminal_exec','Execute local shell command as current user; requires explicit local shell opt-in; not filesystem sandboxed',{command:z.string().min(1).max(8000)},async a=>{gate('MCP_SHELL');return run('/bin/zsh',['-c',a.command],{cwd:root});});
tool('computer_screenshot','Capture main display; requires local GUI opt-in and macOS Screen Recording permission',{},async()=>{gate('MCP_GUI');const d=await mkdtemp(join(tmpdir(),'mcp-screen-'));try{const p=join(d,'screen.jpg');await exec('/usr/sbin/screencapture',['-x','-m','-t','jpg',p],{timeout:10000});const b=await readFile(p);if(b.length>8000000)throw Error('Screenshot exceeds limit');return {content:[{type:'image',mimeType:'image/jpeg',data:b.toString('base64')}]};}finally{await rm(d,{recursive:true,force:true});}});
const coord={x:z.number().int().min(0).max(20000),y:z.number().int().min(0).max(20000)};
tool('computer_click','Click display coordinates; local GUI opt-in required',coord,async a=>{gate('MCP_GUI');return run('/opt/homebrew/bin/cliclick',['c:'+a.x+','+a.y]);});
tool('computer_move','Move pointer to display coordinates',coord,async a=>{gate('MCP_GUI');return run('/opt/homebrew/bin/cliclick',['m:'+a.x+','+a.y]);});
tool('computer_type','Type literal text into focused application',{text:z.string().max(4000)},async a=>{gate('MCP_GUI');return run('/opt/homebrew/bin/cliclick',['t:'+a.text]);});
tool('computer_key','Press a supported navigation key',{key:z.enum(['return','esc','tab','space','arrow-up','arrow-down','arrow-left','arrow-right','delete','home','end','page-up','page-down'])},async a=>{gate('MCP_GUI');return run('/opt/homebrew/bin/cliclick',['kp:'+a.key]);});
tool('computer_open_app','Open installed application by name',{name:z.string().regex(/^[a-zA-Z0-9 ._-]{1,80}$/)},async a=>{gate('MCP_GUI');return run('/usr/bin/open',['-a',a.name]);});
}
