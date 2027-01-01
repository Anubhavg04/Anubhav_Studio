import {resolveDesk} from './features'
export type Project={
  slug:string; name:string; line:string; summary:string; tech:string[];
  problem:string; decision:string; outcome:string; nextStep:string; snippet:string;
  path:[stage:string,explanation:string][]
  repo?:string; status:string; live?:string; demo?:string; image?:string;
  sections:[string,string][]; evidence:[string,string][]
}
export const projects:Project[]=[
  {
    slug:'veyrpath',name:'Veyrpath',line:'Full-stack job search platform',
    path:[
      ['Job description','AI can extract requirements from a job description. Applicants review each field and can enter or correct it by hand.'],
      ['Resume evidence','Compare each requirement with evidence from the candidate’s resume. A gap here means the document lacks evidence. The candidate may still have the skill.'],
      ['Draft review','Choose a recipient and edit the message. Saving a draft leaves control of sending with the applicant.'],
      ['Application record','After confirmation the workspace links the application, company and next follow-up. The public sample keeps its example state in the browser.']
    ],
    summary:'I built Veyrpath to take a job application from a role description to a reviewed resume, an outreach draft and a follow-up.',
    tech:['Next.js','TypeScript','PostgreSQL','Prisma'],repo:'Veyrpath',
    status:'Public beta · Interactive demo with fictional data',live:'https://veyrpath.site/',demo:'https://veyrpath.site/demo',
    image:'Veyrpath’s public demo comparing sample resumes against the same job.',
    problem:"An applicant has several resumes and one role. A score alone won’t show which requirements are missing.",
    decision:"Put the evidence beside each requirement. Let applicants correct the extraction, choose a resume and review the message before sending.",
    outcome:"The deployed beta includes a sample workflow with fictional data. The release checklist covers deployment, and the test harness isolates PostgreSQL and substitutes test providers.",
    nextStep:"Check whether missing evidence stays visible when the source document is difficult to parse.",
    snippet:"requirements.map(r => ({\n  requirement: r,\n  evidence: resume.matches(r) ?? null\n}))",
    sections:[
      ['One workspace per account','Next.js handlers use first-party authentication, hashed sessions and single-use verification codes. A scoped Prisma transaction sets the user context. Forced PostgreSQL row policies and a restricted runtime role provide another ownership check.'],
      ['Data and privacy','PDF bytes and extracted text live in PostgreSQL. A bounded parser process handles documents. CRM endpoints connect applications to contacts, companies, outcomes and follow-ups. Product milestones are separate from optional analytics.']
    ],evidence:[['Workspace schema','prisma/schema.prisma'],['Sign-in design','docs/authentication.md'],['Release checklist','docs/release.md']]
  },{
    slug:'stockpilot',name:'StockPilot',line:'Transactional inventory API',
    path:[
      ['Confirm order','Spring Security checks the caller. The service verifies that the order can be confirmed.'],
      ['Reserve stock','The service checks available units for the warehouse and writes against the version it read. A stale version causes a rollback.'],
      ['Commit ledger','The order, reserved quantity and ledger entry share one transaction. A retry has to read the current stock again.'],
      ['Publish event','The listener can forward to Kafka after commit. Publishing can still fail, which is why the lab also demonstrates a conceptual outbox.']
    ],
    summary:'A Java and Spring Boot REST API that uses optimistic locking to keep concurrent orders from reserving the same unit.',
    tech:['Java 17','Spring Boot','PostgreSQL','JPA / Hibernate'],repo:'StockPilot',
    status:'Backend only · Source and integration tests',
    problem:"Two checkouts can each read the same last unit before either reserves it.",
    decision:"Make the stock version part of the write. A stale version rejects the update and the caller must recheck availability.",
    outcome:"Repository integration tests cover inventory, roles and order transitions using H2. The lab reproduces the race with local data.",
    nextStep:"Repeat the race on PostgreSQL while the broker is unavailable.",
    snippet:"UPDATE inventory SET qty = qty - 1,\n  version = version + 1\nWHERE id = ? AND version = ? AND qty > 0",
    sections:[
      ['One write boundary','A modular Spring application keeps the order, its lines and the inventory mutation in one transaction. Each product and warehouse pair has available and reserved quantities. An append-only ledger records the reason for each change.'],
      ['Read paths and events','Optional Redis caching covers individual records with per-cache lifetimes and an in-memory fallback. The event forwarder runs after commit and can publish to Kafka. A broker failure after commit is logged and can lose the event. A durable outbox is a possible next step.']
    ],evidence:[['Order service','src/main/java/com/stockpilot/app/order/service/OrderService.java'],['Cache configuration','src/main/java/com/stockpilot/app/common/config/CacheConfig.java'],['After-commit listener','src/main/java/com/stockpilot/app/event/publisher/DomainEventForwarder.java']]
  },resolveDesk
]
export const repoUrl=(project:Project)=>project.repo?'https://github.com/Anubhavg04/'+project.repo:'/'
