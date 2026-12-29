/* Produce a manual-only exercise. No credentials, network, external services or scheduled triggers. */
const fs=require('node:fs'),path=require('node:path');
const {Cases}=require('./cases.js');
const library=fs.readFileSync(path.join(__dirname,'check.js'),'utf8').split('if (typeof module')[0];
const read=Cases.map(({expected,...item})=>item);
const known=Object.fromEntries(Cases.map(c=>[c.key,c.expected]));
const begin='return '+JSON.stringify(read)+'.map(json=>({json}));';
const exercise=library+'\nreturn $input.all().map(item=>({json:lastCheck(item.json)}));';
const verify='const answers='+JSON.stringify(known)+';\n'+
'const rows=$input.all().map(item=>item.json);'+
'if(rows.length!==Object.keys(answers).length || new Set(rows.map(r=>r.key)).size!==rows.length)throw new Error("Missing or duplicate case");'+
'for(const r of rows)if(JSON.stringify(r.outcomes)!==JSON.stringify(answers[r.key]))throw new Error("Failed "+r.key);'+
'return [{json:{verified:rows.length,eligible:rows.reduce((s,r)=>s+r.eligible,0),timerOnly:rows.reduce((s,r)=>s+r.timerOnly,0),messagesSent:0,rows:rows.map(r=>({key:r.key,outcomes:r.outcomes}))}}];';
const nodes=['Run sample','Synthetic quotes','Check at handoff','Compare to expected'].map((name,i)=>({
  id:'870be653-3326-4d0d-a840-4146420000'+String(i+1).padStart(2,'0'),
  name,type:i?'n8n-nodes-base.code':'n8n-nodes-base.manualTrigger',typeVersion:i?2:1,
  position:[240*i,160],parameters:i?{mode:'runOnceForAllItems',jsCode:[begin,exercise,verify][i-1]}:{}
}));
const connections=Object.fromEntries(nodes.slice(0,-1).map((node,i)=>[node.name,{main:[[{node:nodes[i+1].name,type:'main',index:0}]]}]));
const sample={id:'LastCheckDemo001',name:'Last Check | Local replay',active:false,nodes,connections,settings:{executionOrder:'v1'},pinData:{},tags:[]};
let file=path.join(__dirname,'manual-test.json');
let data=JSON.stringify(sample,null,2)+'\n';
if(fs.existsSync(file)){
  if(fs.readFileSync(file,'utf8')!==data)throw new Error('Existing test differs. Review it before replacing.');
}else fs.writeFileSync(file,data,{flag:'wx'});
console.log('Built checked test fixture for '+read.length+' cases');
