import {sites} from './pacific-data.js'
import {createGame,step,command} from './sim.js'

export const habitats={
  hilo:{name:'Hilo Bay',region:'Hawaiʻi',sign:1,pins:[8,7,6],seed:91285},
  honolulu:{name:'Honolulu',region:'Oʻahu',sign:-1,pins:[127,128,129,130],seed:91182}
}

export function layout(id,month){
  const cfg={...habitats[id],...sites[id]}
  const {edge,pins,sign}=cfg
  const [lon,lat]=edge[pins[0]],k=11000
  const scale=k*Math.cos(lat*Math.PI/180)
  const project=([lng,l])=>({x:1150+(lng-lon)*scale,y:1200-(l-lat)*k-sign*55})
  const shore=edge.map(project)
  const route=d=>pins.map(i=>({x:shore[i].x,y:shore[i].y+d*sign}))
  const beach=route(55),far=beach.at(-1)
  const ridge=route(335)
  const road=[beach[0],...ridge,far]
  const band=shore.slice(Math.min(...pins)-2,Math.max(...pins)+3)
  return {...cfg,lon,lat,k,scale,id,project,shore,beach,road,band,far,mm:cfg.rain[month]}
}

export function prepare(id,month){
  const place=layout(id,month),s=createGame(place.seed)
  const fruit=s.foods[0]
  Object.assign(fruit,place.far,{seen:true})
  s.obstacles=s.obstacles.filter(o=>o.x<1000||o.x>1990||o.y<600||o.y>1800)
  // This isolated trial starts with one discovered source. Keep the nest,
  // hunger, staff, pickup, return walk, pantry and automation from the game.
  s.pacific={mm:place.mm,band:place.band}
  return {s,place}
}
export function depart({s,place},trail){
  const points=place[trail].slice(1,-1)
  command(s,{type:'trail',id:0,points})
  command(s,{type:'food',id:0})
  if(!s.foods[0].planned)throw Error('Trail blocked')
}
