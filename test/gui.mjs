import assert from 'node:assert/strict';
import '../lib/config.mjs';
import {native} from '../lib/native.mjs';
import {createRegistry} from '../lib/factory.mjs';
const r=createRegistry();const call=async(n,a={})=>{const x=await r.call(n,a);assert.ok(!x.isError,`${n}: ${JSON.stringify(x)}`);return x;};const json=async(n,a)=>JSON.parse((await call(n,a)).content[0].text);
try{
 const d=await json('permissions_status');assert.ok(d.accessibility,'Accessibility is required');const {pid}=await json('computer_test_window');
 const snapshot=await json('app_snapshot',{pid});const nodes=[];function visit(n){nodes.push(n);for(const c of n.children||[])visit(c);}visit(snapshot.tree);
 const field=nodes.find(n=>n.AXRole==='AXTextField'),button=nodes.find(n=>n.AXTitle==='Verify control');assert.ok(field?.bounds);assert.ok(button?.id);
 await call('app_element',{id:field.id,action:'setValue',value:'AX_SET_OK'});assert.equal((await json('computer_test_state')).text,'AX_SET_OK');await call('app_element',{id:button.id,action:'AXPress'});assert.equal((await json('computer_test_state')).title,'Control verified');
 await call('app_activate',{pid});const b=field.bounds;await call('computer_click',{x:b.x+b.width/2,y:b.y+b.height/2});await new Promise(ok=>setTimeout(ok,100));await call('computer_shortcut',{modifiers:['cmd'],key:'a'});await call('computer_type',{text:'DIRECT_KEYBOARD_OK'});await new Promise(ok=>setTimeout(ok,150));assert.equal((await json('computer_test_state')).text,'DIRECT_KEYBOARD_OK');
 await call('computer_batch',{actions:[{action:'click',x:b.x+b.width/2,y:b.y+b.height/2},{action:'key',key:'a',modifiers:['cmd']},{action:'type',text:'BATCH_KEYBOARD_OK'}]});await new Promise(ok=>setTimeout(ok,150));assert.equal((await json('computer_test_state')).text,'BATCH_KEYBOARD_OK');
 await call('app_window',{pid,index:0,x:120,y:150,width:600,height:300});
 await call('computer_open_app',{name:'com.apple.calculator'});await new Promise(ok=>setTimeout(ok,300));const calc=await json('app_snapshot',{app:'com.apple.calculator',limit:1000});assert.ok(calc.count>5);console.log('PASS: signed native Accessibility cross-app tree, field editing, button action, pointer click, keyboard typing, app launch/activation, and window geometry.');
 if(d.screenRecording){const capture=await call('computer_capture',{maxWidth:1200});assert.ok(capture.content.some(c=>c.type==='image'));const windows=await json('app_windows');const fixture=windows.find(w=>w.kCGWindowOwnerPID===pid&&w.kCGWindowName==='Control verified');assert.ok(fixture);await call('computer_capture',{windowId:fixture.kCGWindowNumber,maxWidth:700});await call('computer_capture',{region:{x:0,y:0,width:200,height:100}});await call('computer_ocr',{windowId:fixture.kCGWindowNumber});console.log('PASS: desktop, window, region screenshots and local OCR.');}else console.log('BLOCKED: Screen Recording requires user grant; capture/OCR not marked verified.');
}finally{await r.close();}
