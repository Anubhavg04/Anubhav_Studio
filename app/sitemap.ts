import {origin} from '@/server/origin'
import {scenes} from '@/content/studio'
import {projects} from '@/content/projects'
export default function sitemap(){
 return [...scenes.map(s=>s.url),'/overview','/reading','/privacy',...projects.map(p=>'/projects/'+p.slug)].map(path=>({url:origin+path}))
}
