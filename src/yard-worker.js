import {paint} from './yard.js'

self.onmessage=({data})=>{
  const canvas=new OffscreenCanvas(3200,2200)
  paint(canvas.getContext('2d',{alpha:false}),data)
  const image=canvas.transferToImageBitmap()
  self.postMessage(image,[image])
}
