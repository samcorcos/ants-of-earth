// All roles, deadlines, prices and outcomes are checked by the server.
export function corridorCard(s,from,to,{card,button,node,owner,esc,distance,ally,regionName}) {
  const c=s.me.corridor
  const terms='<p class="f-brief">The recipient reserves 5 stock. The donor spends 5 guards and 5 stock. The relay pays nothing. Each guard who fits earns 1 stock, first 3 to the donor and next 2 to the relay. Unpaid stock returns to the recipient.</p>'+
    '<p class="f-brief">Surplus guards disperse. Losing a stop ahead strands the column. The relay can keep it instead, break the recipient pact and leave a public record. Either failure refunds the pledge.</p>'
  const site=n=>esc(n.name)+' · '+owner(s,n.owner)
  if(!c) {
    if(!from)return ''
    const partners=from.links.map(id=>node(s,id)).filter(n=>n&&n.owner!==s.me.id&&ally(s,n.owner))
    if(new Set(partners.map(n=>n.owner)).size<2)return ''
    if(!partners.includes(to))return card('THREE-COLONY RELIEF','<p>Choose an allied destination linked to '+esc(from.name)+' to relay guards from another partner.</p>')
    const donors=partners.filter(n=>n.owner!==to.owner)
    const expiry=n=>s.deals.find(d=>d.accepted&&[d.from,d.to].includes(n.owner)).expires
    const choices=donors.map(n=>{
      const trip=distance(n,from)+distance(from,to)
      const time=Math.min(90,Math.min(expiry(n),expiry(to))-s.tick-trip)
      const action='corridor:offer:'+n.id+'-'+from.id+'-'+to.id
      return '<div class="f-relay"><b>'+site(n)+'</b><br>'+regionName(s,n)+' · '+trip+'s to destination<br>'+
        (time>0?button(action,'Request guards · '+time+'s to agree',true):'Pacts end too soon for this trip.')+'</div>'
    }).join('')
    return card('THREE-COLONY RELIEF','<p>Receive guards at '+esc(from.name)+' and forward to '+site(to)+'. Both neighbors must agree.</p>'+terms+
      (s.me.corridorReady>s.tick?'Another proposal in '+(s.me.corridorReady-s.tick)+'s.':choices))
  }
  const donor=node(s,c.from), relay=node(s,c.via), recipient=node(s,c.to)
  const name=(n,id)=>esc(n.name)+' · '+owner(s,id)
  const line='<p>'+name(donor,c.donor)+' → '+name(relay,c.relay)+' → '+name(recipient,c.recipient)+'</p>'
  const act=(action,label,disabled=false)=>button('corridor:'+action+':'+c.id,label,action!=='decline',disabled)
  if(c.deadline){
    const waiting=c.phase==='pledge'
    const asked=s.me.id===(waiting?c.recipient:c.donor)
    const short=waiting?s.me.stock<5:s.me.stock<5||donor.guard<6
    const yes=waiting?act('pledge','Reserve 5 stock',short):act('send','Send 5 guards · 5 stock',short)
    const who=waiting?'Waiting for recipient pledge.':'Recipient pledged. Waiting for donor.'
    return card('RELIEF OFFER · '+(c.deadline-s.tick)+'s',line+'<b>'+who+' Travel takes '+c.travel+'s.</b>'+terms+
      (asked?yes+(short?'<p class="f-caution">Need 5 stock'+(waiting?'':' and 6 guards')+'.</p>':''):'')+act('decline','Cancel offer'))
  }
  const first=c.phase==='first'
  const destination=c.divert?relay:recipient
  const eta=(c.divert?c.arrival:c.eta)-s.tick
  const decision=first&&c.relay===s.me.id&&!c.divert
  return card('RELIEF EN ROUTE',line+'<b>5 guards to '+esc(destination.name)+' in '+eta+'s</b>'+
    (decision?'<p>Forward automatically in '+(c.arrival-s.tick)+'s. Keep the guards here instead to defend '+esc(relay.name)+
      '. This breaks your pact with '+owner(s,c.recipient)+', refunds their 5 stock and publicly records the diversion. No payment. No undo.</p>'+
      act('divert','Keep guards · Break pact'):'<p>'+(c.divert?'Relay chose to divert. Pledge returns on arrival.':
      first?'The relay can still divert for '+(c.arrival-s.tick)+'s.':'The column passed the relay.')+'</p>'))
}
