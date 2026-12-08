import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {remoteCommand} from '../lib/ssh-route.mjs';

test('remote paths with spaces stay one shell argument',()=>{
 const path='/Users/example/MCP Engage Remote/device.mjs';
 const command=remoteCommand(path,'/custom node/bin/node');
 const parsed=JSON.parse(execFileSync('/bin/sh',['-c',`set -- ${command}; printf '["%s","%s"]' "$1" "$2"`],{encoding:'utf8'}));
 assert.deepEqual(parsed,['/custom node/bin/node',path]);
});
test('remote path validation rejects shell injection and relative paths',()=>{
 for(const path of ['device.mjs','/tmp/a;id','/tmp/$(id)','/tmp/`id`',"/tmp/a'b",'/tmp/a\nb']) {
  assert.throws(()=>remoteCommand(path));
  assert.throws(()=>remoteCommand('/safe/device.mjs',path));
 }
});
