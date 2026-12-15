// A neighboring colony offers three places. New eggs wait for those places,
// so hosting can cost a brood cycle even if no one arrives. Workers at the
// source can only vote at home, using exposed local stores and their own trip.
import {readiness,relocate,freeSpaces} from './migration.js'
import {links} from './supply.js'
import {pantryTime} from './economy.js'
import {dist} from './terrain.js'

const live=n=>n?.owner==='us'&&n.sim&&!n.sim.over
const nearby=(n,a)=>n!==a&&links.some(pair=>pair.includes(n.id)&&pair.includes(a.id))
const node=(w,id)=>w.nodes.find(n=>n.id===id)
const residents=s=>s.ants.filter(a=>!a.rival&&!a.visiting)
const atHome=(s,b)=>b.inside||dist(b,s.home)<75||s.shaft&&dist(b,s.shaft)<75

export function closeRefuge(w,n){
  for(const a of w.nodes){
    if(a.sim&&(a===n||a.sim.welcome?.from===n.id))delete a.sim.welcome
    if(a===n||a.sim?.refuge?.from===n.id){
      if(a.sim)delete a.sim.refuge
    }
  }
}
export function refugeOrder(w,a,n){
  if(!live(a)||!live(n)||!nearby(a,n))return 'Choose two neighboring nests'
  const s=n.sim
  if(s.refuge?.from===a.id){
    delete s.refuge
    return n.name+' released its nursery spaces'
  }
  if(s.welcome)return n.name+' already promised an introduction'
  if(s.refuge)return n.name+' already promised shelter to '+node(w,s.refuge.from).name
  if(w.nodes.some(h=>h.sim?.refuge?.from===a.id))return 'Release the first refuge before choosing a new one'
  if(s.rooms>=4&&freeSpaces(s)<1)return 'Wait for a space at '+n.name
  s.refuge={from:a.id,seed:a.sim.seed,places:3,votes:[],started:Math.floor(w.time)}
  return n.name+' will hold three spaces as they open'
}
function need(s){
  // Do not order a transfer based on information from unobserved food sites.
  if(!s.sugar||s.sugar>12)return false
  const team=residents(s)
  if(team.length<3)return false
  const seconds=pantryTime(s,team.length)
  return seconds<=100&&(s.climate?.closed||seconds<=60&&!team.some(b=>b.load==='sugar'))
}
export function refugeStep(w,send,log){
  for(const n of w.nodes){
    const h=n.sim?.refuge
    if(!h)continue
    const a=node(w,h.from)
    if(!live(a)||!live(n)||a.sim.seed!==h.seed){
      delete n.sim.refuge
      continue
    }
    const s=a.sim
    if(!need(s)){
      h.votes=[]
      h.status=s.sugar?'No shortage':'No travel food'
      continue
    }
    const team=residents(s)
    h.votes=h.votes.filter(v=>w.time-v.at<35&&team.some(b=>b.id===v.id))
    for(const b of team){
      if(!atHome(s,b)||b.load||!b.auto||h.votes.some(v=>v.id===b.id))continue
      h.votes.push({id:b.id,number:b.number,at:w.time})
    }
    if(h.votes.length<2){h.status='Waiting for two sisters to report low stores at home';continue}
    if(n.sim.sugar<12||n.sim.climate?.closed){h.status='Host needs twelve sugar and open trails';continue}
    if(w.trips.some(t=>t.kind==='move'&&t.from===a.id)){h.status='Sisters on the way';continue}
    const count=h.places===3&&!readiness(a,n,3)?3:1
    const block=readiness(a,n,count)
    if(block){h.status=block;continue}
    const party=relocate(a,n,count)
    const voters=h.votes.slice(0,2).map(v=>v.number)
    send(w,a,n,'move',40,party)
    h.places-=count
    h.votes=[]
    h.status='Sisters on the way'
    const previous=s.flightRecord?.started===h.started?s.flightRecord.crew:[]
    s.flightRecord={to:n.id,seed:n.sim.seed,time:Math.floor(w.time),started:h.started,voters,
      crew:previous.concat(party.party.map(m=>({number:m.number,key:m.career.originKey}))).slice(-3)}
    log(w,a.name+' · Workers '+voters.join(' and ')+' reported low stores · '+count+' moving to '+n.name,a.id)
    if(!h.places)delete n.sim.refuge
  }
}
export function refugeHTML(w,a,n){
  const s=n.sim,h=s.refuge
  const active=h?.from===a.id
  const last=a.sim.flightRecord
  const elsewhere=w.nodes.find(b=>b.sim?.refuge?.from===a.id&&b!==n)
  if(elsewhere||h&&!active)return ''
  const report=last?.to===n.id&&n.sim.seed===last.seed?'<p>Workers '+last.voters.join(' and ')+
    ' called for help. Departed from '+a.name+' · '+last.crew.map(b=>b.number).join(', ')+'.</p>'+
    last.crew.map(b=>{
      const arrived=s.ants.find(worker=>!worker.rival&&worker.career?.originKey===b.key)
      return arrived?'<button data-act="packer:'+n.id+':'+arrived.id+'">Follow '+b.number+' · now Worker '+arrived.number+' at '+n.name+'</button>':''
    }).join(''):''
  const open=Math.max(0,freeSpaces(s))
  const label=active?'Release reserved spaces':'Reserve shelter here for '+a.name
  return '<details'+(active?' open':'')+'><summary>Emergency migration'+(active?' · '+Math.min(open,h.places)+' spaces ready':'')+'</summary>'+
    '<p>Hold up to three places here instead of laying new eggs. Dig a chamber at '+n.name+' for room sooner. No current brood is displaced.</p>'+
    '<p>When food runs low, two workers must notice at home before sisters leave '+a.name+'. Each migrant spends one sugar and stays at '+n.name+'. The host needs 12 sugar and open trails.</p>'+
    (active?'<p>'+h.votes.length+' reports · '+(h.status||'Waiting for low stores')+'</p>':'')+
    report+
    '<button data-act="refuge:'+n.id+'">'+label+'</button></details>'
}
