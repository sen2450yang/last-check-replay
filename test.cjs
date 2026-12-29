const {strict:assert}=require('node:assert');
const {Ticket,Cases,action,tick}=require('./cases.js');
const check=require('./check.js');
const all=Cases.map(c=>{
  const before=JSON.stringify(c), result=check(c);
  assert.equal(before,JSON.stringify(c));
  assert.deepEqual(result.outcomes,c.expected,c.key);
  assert.equal(result.eligible,c.expected.filter(r=>r==='eligible').length);
  assert.ok(result.eligible<=1);
  return result;
});
const evalRows=events=>check({quote:Ticket,events});
let combinations=0;
// Use direct conditions, independent of reason labels, for a second pass on binary eligibility.
for(const reply of [false,true]) for(const booking of [false,true]) for(const allowed of [false,true,null])
for (const status of ['approved','unknown','awaiting','withdrawn','declined'])
for (const rev of [1,2,3]) for(const age of [-1,0,15,16]) for (const at of [-1,0,3])
for(const n of [1,2,3]) {
  const event=tick(at,{booked:booking,replied:reply,allowed,rev,asOf:at-age,status});
  const res=evalRows(Array(n).fill(event));
  const target=(!reply&&!booking&&allowed===true&&status==='awaiting'&&rev===2&&(age===0||age===15)&&at>=0)?1:0;
  assert.equal(res.eligible,target);
  combinations++;
}
for(const k of ['reply','booking','closed','revision','optout']){
  assert.equal(evalRows([action(k,0),tick()]).eligible,0);
  assert.equal(evalRows([tick(),action(k,0),tick(2)]).eligible,1);
  assert.equal(evalRows([action(k,-30,{shop:'Other'}),tick()]).eligible,1);
}
assert.equal(evalRows([action('bad'),tick()]).eligible,0);
assert.equal(evalRows([action('reply',-5),action('booking',-2,{token:'signal-reply'}),tick()]).log[1].code,'inspect');
assert.equal(evalRows([tick(0,{}, {id:'Q-1'}),tick(5)]).eligible,1);
assert.throws(()=>evalRows([tick(),tick(-1)]),RangeError);
const result={cases:all.length,matching:all.length,additional_combinations:combinations,eligible:all.reduce((s,k)=>s+k.eligible,0),timerOnly:all.reduce((s,k)=>s+k.timerOnly,0),real_messages:0};
console.log(JSON.stringify(result));
