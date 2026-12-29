'use strict';
const by=id=>document.getElementById(id);
let current=Cases.find(i=>i.key===location.hash.slice(1))||Cases[0];
let result,frames=[],cursor=0,clock=null;
const meanings={
  reply:['stop','Stop follow-up','A reply is on file. Leave the conversation with the office.'],
  booking:['stop','Visit booked','The job is already on the calendar. Stop the quote reminder.'],
  closed:['stop','Quote closed','The quote is no longer awaiting a decision.'],
  revision:['stop','Quote changed','A newer revision exists. Retire the old reminder.'],
  optout:['stop','Contact paused','Contact permission was withdrawn. Do not follow up.'],
  unknown:['hold','Hold for review','The latest read is incomplete, mismatched or out of date.'],
  inspect:['hold','Check the record','An unexpected event needs review.'],
  wrong_ticket:['hold','Wrong reminder','This timer does not match the active quote and revision.'],
  early:['hold','Too early','Keep waiting. The reminder is not due yet.'],
  eligible:['ok','Eligible once','The quote is open, contact is allowed and this reminder is unclaimed.'],
  duplicate:['hold','Already claimed','The same reminder was claimed earlier. A retry adds nothing.'],
  pending:['wait','Waiting','Check the quote again when the reminder falls due.'],
  replay:['wait','Seen before','This event has already been recorded.'],
  other:['wait','Unrelated update','This change belongs to a different quote or branch.']
};
function when(s){
  const t=36000+s;
  return [Math.floor(t/3600),Math.floor(t/60)%60,t%60].map(n=>String(n).padStart(2,'0')).join(':');
}
function eventLabel(row,index) {
  if (row.kind==='tick') {
    if (row.code==='early') return 'Early timer';
    if (row.code==='duplicate') return 'Another attempt';
    if (row.code==='booking' && current.key==='lag' && index===1) return 'Booking found in CRM';
    if (row.code==='unknown') return 'Fresh read unavailable';
    return row.at>0?'Reminder retry':'Reminder due';
  }
  if (row.code==='replay') return 'Duplicate event';
  if (row.code==='other') return 'Separate record';
  return {reply:'Customer replied',booking:'Visit booked',closed:'Quote withdrawn',optout:'Customer opted out'}[row.kind]||'New event';
}
function description(r,index){
  if (!index) return 'One follow-up is due today at 10:00.';
  if (r.code==='replay') return 'The inbox replayed the previous update.';
  if(r.code==='other'||r.kind!=='tick')return current.blurb;
  if(r.code==='duplicate')return 'Same quote, revision and reminder number.';
  if(r.code==='eligible')return 'Fresh check complete. One place reserved.';
  if(r.code==='reply'||r.code==='booking'||r.code==='optout'||r.code==='closed') {
    if(r.at>0)return 'The retry checks the same quote again.';
    if(index>1 && ['reply','booking','optout','closed'].includes(frames[index-1].kind))return 'The timer fired after the customer acted.';
  }
  if(current.key==='early'&&index===1)return 'The due time is still one minute away.';
  return current.blurb;
}
function tag(s,cls,str){
  const el=document.createElement(s);
  el.className=cls;el.textContent=str;return el;
}
function render(i) {
  cursor=Math.max(0,Math.min(i,frames.length-1));
  const r=frames[cursor];
  by('log').replaceChildren(...frames.map((row,j)=>{
    const active=j===cursor;
    const el=tag('li',active?'current':j<cursor?'past':'future','');
    if(active) el.setAttribute('aria-current','step');
    const b=tag('button','event','');
    b.type='button';
    b.setAttribute('aria-label','Step '+(j+1)+' · '+(j?when(row.at):'Yesterday'));
    const txt=tag('span','evcopy','');
    txt.append(tag('strong','',j?eventLabel(row,j):'Quote shared'),tag('span','note',j>cursor?'':description(row,j)));
    b.append(tag('span','time',j?when(row.at):'Yesterday'),tag('span','node',''),txt);
    b.onclick=()=>{pause();render(j);playbackLabel();by('log').children[j].firstChild.focus({preventScroll:true})};
    el.append(b);return el;
  }));
  const code=r.stop||r.code;
  const [style,decision,reason]=meanings[code]||meanings.inspect;
  by('decision').dataset.action=style;
  by('verdict').textContent=decision;
  by('reason').textContent=r.chosen&&r.stop?'Stop further attempts. The first handoff has already happened.':reason;
  by('symbol').setAttribute('d',{wait:'M29 13v17l10 6',stop:'M23 18v22m12-22v22',ok:'m16 29 9 9 17-19',hold:'M29 15v17m0 6v4'}[style]);
  by('atTime').textContent=cursor?when(r.at):'Yesterday';
  by('naive').textContent=r.naive;
  by('safe').textContent=r.chosen;
  by('step').value=cursor;
  by('phase').textContent=(cursor+1)+' / '+frames.length;
  by('prev').disabled=!cursor;by('next').disabled=cursor===frames.length-1;
  by('step').setAttribute('aria-valuetext','Event '+(cursor+1)+' of '+frames.length);
}
function playbackLabel(){
  by('play').querySelector('span').textContent=clock?'Pause':cursor===frames.length-1?'Replay':'Play';
  by('playmark').setAttribute('d',clock?'M3 2h4v14H3ZM11 2h4v14h-4Z':'M4 2l11 7L4 16Z');
}
function pause(){clearInterval(clock);clock=null;playbackLabel()}
function selectCase(c,bookmark=true){
  if(!c)return;
  pause();
  current=c;
  if(bookmark && location.hash!=='#'+c.key)history.replaceState(null,'','#'+c.key);
  result=lastCheck(current);
  frames=[{code:'pending',chosen:0,naive:0},...result.log];
  by('step').max=frames.length-1;
  by('choose').value=c.key;
  by('caseNo').textContent=String(Cases.indexOf(c)+1).padStart(2,'0')+' / '+Cases.length;
  for (const b of by('cases').children)b.setAttribute('aria-pressed',String(b.value===c.key));
  render(frames.length-1);
  playbackLabel();
}
Cases.forEach(c=>{by('choose').add(new Option(c.title,c.key));});
['reply','book','open','retry','lag','unknown'].forEach(k=>{
  const c=Cases.find(c=>c.key===k);
  const b=tag('button','example',c.title);b.value=k;b.type='button';
  b.onclick=()=>selectCase(c);by('cases').append(b);
});
by('choose').onchange=e=>selectCase(Cases.find(c=>c.key===e.target.value));
by('prev').onclick=()=>{pause();render(cursor-1);playbackLabel()};
by('next').onclick=()=>{pause();render(cursor+1);playbackLabel()};
by('step').oninput=e=>{pause();render(+e.target.value);playbackLabel()};
by('play').onclick=()=>{
  if(clock){pause();return}
  if(cursor===frames.length-1)render(0);
  clock=setInterval(()=>{render(cursor+1);if(cursor===frames.length-1)pause()},1750);
  playbackLabel();
};
by('how').onclick=()=>{pause();by('details').showModal()};
const movie=by('screen').querySelector('video');
by('watch').onclick=()=>{pause();by('screen').showModal();movie.currentTime=0;movie.play().catch(()=>{})};
by('screen').onclose=()=>movie.pause();
window.addEventListener('hashchange',()=>selectCase(Cases.find(c=>c.key===location.hash.slice(1))||Cases[0],false));
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
selectCase(current,false);
