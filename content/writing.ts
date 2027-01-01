export const profiles={Medium:'https://medium.com/@theanubhav333',DEV:'https://dev.to/anubhavg23'}
export type Article={id:string,category:'Design'|'AI'|'Backend',date:string,kind:'Article'|'Technical note'|'Journal',title:string,description:string,links:Partial<Record<keyof typeof profiles,string>>}
export const articles:Article[]=[
 {id:'encapsulation',category:'Design',date:'2026-08-27',kind:'Article',title:'Getters and Setters Are Not Encapsulation — Here’s What Encapsulation Actually Means',
  description:'Why adding accessors to private fields leaves a bigger question about how an object protects its own state.',
  links:{DEV:profiles.DEV+'/getters-and-setters-are-not-encapsulation-heres-what-encapsulation-actually-means-17kn'}},
 {id:'ai-cost',category:'AI',date:'2026-06-22',kind:'Article',title:'The Hidden Cost of AI: Moving from Tutorial Code to Production Code',
  description:'How usage limits and caching change the design of a simple AI endpoint.',
  links:{DEV:profiles.DEV+'/the-hidden-cost-of-ai-moving-from-tutorial-code-to-production-code-2g7p',Medium:profiles.Medium+'/the-hidden-cost-of-ai-moving-from-tutorial-code-to-production-code-5a488e8e3294'}},
 {id:'webhooks',category:'Backend',date:'2026-06-20',kind:'Article',title:'The Hidden Trap in Backend Tutorials: Why Your Webhooks Are Creating Duplicate Data (And How to Fix It)',
  description:'How a retried webhook can create a second record, and how an event identifier helps the receiver recognize a duplicate.',
  links:{DEV:profiles.DEV+'/the-hidden-trap-in-backend-tutorials-why-your-webhooks-are-creating-duplicate-data-and-how-to-fix-dba',Medium:profiles.Medium+'/the-hidden-trap-in-backend-tutorials-why-your-webhooks-are-creating-duplicate-data-and-how-to-fix-6ace89979a28'}},
 {id:'uploads',category:'Backend',date:'2025-12-16',kind:'Article',title:'Handling File Uploads in Node.js with Multer Package',
  description:'Setting up an Express upload route with Multer, checking file types and testing the application.',
  links:{Medium:profiles.Medium+'/handling-file-uploads-in-node-js-with-multer-package-71ec19b12cb3'}}
]
