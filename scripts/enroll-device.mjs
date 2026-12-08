import {fs,join,state} from '../lib/core.mjs';
import {remoteCommand} from '../lib/ssh-route.mjs';
const [action,id,sshHost,serverPath]=process.argv.slice(2),file=join(state,'devices.json');let list=[];try{list=JSON.parse(await fs.readFile(file,'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
if(!/^[a-z0-9-]+$/.test(id||''))throw Error('Device id required');
if(action==='register'){if(!/^[a-zA-Z0-9][a-zA-Z0-9_.@-]*$/.test(sshHost||''))throw Error('Provide preconfigured SSH alias and absolute remote server path');remoteCommand(serverPath);if(list.some(d=>d.id===id))throw Error('Already registered');list.push({id,sshHost,serverPath,scopes:['files.read','files.write','shell','gui','clipboard','browser']});}
else if(action==='revoke'){const d=list.find(d=>d.id===id);if(!d)throw Error('Unknown device');d.revoked=true;}else throw Error('Use register or revoke');
await fs.writeFile(file,JSON.stringify(list,null,2),{mode:0o600});console.log('Device configuration saved. SSH must already have a verified host key and authorized user key.');
