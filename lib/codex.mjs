import {spawn} from 'node:child_process';
import {createInterface} from 'node:readline';
import {z,gate,root} from './core.mjs';
export function registerCodex(r){
 let child,ready,counter=0,seq=0;const pending=new Map(),events=[],approvals=new Map();
 function send(o){child.stdin.write(JSON.stringify(o)+'\n');}
 function call(method,params){return new Promise((ok,no)=>{const id=++counter;const timeout=setTimeout(()=>{pending.delete(id);no(Error('Codex RPC timeout'));},30000);pending.set(id,{ok:x=>{clearTimeout(timeout);ok(x);},no:e=>{clearTimeout(timeout);no(e);}});send({id,method,params});});}
 async function start(){gate('MCP_CODEX');if(ready)return ready;ready=(async()=>{child=spawn(process.env.CODEX_BIN||process.env.HOME+'/.local/bin/codex',['app-server'],{stdio:['pipe','pipe','ignore']});child.on('error',e=>{for(const p of pending.values())p.no(e);pending.clear();ready=undefined;});child.on('exit',()=>{for(const p of pending.values())p.no(Error('Codex exited'));pending.clear();approvals.clear();ready=undefined;});createInterface({input:child.stdout}).on('line',line=>{try{const m=JSON.parse(line);if(m.method){if(m.id!==undefined)approvals.set(String(m.id),m);events.push({sequence:++seq,...m});if(events.length>500)events.shift();}else{const p=pending.get(m.id);if(p){pending.delete(m.id);m.error?p.no(Error(m.error.message)):p.ok(m.result);}}}catch{}});await call('initialize',{clientInfo:{name:'mcp-engage-remote',version:'2.0.0'},capabilities:{experimentalApi:false}});send({method:'initialized'});})();try{await ready;}catch(e){ready=undefined;throw e;}}
 const rpc=async(method,params)=>{await start();return call(method,params);};
 r.cleanup.push(()=>child?.kill());
 r.add('codex_list_threads','Optional official Codex App Server thread listing',{limit:z.number().int().min(1).max(100).default(20)},async a=>{const result=await rpc('thread/list',a);return {threads:result.data.map(t=>({id:t.id,updatedAt:t.updatedAt})),nextCursor:result.nextCursor};});
 r.add('codex_thread_create','Create an optional Codex thread; no turn runs until explicitly started',{model:z.string().optional()},a=>rpc('thread/start',{...a,cwd:root,sandbox:'workspace-write',approvalPolicy:'on-request'}));
 r.add('codex_thread_resume','Resume an existing optional Codex conversation',{threadId:z.string()},a=>rpc('thread/resume',{...a,cwd:root,sandbox:'workspace-write',approvalPolicy:'on-request'}));
 r.add('codex_thread_read','Read official Codex conversation state',{threadId:z.string()},a=>rpc('thread/read',{...a,includeTurns:true}));
 r.add('codex_turn_start','Explicitly delegate a task to optional Codex integration',{threadId:z.string(),prompt:z.string().max(32000)},a=>rpc('turn/start',{threadId:a.threadId,input:[{type:'text',text:a.prompt}]}));
 r.add('codex_turn_steer','Steer an active Codex turn',{threadId:z.string(),turnId:z.string(),prompt:z.string().max(16000)},a=>rpc('turn/steer',{threadId:a.threadId,expectedTurnId:a.turnId,input:[{type:'text',text:a.prompt}]}));
 r.add('codex_turn_interrupt','Interrupt an optional Codex task',{threadId:z.string(),turnId:z.string()},a=>rpc('turn/interrupt',a));
 r.add('codex_events','Read streamed progress, diffs and pending approvals from optional Codex integration',{after:z.number().int().min(0).default(0)},async a=>{await start();return {events:events.filter(e=>e.sequence>a.after),sequence:seq,truncated:events.length>0&&a.after<events[0].sequence-1,approvals:[...approvals.values()]};});
 r.add('codex_approval','Respond to a pending official Codex command/file approval; requires explicit decision',{requestId:z.string(),decision:z.enum(['accept','decline','cancel'])},async a=>{await start();const m=approvals.get(a.requestId);if(!m)throw Error('Unknown approval');if(!['item/commandExecution/requestApproval','item/fileChange/requestApproval'].includes(m.method))throw Error('Unsupported request type; resolve in native Codex');send({id:m.id,result:{decision:a.decision}});approvals.delete(a.requestId);return {sent:true};});
 r.add('codex_changes','Inspect latest code diff notifications from this App Server connection',{},()=>{gate('MCP_CODEX');return events.filter(e=>e.method==='turn/diff/updated');});
}
