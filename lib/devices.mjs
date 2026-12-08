import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {remoteCommand} from './ssh-route.mjs';
import {z,fs,join,state,deviceId,text,scopeFor} from './core.mjs';
export class Devices {
 constructor(){this.clients=new Map();this.health=new Map();}
 async entries(){try{const d=JSON.parse(await fs.readFile(join(state,'devices.json'),'utf8'));if(!Array.isArray(d))throw Error('Invalid devices config');return d;}catch(e){if(e.code==='ENOENT')return [];throw e;}}
 async connect(id){
  const d=(await this.entries()).find(x=>x.id===id&&!x.revoked);if(!d)throw Error('Unknown or revoked device');
  if(this.clients.has(id))return {client:this.clients.get(id),device:d};
  if(!/^[a-zA-Z0-9][a-zA-Z0-9_.@-]*$/.test(d.sshHost))throw Error('Invalid device route');
  const command=remoteCommand(d.serverPath,d.nodePath);
  const client=new Client({name:'mcp-engage-router',version:'2.0.0'});
  const transport=new StdioClientTransport({command:'/usr/bin/ssh',args:['-T','-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','-o','ConnectTimeout=8','-o','ServerAliveInterval=15','-o','ServerAliveCountMax=3',d.sshHost,command],stderr:'ignore'});
  await client.connect(transport);client.onclose=()=>this.clients.delete(id);this.clients.set(id,client);return {client,device:d};
 }
 async call(id,name,args){try{const {client,device}=await this.connect(id);if(!(device.scopes||[]).includes(scopeFor(name)))throw Error('Device route scope denied');const result=await client.callTool({name,arguments:args});this.health.set(id,{online:true,lastSeen:new Date().toISOString()});return result;}catch(e){this.health.set(id,{online:false,checkedAt:new Date().toISOString()});throw e;}}
 async list(){return [{id:deviceId,name:process.env.ENGAGE_DEVICE_NAME||deviceId,transport:'local',online:true},...(await this.entries()).map(d=>({id:d.id,name:d.name||d.id,transport:'ssh',revoked:!!d.revoked,scopes:d.scopes,...this.health.get(d.id)}))];}
 async close(){await Promise.allSettled([...this.clients.values()].map(c=>c.close()));this.clients.clear();}
}
export function registerDevices(r,d){
 r.add('device_list','Discover locally registered devices and last observed heartbeat; remote routes use pinned SSH host keys',{},()=>d.list());
 r.add('device_select','Verify a device and return its explicit device_id. Supply that ID on subsequent tool calls; selection never silently changes other conversations',{id:z.string()},async a=>{if(a.id===deviceId)return {device_id:a.id,local:true};const info=await d.call(a.id,'device_info',{});if(info.isError)throw Error('Device health failed');return {device_id:a.id,info};});
 r.add('device_health','Actively probe an enrolled device and refresh heartbeat',{id:z.string()},async a=>{if(a.id===deviceId)return {online:true,device_id:deviceId};const result=await d.call(a.id,'device_info',{});if(result.isError)throw Error('Remote health check failed');return {online:true,device_id:a.id,info:JSON.parse(result.content[0].text)};});
 r.add('device_transfer','Transfer a small binary workspace file over authenticated encrypted SSH; destination must not exist',{fromDevice:z.string(),toDevice:z.string(),fromPath:z.string(),toPath:z.string()},async a=>{const call=(id,name,args)=>id===deviceId?r.call(name,args):d.call(id,name,args);const read=await call(a.fromDevice,'files_binary',{path:a.fromPath});if(read.isError)throw Error('Source file read failed');const {base64}=JSON.parse(read.content[0].text);const result=await call(a.toDevice,'files_upload',{path:a.toPath,base64});if(result.isError)throw Error('Destination file write failed');return {transferred:true,result:JSON.parse(result.content[0].text)};});
 r.cleanup.push(()=>d.close());
 const heartbeat=setInterval(async()=>{for(const device of await d.entries().catch(()=>[]))if(!device.revoked)await d.call(device.id,'device_info',{}).catch(()=>{});},30000);heartbeat.unref();r.cleanup.push(()=>clearInterval(heartbeat));
}
