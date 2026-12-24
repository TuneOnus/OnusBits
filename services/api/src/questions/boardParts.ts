// The parts of the app's design board (features/design/parts.ts). A test in the app keeps the two equal.
export const boardParts = `
  web mobile admin device partner dns cdn waf lb gateway limiter auth api socket worker scheduler function
  stream transcoder indexer fanout lock sql replica shard document kv cache blob search vector geo timeseries
  graph ledger warehouse backup queue log pubsub dead push email sms model modelgw gpu embed rerank guard agent
  tools answers prompts evals memory metrics logs traces alerts breaker flags secrets region budget audit
  payment maps human crm
`.trim().split(/\s+/);
