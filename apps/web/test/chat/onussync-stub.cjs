// In-memory stand-in for the OnusSync web API (/api/v1/web), from the tests of SkillOnus (apps/website/tests/onussync-stub.cjs)
// and shaped by the parsers in @onussync/react. Synthetic chats only: no AI, and it never talks to a hosted service.
const http = require("node:http");
const { randomUUID, randomBytes } = require("node:crypto");

exports.startOnusSync = async function startOnusSync(origin, port = 0) {
  const state = { calls: [], down: false, aiDown: false, peopleOnly: false, showHandoff: true, chats: new Map(), sessions: new Map(), aiAnswers: 0 };
  const soon = (minutes) => new Date(Date.now() + minutes * 60_000).toISOString();
  const token = (prefix) => prefix + randomBytes(32).toString("base64url");
  const conversation = (c) => ({
    id: c.id, status: c.status, messageCount: c.messages.length, createdAt: c.createdAt, lastMessageAt: null,
  });
  state.reply = (c, role, content) => {
    const message = { id: randomUUID(), sequenceNumber: c.messages.length + 1, role, content, citations: [], createdAt: soon(0) };
    c.messages.push(message);
    return message;
  };
  const server = http.createServer(async (req, res) => {
    const cors = {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Headers": "authorization,content-type,idempotency-key,x-refresh-operation-id",
      "Access-Control-Allow-Methods": "GET,POST",
    };
    const send = (status, body) => {
      res.writeHead(status, { ...cors, "Content-Type": "application/json" });
      res.end(body === undefined ? "" : JSON.stringify(body));
    };
    if (req.method === "OPTIONS") return send(204);
    let raw = "";
    for await (const part of req) raw += part;
    const url = new URL(req.url, "http://stub");
    const path = url.pathname.replace("/api/v1/web", "");
    state.calls.push({ method: req.method, path, raw, query: url.search, headers: req.headers });
    if (state.down) return send(500, { error: { code: "INTERNAL", message: "down" } });
    const issue = (id) => {
      const accessToken = token("owa_");
      state.sessions.set(accessToken, id);
      return {
        tokenType: "Bearer", sessionId: id, accessToken, accessTokenExpiresAt: soon(15),
        refreshToken: token("owr_"), refreshTokenExpiresAt: soon(600), refreshOperationId: randomUUID(),
      };
    };
    const assistant = { displayName: "Stub", welcomeMessage: "" };
    const ui = {
      mode: "prebuilt", theme: "light", primaryColor: "#000", secondaryColor: "#000", logoUrl: null, headerTitle: "",
      welcomeMessage: "", language: "en", showHandoff: state.showHandoff, suggestedQuestions: [], composer: { placeholder: "", borderRadius: 8 },
    };
    if (path === "/sessions") return send(201, { ...issue(randomUUID()), assistant, ui });
    if (path === "/config") return send(200, { publicAppId: url.searchParams.get("publicAppId"), assistant, ui });
    const bearer = req.headers.authorization?.slice(7);
    const session = state.sessions.get(bearer);
    if (!session) return send(401, { error: { code: "WEB_SESSION_INVALID", message: "Sign in again" } });
    if (path === "/logout") {
      state.sessions.delete(bearer);
      return send(200, { revoked: true });
    }
    const mine = [...state.chats.values()].filter((c) => c.session === session).reverse();
    if (path === "/conversations" && req.method === "GET")
      return send(200, { conversations: mine.slice(0, Number(url.searchParams.get("limit"))).map(conversation), nextCursor: null });
    if (path === "/conversations") {
      const c = { id: randomUUID(), session, status: state.peopleOnly ? "pending_human" : "active", messages: [], createdAt: soon(0) };
      state.chats.set(c.id, c);
      return send(201, { conversation: conversation(c), idempotentReplay: false });
    }
    const [, , id, action] = path.split("/");
    const c = mine.find((item) => item.id === id);
    if (!c) return send(404, { error: { code: "CONVERSATION_NOT_FOUND", message: "Not found" } });
    if (path.endsWith("/handoff/return-to-ai")) {
      const refuse = (code, message) => send(409, { error: { code, message } });
      if (c.status === "human_active") return refuse("HANDOFF_ALREADY_ACCEPTED", "A team member has already joined this conversation.");
      if (c.status !== "active" && state.peopleOnly)
        return refuse("PEOPLE_ONLY_CHAT", "This chat is answered by people only, so it cannot go to the AI.");
      c.status = "active";
      return send(200, { conversation: conversation(c) });
    }
    if (action === "handoff") {
      c.status = "pending_human";
      return send(200, { conversation: conversation(c), handoff: { status: "pending", createdAt: soon(0) }, created: true });
    }
    if (action === "messages" && req.method === "GET") {
      const after = Number(url.searchParams.get("afterSequence"));
      return send(200, {
        conversationId: id, messages: c.messages.filter((m) => m.sequenceNumber > after), hasMore: false, nextAfterSequence: null,
      });
    }
    if (action === "messages") {
      if (c.status === "closed") return send(409, { error: { code: "CONVERSATION_CLOSED", message: "Closed" } });
      if (state.peopleOnly && c.status === "active") c.status = "pending_human";
      const ai = c.status === "active";
      if (ai && state.aiDown) return send(503, { error: { code: "AI_SERVICE_UNAVAILABLE", message: "AI service is unavailable." } });
      const userMessage = state.reply(c, "user", JSON.parse(raw).content);
      if (ai) state.aiAnswers++;
      return send(200, {
        conversationId: id, mode: ai ? "ai" : "human", userMessage,
        assistantMessage: ai ? state.reply(c, "assistant", "AI answer " + state.aiAnswers) : null,
        answer: ai ? { grounded: true, status: "answered" } : null, actions: [], idempotentReplay: false,
      });
    }
    return send(200, { conversation: conversation(c) });
  });
  await new Promise((resolve) => server.listen(port, "127.0.0.1", resolve));
  state.close = () => new Promise((resolve) => { server.closeAllConnections(); server.close(resolve); });
  return state;
};
