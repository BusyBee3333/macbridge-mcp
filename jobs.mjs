import {spawn} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {mkdirSync,writeFileSync,readFileSync,openSync,closeSync,realpathSync} from 'node:fs';
import {join} from 'node:path';
const root=join(process.env.HOME,'.local','state','mcp-engage-remote');
mkdirSync(root,{recursive:true,mode:0o700});
const workspace=realpathSync(new URL('.',import.meta.url).pathname);
export function start(prompt){
 const id=randomUUID(), dir=join(root,id);mkdirSync(dir,{mode:0o700});
 writeFileSync(join(dir,'request.json'),JSON.stringify({prompt,workspace}),{mode:0o600});
 const log=openSync(join(dir,'worker.log'),'a',0o600);
 const p=spawn(process.execPath,[new URL('./worker.mjs',import.meta.url).pathname,dir],{detached:true,stdio:['ignore',log,log]});p.unref();closeSync(log);
 return {id,status:'submitted'};
}
export function status(id){
 if(!/^[0-9a-f-]{36}$/.test(id))throw Error('Invalid job ID');
 const dir=join(root,id);
 try{return JSON.parse(readFileSync(join(dir,'status.json'),'utf8'));}catch{return {id,status:'pending or unavailable'};}
}
