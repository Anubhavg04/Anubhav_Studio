import Link from 'next/link'
import {ArrowLeft,ArrowUpRight} from 'lucide-react'
import {Shelf} from '@/components/Shelf'
import {profiles} from '@/content/writing'
import {BookCorner} from '@/components/BookCorner'
export const metadata={title:'Reading Room',description:'Published engineering articles by Anubhav Gupta on Medium and DEV.',alternates:{canonical:'/reading'}}
export default function Reading(){
 return <main id="main" className="reading">
  <aside><Link href="/about" className="softLink"><ArrowLeft/>Back to the lounge</Link>
    <BookCorner/>
  </aside>
  <div className="shelf">
    <div className="micro">Writing by Anubhav Gupta</div>
    <h1>Reading <em>Room.</em></h1>
    <div className="profileLinks">{Object.entries(profiles).map(([name,url])=><a key={url} href={url} target="_blank" rel="noopener noreferrer">{name==='DEV'?'DEV Community':name}<ArrowUpRight/></a>)}</div>
    <Shelf/>
    <Link href="/projects" className="gold">Explore projects <ArrowUpRight/></Link>
  </div>
 </main>
}
