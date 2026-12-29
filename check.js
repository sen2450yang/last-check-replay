/* A pure reducer. Time offsets are seconds relative to the first reminder.
   Inputs are synthetic and scoped to one estimate. No provider or network calls. */
function lastCheck(input) {
  const quote = input.quote;
  if (!quote || !['shop','customer','id'].every(k=>typeof quote[k]==='string' && quote[k].length)
      || !Number.isInteger(quote.rev) || quote.rev<1 || !Array.isArray(input.events)) {
    throw new TypeError('Expected an identified and versioned quote.');
  }
  const outcomes = [], log = [], seen = new Map(), claimed = new Set();
  let stop = null;
  let uncertain = false;
  let now = -Infinity;
  let naive = 0;
  const scope = e => e.shop===quote.shop && e.customer===quote.customer;
  const same = e => scope(e) && e.id===quote.id;
  function verdict(e) {
    if (!same(e) || e.rev!==quote.rev || e.stage!==1) return 'wrong_ticket';
    if (stop) return stop;
    if (uncertain) return 'inspect';
    if (e.at<0) return 'early';
    const slot=JSON.stringify([e.shop,e.customer,e.id,e.rev,e.stage]);
    if (claimed.has(slot)) return 'duplicate';
    const v=e.snapshot;
    if (!v || !same(v) || !Number.isInteger(v.asOf) || v.asOf>e.at || e.at-v.asOf>15) return 'unknown';
    if (v.allowed===false) return stop='optout';
    if (v.allowed!==true || typeof v.replied!=='boolean' || typeof v.booked!=='boolean'
        || typeof v.status!=='string' || !Number.isInteger(v.rev)) return 'unknown';
    if (v.replied) return stop='reply';
    if (v.booked) return stop='booking';
    if (v.rev>quote.rev) return stop='revision';
    if (v.rev<quote.rev) return 'unknown';
    if (['approved','declined','withdrawn'].includes(v.status)) return stop='closed';
    if (v.status!=='awaiting') return 'unknown';
    claimed.add(slot);
    return 'eligible';
  }
  for (const e of input.events) {
    if (!e || !Number.isInteger(e.at) || e.at<now) throw new RangeError('Expected receipt order.');
    now=e.at;
    let code;
    if (e.kind==='tick') {
      if (now>=0) naive++;
      code=verdict(e);
      outcomes.push(code);
    } else if (!scope(e) || (e.kind!=='optout' && !same(e))) {
      code='other';
    } else {
      const identity=JSON.stringify([e.shop,e.customer,e.token]);
      const payload=JSON.stringify([e.kind,e.id,e.rev]);
      if (!e.token || (seen.has(identity)&&seen.get(identity)!==payload)) {
        code='inspect';
        uncertain=true;
      } else if (seen.has(identity)) code='replay';
      else {
        seen.set(identity,payload);
        if (!['reply','booking','closed','optout','revision'].includes(e.kind)) {
          code='inspect';
          uncertain=true;
        } else {
          code=e.kind;
          if (!stop || code==='optout') stop=code;
        }
      }
    }
    log.push({at:now,kind:e.kind,code,stop,chosen:claimed.size,naive});
  }
  return {key:input.key,outcomes,log,eligible:claimed.size,timerOnly:naive};
}
if (typeof module!=='undefined' && module.exports) module.exports=lastCheck;
