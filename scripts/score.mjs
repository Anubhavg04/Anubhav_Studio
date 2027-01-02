// Master only the owner's supplied stereo recording. Keep the original period and tempo.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import ffmpeg from '@ffmpeg-installer/ffmpeg'
import assert from 'node:assert/strict'

const sampleRate=48000
const master=readFileSync('audio/incoming/Anubhavs-Studio-Theme.wav')
assert.equal(master.readUInt32LE(24),sampleRate)
assert.equal(master.readUInt16LE(22),2)
assert.equal(master.readUInt16LE(34),16)
const src=new Int16Array(master.buffer,master.byteOffset+44,(master.length-44)/2)
const period=32*sampleRate
assert.equal(src.length,2*period)
mkdirSync('public/audio',{recursive:true})
const encode=(id,data,channels,rate)=>execFileSync(ffmpeg.path,[
 '-loglevel','error','-f','f32le','-ar',String(sampleRate),'-ac',String(channels),'-i','pipe:0',
 '-map_metadata','-1','-c:a','libmp3lame','-b:a',rate,'-write_xing','1','-y','public/audio/'+id+'.mp3'
],{input:Buffer.from(data.buffer),windowsHide:true})
// A short reflected decay bridges the quiet pickup. Encoder margins sit outside the loop.
const theme=new Float32Array(2*(period+2*sampleRate))
for(let frame=0;frame<theme.length/2;frame++){
 const at=(period+frame-sampleRate)%period
 for(let c=0;c<2;c++){
   const t=at/sampleRate
   const tail=src[(period-1-at)*2+c]
   const release=t<.19?Math.cos(Math.PI*.5*t/.19)**3:0
   const head=src[at*2+c]
   theme[frame*2+c]=(head*(1-release*.37)+tail*release)/32768
 }
}
encode('theme',theme,2,'160k')
// Field effects are synthesized without samples. Short glissandi, air and imperfect repetitions.
let seed=823119
const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648-1)
for(let take=0;take<2;take++){
 const calls=new Float32Array(sampleRate*3)
 for(const time of (take?[.09,.26,.65,1.56,1.73]:[.05,.34,.48,1.2,2.04,2.25])){
   const length=Math.floor((.119+.044*noise())*sampleRate)
   const start=(take?3170:2600)+370*noise()
   const bend=710*noise()
   let phase=0
   for(let j=0;j<length;j++){
     const u=j/length
     const hz=start+bend*u+Math.sin(5.1*u)*620+114*Math.sin(u*24.1)
     phase+=2*Math.PI*hz/sampleRate
     const env=Math.sin(Math.PI*u)**1.9*(time>1?.54:1)
     const wave=.25*env*(Math.sin(phase)+.14*Math.sin(phase*2)+noise()*.055)
     const k=Math.round(time*sampleRate)+j
     calls[k]+=wave
     calls[k+4092]+=wave*.12
     calls[k+7973]+=wave*.047
   }
 }
 encode('bird'+take,calls,1,'64k')
}
const breeze=new Float32Array(sampleRate*8)
let low=0,high=0
for(let i=0;i<breeze.length;i++){
 const t=i/sampleRate,air=noise()
 low+=(air-low)*.058
 high+=(low-high)*.012
 breeze[i]=(low-high)*.58*(.66+.17*Math.sin(2*t)+.11*Math.sin(5.9*t))*Math.sin(Math.PI*t/8)**1.8
}
encode('breeze',breeze,1,'56k')
const sounds={theme:[34000,1.48],bird0:[3000,.076],bird1:[3000,.07],breeze:[8000,.16]}
writeFileSync('content/score.json',JSON.stringify(Object.fromEntries(Object.entries(sounds).map(([key,[ms,gain]])=>[key,{src:'/audio/'+key+'.mp3',ms,gain,speaker:'',text:''}])),null,2)+'\n')
