import {z} from 'zod';
import {spawn,execFile} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {promisify} from 'node:util';
import {readFile,realpath,stat,writeFile} from 'node:fs/promises';
import {resolve,relative,isAbsolute} from 'node:path';
const exec=promisify(execFile),sessions=new Map();
const root=await realpath(process.env.MCP_WORKSPACE||new URL('.',import.meta.url).pathname);
const text=x=>({content:[{type:'text',text:JSON.stringify(x)}]});
function gate(n){if(process.env[n]!=='1')throw Error('Capability disabled by local operator');}
async function file(p){const f=await realpath(resolve(root,p)),r=relative(root,f);if(r==='..'||r.startsWith('../')||isAbsolute(r))throw Error('Outside workspace');if(!(await stat(f)).isFile())throw Error('Not a regular file');return f;}
async function run(bin,args){const r=await exec(bin,args,{timeout:15000,maxBuffer:262144});return text(r.stdout);}
export function registerMore(server){
if(server.cleanup)server.cleanup.push(()=>{for(const s of sessions.values())if(s.status==='running'){try{process.kill(-s.p.pid,'SIGTERM');}catch{}}});
const tool=(n,d,s,f)=>server.registerTool(n,{description:d,inputSchema:s},async a=>{try{return await f(a);}catch(e){return {isError:true,...text(e.message)};}});
tool('files_read_batch','Read up to ten workspace text files',{paths:z.array(z.string()).min(1).max(10)},async a=>{const result=[];for(const p of a.paths){const f=await file(p);if((await stat(f)).size>32768)throw Error('File too large');result.push({path:p,text:await readFile(f,'utf8')});}return text(result);});
tool('files_edit','Replace exactly one matching text span in a workspace file',{path:z.string(),old:z.string().min(1),replacement:z.string().max(65536)},async a=>{gate('MCP_WRITE');const f=await file(a.path);if((await stat(f)).size>262144)throw Error('File too large');const s=await readFile(f,'utf8');if(s.split(a.old).length!==2)throw Error('Expected exactly one match');await writeFile(f,s.replace(a.old,()=>a.replacement));return text('Edited');});
tool('files_binary','Read small binary file as base64',{path:z.string()},async a=>{const f=await file(a.path);if((await stat(f)).size>262144)throw Error('File too large');return text({base64:(await readFile(f)).toString('base64')});});
tool('process_start','Start user-level shell process; shell opt-in required',{command:z.string().min(1).max(8000)},async a=>{gate('MCP_SHELL');if(sessions.size>=20)throw Error('Session limit');const id=randomUUID(),p=spawn('/bin/zsh',['-c',a.command],{cwd:root,env:{PATH:process.env.PATH,HOME:process.env.HOME,LANG:'en_US.UTF-8'},stdio:['pipe','pipe','pipe'],detached:true});const s={p,output:'',status:'running'};sessions.set(id,s);for(const stream of [p.stdout,p.stderr])stream.on('data',b=>{s.output=(s.output+b.toString()).slice(-65536);});p.on('error',e=>{s.status='failed';s.output+=e.message;});p.on('exit',code=>{s.status='exited';s.code=code;});return text({id,pid:p.pid});});
const id={id:z.string().uuid()};
function get(i){gate('MCP_SHELL');const s=sessions.get(i);if(!s)throw Error('Unknown session');return s;}
tool('process_output','Read buffered process output',id,a=>{const s=get(a.id);return text({status:s.status,code:s.code,output:s.output});});
tool('process_input','Send text to managed process',{...id,input:z.string().max(8192)},a=>{const s=get(a.id);if(s.status!=='running')throw Error('Not running');s.p.stdin.write(a.input);return text('Sent');});
tool('process_stop','Stop managed process group',id,a=>{const s=get(a.id);if(s.status==='running')process.kill(-s.p.pid,'SIGTERM');return text('Stop requested');});
tool('process_list','List managed processes',{},()=>{gate('MCP_SHELL');return text([...sessions].map(([id,s])=>({id,pid:s.p.pid,status:s.status})));});
tool('process_forget','Remove completed session from memory',id,a=>{const s=get(a.id);if(s.status==='running')throw Error('Still running');sessions.delete(a.id);return text('Removed');});
tool('clipboard_write','Write clipboard with explicit opt-in',{text:z.string().max(65536)},async a=>{gate('MCP_CLIPBOARD');await new Promise((ok,no)=>{const p=spawn('/usr/bin/pbcopy');p.on('error',no);p.on('exit',c=>c===0?ok():no(Error('pbcopy failed')));p.stdin.end(a.text);});return text('Copied');});
tool('computer_shortcut','Press modifier plus supported navigation key',{modifiers:z.array(z.enum(['cmd','ctrl','alt','shift'])).min(1).max(4),key:z.enum(['return','esc','tab','space','arrow-up','arrow-down','arrow-left','arrow-right','delete','home','end','page-up','page-down'])},async a=>{gate('MCP_GUI');const m=a.modifiers.join(',');try{return await run('/opt/homebrew/bin/cliclick',['kd:'+m,'kp:'+a.key,'ku:'+m]);}finally{await exec('/opt/homebrew/bin/cliclick',['ku:'+m]).catch(()=>{});}});
tool('system_memory','Read memory statistics',{},()=>run('/usr/bin/vm_stat',[]));
tool('system_uptime','Read uptime',{},()=>run('/usr/bin/uptime',[]));
tool('computer_running_apps','List running GUI applications',{},()=>{gate('MCP_GUI');return run('/usr/bin/osascript',['-e','tell application "System Events" to get name of every application process whose background only is false']);});
tool('computer_accessibility','Inspect frontmost application window UI element names; requires Accessibility permission',{},()=>{gate('MCP_GUI');return run('/usr/bin/osascript',['-e','tell application "System Events" to tell (first application process whose frontmost is true) to get name of every UI element of front window']);});
tool('macos_shortcuts_list','List installed Shortcuts',{},()=>run('/usr/bin/shortcuts',['list']));
tool('macos_shortcut_run','Run named local Shortcut; execution opt-in required',{name:z.string().min(1).max(120)},a=>{gate('MCP_SHELL');return run('/usr/bin/shortcuts',['run',a.name]);});
}
