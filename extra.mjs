import {z} from 'zod';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {readdir,realpath,stat,mkdir,copyFile,rename,readFile} from 'node:fs/promises';
import {resolve,relative,dirname,isAbsolute} from 'node:path';
const exec=promisify(execFile);
const root=await realpath(process.env.MCP_WORKSPACE||new URL('.',import.meta.url).pathname);
const text=x=>({content:[{type:'text',text:JSON.stringify(x)}]});
function inside(p){const r=relative(root,p);if(r==='..'||r.startsWith('../')||isAbsolute(r))throw Error('Outside workspace');return p;}
async function existing(p){return inside(await realpath(inside(resolve(root,p))));}
async function dest(p){const a=inside(resolve(root,p));try{return await existing(p);}catch(e){if(e.code!=='ENOENT')throw e;await existing(dirname(a));return a;}}
function gate(n){if(process.env[n]!=='1')throw Error('Capability disabled');}
async function run(bin,args){const r=await exec(bin,args,{timeout:10000,maxBuffer:262144});return text(r.stdout);}
export function registerExtra(server){
const tool=(n,d,s,f)=>server.registerTool(n,{description:d,inputSchema:s},async a=>{try{return await f(a);}catch(e){return {isError:true,...text(e.message)};}});
const p={path:z.string()};
tool('files_metadata','Inspect workspace file metadata',p,async a=>{const s=await stat(await existing(a.path));return text({size:s.size,modified:s.mtime,mode:s.mode,directory:s.isDirectory()});});
tool('files_mkdir','Create workspace directory',p,async a=>{gate('MCP_WRITE');await mkdir(await dest(a.path));return text('Created');});
tool('files_copy','Copy workspace file without overwriting',{from:z.string(),to:z.string()},async a=>{gate('MCP_WRITE');await copyFile(await existing(a.from),await dest(a.to),1);return text('Copied');});
tool('files_move','Rename workspace file; destination must not exist',{from:z.string(),to:z.string()},async a=>{gate('MCP_WRITE');const target=await dest(a.to);try{await stat(target);throw Error('Destination exists');}catch(e){if(e.code!=='ENOENT')throw e;}await rename(await existing(a.from),target);return text('Moved');});
tool('files_search','Search filenames or UTF-8 text in workspace, bounded traversal',{query:z.string().min(1).max(200),content:z.boolean().default(false)},async a=>{let seen=0;const hits=[];async function walk(d){for(const e of await readdir(d,{withFileTypes:true})){if(++seen>3000||hits.length>=100)return;if(e.name.startsWith('.')||e.name==='node_modules'||e.isSymbolicLink())continue;const f=resolve(d,e.name);if(e.isDirectory())await walk(f);else if(e.isFile()){if(a.content){if((await stat(f)).size>131072)continue;const b=await readFile(f);if(!b.includes(0)&&b.toString('utf8').includes(a.query))hits.push(relative(root,f));}else if(e.name.includes(a.query))hits.push(relative(root,f));}}}await walk(root);return text({hits,scanned:seen});});
tool('system_disk','Report disk space',{},()=>run('/bin/df',['-h',root]));
tool('system_processes','List processes without command arguments',{},()=>run('/bin/ps',['-axo','pid,comm,%cpu,%mem']));
tool('computer_displays','List display configuration',{},()=>run('/usr/sbin/system_profiler',['SPDisplaysDataType']));
tool('computer_apps','List installed application names',{},async()=>text((await readdir('/Applications')).filter(x=>x.endsWith('.app'))));
const coord={x:z.number().int().min(0).max(20000),y:z.number().int().min(0).max(20000)};
for(const [n,c] of [['computer_double_click','dc'],['computer_right_click','rc']])tool(n,'Perform mouse action; GUI opt-in required',coord,a=>{gate('MCP_GUI');return run('/opt/homebrew/bin/cliclick',[c+':'+a.x+','+a.y]);});
tool('computer_drag','Drag between coordinates',{x:z.number().int().min(0).max(20000),y:z.number().int().min(0).max(20000),toX:z.number().int().min(0).max(20000),toY:z.number().int().min(0).max(20000)},a=>{gate('MCP_GUI');return run('/opt/homebrew/bin/cliclick',['dd:'+a.x+','+a.y,'dm:'+a.toX+','+a.toY,'du:'+a.toX+','+a.toY]);});
tool('computer_cursor','Read pointer position',{},()=>{gate('MCP_GUI');return run('/opt/homebrew/bin/cliclick',['p']);});
tool('clipboard_read','Read clipboard; separate local opt-in required',{},()=>{gate('MCP_CLIPBOARD');return run('/usr/bin/pbpaste',[]);});
}
