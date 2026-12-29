/* All rows are invented for this exercise. A tick is a simulated handoff, never a scheduled job. */
const Ticket = {shop:'West',customer:'C04',id:'Q-184',rev:2};
const action = (kind,at=-10,extra={})=>({...Ticket,kind,at,token:'signal-'+kind,...extra});
function tick(at=0,changes={},extra={}) {
  return { ...Ticket,kind:'tick',at,stage:1,
    snapshot:{...Ticket,asOf:at,allowed:true,status:'awaiting',booked:false,replied:false,...changes},...extra};
}
const Cases=[
  ['reply','Customer replies','“Could you also quote the side gate?”',[action('reply',-10),tick(),tick(15)],['reply','reply']],
  ['book','Visit booked','The customer reserves a visit before the timer fires.',[action('booking',-120),tick()],['booking']],
  ['open','No reply','One current quote, one eligible reminder.',[tick()],['eligible']],
  ['retry','Timer retries','Two workers present the same reminder.',[tick(),tick(1)],['eligible','duplicate']],
  ['lag','Late booking alert','Only the last read knows about the appointment.',[tick(0,{booked:true}),action('booking',8),tick(12)],['booking','booking']],
  ['unknown','CRM unavailable','Wait for a complete, recent check.',[tick(0,{}, {snapshot:null}),tick(14,{replied:true})],['unknown','reply']],
  ['stop','Opt-out','The customer withdrew permission on another quote.',[action('optout',-120,{id:'Q-921'}),tick()],['optout']],
  ['approved','Quote accepted','The current quote has been signed.',[tick(0,{status:'approved'})],['closed']],
  ['rev','Price changed','A different revision now owns the work.',[tick(0,{rev:3})],['revision']],
  ['other','Different job','A booking belongs to a different job at the same shop.',[action('booking',-42,{id:'Q-192'}),tick()],['eligible']],
  ['branch','Different shop','Another location uses the same local ticket number.',[action('reply',-2,{shop:'South'}),tick()],['eligible']],
  ['repeat','Reply received twice','The same inbound event was delivered twice.',[action('reply',-13),action('reply',-8),tick()],['reply']],
  ['stale','Old snapshot','The last read is 16 seconds old. A fresh retry succeeds.',[tick(0,{asOf:-16}),tick(12)],['unknown','eligible']],
  ['late','After handoff','A late reply can stop another attempt, but cannot undo the first.',[tick(),action('reply',3),tick(9)],['eligible','reply']],
  ['mismatch','Wrong CRM record','The response contains the right person but a different quote.',[tick(0,{id:'Q-901'})],['unknown']],
  ['early','Early attempt','The timer fires early, then the customer contacts the office.',[tick(-60),action('reply',-9),tick()],['early','reply']],
  ['fresh','Exactly at the limit','A complete record is exactly 15 seconds old.',[tick(0,{asOf:-15})],['eligible']],
  ['missing','Missing permission','The CRM returned a blank permission field.',[tick(0,{allowed:null})],['unknown']],
  ['stopcheck','New opt-out','The final check finds a withdrawal of permission.',[tick(0,{allowed:false})],['optout']],
  ['partial','No booking status','One required field is missing from the live read.',[tick(0,{booked:null})],['unknown']],
  ['same','Reply at the deadline','The reply was recorded first in the same second.',[action('reply',0),tick(0)],['reply']],
  ['wrong','Wrong revision','An older reminder is still in the queue.',[tick(0,{},{rev:1})],['wrong_ticket']],
  ['future','Clock disagreement','The snapshot is dated after the check.',[tick(0,{asOf:2})],['unknown']],
  ['changed','Quote withdrawn','A withdrawal was recorded before the first reminder.',[action('closed',-300),tick()],['closed']]
].map(([key,title,blurb,events,expected])=>({key,title,blurb,events,expected,quote:{...Ticket}}));
if (typeof module!=='undefined' && module.exports) module.exports={Cases,tick,action,Ticket};
