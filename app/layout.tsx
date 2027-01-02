import type {Metadata} from 'next'
import { connection } from 'next/server'
import { Analytics } from '@vercel/analytics/next'
import '@fontsource-variable/dm-sans/index.css'
import '@fontsource-variable/caveat/index.css'
import './studio.css'
import './loft.css'
import './living.css'
import './polish.css'
import './cinema.css'
import { Shell } from '@/components/Shell'
import { person } from '@/content/studio'
import { origin } from '@/server/origin'

export const metadata:Metadata={
  metadataBase: new URL(origin),
  title:{default:'Anubhav’s Studio — '+person.role,template:'%s · Anubhav’s Studio'},
  description:'Anubhav Gupta, software engineer focused on backend systems and AI products. Explore Veyrpath, StockPilot and ResolveDesk, technical writing and a printable resume.',
  openGraph:{type:'website',siteName:'Anubhav’s Studio'},
  twitter:{card:'summary_large_image'}
}
export default async function Layout({children}:{children:React.ReactNode}){
  await connection()
  return <html lang="en"><body><Shell>{children}</Shell>{process.env.VERCEL_ENV==='production'&&<Analytics />}</body></html>
}
