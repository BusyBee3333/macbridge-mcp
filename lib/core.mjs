import {z} from 'zod';
import * as fs from 'node:fs/promises';
import {constants,existsSync} from 'node:fs';
import {join,resolve,relative,isAbsolute,dirname} from 'node:path';
import {homedir,hostname} from 'node:os';
import {fileURLToPath} from 'node:url';
import {randomUUID,createHash} from 'node:crypto';
import {AsyncLocalStorage} from 'node:async_hooks';
export {z,fs,join,resolve,dirname,randomUUID,createHash};
export const root=await fs.realpath(process.env.MCP_WORKSPACE||fileURLToPath(new URL('..',import.meta.url)));
export const state=process.env.ENGAGE_STATE||join(homedir(),'Library/Application Support/MCP Engage Remote');
await fs.mkdir(state,{recursive:true,mode:0o700});
export const text=x=>({content:[{type:'text',text:typeof x==='string'?x:JSON.stringify(x)}]});
export const context=new AsyncLocalStorage();
export const deviceId=process.env.ENGAGE_DEVICE_ID||hostname().toLowerCase().replace(/[^a-z0-9-]/g,'-');
export function gate(name){if(process.env[name]!=='1')throw Error(`${name} is disabled by the local operator`);}
export function inside(p){const r=relative(root,p);if(r==='..'||r.startsWith('../')||isAbsolute(r))throw Error('Outside authorized workspace');return p;}
export async function safePath(p,{create=false}={}){const a=inside(resolve(root,p));try{return inside(await fs.realpath(a));}catch(e){if(e.code!=='ENOENT'||!create)throw e;inside(await fs.realpath(dirname(a)));return a;}}
export async function regular(p){const a=await safePath(p);const s=await fs.stat(a);if(!s.isFile())throw Error('Not a regular file');return a;}
export async function boundedRead(p,max=1048576){const f=await fs.open(await regular(p),constants.O_RDONLY|constants.O_NOFOLLOW);try{const s=await f.stat();if(s.size>max)throw Error('File exceeds size limit');return await f.readFile();}finally{await f.close();}}
export async function writeNew(p,data){const target=await safePath(p,{create:true});const f=await fs.open(target,constants.O_CREAT|constants.O_EXCL|constants.O_WRONLY|constants.O_NOFOLLOW,0o600);try{await f.writeFile(data);}finally{await f.close();}}
export function scopeFor(name){
 if(name.startsWith('codex_'))return 'codex';
 if(name.startsWith('browser_'))return name==='browser_evaluate'?'browser.javascript':'browser';
 if(name.startsWith('clipboard_'))return 'clipboard';
 if(name==='terminal_exec'||name.startsWith('process_')||name.startsWith('pty_')||name==='service_control'||name==='macos_shortcut_run'||name==='macos_applescript'||name==='system_sleep')return 'shell';
 if(name.startsWith('computer_')||name.startsWith('app_')||name==='macos_reveal'||name==='macos_notification'||name==='system_awake'||name==='system_allow_sleep'||name==='permissions_request')return 'gui';
 if(/^(files_(write|edit|mkdir|copy|move|trash|restore|chmod|upload|download|batch)|device_transfer)/.test(name))return 'files.write';
 return 'files.read';
}
const readOnly=new Set(['computer_test_state','device_info','device_list','device_health','device_select','files_list','files_read','files_metadata','files_search','files_read_batch','files_binary','files_image','files_watch_poll','system_disk','system_processes','system_memory','system_uptime','computer_screenshot','computer_capture','computer_ocr','computer_displays','computer_apps','computer_cursor','computer_running_apps','computer_accessibility','app_snapshot','app_find','app_windows','clipboard_read','macos_shortcuts_list','process_output','process_list','pty_read','pty_list','browser_tabs','browser_snapshot','browser_content','browser_screenshot','browser_network','browser_console','browser_downloads','permissions_status','codex_list_threads','codex_job_status','codex_events','codex_thread_read','codex_changes']);
export function annotations(name){return {readOnlyHint:readOnly.has(name),destructiveHint:!readOnly.has(name),idempotentHint:readOnly.has(name),openWorldHint:true};}
export class Registry {
 tools=new Map(); cleanup=[]; tokens=120;last=Date.now();active=0;
 registerTool(name,config,fn){this.tools.set(name,{config:{...config,annotations:annotations(name)},fn});return {}};
 add(name,description,schema,fn){return this.registerTool(name,{description,inputSchema:schema},async(a,extra)=>text(await fn(a,extra)));}
 async call(name,args={},extra={},routeId){
  const start=Date.now();const entry=this.tools.get(name);let result;
  try{
   if(!entry)throw Error('Unknown tool');
   if(existsSync(join(state,'DISCONNECTED'))&&!['device_info','permissions_status','device_list'].includes(name))throw Error('Emergency disconnect active; reconnect locally');
   const scopes=context.getStore()?.scopes;if(scopes&&(!scopes.includes(scopeFor(name))||(name==='browser_download_save'&&!scopes.includes('files.write'))))throw Error('Credential scope does not permit this tool');
   this.tokens=Math.min(120,this.tokens+(start-this.last)/1000*10);this.last=start;
   if(this.tokens<1||this.active>=8)throw Error('Rate or concurrency limit; retry later');this.tokens--;this.active++;
   try{const parsed=z.object(entry.config.inputSchema||{}).strict().parse(args);result=routeId?await this.devices.call(routeId,name,parsed):await entry.fn(parsed,extra);}finally{this.active--;}
  }catch(e){result={isError:true,...text(String(e.message).slice(0,1500))};}
  // No arguments, output, file names, URLs, screenshots, or credentials are logged.
  await fs.appendFile(join(state,'audit.jsonl'),JSON.stringify({at:new Date().toISOString(),tool:name,device:routeId||deviceId,principal:context.getStore()?.principal||'local-stdio',ok:!result.isError,ms:Date.now()-start})+'\n',{mode:0o600});
  const stat=await fs.stat(join(state,'audit.jsonl'));if(stat.size>5_000_000)await fs.rename(join(state,'audit.jsonl'),join(state,'audit.previous.jsonl')).catch(()=>{});
  return result;
 }
 async close(){await Promise.allSettled(this.cleanup.map(f=>f()));}
}
