import {execFileSync,spawnSync} from 'node:child_process'
import {randomBytes} from 'node:crypto'
import {existsSync,mkdirSync,readFileSync,writeFileSync,unlinkSync} from 'node:fs'
import {resolve} from 'node:path'
import postgres from 'postgres'

const path=resolve('.cache/pg-studio'), file='.env.local'
const run=(cmd,...args)=>execFileSync(cmd,args,{stdio:'inherit',windowsHide:true})
const key=()=>randomBytes(32).toString('hex')
const marker='# Local-only Anubhav studio cluster'
if(process.argv[2]==='stop'){
  run('pg_ctl','-D',path,'stop','-m','fast')
  process.exit()
}
if(existsSync(file)&&!readFileSync(file,'utf8').startsWith(marker))throw Error('Preserving existing .env.local')
if(!existsSync(file)){
  mkdirSync('.cache',{recursive:true})
  writeFileSync(file,marker+'\nDATABASE_URL=postgresql://studio:'+key()+'@127.0.0.1:55439/postgres\nSTUDIO_SECRET='+key()+'\nADMIN_TOKEN='+key()+'\nSITE_URL=http://127.0.0.1:3100\nMETRIC_SCOPE=local\n',{flag:'wx',mode:0o600})
}
const uri=new URL(readFileSync(file,'utf8').match(/DATABASE_URL=(.+)/)[1].trim())
const port=Number(uri.port)
if(uri.hostname!=='127.0.0.1'||![55439,45439].includes(port)||uri.pathname!=='/postgres')throw Error('Expected local cluster')
if(!existsSync(resolve(path,'PG_VERSION'))){
  const pw=resolve('.cache/local-pg-init')
  writeFileSync(pw,uri.password+'\n',{flag:'wx',mode:0o600})
  try{run('initdb','-D',path,'-U','studio','--auth=scram-sha-256','--pwfile='+pw,'--encoding=UTF8','--locale=C')}
  finally{unlinkSync(pw)}
}
// A sudden host shutdown can leave a PID file. Let PostgreSQL validate it.
const status=spawnSync('pg_isready',['-h','127.0.0.1','-p',String(port),'-U','studio','-d','postgres'],{windowsHide:true})
if(status.error)throw status.error
if(status.status===2){
  run('pg_ctl','-D',path,'-l',resolve('.cache/postgres.log'),'-o','-p '+port+' -h 127.0.0.1 -c shared_buffers=24MB -c max_connections=24','-w','start')
}else if(status.status!==0)throw Error('Could not verify the dedicated local PostgreSQL cluster')
const db=postgres(uri.href,{max:1})
try{await db`select 1`;console.log('Local PostgreSQL ready')}finally{await db.end()}
