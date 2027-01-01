import type {Project} from './projects'

export const resolveDesk:Project={
 slug:'resolvedesk',name:'ResolveDesk',line:'Retrieval-based AI for support',repo:'ResolveDesk',
 summary:'A support desk that searches an organization’s help articles, drafts a reply with a citation and gives an agent the final say.',
 tech:['RAG','Embeddings','PostgreSQL','pgvector'],
 status:'In development · Node.js prototype in source · Python and FastAPI described in the design',
 problem:'A matching article can answer the wrong question. A refund window is different from the time it takes money to arrive.',
 decision:'Pair the draft with a quote and a numbered source. Give staff a way to reject a plausible answer when the evidence is weak.',
 outcome:'The Node prototype includes evaluation scripts and tests for weak matches, missing quotes, tenant isolation and retries. The README describes Python 3.12, FastAPI and a worker. No Python implementation or deployment was verified in the public branches.',
 nextStep:'Evaluate similar questions with different policy exceptions and count false approvals alongside escalations.',
 snippet:'if (!answerable || !source.includes(quote)) {\n  return escalate()\n}\nreturn sendForReview(draft, source)',
 path:[
   ['Ingest','The prototype uses a PDF parser and stores relationships between documents and chunks. Each vector carries its embedding model identifier.'],
   ['Retrieve','The question is embedded. SQL filters by organization and combines keyword coverage and cosine similarity with equal weights, returning up to three results.'],
   ['Draft','The generator gets the question and selected sources. Its structured response includes an answerability flag, proposed answer, quote and numbered citation.'],
   ['Check','A weak match, an unanswerable question or a missing quote triggers escalation. A matching quote alone cannot guarantee a correct interpretation.']
 ],
 sections:[
   ['A bounded context','PostgreSQL combines text search with pgvector. Keyword overlap helps with exact terms. Vectors help when wording changes. Keeping only the top results limits context and can also leave out a necessary exception.'],
   ['Trust and failure','The prompt treats document text as data. SQL scopes the search to the organization. The worker checks response structure and citation text. Timeouts and retries bound provider failures. A person owns the final decision.'],
 ],
 evidence:[['Architecture and limitations','README.md'],['Document handling','src/app.js'],['Hybrid ranking and checks','src/core.js'],['Embedding options','src/embeddings.js'],['Evaluation','eval.js'],['Tests','test/core.test.js']]
}
