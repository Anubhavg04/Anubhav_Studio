import postgres from 'postgres'
import {readFile} from 'node:fs/promises'
if(!process.env.DATABASE_URL)throw Error('Configure DATABASE_URL')
if(!URL.canParse(process.env.DATABASE_URL))throw Error('Invalid DATABASE_URL')
const url=new URL(process.env.DATABASE_URL)
if(!['postgres:','postgresql:'].includes(url.protocol)||!url.hostname)throw Error('Expected a PostgreSQL URL')
if(!['localhost','127.0.0.1','[::1]'].includes(url.hostname))url.searchParams.set('sslmode','verify-full')
const sql=postgres(url.href,{max:1,prepare:false})
try{
 await sql.unsafe(await readFile(new URL('../server/schema.sql',import.meta.url),'utf8'))
 console.log('Schema ready')
}finally{await sql.end()}
