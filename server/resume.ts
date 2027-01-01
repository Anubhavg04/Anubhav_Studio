import {stat} from 'node:fs/promises'
import {join} from 'node:path'
import {resumes} from '@/content/studio'

export async function availableResumes(){
 const entries=await Promise.all(resumes.map(async ([name,file])=>{
  try{
   const info=await stat(join(process.cwd(),'public','resume',file))
   return info.isFile()&&info.size?{name,href:'/resume/'+file}:null
  }catch{return null}
 }))
 return entries.filter(item=>item!==null)
}
