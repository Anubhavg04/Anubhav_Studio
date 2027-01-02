// Pack the Cycles passes as small, camera-aligned layers.
import sharp from 'sharp'
import {mkdir} from 'node:fs/promises'
const source='.cache/afterhours/',out='public/loft/'
await mkdir(out,{recursive:true})
if(process.argv.includes('--door')){
 for(const mode of ['day','night']){
  const frames=Array.from({length:6},(_,i)=>source+'door-'+mode+i+'.png')
  const {width,height}=await sharp(frames[0]).metadata()
  await sharp({create:{width:width*3,height:height*2,channels:4,background:'#0000'}})
   .composite(frames.map((input,i)=>({input,left:width*(i%3),top:height*Math.floor(i/3)})))
   .webp({quality:90,effort:5}).toFile(out+'hinge-'+mode+'.webp')
 }
}else for(const room of ['meet','welcome','desk','lab','think','bye']){
 const base=out+room
 const night=source+room+'-night.png'
 await sharp(night).webp({quality:87,effort:5}).toFile(base+'-night.webp')
 await sharp(night).resize(800).webp({quality:83}).toFile(base+'-night-small.webp')
 const {data,info:{width,height}}=await sharp(source+room+'-mask.png').removeAlpha().raw().toBuffer({resolveWithObject:true})
 for(const [ch,mask] of ['sky','leaves','city'].entries()){
   const rgba=Buffer.alloc(width*height*4,255)
   // Quantize the Blender dither, preserving antialiasing at occluder edges.
   for(let n=0;n<width*height;n++)rgba[4*n+3]=17*Math.round(data[3*n+ch]/17)
   await sharp(rgba,{raw:{width,height,channels:4}}).webp({lossless:true}).toFile(base+'-'+mask+'.webp')
 }
}
if(!process.argv.includes('--door')){
 const desk=sharp(source+'desk-day.png')
 await desk.clone().webp({quality:90,effort:5}).toFile(out+'desk.webp')
 await desk.resize(960).webp({quality:80}).toFile(out+'desk-small.webp')
 await sharp({create:{width:432*4,height:576*2,channels:4,background:'#0000'}})
   .composite(Array.from({length:8},(_,i)=>({input:source+'sketch'+i+'.png',left:432*(i%4),top:576*Math.floor(i/4)})))
   .webp({quality:88,effort:5}).toFile(out+'think-action.webp')
}
