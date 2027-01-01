import {origin,local} from '@/server/origin'
export default function robots(){
 return {rules:{userAgent:'*',disallow:local?'/':'/api/'},sitemap:origin+'/sitemap.xml'}
}
