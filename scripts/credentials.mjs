import '../lib/config.mjs';
import {randomBytes,createHash} from 'node:crypto';
import {fs,join,state} from '../lib/core.mjs';
import {keychain} from '../lib/keychain.mjs';
const [action,id,...scopes]=process.argv.slice(2);if(!id||!/^[-a-zA-Z0-9]{1,80}$/.test(id))throw Error('Credential id required');
const path=join(state,'credentials.json');let records=[];try{records=JSON.parse(await fs.readFile(path,'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
if(action==='create'){
 if(records.some(r=>r.id===id&&!r.revoked))throw Error('Active credential already exists');
 const valid=['files.read','files.write','shell','gui','clipboard','browser','browser.javascript','codex'];if(!scopes.length||scopes.some(s=>!valid.includes(s)))throw Error('Specify valid explicit scopes');
 const token=randomBytes(32).toString('base64url');await keychain('set','http-'+id,token);records=records.filter(r=>r.id!==id);records.push({id,hash:createHash('sha256').update(token).digest('hex'),scopes,createdAt:new Date().toISOString()});
}else if(action==='revoke'){const r=records.find(r=>r.id===id);if(!r)throw Error('Unknown credential');r.revoked=true;await fs.writeFile(path,JSON.stringify(records,null,2),{mode:0o600});await keychain('delete','http-'+id).catch(()=>{});}else throw Error('Use create or revoke');
await fs.writeFile(path,JSON.stringify(records,null,2),{mode:0o600});console.log('Credential '+action+'d; secret is stored in Keychain and not printed.');
