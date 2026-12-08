import '../lib/config.mjs';
import {spawn} from 'node:child_process';
import {existsSync} from 'node:fs';
import {fs,join,state} from '../lib/core.mjs';
import {keychain} from '../lib/keychain.mjs';
const c=JSON.parse(await fs.readFile(join(state,'tunnel.json'),'utf8'));if(!/^tunnel_[a-z0-9]{32}$/.test(c.tunnelId))throw Error('Invalid tunnel ID');
let child,stopped=false,pending=false;
async function run(){if(child||pending||stopped||existsSync(join(state,'DISCONNECTED')))return;pending=true;try{const key=await keychain('get','openai-tunnel');const localToken=await keychain('get','http-'+(c.localCredential||'owner'));if(stopped||existsSync(join(state,'DISCONNECTED')))return;const env={PATH:'/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin',HOME:process.env.HOME,CONTROL_PLANE_API_KEY:key,ENGAGE_LOCAL_AUTH:'Bearer '+localToken};child=spawn('/opt/homebrew/bin/tunnel-client',['run','--profile-file',join(state,'tunnel.yaml')],{env,stdio:['ignore','ignore','ignore']});child.on('error',()=>{child=undefined;});child.on('exit',()=>{child=undefined;});}catch{console.error('Tunnel not started: runtime key unavailable in Keychain');}finally{pending=false;}}
const timer=setInterval(()=>{if(existsSync(join(state,'DISCONNECTED'))){child?.kill('SIGTERM');}else run();},5000);
for(const signal of ['SIGTERM','SIGINT'])process.on(signal,()=>{stopped=true;clearInterval(timer);child?.kill('SIGTERM');setTimeout(()=>process.exit(),1000);});

await run();
