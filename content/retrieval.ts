// Original teaching data. Each paragraph becomes one chunk.
export const manual=[
 'Refunds are available within 14 days of purchase.',
 'Delivery takes 3 working days after dispatch.',
 'A password reset link expires after 20 minutes.'
].join('\n\n')
export const questions=['How long can I request a refund?','When will my parcel arrive?','Can I pay with cash?','Does my reset link expire?']
const concepts=[['refund','refunds','return'],['delivery','parcel','arrive','dispatch'],['password','reset','link'],['pay','cash']]
const tokens=(s:string):string[]=>s.toLowerCase().match(/[a-z]+/g)||[]
function vector(s:string){const words=tokens(s);return concepts.map(group=>Number(group.some(t=>words.includes(t))))}
export function retrieve(index=0){
 const q=questions[index],input=vector(q)
 const chunks=manual.split('\n\n').map((text,i)=>{
   const v=vector(text)
   const dot=v.reduce((n,k,j)=>n+k*input[j],0)
   const sim=dot/(Math.hypot(...v)*Math.hypot(...input)||1)
   return {id:'P'+(i+1),text,v,sim}
 })
 const ranked=[...chunks].sort((a,b)=>b.sim-a.sim)
 const best=ranked[0].sim>.5?ranked[0]:null
 const amount=best?.text.match(/\d+/)?.[0]
 const draft=best&&amount?({P1:'Request a refund within '+amount+' days of purchase.',P2:'Allow '+amount+' working days after dispatch.',P3:'The link lasts '+amount+' minutes.'}[best.id]):undefined
 const grounded=!!(draft&&amount&&draft.includes(amount)&&best&&manual.includes(best.text))
 return {chunks,q,input,ranked,best,draft,grounded}
}
export const ragLabels=['Document','Parse & split','Embed','Retrieve','Context','Draft','Ground']
export function reasoning(i=0){
 const {input,best,draft,grounded}=retrieve(i)
 return [
  'A fictional help page contains three policies. Change the question to test the same page.',
  'Remove the paragraph breaks and give each passage a stable ID so an agent can find it later.',
  'A toy vector marks refund, delivery, password and payment concepts. Your question maps to ['+input.join(', ')+'].',
  best?'Cosine similarity ranks '+best.id+' first. Only passages above the example threshold enter the prompt.':'Every passage scores zero. The question does not match the available policies.',
  best?'Pass the question and '+best.id+' to the generator. Require a quoted source or an explicit refusal.':'There is no supporting context. Skip the model call.',
  draft?'A local template turns the retrieved fact into a proposed reply. No remote model runs.':'No evidence means no draft. The ticket goes to a person.',
  grounded?'The quote exists and the number matches. An agent still needs to verify the meaning.':'Leave the question unanswered. Escalate to an agent who can check the missing policy.'
 ]
}
