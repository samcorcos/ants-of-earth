import {icon} from './icons.js'
import {forager} from './shared-field.js'

const emblems={sugar:'Dew',protein:'Beetle',eye:'Eye',scent:'Trail'}
export const crest=p=>emblems[p?.crest]?'<span class="f-crest">'+icon(p.crest)+emblems[p.crest]+'</span>':''

export function identity(s,button) {
  return s.me.crest?'<p>'+crest(s.me)+' · '+s.me.name+'</p>':
    '<p>Optional colony mark · Pick once. Your Grove number and public record stay with you through defeat.</p><div class="f-marks">'+
    Object.keys(emblems).map(key=>button('crest:'+key,crest({crest:key}))).join('')+'</div>'
}

export function compactPanel(s,from,to,{card,button,node,esc,record,distance}) {
  const name=id=>{
    const p=s.players.find(p=>p.id===id)
    return crest(p)+' '+esc(p?.name)
  }
  const terms=s.deals.filter(d=>d.compact)
  const backing=terms.find(d=>d.compact.picker===s.me.id && d.compact.chosen)?.compact
  const offered=terms.some(d=>d.compact.sponsor===s.me.id)
  const pact=s.deals.find(d=>d.accepted && [d.from,d.to].includes(to?.owner))
  const offer=from && to && to.owner!==s.me.id && [5,6].includes(to.id) && from.links.includes(to.id) &&
    !offered && pact && !pact.compact && pact.expires>s.tick+2*distance(from,to)
  const sponsorTerms='<p>Commit to up to two trips before the pact ends. Each delivery needs 10 guards and 5 stock. You automatically send 5 guards and eat the fig for up to 4 stock. If short, the fig spoils. Withdraw only before the first shipment.</p>'
  const linked=new Set([(to||from)?.id])
  const offers=terms.map(d=>{
    const c=d.compact
    const sponsor=c.sponsor===s.me.id
    const a=node(s,c.field),b=node(s,c.port)
    const travel=distance(a,b)
    const fruit=forager(s,c.field)?.figUntil
    const other=sponsor?c.picker:c.sponsor
    const rival=!sponsor && backing && backing!==c
    const when=c.busy>s.tick
    const chance=c.arrival>s.tick
    const desc=chance?'Fig arrives in '+(c.arrival-s.tick)+'s':
      when?'Guards arrive in '+(c.busy-s.tick)+'s':c.left+(c.left===1?' trip left · ':' trips left · ')+(d.expires-s.tick)+'s'
    const protection=c.bonded?
      '<p>First fig bonded · 5 stock already set aside for the escort. If the sponsor keeps the fig or lacks guards on delivery, the picker gets up to 5 stock instead. Excess is lost. If either nest falls or the pact ends before delivery, the bond is lost. Second fig unbonded.</p>':
      (!when&&c.left?'<p>No bond · no payment if relief fails.</p>':'')
    let action=''
    if(chance && sponsor){
      action=s.me.keepFig===c.id?'<p>You chose to keep the fig.</p>':
        '<p>Keeping it feeds up to 4 stock without sending guards. On arrival you break the pact and leave public evidence. No undo.</p>'+
        button('compact:keep:'+c.id,'Keep fig · Break pact')
    } else if(!when && c.left && !sponsor) {
      const threats=s.routes.filter(r=>r.to===b.id && ['claim','raid'].includes(r.type) &&
        !r.outpost && r.owner!==b.owner && r.arrival<=s.tick+travel)
      const paused=backing?.busy>s.tick
      const short=d.expires<=s.tick+2*travel
      const warning=paused?'Wait for the previous shipment.':short?'The pact ends too soon.':
        !fruit?'Reserve a fig and carry it home.':fruit<=s.tick+travel?'The fig will spoil before arrival.':
        a.guard<2||s.me.stock<1?'Keep one guard at home.':''
      action='<p>Costs 1 guard and 1 stock · '+travel+'s out and '+travel+'s back · '+b.guard+' guards at sponsor now. Needs 10 at delivery. '+(c.bonded?'Stock committed. Intent unknown.':'Stores and intent are unknown.')+'</p>'+
        (threats.length?'<p class="f-caution">Possible attack before delivery · '+threats.length+' groups headed to '+esc(b.name)+'.</p>':'')+
        record(s,other)+(warning?'<p>'+warning+'</p>':'')+
        (!fruit?(linked.has(a.id)?'':button('ground:'+a.id,'Lead a worker at '+esc(a.name))):
        (rival?'<p class="f-caution">Sending ends your pact with '+name(backing.sponsor)+' and records the switch publicly. Their pending shipments may fail.</p>':'')+
        button('compact:send:'+c.id+'-'+(rival?backing.id:0),rival?'Change sponsor · Send fig':'Send a fig',true,!!warning))
    }
    if(!sponsor)linked.add(a.id)
    if(!c.chosen)action+=button('compact:cancel:'+c.id,sponsor?'Withdraw':'Decline')
    return '<div class="f-relay f-compact"><b>'+name(other)+'</b> · '+esc(a.name)+' → '+esc(b.name)+
      '<div class="f-brief">'+desc+'</div>'+protection+action+'</div>'
  }).join('')
  let body=''
  if(offer||offered)body+=sponsorTerms
  if(offer) {
    const target=from.id+'-'+to.id+'-'+to.owner, short=from.guard<10||s.me.stock<5
    body+=button('compact:offer:'+target,'Back '+esc(to.name)+' · Pay on delivery',true,short)+
      '<p>Or bond the first fig. Commit 5 stock and its pantry space now. It pays for the escort. Keep the fig or fall short and the picker gets the stock instead. No refund if declined, withdrawn, expired, the pact ends or either nest falls.</p>'+
      button('compact:bond:'+target,'Bond first fig · Spend 5 now',false,short)
  }
  if(terms.some(d=>d.compact.picker===s.me.id))
    body+='<p>Each fig costs 1 guard and 1 stock to ship. A sponsor can send five guards or keep the fruit. The first shipment binds you until pact expiry or a public switch.</p>'
  if(!offers && !offer)return ''
  return card('FIG FOR RELIEF',body+offers)
}
