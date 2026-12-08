import {spawn} from 'node:child_process';
import {readFileSync,writeFileSync,renameSync} from 'node:fs';
import {join} from 'node:path';
const dir=process.argv[2],req=JSON.parse(readFileSync(join(dir,'request.json'),'utf8'));
function save(s){writeFileSync(join(dir,'status.tmp'),JSON.stringify(s),{mode:0o600});renameSync(join(dir,'status.tmp'),join(dir,'status.json'));}
save({status:'running'});
const p=spawn(process.env.HOME+'/.local/bin/codex',['exec','--sandbox','read-only','-C',req.workspace,'--json','--output-last-message',join(dir,'answer.txt'),'-'],{stdio:['pipe','ignore','ignore']});
p.stdin.end(req.prompt);
p.on('error',()=>save({status:'failed'}));
p.on('exit',code=>{let answer='';try{answer=readFileSync(join(dir,'answer.txt'),'utf8').slice(0,12000);}catch{}save({status:code===0?'completed':'failed',exitCode:code,answer});});
