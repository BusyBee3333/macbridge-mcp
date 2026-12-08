#!/usr/bin/env python3
import getpass,os,subprocess,json,pathlib
secret=getpass.getpass('OpenAI runtime key with Tunnels Read + Use (hidden): ')
if not secret: raise SystemExit('No key entered')
exe=os.path.expanduser('~/Applications/MCP Engage Remote.app/Contents/MacOS/EngageKeychain')
subprocess.run([exe,'set','openai-tunnel'],input=secret.encode(),check=True)
p=pathlib.Path.home()/'Library/Application Support/MCP Engage Remote/tunnel.json'
c=json.loads(p.read_text());c['enabled']=True;p.write_text(json.dumps(c,indent=2))
print('Saved to login Keychain. No key was printed or written to a config file.')
