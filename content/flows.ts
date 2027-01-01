export const flows=[
  {name:'Order',label:'StockPilot · Request walkthrough',steps:[
    ['REST request','A sales manager requests confirmation of an existing order. The order ID identifies the resource. The server determines the current state.'],
    ['Identity & role','Spring Security checks the JWT, then a role check determines whether this account may perform the transition.'],
    ['Order service','Only a valid transition can reserve stock. The service checks available units for each line in the selected warehouse.'],
    ['Transaction','The order update, inventory reservation and ledger entries commit together. A version conflict rolls back the attempt.'],
    ['After commit','The event listener forwards the committed change. With Kafka enabled, consumers can respond asynchronously. A failed publish cannot undo the order.']
  ]},
  {name:'Race',label:'Optimistic locking · Simulation',steps:[
    ['One unit left','Orders A and B both read one available unit, version 7. Both pass a local availability check.'],
    ['A reserves it','A writes with a condition on version 7. One row changes. The transaction commits with zero available units and version 8.'],
    ['B’s stale write','B also requires version 7. No row matches. Optimistic locking detects the conflict and B’s transaction rolls back.'],
    ['Retry','B reads version 8 in a new transaction. No units remain, so the service rejects the reservation. Only A has a ledger entry.']
  ]},
  {name:'Cache',label:'StockPilot · Optional Redis path',steps:[
    ['Lookup','Look up one product by ID. Individual product records have predictable cache keys. Paginated search results take the direct database path.'],
    ['Miss','On a miss, load the record from the database. Cache the resulting data for a limited time. The local cache can run without Redis.'],
    ['Hit','A later read can return the cached product. An update must invalidate affected entries. Stock reservations still belong in a database transaction.']
  ]},
  {name:'Delivery',label:'Conceptual · Reliable event delivery',steps:[
    ['Write','Imagine storing an outbox record alongside the order in one transaction. This closes the gap between a database commit and a failed publish.'],
    ['Queue','A worker sends the record to a message queue. If it stops before marking success, a later attempt may send the event again.'],
    ['Consumer','Use the event ID to deduplicate processing in the same transaction as the consumer’s update. Acknowledge only after the update commits.']
  ]},
  {name:'Deploy',label:'Conceptual · Release checks',steps:[
    ['Build','Run contract tests and build one versioned artifact. Apply backward-compatible schema changes before new code needs them.'],
    ['Release','Shift a fraction of traffic to healthy instances. Keep the previous build available and make sure both versions can read the data.'],
    ['Observe','Compare error rates, tail latency and queue depth by version. Use a trace ID to follow one slow request. Roll back the deployment if regressions persist.']
  ]}
]
