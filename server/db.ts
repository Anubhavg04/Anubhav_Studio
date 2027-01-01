import {createHmac,timingSafeEqual} from 'node:crypto'
import {isIP} from 'node:net'
import postgres from 'postgres'
import {local} from './origin'

function databaseUrl(raw?:string){
  if(!raw||!URL.canParse(raw))return
  const url=new URL(raw)
  if(!['postgres:','postgresql:'].includes(url.protocol)||!url.hostname)return
  if(!['localhost','127.0.0.1','[::1]'].includes(url.hostname))url.searchParams.set('sslmode','verify-full')
  return url.href
}
const url=databaseUrl(process.env.DATABASE_URL)
const key=process.env.STUDIO_SECRET
const token=process.env.ADMIN_TOKEN
const defined=process.env.METRIC_SCOPE
export const scope=defined??'local'
export const adminEnabled=!!token&&token.length>=32&&token!==key
const target=process.env.VERCEL_ENV
const validTarget=target==='production'?scope==='production'&&!local:target!=='preview'||scope!=='production'
export const db= url && validTarget && key && key.length>=32 &&
  /^[a-z0-9_-]{1,32}$/.test(scope) && (local?scope!=='production':!!defined&&scope!=='local')
 ? postgres(url,{max:3,prepare:false,connect_timeout:4,idle_timeout:20,connection:{statement_timeout:5000}}):null

export function hash(data:string){
  return createHmac('sha256',key!).update(scope+':'+data).digest('hex')
}
export function authorized(req:Request){
  if(!adminEnabled)return false
  const actual=hash(req.headers.get('authorization')||'')
  return timingSafeEqual(Buffer.from(actual),Buffer.from(hash('Bearer '+token)))
}
export async function limited(req:Request,kind:string,max:number,seconds=60){
  // Only use a header that a trusted edge completely overwrites.
  const trusted=process.env.TRUSTED_IP_HEADER
  const raw=trusted ? req.headers.get(trusted)?.trim() : undefined
  const bucket=hash(kind+':'+(raw && isIP(raw)?raw:'shared'))
  const [row]=await db!<{hits:number}[]>`
    INSERT INTO studio_limits(bucket,hits,expires)
    VALUES(${bucket},1,now()+${seconds} * interval '1 second')
    ON CONFLICT(bucket) DO UPDATE SET
      hits=CASE WHEN studio_limits.expires<=now() THEN 1 ELSE studio_limits.hits+1 END,
      expires=CASE WHEN studio_limits.expires<=now() THEN excluded.expires ELSE studio_limits.expires END
    RETURNING hits`
  if(row.hits===1){
    await db!`DELETE FROM studio_limits WHERE expires<now()`
    await db!`DELETE FROM studio_notes WHERE scope=${scope} AND NOT approved AND created<now()-interval '30 days'`
    await db!`DELETE FROM studio_visitors WHERE scope=${scope} AND seen<now()-interval '365 days'`
  }
  return row.hits>max
}
