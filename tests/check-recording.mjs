// Compare recorded speech to the same local MP3s triggered in the browser.
import {execFileSync} from 'node:child_process'
import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import ffmpeg from '@ffmpeg-installer/ffmpeg'
const folder='.cache/qa/'
const playback=JSON.parse(await readFile(folder+'playback.json','utf8'))
const manifest=JSON.parse(await readFile('content/audio.json','utf8'))
const rate=4000
function decode(file){
 const data=execFileSync(ffmpeg.path,['-v','error','-i',file,'-vn','-ac','1','-ar',String(rate),'-f','f32le','pipe:1'],{windowsHide:true,maxBuffer:8e6})
 return new Float32Array(data.buffer,data.byteOffset,data.length/4)
}
const recording=decode(process.argv[2]||folder+'studio.mp4')
console.log('Decoded length',recording.length/rate,'s')
const lines=[]
let previous=-1
for(const [id,clip] of Object.entries(manifest)){
 if(!clip.speaker)continue
 const event=playback.events.find(e=>e.at>previous&&Math.abs(e.duration*1000-clip.ms)<4)
 assert.ok(event,'Missing scheduled line '+id)
 previous=event.at
 const sample=decode('public'+clip.src)
 const start=Math.round(rate*event.at)
 let max=-1,offset=0
 // Normalized correlation over the full clip, with a tolerance for codec and capture delay.
 for(let d=-rate;d<=rate;d++){
   let xy=0,xx=0,yy=0
   for(let k=0;k<sample.length;k+=9){
     const x=sample[k],y=recording[start+d+k]||0
     xy+=x*y;xx+=x*x;yy+=y*y
   }
   const score=xy/Math.sqrt(xx*yy||1)
   if(score>max){max=score;offset=d}
 }
 lines.push({id,start:event.at,offsetMs:offset*1000/rate,correlation:Number(max.toFixed(3))})
}
await writeFile(folder+'sync.json',JSON.stringify(lines,null,2))
console.table(lines)
assert.equal(lines.length,13)
for(const line of lines){
 assert.ok(line.correlation>.35,'Low speech match for '+line.id)
 assert.ok(Math.abs(line.offsetMs)<300,'Check timing for '+line.id)
}
