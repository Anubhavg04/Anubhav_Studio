export const person={
  name:'Anubhav Gupta',role:'Software Engineer · Backend & AI',
  roles:'Software Engineer (SDE) · Backend Engineer · AI Engineer',
  welcome:'I’m Anubhav Gupta. I build backend systems and AI products, from the first design to release.',
  lounge:'I take products from a user’s problem to a working release. I design APIs, model the data and test what happens when requests compete.',
  specialty:'I build backends with Java and Node.js. I’m learning Python and FastAPI to build AI tools that can show where their answers come from.',
  email:'theanubhav333@gmail.com',
  education:'B.Tech, Electronics and Communication, IIITDM Jabalpur, 2025',
  focus:'I build services with Java, Spring Boot and Node.js. I own the work from architecture and implementation through testing and release. I’m also learning Python and FastAPI, with a focus on grounding AI answers in evidence.',
  links:{ GitHub:'https://github.com/Anubhavg04',LinkedIn:'https://linkedin.com/in/Anubhavg23', X:'https://x.com/Dev_code_04' }
}
export const toolkit=[
  ['Backend','Java, Spring Boot, Spring Security, Node.js, Express, REST APIs, JWT'],
  ['AI engineering','RAG, embeddings, vector retrieval, pgvector, source grounding. Learning Python and FastAPI.'],
  ['Data and systems','PostgreSQL, MongoDB, JPA/Hibernate, Redis, Kafka, Docker'],
  ['Full-stack engineering','JavaScript, TypeScript, Next.js, React, Tailwind CSS']
] as const
export const scenes=[
  {id:'welcome',url:'/',label:'Entrance',title:'Welcome to my studio',alt:'Anubhav opens his studio to the sunset, with a radio, paper folio and plants by the doorway.'},
  {id:'meet',url:'/about',label:'Lounge',title:'Meet Anubhav',alt:'Nook welcomes guests by the sofa, bookshelf and coffee table.'},
  {id:'desk',url:'/projects',label:'Projects',title:'Selected work',alt:'Anubhav at the illuminated exhibition monitor in the workstation bay.'},
  {id:'lab',url:'/lab',label:'Lab',title:'Engineering lab',alt:'Anubhav presenting an order flow by a whiteboard and a server rack.'},
  {id:'think',url:'/now',label:'Workshop',title:'In the workshop',alt:'Anubhav thinking beside the bookshelf and his open workshop notebook.'},
  {id:'bye',url:'/guestbook',label:'Guestbook',title:'Guestbook',alt:'Anubhav waves goodbye by the open guestbook.'}
] as const
export type Room=typeof scenes[number]
export const now={
  updated:'December 2026',
  entries:[
    ['Product','Veyrpath','I’m looking at how applicants can check the evidence behind AI-assisted resume comparisons.'],
    ['Exploring','ResolveDesk','I’m exploring how to ground support drafts in the right document and decide when to hand off to a person.'],
    ['Learning','System design','I’m studying concurrent writes and what can go wrong between committing an order and delivering its event.'],
    ['AI engineering','Python and FastAPI','I’m learning how to design retrieval APIs and evaluate whether a cited source supports the answer.']
  ],
  rating:{value:1894,when:'December 2026',source:'Self-reported',url:''}
}
export const resumes=[
  ['Software Engineer','software-engineer.pdf'],
  ['Java Backend','java-backend.pdf'],
  ['Full Stack','full-stack.pdf']
] as const
