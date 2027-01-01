export function noteFields(input:Record<string,unknown>){
  if(input.website || typeof input.name!=='string'|| typeof input.message!=='string')return null
  const name=input.name.normalize('NFKC').trim(),message=input.message.normalize('NFKC').trim()
  if(!name || name.length>40 || message.length<3 || message.length>300)return null
  if(!/^[\p{L}\p{M}\p{N} .’'_-]+$/u.test(name))return null
  if(/[<>@]|https?:|www\.|\p{Cc}|\p{Cf}|(.)\1{9}/iu.test(message.replace(/[\r\n]/g,' ')))return null
  return {name,message}
}
export function browserKey(v:unknown):v is string {
  return typeof v==='string'&&/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/.test(v)
}
export async function readJson(req:Request):Promise<Record<string,unknown>|null>{
  if(!/^application\/json(?:;|$)/i.test(req.headers.get('content-type')||'') || !req.body)return null
  const reader=req.body.getReader()
  let size=0
  const chunks:Uint8Array[]=[]
  try{
    for(;;){
      const {done,value}=await reader.read()
      if(done)break
      size+=value.byteLength
      if(size>4096){await reader.cancel();return null}
      chunks.push(value)
    }
    const body=JSON.parse(Buffer.concat(chunks).toString('utf8'))
    return body&&typeof body==='object'&&!Array.isArray(body)?body:null
  }catch{return null}
}
