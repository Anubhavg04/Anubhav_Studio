import {notFound} from 'next/navigation'
import {scenes} from '@/content/studio'
import {Tour} from '@/components/Tour'

type Props={params:Promise<{scene:string}>}
export async function generateMetadata({params}:Props){
 const {scene}=await params
 return {title:scenes.find(s=>s.url==='/'+scene)?.title,alternates:{canonical:'/'+scene}}
}
export default async function Page({params}:Props){
 const {scene}=await params
 const i=scenes.findIndex(s=>s.url==='/'+scene)
 if(i<1)notFound()
 return <Tour index={i}/>
}
