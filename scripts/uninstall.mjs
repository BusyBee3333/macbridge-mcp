import {execFileSync} from 'node:child_process';
import {unlink,writeFile,rename,mkdir} from 'node:fs/promises';
import {homedir} from 'node:os';
import {join} from 'node:path';
const home=homedir(),state=join(home,'Library/Application Support/MCP Engage Remote');await mkdir(state,{recursive:true,mode:0o700});await writeFile(join(state,'DISCONNECTED'),'');
for(const label of ['us.mcpengage.remote.tunnel','us.mcpengage.remote.http','us.mcpengage.remote.native']){try{execFileSync('/bin/launchctl',['bootout',`gui/${process.getuid()}/${label}`],{stdio:'ignore'});}catch{}await unlink(join(home,'Library/LaunchAgents',label+'.plist')).catch(()=>{});}
const dest=join(home,'.Trash','MCP Engage Remote-'+Date.now()+'.app');let moved=false;try{await rename(join(home,'Applications/MCP Engage Remote.app'),dest);moved=true;}catch(e){if(e.code!=='ENOENT')throw Error('Services stopped, but app could not be moved to Trash: '+e.code);}console.log(moved?'Application moved to Trash.':'Application was already absent.');
console.log('Engage services stopped. Private state, workspace and Keychain credentials retained for recovery. Revoke the OpenAI tunnel and remove credentials separately when retiring access. Desktop Commander was not changed.');
