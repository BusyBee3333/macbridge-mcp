import net from 'node:net';
import {join} from 'node:path';
import {homedir} from 'node:os';
export const nativeSocket=process.env.ENGAGE_NATIVE_SOCKET||join(homedir(),'Library/Application Support/MCP Engage Remote/native.sock');
export function native(op,args={}) {
 return new Promise((resolve,reject)=>{
  const s=net.createConnection(nativeSocket);let result='';
  s.setTimeout(30000,()=>s.destroy(Error('Native app timeout')));
  s.on('connect',()=>s.write(JSON.stringify({...args,op})+'\n'));
  s.on('data',b=>{result+=b;if(result.length>16000000){s.destroy(Error('Native response too large'));return;}if(result.includes('\n')){s.end();try{const r=JSON.parse(result.split('\n')[0]);r.error?reject(Error(r.error)):resolve(r.result);}catch(e){reject(e);}}});
  s.on('error',reject);s.on('end',()=>{if(!result.includes('\n'))reject(Error('Native app disconnected'));});
 });
}
if(process.argv[1]===new URL(import.meta.url).pathname){console.log(JSON.stringify(await native(process.argv[2]||'diagnostics',JSON.parse(process.argv[3]||'{}')),null,2));}
