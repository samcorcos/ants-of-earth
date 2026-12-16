import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame,worker,command} from '../src/sim.js'
import {campaign,launch} from '../src/campaign.js'
import {specialHTML} from '../src/budding.js'
import {satelliteOrder} from '../src/satellite.js'

// Exercise the instant between two orders while all five sisters still
// appear idle by the gate. No simulation step separates these commands.
test('a queen leaves a fruit relay intact unless the player stops it first',()=>{
  for(const stop of [false,true]){
    const s=createGame()
    for(let i=0;i<5;i++)worker(s)
    Object.assign(s,{rooms:2,capacity:10,sugar:36,protein:6})
    const w=campaign(s,'guard')
    Object.assign(s.foods[0],{seen:true,taught:true,amount:6})
    const spare=s.ants.filter(a=>!a.rival&&a.number>3)
    for(const a of spare)command(s,{type:'role',id:a.id,role:'nurse'})
    assert.match(satelliteOrder(s,'0'),/#02 picks fruit · #03 hauls/)
    assert.match(launch(w,'garden',3),/Set one idle sister to General/)
    assert.deepEqual([s.sugar,s.protein,w.trips.length],[36,6,0])
    if(stop)assert.match(satelliteOrder(s,'stop'),/Relay stopped/)
    else command(s,{type:'role',id:spare[0].id,role:'general'})
    const team=stop?[2,3]:[4,5]
    assert.ok(specialHTML(s,'garden',35).includes('Workers '+team.join(' and ')+' depart'))
    assert.match(launch(w,'garden',3),/Colony bud/)
    assert.deepEqual(w.trips[0].special.party.map(a=>a.number),team)
    assert.deepEqual([s.sugar,s.protein,!!s.satellite],[26,4,!stop])
  }
})
