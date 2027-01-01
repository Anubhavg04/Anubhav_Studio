'use client'
import {useState} from 'react'
const choices=[
 ['Test every pair','This works, but takes quadratic time. Can sorted order remove an entire group of pairs at once?'],
 ['Store complements','A set can find a match in expected linear time with extra memory. Can you use the ordering to avoid the set?'],
 ['Work from both ends','The ordering lets you discard one candidate with each comparison. That takes linear time and constant extra space.']
]
export function Pattern(){
 const [step,go]=useState(0)
 const [choice,select]=useState(-1)
 return <div className="patternDemo">
   <div className="overline">Algorithms · Local exercise</div>
   <h2>Which pair adds up to 12?</h2>
   <div className="numbers">{[1,3,4,6,8,14].map((n,i)=><span key={n} className={step===3&&(i===2||i===4)?'picked':undefined}>{n}</span>)}</div>
   <div className="options" role="group" aria-label="Choose an approach">{choices.map(([name],i)=><button key={name} onClick={()=>select(i)} aria-pressed={i===choice}>{name}</button>)}</div>
   <div aria-live="polite">
    {choice>=0&&<p>{choices[choice][1]}</p>}
    <p>{['The shelf labels are sorted. Choose two different labels for a total of twelve.','Start at both ends. Even the smallest label plus 14 is too large.','Move the right pointer left to 8. If the sum falls below 12, move the left pointer right.','4 + 8 = 12. This is the two-pointer pattern. Each move discards one impossible candidate.'][step]}</p>
   </div>
   <button className="btn small primary" onClick={()=>{if(step===3)select(-1);go((step+1)%4)}}>{['First hint','Another hint','Reveal pattern','Try again'][step]}</button>
 </div>
}
