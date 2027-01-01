import {person,toolkit,now,scenes} from './studio'
import {projects} from './projects'
import {articles} from './writing'
export type Reference={title:string,href:string}
type Entry={key:string,answer:string,sources:Reference[],match:RegExp}
const work=(slug:string)=>projects.find(p=>p.slug===slug)!
const project=(slug:string)=>({title:work(slug).name,href:'/projects/'+slug})
const overview={title:'Professional overview',href:'/overview'}
const workshop={title:'Workshop',href:'/now'}
const writing={title:'Reading Room',href:'/reading'}
const entries:Entry[]=[
 {key:'resume',match:/\b(resume|cv|pdf|education|college|degree)\b/,answer:person.education+'. The professional overview includes a printable resume and any available PDF.',sources:[{title:'Resume',href:'/resume'},overview]},
 {key:'contact',match:/\b(contact|email|reach|message|github|linkedin|guestbook)\b/,answer:'You can email '+person.name+' at '+person.email+' or leave a public note in the guestbook.',sources:[{title:'Guestbook and contact',href:'/guestbook'},overview]},
 {key:'writing',match:/\b(writing|writings|article|articles|blog|medium|dev to|published|posts?|read|reading)\b/,answer:'The Reading Room collects published work on backend design and AI. The latest entry is “'+articles[0].title+'”.',sources:[writing]},
 {key:'now',match:/\b(now|current|currently|building|learning|working on|these days|recently)\b/,answer:now.updated+' workshop notes · '+now.entries.slice(0,2).map(e=>e[1]+' — '+e[2]).join(' '),sources:[workshop,project('veyrpath'),project('resolvedesk')]},
 {key:'tools',match:/\b(stack|skills?|tech|technologies|toolkit|tools|languages|frameworks)\b/,answer:toolkit.map(([k,v])=>k+' · '+v.replace(/\.$/,'')).join('. ')+'.',sources:[{title:'Technical toolkit',href:'/overview#skills'}]},
 {key:'ai',match:/\b(python|fastapi|rag|ai|retrieval|llm|embeddings|grounding|pgvector)\b/,answer:work('resolvedesk').summary+' '+work('resolvedesk').status+'. Python and FastAPI are areas of ongoing study.',sources:[project('resolvedesk'),{title:'Retrieval lab',href:'/lab?demo=rag'}]},
 {key:'stock',match:/\b(java|spring|kafka|locking|inventory|redis|distributed|concurrency)\b/,answer:work('stockpilot').summary+' Follow two orders competing for the last unit.',sources:[project('stockpilot'),{title:'Engineering lab',href:'/lab'}]},
 {key:'node',match:/\b(node|nodejs|express|backend)\b/,answer:'StockPilot uses Java and Spring Boot. The ResolveDesk prototype uses Node.js. Its Python and FastAPI design is documented separately.',sources:[project('stockpilot'),project('resolvedesk'),overview]},
 {key:'web',match:/\b(react|typescript|next|frontend|ui|full stack)\b/,answer:work('veyrpath').summary+' It uses Next.js, TypeScript and PostgreSQL.',sources:[project('veyrpath'),overview]},
 {key:'lab',match:/\b(lab|challenges?|simulation|experiment)\b/,answer:'Open Challenges in the lab to compare stock writes, check a proposed citation or practice a two-pointer search.',sources:[{title:'Engineering lab',href:'/lab'}]},
 {key:'identity',match:/\b(roles?|sde|who is anubhav|about anubhav|introduce anubhav|profile|background|overview)\b/,answer:person.name+' · '+person.roles+'. '+person.focus,sources:[overview]},
 {key:'work',match:/\b(projects?|work|portfolio|products?)\b/,answer:'Pick a case study to see the product decisions, implementation and evidence.',sources:projects.map(p=>project(p.slug))}
]
const normal=(s:string)=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim()
export function answerFor(input:string,path:string){
 const text=normal(input.slice(0,220))
 const selected=projects.find(p=>text.includes(normal(p.name)))
 if(/\b(salary|address|age|birthday|phone|available for|hired|income|customers|revenue|rating|users|years of experience)\b/.test(text))return {answer:'I don’t have a verified answer for that. The overview has public contact information.',sources:[overview]}
 if(selected)return {answer:selected.summary+' '+selected.status+'.',sources:[project(selected.slug)]}
 const article=articles.find(a=>normal(a.title).split(' ').some(w=>w.length>5&&text.split(' ').includes(w)))
 if(article&&/\b(article|read|writing|webhooks?|multer|encapsulation)\b/.test(text))return {answer:article.description,sources:[{title:article.title,href:'/reading#'+article.id}]}
 if(/\b(here|this room|this project|this page)\b/.test(text)){
  const p=projects.find(p=>path==='/projects/'+p.slug)
  if(p)return {answer:p.summary+' '+p.status+'.',sources:[project(p.slug)]}
  const room=scenes.find(s=>s.url===path)
  const suggestions:Record<string,string>={welcome:'work',meet:'identity',desk:'work',lab:'lab',think:'now',bye:'contact'}
  const key=room?suggestions[room.id]:path==='/reading'?'writing':'identity'
  return entries.find(e=>e.key===key)!
 }
 const result=entries.find(e=>e.match.test(text))
 return result??{answer:'I can’t verify that from the studio. I can help with projects, technical writing, skills or contact details.',sources:[overview,writing]}
}
