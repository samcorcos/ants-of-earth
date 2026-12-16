// Smooth noise on a fixed grid. The two horizontal rows around a scanline
// stay the same until the next grid boundary. Keep their full precision so
// adjacent surfaces, atlas views and saved replays paint the same pixels.
export function noiseRows(width,height,scale,random){
  const stride=Math.ceil(width/scale)+2
  const grid=new Float32Array(stride*(Math.ceil(height/scale)+2))
  for(let i=0;i<grid.length;i++)grid[i]=random()
  let cell=-2
  let upper=new Float64Array(width),lower=new Float64Array(width)
  const output=new Float64Array(width)
  function line(row,out){
    const start=row*stride
    for(let x=0;x<width;x++){
      const pos=x/scale,ix=pos|0
      let fraction=pos-ix
      fraction*=fraction*(3-2*fraction)
      out[x]=grid[start+ix]*(1-fraction)+grid[start+ix+1]*fraction
    }
  }
  // The returned buffer is valid until the next request for this field.
  return y=>{
    const pos=y/scale,row=pos|0
    if(row!==cell){
      if(row===cell+1){
        const old=upper
        upper=lower
        lower=old
      }else line(row,upper)
      line(row+1,lower)
      cell=row
    }
    let fraction=pos-row
    fraction*=fraction*(3-2*fraction)
    for(let x=0;x<width;x++)output[x]=upper[x]*(1-fraction)+lower[x]*fraction
    return output
  }
}

// Both the colour and the following details depend on the exact random stream.
export function soilPixels(data,width,height,random,skip){
  // Quarter both the grid spacing and image dimensions in the sketch.
  // This visits the very same field values without computing unused samples.
  const stride=skip?4:1
  width/=stride
  height/=stride
  const macro=noiseRows(width,height,240/stride,random)
  const micro=noiseRows(width,height,40/stride,random)
  const fine=noiseRows(width,height,7/stride,random)
  const grit=skip?()=>.5:random
  let p=0
  for(let y=0;y<height;y++){
    const a=macro(y),b=micro(y),d=fine(y)
    for(let x=0;x<width;x++){
      const l=45*a[x]+27*b[x]+17*d[x]+(grit()-.5)*20
      data[p++]=111+l
      data[p++]=65+l
      data[p++]=35+l*.8
      data[p++]=255
    }
  }
  if(skip)skip(width*height*stride*stride)
  return fine
}

// Compose the yard painter's linear congruential step in powers of two.
export function advance(seed,n){
  let a=1664525,b=1013904223
  for(;n>0;n>>>=1){
    if(n&1)seed=(Math.imul(a,seed)+b)|0
    b=Math.imul(a+1,b)
    a=Math.imul(a,a)
  }
  return seed
}
