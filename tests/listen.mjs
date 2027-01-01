// In Chrome only, mirror the final Web Audio connection. No microphone or OS volume changes.
export function monitor(record=false){
 const real=AudioNode.prototype.connect
 const start=AudioBufferSourceNode.prototype.start
 window.heard={opened:0,events:[],chunks:[],first:0}
 const trace=window.heard
 AudioBufferSourceNode.prototype.start=function(...args){
   trace.events.push({at:Date.now(),duration:this.buffer?.duration,loop:this.loop,rate:this.playbackRate.value})
   return start.apply(this,args)
 }
 AudioNode.prototype.connect=function(dest,...rest){
   const result=real.call(this,dest,...rest)
   if(dest===this.context.destination){
     trace.opened++
     const ctx=this.context,analyser=ctx.createAnalyser()
     analyser.fftSize=2048
     real.call(this,analyser)
     const data=new Float32Array(analyser.fftSize)
     trace.level=()=>{
       analyser.getFloatTimeDomainData(data)
       return Math.sqrt(data.reduce((sum,x)=>sum+x*x,0)/data.length)
     }
     if(record){
       const mix=ctx.createMediaStreamDestination()
       real.call(this,mix)
       const recorder=new MediaRecorder(mix.stream,{mimeType:'audio/webm;codecs=opus',audioBitsPerSecond:128000})
       recorder.ondataavailable=e=>trace.chunks.push(e.data)
       trace.first=Date.now()/1000
       recorder.start(500)
       trace.finish=()=>new Promise(resolve=>{
         recorder.onstop=async()=>{
           const reader=new FileReader()
           reader.onload=()=>resolve({start:trace.first,data:reader.result.split(',')[1],events:trace.events})
           reader.readAsDataURL(new Blob(trace.chunks,{type:'audio/webm'}))
         }
         recorder.stop()
       })
     }
   }
   return result
 }
}
