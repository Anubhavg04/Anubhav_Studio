'use client'
import Link from 'next/link'
export default function ErrorPage({reset}:{reset:()=>void}){
  return <main id="main" className="page"><h1>This room couldn’t load.</h1><button className="btn primary" onClick={reset}>Try again</button><Link className="textLink" href="/overview">Professional overview</Link></main>
}
