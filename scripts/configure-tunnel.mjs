import '../lib/config.mjs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {fs,join,state} from '../lib/core.mjs';
const [tunnelId,organizationId,workspaceId]=process.argv.slice(2);
if(!/^tunnel_[a-z0-9]{32}$/.test(tunnelId||'')||!/^org-[a-zA-Z0-9]+$/.test(organizationId||'')||!/^[-a-f0-9]{36}$/.test(workspaceId||''))throw Error('Usage: node scripts/configure-tunnel.mjs TUNNEL_ID ORGANIZATION_ID WORKSPACE_UUID (no secrets)');
const path=join(state,'tunnel.json');let previous;try{previous=JSON.parse(await fs.readFile(path,'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
if(previous&&previous.tunnelId!==tunnelId)throw Error('An existing tunnel is configured; retire it explicitly before changing routes');
let credentials=[];try{credentials=JSON.parse(await fs.readFile(join(state,'credentials.json'),'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
const localCredential='tunnel-runtime';
if(!credentials.some(c=>c.id===localCredential&&!c.revoked))execFileSync(process.execPath,[fileURLToPath(new URL('./credentials.mjs',import.meta.url)),'create',localCredential,'files.read','files.write','shell','gui','clipboard','browser'],{stdio:'inherit'});
await fs.writeFile(path,JSON.stringify({tunnelId,organizationId,workspaceId,localCredential,enabled:previous?.enabled===true},null,2),{mode:0o600});
await fs.writeFile(join(state,'tunnel.yaml'),`config_version: 1
control_plane:
  base_url: "https://api.openai.com"
  organization_id: "${organizationId}"
  tunnel_id: "${tunnelId}"
  api_key: "env:CONTROL_PLANE_API_KEY"
health:
  listen_addr: "127.0.0.1:48766"
admin_ui:
  open_browser: false
log:
  level: warn
  format: json
mcp:
  server_urls:
    - channel: main
      url: "http://127.0.0.1:48765/mcp"
  extra_headers:
    Authorization: "env:ENGAGE_LOCAL_AUTH"
  startup_wait_timeout: 60s
  max_concurrent_requests: 8
tracing:
  enabled: false
`,{mode:0o600});
console.log('Private profile prepared. Save the matching Tunnels Read + Use key with scripts/Configure-Remote.command. Association must also be configured in OpenAI Platform.');
