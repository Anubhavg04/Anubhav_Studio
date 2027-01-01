'use client'
import { useState } from 'react'
import { ArrowUpRight, Copy, Mail,Check } from 'lucide-react'
import {person} from '@/content/studio'
export function Contact(){
  const [status,set]=useState('')
  async function copy(){
    try{await navigator.clipboard.writeText(person.email);set('Copied')}catch{set('Select the address to copy it.')}
  }
  return <div className="contact">
    <div><a href={'mailto:'+person.email}><Mail/>{person.email}</a><button aria-label="Copy email address" onClick={copy}>{status==='Copied'?<Check/>:<Copy/>}</button><span role="status">{status}</span></div>
    <div>{Object.entries(person.links).map(([name,url])=><a key={name} href={url} rel="noopener noreferrer" target="_blank">{name}<ArrowUpRight/></a>)}</div>
  </div>
}
