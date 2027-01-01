import Link from 'next/link'
import {ArrowRight,Download} from 'lucide-react'
import {person,toolkit} from '@/content/studio'
import {availableResumes} from '@/server/resume'
import {Contact} from './Contact'
import {WorkList} from './Tour'
import {PrintButton} from './PrintButton'

export async function Profile(){
 const files=await availableResumes()
 return <main id="main" className="page profile">
  <div className="eyebrow"><i/>Professional overview</div>
  <h1>{person.name}</h1>
  <div className="profileGrid"><div><p>{person.focus}</p><Contact/></div>
   <div className="resumeDesk" id="resume" tabIndex={-1}><h2>Resume</h2>
    {files.length?files.map(f=><a className="textLink" download key={f.name} href={f.href}><Download/>{f.name} PDF</a>):<p>A resume PDF isn’t available yet. Print this profile or save a copy as a PDF.</p>}
    <PrintButton/>
   </div>
  </div>
  <div className="bioColumns"><section><h2>Selected work</h2><WorkList/></section>
  <section id="skills"><h2>Technical toolkit</h2><dl className="notes">{toolkit.map(([label,line])=><div key={label}><dt>{label}</dt><dd>{line}</dd></div>)}</dl>
  <h2>Education</h2><p>{person.education}</p></section></div>
  <Link className="textLink" href="/reading">Published writing <ArrowRight/></Link>
  <Link className="textLink" href="/now">Current work <ArrowRight/></Link>
 </main>
}
