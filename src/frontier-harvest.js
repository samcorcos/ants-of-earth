// Invitations are explicit, and formed only at a connected center.
export function watchCard(s,from,{card,button,node,esc,ally,elapsed,forager}){
  const h=s.me.harvest
  const terms='<p>For 24h, each taught trail pledges one food and two guards per call, even offline. Five stay behind. Up to three calls, at least 5m apart.</p>'+
    '<p class="f-brief">Six march to the first besieged nest with ≤7 guards. The center can seize them first. Any loss or exit disperses teams. Names, sites and results are public. No attacks between members. No second watch this day.</p>'
  const taught=id=>forager(s,id)?.auto
  const teach=(id,label)=>node(s,id)?.region!==s.region?
    '<p>Return to '+esc(label)+' to check your taught trail.</p>':
    '<p class="f-caution">Select '+esc(label)+', lead a worker home and teach a trail there first.</p>'
  if(!h){
    if(!from||from.owner!==s.me.id)return ''
    const partners=from.links.map(id=>node(s,id)).filter(n=>n&&ally(s,n.owner))
    const pairs=partners.flatMap((a,i)=>partners.slice(i+1).filter(b=>a.owner!==b.owner).map(b=>[a,b]))
    if(!pairs.length)return ''
    if(s.me.harvestReady>s.tick)return card('HARVEST WATCH','Eligible again in '+elapsed(s.me.harvestReady-s.tick))
    const choices=pairs.map(([a,b])=>button('harvestWatch:offer:'+a.id+'-'+from.id+'-'+b.id+'-'+a.owner+'-'+b.owner,
      'Invite '+esc(a.name)+' + '+esc(b.name))).join('')
    return card('HARVEST WATCH · '+esc(from.name),terms+(taught(from.id)?choices:teach(from.id,from.name)))
  }
  const i=h.people.indexOf(s.me.id)
  const home=h.sites[i]
  const action=(verb,title,disabled=false)=>button('harvestWatch:'+verb+':'+h.id,title,verb==='join',disabled)
  const sites=h.stops.map((name,k)=>esc(name)+' · '+esc(h.names[k])+
    (h.teams?' · '+['waiting','marching','ready'][h.teams[k]]:h.approved[k]?' ✓':'')).join('<br>')
  const title='HARVEST WATCH · '+elapsed(h.until-s.tick)
  const prior=s.players.find(p=>p.id===h.people[1])?.seized
  const line='<p>'+sites+'</p>'+(prior?'<p class="f-caution">The center seized an earlier watch at '+esc(prior.site)+'.</p>':'')
  if(h.signed==null)return card(title,line+terms+
    (h.approved[i]?'<p>Waiting for all three signatures.</p>':action('join','Sign for one day',!taught(home)))+
    (!taught(home)?teach(home,h.stops[i]):'')+action('leave','Decline'))
  const crossing=s.routes.find(r=>{
    if(r.outpost||!['raid','claim'].includes(r.type)||r.arrival>=h.until)return false
    const target=node(s,r.to)?.owner
    if(!target||target===r.owner)return false
    const peer=r.owner===s.me.id?target:target===s.me.id?r.owner:null
    return h.people.includes(peer)&&!ally(s,peer)
  })
  const warning=crossing?'<p class="f-caution">'+(crossing.owner===s.me.id?'Your ':'Incoming ')+
    crossing.type+' at '+esc(node(s,crossing.to).name)+' in '+(crossing.arrival-s.tick)+
    's. The march turns back without a refund if the watch holds. Standing down now disbands all teams and allows combat.</p>':''
  const assembled=h.teams.every(t=>t===2)
  const report=h.dispatch?'Six to '+esc(h.stops[h.sites.indexOf(h.dispatch.to)])+' in '+(h.dispatch.arrival-s.tick)+'s':
    h.calls===3?'All three calls spent.':assembled?'Six on watch at '+esc(h.stops[1])+'.':
    h.next>s.tick?'Rearm in '+elapsed(h.next-s.tick):'Waiting for safe deliveries. Seven guards needed at home.'
  const seize=assembled&&i===1?'<p class="f-caution">Seizing the reserve breaks both pacts and records betrayal publicly. Six free spaces required.</p>'+
    action('keep','Take all six · Break faith',node(s,home).guard>6-Number(!!forager(s,home)?.away)):''
  return card(title,warning+line+'<strong>'+report+'</strong><p class="f-brief">'+h.calls+'/3 calls · Each team costs one food and two guards. Loss or exit disperses all teams.</p>'+
    (!taught(home)&&!h.teams[i]&&h.calls<3?teach(home,h.stops[i]):'')+seize+action('leave','Stand down · Lose teams'))
}

export function watchNews(s,{card,esc,stamp}){
  if(!s.watches)return ''
  const active=s.watches.active.map(o=>'<li><strong>'+esc(o.people.join(' · '))+
    '</strong><br>'+esc(o.sites.join(' → '))+' · until '+stamp(o.until)+'</li>').join('')
  return card('HARVEST WATCHES','<ul>'+active+s.watches.news.map(e=>'<li><strong>'+esc(e.people.join(' · '))+
    '</strong><br>'+esc(e.sites.join(' → '))+' · '+stamp(e.tick)+'<br>'+esc(e.text)+'</li>').join('')+'</ul>')
}
