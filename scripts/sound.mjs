import {execFileSync} from 'node:child_process'
import ffmpeg from '@ffmpeg-installer/ffmpeg'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'

// The chosen Sound takes remain private. Only the edited masters ship.
const sources={
 hello:['actor',[[.28,.96],[1.26,2.24],[2.49,3.99]]],
 call:['actor',[[4.42,5.39],[5.99,8.73]]],
 follow:['reply',[[10.17,10.87],[10.98,11.68],[11.84,12.77],[13.25,14.26]]],
 tea:['nook',[[4.99,6.21],[6.61,8.76]]],
 shelf:['nook',[[9.49,11.38],[11.8,13.73]]],
 screen:['nook',[[14.39,18.29]]],
 lab:['nook',[[19.03,20.13],[20.6,22.7]]],
 race:['actor',[[9.43,11.88],[12.22,14.09]]],
 source:['nook',[[23.38,27.28]]],
 evidence:['actor',[[14.74,17.19],[17.36,19.18]]],
 notebook:['nook',[[28.03,29.56],[30.53,31.84]]],
 book:['nook',[[32.49,36.75]]],
 goodbye:['actor',[[20.05,21.63],[21.82,23.98]]],
 bell:['foley',[[0,2.73]]],door:['foley',[[2.99,5.12]]],
 steps:['foley',[[6,7.95]]],keys:['office',[[.09,2.63]]],paper:['office',[[6.5,7.98]]],
 wings:['foley',[[15.29,16.61]]],cup:['foley',[[17.83,18.98]]],
 lamp:['foley',[[20.24,20.88]]],wake:['foley',[[8.22,8.98]]],
 room:['foley',[[23.8,37.8]]]
}
const lines={
 hello:"Hey! I’m Anubhav. I’m glad you made it.",call:"Come on in. Nook, could you show our guest around?",
 follow:"On it! Hi, I’m Nook. This way!",tea:"Tea or coffee? I’ve saved you the sunny seat.",
 shelf:"This is my favorite shelf. Pick something to read.",screen:"Let’s wake up the screen. What shall we try first?",
 lab:"Here’s the lab. You get to run the experiment.",race:"Two orders, one last item. Watch the version number.",
 source:"Which passage would you trust? Let’s check the source.",evidence:"A good draft needs evidence. I want to see the source.",
 notebook:"His notebook’s open. Want a peek?",book:"Before you go, there’s a little space in the guestbook.",
 goodbye:"Thanks for coming by. I’d love to hear what you think."
}
const gains={bell:.31,door:.33,steps:.35,keys:.24,paper:.32,wings:.28,cup:.26,lamp:.27,wake:.29,room:.049}
const master='audio/masters/',web='public/audio/'
for(const f of [master,web])mkdirSync(f,{recursive:true})
const rebuild=process.argv.includes('--edit')
const manifest={}
for(const [id,[src,cuts]] of Object.entries(sources)){
 const name=master+id+'.wav'
 if(rebuild){
   const raw=readFileSync('.cache/audio-v3/'+src+'.wav')
   if(raw.readUInt32LE(24)!==48000||raw.readUInt16LE(22)!==2||raw.readUInt16LE(34)!==16)throw Error('Expected stereo PCM')
   const mono=cuts.flatMap(([a,b])=>{
     const n=Math.round((b-a)*48000),fade=id==='room'?36000:id==='bell'?80:410
     return Array.from({length:n},(_,i)=>{
       const k=44+4*(i+Math.round(a*48000))
       return (raw.readInt16LE(k)*.55+raw.readInt16LE(k+2)*.45)*Math.min(1,i/fade,(n-1-i)/fade)
     })
   })
   const peak=mono.reduce((p,x)=>Math.max(p,Math.abs(x)),0)
   if(!peak)throw Error('Empty clip '+id)
   const wav=Buffer.alloc(44+mono.length*2)
   raw.copy(wav,0,0,44)
   wav.writeUInt32LE(wav.length-8,4);wav.writeUInt16LE(1,22);wav.writeUInt32LE(96000,28);wav.writeUInt16LE(2,32);wav.writeUInt32LE(wav.length-44,40)
   mono.forEach((v,i)=>wav.writeInt16LE(Math.round(v/peak*24500),44+i*2))
   writeFileSync(name,wav)
 }
 const wav=readFileSync(name)
 execFileSync(ffmpeg.path,['-v','error','-y','-i',name,'-ac','1','-ar','32000','-b:a',lines[id]?'80k':'64k',web+id+'.mp3'],{windowsHide:true})
 manifest[id]={src:'/audio/'+id+'.mp3',ms:Math.round((wav.length-44)/96),speaker:lines[id]?(src==='actor'?'Anubhav':'Nook'):'',text:lines[id]||'',gain:gains[id]??.9}
}
writeFileSync('content/audio.json',JSON.stringify(manifest,null,2)+'\n')
console.log('Packed',Object.keys(manifest).length,'cues')
