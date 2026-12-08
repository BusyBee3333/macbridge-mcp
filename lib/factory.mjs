import {registerStudio,registerStudioResource} from './studio.mjs';
import {McpServer} from '@modelcontextprotocol/sdk/server/mcp.js';
import {registerDirect} from '../direct.mjs';
import {registerExtra} from '../extra.mjs';
import {registerMore} from '../more.mjs';
import {registerTransfers} from './transfers.mjs';
import {registerVirtualDisplay} from './virtual-display.mjs';
import {registerHardening} from './hardening.mjs';
import {registerFiles} from './files.mjs';
import {registerProcesses} from './processes.mjs';
import {registerGUI} from './gui.mjs';
import {registerBrowser} from './browser.mjs';
import {registerCodex} from './codex.mjs';
import {Devices,registerDevices} from './devices.mjs';
import {Registry,z,text,deviceId,context,scopeFor,gate} from './core.mjs';
export function createRegistry(){const r=new Registry();registerDirect(r);registerExtra(r);registerMore(r);registerFiles(r);registerHardening(r);registerTransfers(r);registerVirtualDisplay(r);registerProcesses(r);registerGUI(r);registerBrowser(r);registerCodex(r);registerStudio(r);const devices=new Devices();registerDevices(r,devices);r.devices=devices;
 const oldInfo=r.tools.get('device_info').fn;r.tools.get('device_info').fn=async()=>{const old=JSON.parse((await oldInfo()).content[0].text);return text({...old,id:deviceId,name:process.env.ENGAGE_DEVICE_NAME||deviceId,version:'2.1.0',browser:process.env.MCP_BROWSER==='1',codex:process.env.MCP_CODEX==='1',execution:'direct; no Desktop Commander or secondary agent',tools:r.tools.size});};
 // Keep the original asynchronous job API available only under explicit optional Codex scope.
 r.add('codex_delegate_readonly','Optional compatibility tool: submit read-only Codex job',{prompt:z.string().min(1).max(8000)},async a=>{gate('MCP_CODEX');return (await import('../jobs.mjs')).start(a.prompt);});
 r.add('codex_job_status','Read optional legacy job state',{id:z.string().uuid()},async a=>{gate('MCP_CODEX');return (await import('../jobs.mjs')).status(a.id);});
 return r;
}
export function createServer(registry=createRegistry()){
 const server=new McpServer({name:'mcp-engage-remote',version:'2.1.0'},{instructions:'Use studio_open for the interactive Upwork workspace inside chat. After creating a self-contained HTML visual, use studio_visual to display it interactively in chat. Keep the conversation as the workspace. Private direct computer tools. For application preparation, follow any workflow instructions supplied in the authorized workspace. Use browser_viewport and browser_console for demo QA; arbitrary page JS is a separate optional capability. Call device_list then supply device_id explicitly when routing. Inspect before acting. Execution tools are write actions. Codex delegation is optional and only happens when you explicitly call codex tools. Screen coordinates are global display points; screenshot metadata describes scaling. Accessibility IDs expire. Arbitrary shell/AppleScript/browser JavaScript have broad user-level authority. Respect local scopes and stop on permission errors.'});
 for(const [name,entry] of registry.tools){server.registerTool(name,{...entry.config,inputSchema:{...entry.config.inputSchema,device_id:z.string().optional()}},async(args,extra)=>{const {device_id,...local}=args;
  return registry.call(name,local,extra,device_id&&device_id!==deviceId?device_id:undefined);
 });}
 registerStudioResource(server);
 return {server,registry};
}
