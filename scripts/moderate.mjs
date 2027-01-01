const [, ,action='list',id]=process.argv
const {SITE_URL,ADMIN_TOKEN}=process.env
if(!ADMIN_TOKEN||!SITE_URL)throw Error('Set ADMIN_TOKEN and SITE_URL for the intended site')
if(!['approve','reject','delete','remove','list'].includes(action))throw Error('Use list [beforeID], approve ID, reject ID or delete ID')
const write=action!=='list'
if((write||id!==undefined)&&!/^[1-9]\d{0,17}$/.test(id||''))throw Error('Provide a positive note ID')
const site=new URL(SITE_URL)
if(site.username||site.password||site.search||site.hash||site.pathname!=='/'||
  (site.protocol!=='https:'&&!(site.protocol==='http:'&&['127.0.0.1','localhost'].includes(site.hostname))))throw Error('Use the HTTPS site origin or local preview')
const url=new URL('/api/moderation',site)
if(!write&&id)url.searchParams.set('before',id)
const res=await fetch(url,{
  method:write?'POST':'GET',redirect:'error',
  headers:{Authorization:'Bearer '+ADMIN_TOKEN,Origin:site.origin,'Content-Type':'application/json'},
  body:write?JSON.stringify({action,id}):undefined
})
if(!res.ok)throw Error('Moderation request failed ('+res.status+')')
const result=await res.json()
if(write)console.log(site.origin,action,id,'OK')
else{
 console.log(site.origin,'• newest first')
 console.table(result.map(({id,name,message,approved,rejected,created})=>({
   id,status:approved?'approved':rejected?'rejected':'pending',created,name,message
 })))
 if(result.length===100)console.log('For the next page use list',result.at(-1).id)
}
