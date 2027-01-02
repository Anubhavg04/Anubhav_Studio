import camera from '@/content/camera.json'

export const focus=[.613,.357,.501,.501,.488,.404]
export function stop(index:number){
 const [x,y,s]=camera.stops[index]
 return [index===2 ? .2385 : x,y,s]
}
export type Cue = { line:string, poses:number[], beat:number, hold:number }
const idle=[[7,8,7,9,7],[0,1,0,2,0],[0,1,2,1,0,2,5,3],[0,1,0,4,0],[0,1,2,3,4,5,6,7,6,5,0],[4,6,4,5,4]]
export function conversation(index:number,cue?:string|null):Cue[]{
 let poses=idle[index]
 if(index===0)poses=cue==='call'?[4,7,5,6,6,5]:cue==='hello'?[0,2,0,3,0,1,0,4,7]:[0,2,0,4,7]
 if(index===0&&cue==='follow')poses=[6,5,5,7,8,7]
 if(index===2)poses=cue==='screen'?[4,4,3,3,4,5,0,1,2,1,0]:[3,1,0,2,0,1,2,0,5,0]
 if(index===3)poses=cue==='evidence'?[0,3,1,2,2,1,4,0]:cue==='race'?[0,1,2,1,0,3,4,0]:[0,1,0]
 if(index===4)poses=[0,1,2,3,4,5,6,6,7,6,5,0]
 if(index===5)poses=cue==='goodbye'?[0,2,0,1,0,2,0,1,0,3,0]:[4,5,4,6,4]
 return [cuePose(poses,index===2?180:index===3&&cue?430:index===4?225:cue==='hello'?335:cue==='follow'?385:index===0&&cue==='call'?405:184)]
}
function cuePose(poses:number[],beat:number){return {line:'',poses,beat,hold:2100}}
export function perform(el:HTMLElement,index:number,dialogue:Cue[],onType:()=>void){
  const names=index===4?['write1','write2','write3','write4','write5','lift','look','blink']:camera.sheets[index]
  const rows=Math.ceil(names.length/4)
  const poses=new Image()
  poses.src='/loft/'+['welcome','meet','desk','lab','think','bye'][index]+'-action.webp'
  let disposed=false,timer:ReturnType<typeof setTimeout>
  let i=0,j=0
  function tick(){
    if(disposed)return
    const active=dialogue[i]
    const frames=active?.poses||idle[index]
    const frame=frames[j]
    el.style.backgroundPosition=frame%4*100/3+'% '+Math.floor(frame/4)*100/Math.max(1,rows-1)+'%'
    const pose=names[frame]
    if(index===2&&j===frames.findIndex(f=>f===0||f===1||f===2))onType()
    const blink=/blink|shut|close|pause|reflect/i.test(pose)
    let duration=blink?95:active?.beat??(index===2?145:index===4?215:420)
    if(++j===frames.length){
      duration+=active?.hold??(index===2?1050+(i%3)*540:2650+((i*7+index)%11)*280)
      j=0;i++
    }
    timer=setTimeout(tick,duration)
  }
  poses.decode().then(()=>{
    if(disposed)return
    el.style.backgroundImage='url("'+poses.src+'")'
    el.style.backgroundSize='400% '+rows*100+'%'
    tick()
  }).catch(()=>{})
  return ()=>{disposed=true;clearTimeout(timer)}
}

// The near plane leads the timber posts while the dolly tracks the host.
// Camera locations and focal changes are sampled from the master .blend.
export function travel(stage:HTMLElement,start:number,end:number,finish:()=>void){
  const direction=Math.sign(end-start),distance=Math.abs(end-start)
  const track=stage.querySelector<HTMLElement>('.track')!
  const wings=stage.querySelector<HTMLElement>('.proscenium')!
  const walker=stage.querySelector<HTMLElement>('.walker')!
  const from=stop(start),to=stop(end)
  const direct=distance===1
  const time=direct?1160:690
  const keys=camera.curves[Math.min(start,end)]
  const samples=keys.map((_,i)=>{
    const t=i/(keys.length-1)
    const [x,zoom]=keys[direction>0?i:keys.length-i-1]
    const u=direction>0?x:1-x
    const travel=(1-u)*direction
    const zoomed=1+(zoom-1)*(direct?1:.68)
    const delta=(end-start+to[0]-from[0])
    const px=from[0]+delta*t-u*(end-start)
    const py=from[1]*(1-t)+to[1]*t+.043*Math.sin(t*Math.PI)
    const stride=Math.floor(t*20)%10
    return {travel,zoomed,px,py,t,stride}
  })
  const animations=[
    track.animate(samples.map(({travel,zoomed})=>({transform:'scale('+zoomed+') translateX('+travel*100+'%)'})),time),
    wings.animate(samples.map(({travel,zoomed,t})=>({transform:'scale('+zoomed+') translateX('+(travel*100+Math.sin(2*Math.PI*t)*direction*6.7)+'%)'})),time)
  ]
  if(matchMedia('(max-width:900px), (max-width:1100px) and (orientation:portrait)').matches){
    const film=stage.querySelector<HTMLElement>('.film')!
    const portrait=matchMedia('(max-width:740px)').matches
    const crop=(index:number)=>portrait&&(index===2||index===3)
    const scale=(index:number)=>crop(index)?(index===3&&innerWidth<=370?1.45:1.59):16/9
    const compose=(index:number)=>({
      transform:'translate(-'+focus[index]*100+'%,-50%) scale('+(scale(index)/scale(end))+')',
      top:(crop(index)?58:50)+'%', transformOrigin:focus[index]*100+'% 50%'
    })
    animations.push(film.animate([compose(start),compose(end)],{duration:time,easing:'ease-in-out'}))
  }
  if(direct){
    const frames=samples.map(({px,py,t,zoomed})=>({
      left:((px-.5)*zoomed+.5)*100+'%',top:((py-.5)*zoomed+.5)*100+'%',
      transform:'translate(-50%,-86%) scale('+direction*zoomed+','+zoomed+')',
      opacity:Math.min(1,9*t,9*(1-t)),
      easing:'linear'
    }))
    const steps=samples.map(({stride})=>({
      backgroundPosition:(stride%4*100/3)+'% '+Math.floor(stride/4)*50+'%',
      easing:'steps(1,end)'
    }))
    animations.push(walker.animate(frames,time),walker.animate(steps,time))
  }
  const timer=setTimeout(finish,time)
  return ()=>{clearTimeout(timer);animations.forEach(a=>a.cancel())}
}
