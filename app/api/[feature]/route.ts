import {adminEnabled,authorized,db,hash,limited,scope} from '@/server/db'
import {origin} from '@/server/origin'
import {browserKey,noteFields,readJson} from '@/server/validation'

type Context={params:Promise<{feature:string}>}
function reply(value:unknown,status=200){
  return Response.json(value,{status,headers:{'Cache-Control':'private, no-store','Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'"}})
}
const busy=()=>reply({error:'Too many requests. Please try again later.'},429)
const offline=()=>reply({error:'Service unavailable.'},503)
async function handle(req:Request,{params}:Context){
  const {feature}=await params
  if(!['visits','notes','moderation'].includes(feature))return reply({},404)
  const write=req.method==='POST'
  if(write&&req.headers.get('origin')!==origin)return reply({},403)
  if(!db)return offline()
  try{
    if(await limited(req,'all',240))return busy()
    if(feature==='moderation'){
      if(!authorized(req))return reply({},401)
      if(!write){
        const before=new URL(req.url).searchParams.get('before')
        if(before!==null&&!/^[1-9]\d{0,17}$/.test(before))return reply({},400)
        return reply(await db`SELECT id,name,message,approved,rejected,created FROM studio_notes
          WHERE scope=${scope} AND (${before}::bigint IS NULL OR id<${before}::bigint) ORDER BY id DESC LIMIT 100`)
      }
      const body=await readJson(req)
      if(!body||typeof body.id!=='string'||!/^[1-9]\d{0,17}$/.test(body.id)||
         typeof body.action!=='string'||!['approve','reject','delete','remove'].includes(body.action))return reply({},400)
      const {id,action}=body
      const result=action==='remove'||action==='delete'
        ?await db`DELETE FROM studio_notes WHERE scope=${scope} AND id=${id} RETURNING id`
        :await db`UPDATE studio_notes SET approved=${action==='approve'}, rejected=${action==='reject'}
          WHERE scope=${scope} AND id=${id} RETURNING id`
      return result.length?reply({ok:true}):reply({},404)
    }
    if(feature==='notes'){
      if(!adminEnabled)return offline()
      if(!write)return reply({entries:await db`SELECT id,name,message FROM studio_notes WHERE scope=${scope} AND approved AND NOT rejected ORDER BY created DESC LIMIT 30`})
      if(await limited(req,'submissions',5,600))return busy()
      const body=await readJson(req)
      const fields=body&&noteFields(body)
      if(!fields)return reply({error:'Use a name up to 40 characters and a plain message of 3–300 characters. Please leave out links and email addresses.'},400)
      await db`INSERT INTO studio_notes(scope,name,message) VALUES(${scope},${fields.name},${fields.message}) ON CONFLICT DO NOTHING`
      return reply({pending:true},202)
    }
    if(write){
      const body=await readJson(req)
      if(!body||!browserKey(body.id))return reply({},400)
      const id=hash('visit:'+body.id)
      if(body.forget===true){
        await db`DELETE FROM studio_visitors WHERE visitor=${id} AND scope=${scope}`
        return reply({removed:true})
      }
      if(body.consent!==true||/bot|crawler|spider|headless|preview|slurp|curl|wget/i.test(req.headers.get('user-agent')||'bot'))return reply({ignored:true})
      const seen=await db`UPDATE studio_visitors SET seen=now() WHERE scope=${scope} AND visitor=${id} RETURNING seen`
      if(!seen.length){
        if(await limited(req,'first',12,600))return busy()
        await db`INSERT INTO studio_visitors(scope,visitor) VALUES(${scope},${id}) ON CONFLICT(scope,visitor) DO UPDATE SET seen=now()`
      }
    }
    const [counts]=await db`SELECT COUNT(*)::int AS total, COUNT(*) FILTER(WHERE seen>now()-interval '90 seconds')::int AS active FROM studio_visitors WHERE scope=${scope}`
    return reply({...counts,preview:scope!=='production'})
  }catch{return offline()}
}
export {handle as GET,handle as POST}
