import sharp from 'sharp'
import {readFile} from 'node:fs/promises'
const frames=await Promise.all(Array.from({length:16},(_,i)=>readFile('.cache/nook/nook'+i+'.png')))
const packed=await Promise.all(frames.map(f=>sharp(f).webp({quality:89}).toBuffer()))
if(packed.some(b=>b.equals(packed[0])&&b!==packed[0]))throw Error('Repeated pose')
const sheet=await sharp({create:{width:1280,height:1280,channels:4,background:'#00000000'}}).composite(frames.map((input,i)=>({input,left:i%4*320,top:Math.floor(i/4)*320}))).webp({quality:89,alphaQuality:94}).toBuffer()
await sharp(sheet).toFile('public/loft/nook-action.webp')
await sharp(frames[0]).webp({quality:94}).toFile('public/loft/nook-still.webp')
await sharp(sheet).resize(500).flatten({background:'#402817'}).toFile('.cache/nook-check.png')
console.log('Nook',sheet.length,'bytes')
