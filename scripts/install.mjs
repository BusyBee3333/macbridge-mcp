import {mkdir,writeFile,readFile,chmod,access,unlink} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {join,resolve} from 'node:path';
import {homedir,hostname} from 'node:os';
import {fileURLToPath} from 'node:url';
const repo=fileURLToPath(new URL('..',import.meta.url)),home=homedir(),state=join(home,'Library/Application Support/MCP Engage Remote'),app=join(home,'Applications/MCP Engage Remote.app'),agents=join(home,'Library/LaunchAgents');
await mkdir(state,{recursive:true,mode:0o700});await mkdir(agents,{recursive:true});
try{await access(join(state,'config.json'));}catch{await writeFile(join(state,'config.json'),JSON.stringify({env:{MCP_WORKSPACE:join(home,'MCP Engage Workspace'),MCP_WRITE:'1',MCP_SHELL:'1',MCP_GUI:'1',MCP_CLIPBOARD:'1',MCP_BROWSER:'1',MCP_BROWSER_JS:'0',MCP_CODEX:'0',ENGAGE_DEVICE_ID:process.env.ENGAGE_DEVICE_ID||hostname().toLowerCase().replace(/[^a-z0-9-]/g,'-'),ENGAGE_DEVICE_NAME:process.env.ENGAGE_DEVICE_NAME||hostname()}},null,2),{mode:0o600});}
const config=JSON.parse(await readFile(join(state,'config.json'),'utf8'));await mkdir(config.env.MCP_WORKSPACE,{recursive:true,mode:0o700});
const escape=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
function plist(label,args,env={}){return `<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd"><plist version="1.0"><dict><key>Label</key><string>${label}</string><key>ProgramArguments</key><array>${args.map(a=>'<string>'+escape(a)+'</string>').join('')}</array><key>EnvironmentVariables</key><dict>${Object.entries(env).map(([k,v])=>'<key>'+escape(k)+'</key><string>'+escape(v)+'</string>').join('')}</dict><key>RunAtLoad</key><true/><key>KeepAlive</key><true/><key>ThrottleInterval</key><integer>10</integer><key>LimitLoadToSessionType</key><string>Aqua</string><key>ProcessType</key><string>Interactive</string><key>WorkingDirectory</key><string>${escape(repo)}</string><key>StandardOutPath</key><string>/dev/null</string><key>StandardErrorPath</key><string>/dev/null</string></dict></plist>`;}
await writeFile(join(state,'runtime.json'),JSON.stringify({repository:repo,node:'/opt/homebrew/bin/node'}),{mode:0o600});
// Only the signed app is launched by launchd. It owns the execution children and TCC identity.
for(const legacy of ['us.mcpengage.remote.http','us.mcpengage.remote.tunnel']){try{execFileSync('/bin/launchctl',['bootout',`gui/${process.getuid()}/${legacy}`],{stdio:'ignore'});}catch{}await (await import('node:fs/promises')).unlink(join(agents,legacy+'.plist')).catch(()=>{});}
const entries=[['us.mcpengage.remote.native',[join(app,'Contents/MacOS/Engage')]]];
for(const [label,args] of entries){
 const path=join(agents,label+'.plist');await writeFile(path,plist(label,args,{PATH:'/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin'}),{mode:0o600});
 execFileSync('/usr/bin/plutil',['-lint',path],{stdio:'pipe'});
 let loaded=false;try{execFileSync('/bin/launchctl',['print',`gui/${process.getuid()}/${label}`],{stdio:'ignore'});loaded=true;}catch{}
 if(loaded){let wasDisconnected=false;try{await access(join(state,'DISCONNECTED'));wasDisconnected=true;}catch{}const {native}=await import('../lib/native.mjs');await native('disconnect');await new Promise(ok=>setTimeout(ok,1000));execFileSync('/bin/launchctl',['kill','SIGTERM',`gui/${process.getuid()}/${label}`],{stdio:'pipe'});await new Promise(ok=>setTimeout(ok,1500));execFileSync('/bin/launchctl',['kickstart',`gui/${process.getuid()}/${label}`],{stdio:'pipe'});if(!wasDisconnected)await unlink(join(state,'DISCONNECTED'));}
 else {let error;for(let i=0;i<20;i++){try{execFileSync('/bin/launchctl',['bootstrap',`gui/${process.getuid()}`,path],{stdio:'pipe'});error=undefined;break;}catch(e){error=e;await new Promise(ok=>setTimeout(ok,250));}}if(error)throw error;}
}

console.log('Installed login services:',entries.map(([l])=>l).join(', '));console.log('Workspace:',config.env.MCP_WORKSPACE);console.log('Services require a logged-in Aqua session; FileVault pre-login is not bypassed.');
