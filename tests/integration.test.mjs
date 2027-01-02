import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn,execFile} from 'node:child_process'
import {promisify} from 'node:util'
const run=promisify(execFile)
import {once} from 'node:events'
import {readFile} from 'node:fs/promises'
import postgres from 'postgres'
import {setTimeout as sleep} from 'node:timers/promises'
import {randomUUID} from 'node:crypto'

async function launch(port,config){
 const host='http://127.0.0.1:'+port
 const proc=spawn(process.execPath,['node_modules/next/dist/bin/next','start','-p',String(port),'-H','127.0.0.1'],{
   env:{...process.env,NEXT_TELEMETRY_DISABLED:'1',SITE_URL:host,...config},windowsHide:true,stdio:'inherit'
 })
 const close=async()=>{if(proc.exitCode===null){const exit=once(proc,'exit');proc.kill();await exit}}
 for(let i=0;i<80;i++){
   if(proc.exitCode!==null)break
   await sleep(350)
   try{if((await fetch(host+'/')).ok)return {host,close}}catch{}
 }
 await close()
 throw Error('Isolated test server did not start')
}
test('API and database behavior on a fresh disposable cluster database',async t=>{
 const file=await readFile('.env.local','utf8')
 assert.match(file,/^# Local-only Anubhav studio cluster/)
 const url=new URL(file.match(/^DATABASE_URL=(.+)/m)[1].trim())
 if(!['127.0.0.1:55439','127.0.0.1:45439'].includes(url.host)||url.pathname!=='/postgres')throw Error('Expected the dedicated local test cluster')
 const root=postgres(url.href,{max:1}),name='studio_test_'+randomUUID().replaceAll('-','')
 await root`create database ${root(name)}`
 url.pathname='/'+name
 const sql=postgres(url.href,{max:1})
 let app
 try{
   // Run the actual migration twice against this suite's isolated database.
   for(let i=0;i<2;i++)await run(process.execPath,['scripts/setup.mjs'],{env:{...process.env,DATABASE_URL:url.href}})
   const token=randomUUID()
   app=await launch(3112,{DATABASE_URL:url.href,METRIC_SCOPE:'tests',STUDIO_SECRET:randomUUID(),ADMIN_TOKEN:token})
   const request=(feature,body,admin=false,headers={})=>fetch(app.host+'/api/'+feature,{
     method:body?'POST':'GET',headers:{Origin:app.host,'Content-Type':'application/json','User-Agent':'Studio QA',...admin?{Authorization:'Bearer '+token}:{},...headers},
     body:body?JSON.stringify(body):undefined})
   const counts=async()=> (await request('visits')).json()
   const hit={id:randomUUID(),consent:true}
   await t.test('zero seed, bot filter, origin and consent',async()=>{
     assert.deepEqual(await counts(),{total:0,active:0,preview:true})
     assert.equal((await request('visits',hit,false,{Origin:'https://elsewhere.example'})).status,403)
     await request('visits',hit,false,{'User-Agent':'ExampleBot'})
     await request('visits',{...hit,consent:false})
     assert.equal((await counts()).total,0)
   })
   await t.test('concurrent duplicate check-ins, expiry, refresh and withdrawal',async()=>{
     await Promise.all(Array.from({length:4},()=>request('visits',hit)))
     assert.deepEqual(await counts(),{total:1,active:1,preview:true})
     const [row]=await sql`select * from studio_visitors`
     assert.notEqual(row.visitor,hit.id)
     await sql`update studio_visitors set seen=now()-interval '91 seconds'`
     assert.deepEqual(await counts(),{total:1,active:0,preview:true})
     await request('visits',hit)
     assert.equal((await counts()).active,1)
     await request('visits',{...hit,forget:true})
     assert.equal((await counts()).total,0)
   })
   const note={name:"O'Neil",message:'Test entry for moderation.'}
   await t.test('validation, pending status, moderation authorization, publication and removal',async()=>{
     assert.equal((await request('notes',{...note,message:'<b>hello</b>'})).status,400)
     assert.equal((await request('notes',note)).status,202)
     assert.equal((await request('notes',note)).status,202)
     assert.deepEqual((await (await request('notes')).json()).entries,[])
     assert.equal((await request('moderation')).status,401)
     const entries=await (await request('moderation',null,true)).json()
     assert.equal(entries.length,1)
     const id=entries[0].id
     assert.equal((await request('moderation',{id,action:'approve'})).status,401)
     const owner=async(...args)=>(await run(process.execPath,['scripts/moderate.mjs',...args],{
       env:{...process.env,SITE_URL:app.host,ADMIN_TOKEN:token}
     })).stdout
     assert.match(await owner('list'),/pending/)
     await owner('reject',id)
     assert.match(await owner('list'),/rejected/)
     assert.deepEqual((await (await request('notes')).json()).entries,[])
     assert.equal((await request('moderation',{id,action:['delete']},true)).status,400)
     await owner('approve',id)
     assert.match(await owner('list'),/approved/)
     assert.deepEqual((await (await request('notes')).json()).entries,[{id,...note}])
     await owner('delete',id)
     assert.deepEqual(await (await request('moderation',null,true)).json(),[])
     assert.deepEqual((await (await request('notes')).json()).entries,[])
   })
   await t.test('submission and new browser throttling',async()=>{
     for(let i=0;i<2;i++)await request('notes',note)
     assert.equal((await request('notes',note)).status,429)
     let last
     for(let i=0;i<13;i++)last=await request('visits',{...hit,id:randomUUID()})
     assert.equal(last.status,429)
   })
   await t.test('retention removes only expired unapproved notes and stale browser records',async()=>{
     await sql`INSERT INTO studio_notes(scope,name,message,approved,created) VALUES
       ('tests','Expiry','Old pending',false,now()-interval '31 days'),
       ('tests','Expiry','Old approved',true,now()-interval '31 days'),
       ('tests','Expiry','New pending',false,now()-interval '29 days')`
     await sql`INSERT INTO studio_visitors(scope,visitor,seen) VALUES
       ('tests','expired',now()-interval '366 days'),
       ('tests','retained',now()-interval '364 days')`
     await sql`UPDATE studio_limits SET expires=now()-interval '1 second'`
     await counts()
     const saved=await sql`SELECT message FROM studio_notes WHERE name='Expiry' ORDER BY message`
     assert.deepEqual(Array.from(saved,r=>r.message),['New pending','Old approved'])
     const records=await sql`SELECT visitor FROM studio_visitors WHERE visitor IN ('expired','retained')`
     assert.deepEqual(Array.from(records,r=>r.visitor),['retained'])
   })
   await t.test('production scope isolates visitor counts and persists moderated notes across a restart',async()=>{
     await app.close()
     const origin='https://studio.example.invalid'
     const settings={DATABASE_URL:url.href,STUDIO_SECRET:randomUUID(),METRIC_SCOPE:'production',ADMIN_TOKEN:token,VERCEL_ENV:'production'}
     app=await launch(3112,settings)
     assert.equal((await request('visits')).status,503)
     await app.close()
     app=await launch(3112,{...settings,SITE_URL:origin})
     const production={Origin:origin}
     const empty={total:0,active:0,preview:false}
     assert.deepEqual(await counts(),empty)
     await request('visits',hit,false,{...production,'User-Agent':'HeadlessChrome'})
     assert.deepEqual(await counts(),empty)
     assert.equal((await request('visits',hit,false,production)).status,200)
     assert.deepEqual(await counts(),{total:1,active:1,preview:false})
     await sql`UPDATE studio_visitors SET seen=now()-interval '91 seconds' WHERE scope='production'`
     assert.deepEqual(await counts(),{total:1,active:0,preview:false})
     await request('visits',{id:hit.id,forget:true},false,production)
     assert.deepEqual(await counts(),empty)
     const stored={name:'Release QA',message:'Production scope storage check'}
     assert.equal((await request('notes',stored,false,production)).status,202)
     const [pending]=await sql`SELECT id,approved,rejected,message FROM studio_notes WHERE scope='production'`
     assert.equal(pending.message,stored.message)
     assert.equal(pending.approved||pending.rejected,false)
     const {id}=pending
     await app.close()
     app=await launch(3112,{...settings,SITE_URL:origin})
     const inbox=async()=> (await request('moderation',null,true)).json()
     assert.deepEqual((await inbox()).map(n=>n.id),[id])
     assert.deepEqual(await (await request('moderation?before='+id,null,true)).json(),[])
     const publicNotes=async()=> (await (await request('notes')).json()).entries
     assert.deepEqual(await publicNotes(),[])
     const moderate=(action,admin=true)=>request('moderation',{id,action},admin,production)
     for(const action of ['approve','reject','delete'])assert.equal((await moderate(action,false)).status,401)
     assert.equal((await moderate('reject')).status,200)
     assert.equal((await inbox())[0].rejected,true)
     assert.deepEqual(await publicNotes(),[])
     assert.equal((await moderate('approve')).status,200)
     assert.deepEqual(await publicNotes(),[{id,...stored}])
     assert.equal((await moderate('delete')).status,200)
     assert.deepEqual(await inbox(),[])
     assert.deepEqual(await publicNotes(),[])
     const [row]=await sql`SELECT count(*)::int AS n FROM studio_visitors WHERE scope='tests'`
     assert.ok(row.n>0)
   })
 }finally{
   await app?.close()
   await sql.end()
   await root`drop database ${root(name)} with (force)`
   await root.end()
 }
})
test('no credentials disables writes and metrics',async()=>{
 const app=await launch(3113,{DATABASE_URL:'',STUDIO_SECRET:'',ADMIN_TOKEN:''})
 try{for(const path of ['notes','visits','moderation'])assert.equal((await fetch(app.host+'/api/'+path)).status,503)}
 finally{await app.close()}
})
