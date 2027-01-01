import sharp from 'sharp'
import { mkdir,readFile } from 'node:fs/promises'

const from='.cache/loft/',to='public/loft/'
const names=['welcome','meet','desk','lab','think','bye']
await mkdir(to,{recursive:true})
const task=process.argv[2]
if(!task||task==='plates'){
 for(const id of [...names,'wings']){
   await sharp(from+id+'.png').webp({quality:89,effort:5}).toFile(to+id+'.webp')
   if(id==='wings')continue
   await sharp(from+id+'.png').resize(960).webp({quality:80}).toFile(to+id+'-small.webp')
 }
}
if(!task||task==='host'){
 const {sheets}=JSON.parse(await readFile('content/camera.json'))
 for(const [i,keys] of [...sheets,Array.from({length:10},(_,i)=>'stride'+i)].entries()){
   const id=names[i]||'walk',width=432,height=576
   const cells=keys.map((name,i)=>({input:from+name+'.png',left:i%4*width,top:Math.floor(i/4)*height}))
   await sharp(cells[0].input).webp({quality:90}).toFile(to+id+'-still.webp')
   await sharp({create:{width:4*width,height:Math.ceil(keys.length/4)*height,channels:4,background:'#00000000'}})
    .composite(cells).webp({quality:82,alphaQuality:87,effort:5}).toFile(to+id+'-action.webp')
 }
}
