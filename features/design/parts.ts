const group = (name: string, parts: Record<string, string>) => ({ name, parts: Object.entries(parts).map(([id, label]) => ({ id, label })) });

export const partGroups = [
  group("People and apps", { web: "Web app", mobile: "Mobile app", admin: "Admin panel", device: "Device or sensor", partner: "Partner system" }),
  group("Front door", { dns: "DNS", cdn: "CDN", waf: "Firewall", lb: "Load balancer", gateway: "API gateway", limiter: "Rate limiter", auth: "Login service" }),
  group("Running code", {
    api: "API server", socket: "WebSocket server", worker: "Worker", scheduler: "Scheduler", function: "Serverless function",
    stream: "Stream processor", transcoder: "Media converter", indexer: "Search indexer", fanout: "Fan-out service", lock: "Lock service",
  }),
  group("Data", {
    sql: "SQL database", replica: "Read replica", shard: "Shard", document: "Document database", kv: "Key-value store", cache: "Cache",
    blob: "Object storage", search: "Search index", vector: "Vector database", geo: "Location index", timeseries: "Time-series database",
    graph: "Graph database", ledger: "Ledger table", warehouse: "Data warehouse", backup: "Backup",
  }),
  group("Messages", {
    queue: "Queue", log: "Event log", pubsub: "Pub/sub", dead: "Failed-job queue", push: "Push service", email: "Email service", sms: "SMS or WhatsApp",
  }),
  group("AI", {
    model: "Model API", modelgw: "Model gateway", gpu: "Own GPU server", embed: "Embedding job", rerank: "Reranker", guard: "Safety check",
    agent: "Agent", tools: "Tool server", answers: "Answer cache", prompts: "Prompt versions", evals: "Eval runner", memory: "Chat memory",
  }),
  group("Keeping it healthy", {
    metrics: "Metrics", logs: "Logs", traces: "Traces", alerts: "Alerts", breaker: "Circuit breaker", flags: "Feature flags", secrets: "Secrets store",
    region: "Second region", budget: "Cost limits", audit: "Audit log",
  }),
  group("Outside services", { payment: "Payment provider", maps: "Maps service", human: "Support person", crm: "Business system" }),
];

const byId = new Map(partGroups.flatMap((g) => g.parts.map((p) => [p.id, { ...p, group: g.name }] as const)));
export const getPart = (id: string) => byId.get(id);
