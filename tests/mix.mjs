import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync} from 'node:fs'
import ffmpeg from '@ffmpeg-installer/ffmpeg'

// Chrome can stop emitting Opus packets while the tour is unmounted.
// Recover gaps from sample timestamps without stretching either voice.
export function align(stereo=false){
 const run=args=>execFileSync(ffmpeg.path,args,{windowsHide:true,maxBuffer:32e6})
 const mix=JSON.parse(readFileSync('.cache/qa/playback.json','utf8'))
 const rate=48000
 const input='.cache/sound.webm'
 const rmsLog=run(['-hide_banner','-loglevel','error','-i',input,'-af','asetnsamples=n=960:p=0,astats=metadata=1:reset=1,ametadata=print:key=lavfi.astats.Overall.RMS_level:file=-','-f','null','-']).toString()
 const pcm=run(['-loglevel','error','-i',input,'-af','asetpts=N/SR/TB','-ac','1','-ar',String(rate),'-f','s16le','pipe:1'])
 const timestamps=[...rmsLog.matchAll(/pts_time:([-0-9.]+)/g)].map(m=>Math.round(Number(m[1])*rate))
 if(!timestamps.length||Math.abs(960*timestamps.length-pcm.length/2)>=960)throw Error('Capture timestamps missing')
 const raw=Buffer.alloc(Math.ceil((mix.seconds+1)*rate)*2)
 let prior=0,gap=0
 for(let i=1;i<=timestamps.length;i++){
   const extra=i===timestamps.length?0:timestamps[i]-timestamps[i-1]-960
   if(extra>rate*.08||i===timestamps.length){
     pcm.copy(raw,2*(prior+gap),2*prior,2*960*i)
     prior=960*i
     gap+=extra
   }
 }
 // Align the captured welcome to its measured start plus the app's 55 ms scheduling lead.
 const hello=readFileSync('audio/masters/hello.wav').subarray(44)
 const event=mix.events.find(e=>Math.abs(e.duration-hello.length/(rate*2))<.003)
 const desired=Math.round((event.at+.055)*rate)
 const expected=desired-Math.round(mix.offset*rate)
 let best=0,position=0
 for(let j=Math.max(0,expected-rate);j<expected+rate;j+=2){
   let xy=0,xx=0,yy=0
   for(let k=0;k<hello.length/2;k+=157){
     const x=hello.readInt16LE(k*2),y=raw.readInt16LE((j+k)*2)
     xy+=x*y;xx+=x*x;yy+=y*y
   }
   const score=xy/Math.sqrt(xx*yy||1)
   if(score>best){best=score;position=j}
 }
 if(best<.45)throw Error('Check the recorded host before publishing')
 const delay=desired-position
 if(stereo&&gap===0){
   console.log('Stereo alignment',delay/rate,'s, welcome correlation',best)
   return ['-itsoffset',String(delay/rate),'-i',input]
 }
 const aligned=Buffer.alloc(2*Math.ceil(mix.seconds*rate))
 raw.copy(aligned,2*Math.max(0,delay),2*Math.max(0,-delay))
 writeFileSync('.cache/aligned.pcm',aligned)
 console.log('Aligned Chrome mix',delay/rate,'s, silent intervals',gap/rate,'s')
 return ['-f','s16le','-ar',String(rate),'-ac','1','-i','.cache/aligned.pcm']
}
