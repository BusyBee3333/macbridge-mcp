// SSH executes a remote command through a shell. Validate then quote each path.
export function remoteCommand(serverPath,nodePath='/opt/homebrew/bin/node') {
 for(const path of [serverPath,nodePath]) {
  if(typeof path!=='string'||!/^\/[a-zA-Z0-9_./ -]+$/.test(path))throw Error('Invalid absolute device path');
 }
 return `'${nodePath}' '${serverPath}'`;
}
