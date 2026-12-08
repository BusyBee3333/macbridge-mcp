import {spawn} from 'node:child_process';
import {join} from 'node:path';
import {homedir} from 'node:os';
const active=new Set();process.once('exit',()=>{for(const p of active)p.kill();});
export function keychain(action,account,data){return new Promise((ok,no)=>{const exe=process.env.ENGAGE_KEYCHAIN_BIN||join(homedir(),'Applications/MCP Engage Remote.app/Contents/MacOS/EngageKeychain');const p=spawn(exe,[action,account],{stdio:['pipe','pipe','pipe']});active.add(p);const out=[];p.stdout.on('data',b=>out.push(b));p.stderr.resume();p.on('error',no);p.on('close',c=>{active.delete(p);c===0?ok(Buffer.concat(out).toString()):no(Error('Keychain access failed; check local Keychain approval'));});p.stdin.end(data);});}
