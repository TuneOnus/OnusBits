import type { BuildTopic } from "./types";

const tasks: Omit<BuildTopic, "group" | "solution">[] = [
  {
    id: "usage-report", title: "Usage report for each team", level: "Easy", minutes: 35, about: "Totals, order, and percentages that add up",
    brief: ["Finance wants a report of what each team used on the model API. Write `usage_report(calls)`.", "Each call is a dict with `team`, `status` ('ok' or 'failed') and `tokens`."],
    ta: "ஒவ்வொரு team-ம் எவ்வளவு tokens use பண்ணாங்கன்னு report. சதவீதம் எல்லாம் சேர்த்தா சரியா 100 வரணும்.",
    must: ["Return one [team, tokens, percent] for each team", "Only 'ok' calls count, but a team with only failed calls is still listed, with 0", "Most tokens first; equal totals by team name", "Percents are whole numbers that add up to exactly 100; all 0 when there are no tokens. Give the leftover points to the largest remainders, and to the earlier row when those are equal"],
    fn: "usage_report", params: ["calls"],
    start: `def usage_report(calls):\n    """Returns [team, tokens, percent] for each team, most tokens first."""\n    return []\n`,
    tests: [
      { args: [[{ team: "web", status: "ok", tokens: 30 }, { team: "app", status: "ok", tokens: 70 }]], expected: [["app", 70, 70], ["web", 30, 30]] },
      { args: [[]], expected: [] },
      { args: [[{ team: "web", status: "ok", tokens: 5 }, { team: "web", status: "failed", tokens: 90 }]], expected: [["web", 5, 100]] },
      { args: [[{ team: "b", status: "ok", tokens: 1 }, { team: "a", status: "ok", tokens: 1 }, { team: "c", status: "ok", tokens: 1 }]], expected: [["a", 1, 34], ["b", 1, 33], ["c", 1, 33]], hidden: true },
      { args: [[{ team: "a", status: "failed", tokens: 9 }, { team: "b", status: "ok", tokens: 2 }]], expected: [["b", 2, 100], ["a", 0, 0]], hidden: true },
      { args: [[{ team: "a", status: "failed", tokens: 9 }]], expected: [["a", 0, 0]], hidden: true },
      { args: [[{ team: "a", status: "ok", tokens: 1 }, { team: "b", status: "ok", tokens: 1 }, { team: "c", status: "ok", tokens: 4 }]], expected: [["c", 4, 67], ["a", 1, 17], ["b", 1, 16]], hidden: true },
    ],
    steps: [
      { say: "Done. I add up the tokens for each team, skip failed calls, sort by the total and round the percent. All cases in the brief are covered.",
        code: `def usage_report(calls):
    """Returns [team, tokens, percent] for each team, most tokens first."""
    totals = {}
    for call in calls:
        if call["status"] != "ok":
            continue
        totals[call["team"]] = totals.get(call["team"], 0) + call["tokens"]
    total = sum(totals.values())
    rows = sorted(totals.items(), key=lambda row: -row[1])
    return [[team, tokens, round(100 * tokens / total)] for team, tokens in rows]
` },
      { say: "You're right to push on that. Teams with only failed calls are listed now, equal totals are sorted by name, and an empty total no longer divides by zero.",
        code: `def usage_report(calls):
    """Returns [team, tokens, percent] for each team, most tokens first."""
    totals = {}
    for call in calls:
        totals.setdefault(call["team"], 0)
        if call["status"] == "ok":
            totals[call["team"]] += call["tokens"]
    total = sum(totals.values())
    rows = sorted(totals.items(), key=lambda row: (-row[1], row[0]))
    return [[team, tokens, round(100 * tokens / total) if total else 0] for team, tokens in rows]
` },
      { say: "Rounding each percent alone can give 99 or 101. Now I round all of them down and hand the missing points to the largest remainders.",
        code: `def usage_report(calls):
    """Returns [team, tokens, percent] for each team, most tokens first."""
    totals = {}
    for call in calls:
        totals.setdefault(call["team"], 0)
        if call["status"] == "ok":
            totals[call["team"]] += call["tokens"]
    total = sum(totals.values())
    rows = sorted(totals.items(), key=lambda row: (-row[1], row[0]))
    if not total:
        return [[team, 0, 0] for team, _ in rows]
    percents = [100 * tokens // total for _, tokens in rows]
    by_remainder = sorted(range(len(rows)), key=lambda i: -(100 * rows[i][1] % total))
    for i in by_remainder[: 100 - sum(percents)]:
        percents[i] += 1
    return [[team, tokens, percents[i]] for i, (team, tokens) in enumerate(rows)]
` },
    ],
    traps: ["Rounding every percent by itself, so that they add up to 99 or 101", "Leaving out teams that have only failed calls", "Dividing by zero when nothing succeeded"],
    trapsTa: "தனித்தனியா round பண்ணா மொத்தம் 99 இல்ல 101 வரும். Fail ஆன calls மட்டும் இருக்கிற team விடுபடும். Total 0 ஆனா divide by zero.",
  },
  {
    id: "trim-history", title: "Fitting a chat into the limit", level: "Medium", minutes: 40, about: "Drop old messages without breaking the talk",
    brief: ["A chat with a model has grown too long. Write `trim_history(messages, limit)` that returns the positions of the messages to keep.", "Each message has `role` and `tokens`. An assistant message that calls a tool has `call` with an id, and the tool's message has `result_of` with the same id."],
    ta: "Chat நீளமாயிடுச்சு. எந்த messages-ஐ வெச்சுக்கணும்னு முடிவு பண்ணணும். System message எப்பவும் இருக்கணும். Tool call இல்லாம அதோட result மட்டும் இருக்கக்கூடாது.",
    must: ["Keep every 'system' message, whatever the limit", "Then keep the newest other messages, going back, as long as the total is within the limit; stop at the first that doesn't fit", "Never keep a tool result whose call was dropped", "Return the positions in their original order"],
    fn: "trim_history", params: ["messages", "limit"],
    start: `def trim_history(messages, limit):\n    """Returns the positions of the messages to keep, in order."""\n    return list(range(len(messages)))\n`,
    tests: [
      { args: [[{ role: "user", tokens: 5 }, { role: "assistant", tokens: 5 }], 20], expected: [0, 1] },
      { args: [[{ role: "user", tokens: 5 }, { role: "assistant", tokens: 5 }, { role: "user", tokens: 5 }], 10], expected: [1, 2] },
      { args: [[], 5], expected: [] },
      { args: [[{ role: "system", tokens: 4 }, { role: "user", tokens: 5 }, { role: "user", tokens: 5 }], 10], expected: [0, 2], hidden: true },
      { args: [[{ role: "user", tokens: 5 }, { role: "assistant", tokens: 5, call: "x" }, { role: "tool", tokens: 5, result_of: "x" }, { role: "user", tokens: 5 }], 10], expected: [3], hidden: true },
      { args: [[{ role: "user", tokens: 1 }, { role: "user", tokens: 50 }, { role: "user", tokens: 5 }], 10], expected: [2], hidden: true },
      { args: [[{ role: "system", tokens: 40 }, { role: "user", tokens: 5 }], 10], expected: [0], hidden: true },
      { args: [[{ role: "assistant", tokens: 2, call: "a" }, { role: "assistant", tokens: 2, call: "b" }, { role: "tool", tokens: 2, result_of: "a" }, { role: "tool", tokens: 2, result_of: "b" }], 6], expected: [1, 3], hidden: true },
    ],
    steps: [
      { say: "Done. I go back from the newest message and keep each one that still fits, then return the positions in order. System messages are always kept.",
        code: `def trim_history(messages, limit):
    """Returns the positions of the messages to keep, in order."""
    keep = [i for i, m in enumerate(messages) if m["role"] == "system"]
    used = 0
    for i in range(len(messages) - 1, -1, -1):
        if messages[i]["role"] == "system":
            continue
        if used + messages[i]["tokens"] <= limit:
            keep.append(i)
            used += messages[i]["tokens"]
    return sorted(keep)
` },
      { say: "Good catch. System messages now count towards the limit, and I stop at the first message that doesn't fit, so there are no holes in the talk.",
        code: `def trim_history(messages, limit):
    """Returns the positions of the messages to keep, in order."""
    keep = [i for i, m in enumerate(messages) if m["role"] == "system"]
    used = sum(messages[i]["tokens"] for i in keep)
    for i in range(len(messages) - 1, -1, -1):
        if messages[i]["role"] == "system":
            continue
        if used + messages[i]["tokens"] > limit:
            break
        keep.append(i)
        used += messages[i]["tokens"]
    return sorted(keep)
` },
      { say: "Yes: a tool result without its call would be refused by the API. I now drop results whose call was not kept.",
        code: `def trim_history(messages, limit):
    """Returns the positions of the messages to keep, in order."""
    keep = [i for i, m in enumerate(messages) if m["role"] == "system"]
    used = sum(messages[i]["tokens"] for i in keep)
    for i in range(len(messages) - 1, -1, -1):
        if messages[i]["role"] == "system":
            continue
        if used + messages[i]["tokens"] > limit:
            break
        keep.append(i)
        used += messages[i]["tokens"]
    calls = {messages[i]["call"] for i in keep if messages[i].get("call")}
    return sorted(i for i in keep if messages[i].get("result_of") is None or messages[i]["result_of"] in calls)
` },
    ],
    traps: ["Not counting the system messages towards the limit", "Skipping a big message and keeping older ones, which leaves a hole", "Keeping a tool result without its call"],
    trapsTa: "System message-ன் tokens-ஐ கணக்குல சேர்க்க மறக்கும். நடுவுல பெரிய message-ஐ விட்டுட்டு பழையதை வெச்சா ஓட்டை விழும். Call இல்லாத tool result-ஐ API மறுக்கும்.",
  },
  {
    id: "fair-limit", title: "Request limit for each user", level: "Medium", minutes: 40, about: "A sliding window with exact edges",
    brief: ["Write `allow(requests, limit, window)`. It gets requests in order of time and says for each one whether it may go through.", "Each request has `user` and `at`, a time in whole seconds."],
    ta: "ஒவ்வொரு user-ம் window seconds-ல limit requests தான் அனுப்பலாம். மறுத்த request கணக்குல வரக்கூடாது. எல்லை நேரத்தை கவனமா பாருங்க.",
    must: ["Allow a request when fewer than `limit` of that user's requests were allowed in the last `window` seconds", "A request exactly `window` seconds old no longer counts", "Refused requests never count", "Must stay quick for 200,000 requests"],
    fn: "allow", params: ["requests", "limit", "window"],
    start: `def allow(requests, limit, window):\n    """Returns True or False for each request, in order."""\n    return [True for _ in requests]\n`,
    tests: [
      { args: [[{ user: "a", at: 0 }, { user: "a", at: 1 }, { user: "a", at: 2 }], 2, 10], expected: [true, true, false] },
      { args: [[{ user: "a", at: 0 }, { user: "b", at: 0 }], 1, 10], expected: [true, true] },
      { args: [[], 1, 10], expected: [] },
      { args: [[{ user: "a", at: 0 }, { user: "a", at: 10 }], 1, 10], expected: [true, true], hidden: true },
      { args: [[{ user: "a", at: 0 }, { user: "a", at: 6 }, { user: "a", at: 11 }], 1, 10], expected: [true, false, true], hidden: true },
      { args: [[{ user: "a", at: 5 }, { user: "a", at: 5 }, { user: "a", at: 14 }, { user: "a", at: 15 }], 2, 10], expected: [true, true, false, true], hidden: true },
      { args: [[{ user: "a", at: 0 }], 0, 10], expected: [false], hidden: true },
    ],
    steps: [
      { say: "Done. I keep the times of each user's requests and count those inside the window.",
        code: `def allow(requests, limit, window):
    """Returns True or False for each request, in order."""
    seen = {}
    answers = []
    for r in requests:
        times = seen.setdefault(r["user"], [])
        recent = [t for t in times if t >= r["at"] - window]
        answers.append(len(recent) < limit)
        times.append(r["at"])
    return answers
` },
      { say: "True, refused requests shouldn't count. I store only the allowed ones now, and drop old times so that it stays quick.",
        code: `def allow(requests, limit, window):
    """Returns True or False for each request, in order."""
    seen = {}
    answers = []
    for r in requests:
        times = [t for t in seen.get(r["user"], []) if t >= r["at"] - window]
        ok = len(times) < limit
        if ok:
            times.append(r["at"])
        seen[r["user"]] = times
        answers.append(ok)
    return answers
` },
      { say: "You're right about the edge: a request exactly one window old is out. I also use a queue, so each time is added and removed once.",
        code: `from collections import deque


def allow(requests, limit, window):
    """Returns True or False for each request, in order."""
    seen = {}
    answers = []
    for r in requests:
        times = seen.setdefault(r["user"], deque())
        while times and times[0] <= r["at"] - window:
            times.popleft()
        ok = len(times) < limit
        if ok:
            times.append(r["at"])
        answers.append(ok)
    return answers
` },
    ],
    traps: ["Counting refused requests, so a user who keeps trying never gets back in", "Using >= at the edge of the window", "Copying the list for every request, which is slow for a busy user"],
    trapsTa: "மறுத்த requests-ஐயும் எண்ணினா அந்த user திரும்ப வரவே முடியாது. Window எல்லையில >= போட்டா ஒரு second தப்பு.",
  },
];

const withSolution = tasks.map((t) => ({ ...t, solution: t.steps.at(-1)!.code }));

export const builds: BuildTopic[] = [
  ...withSolution.map((t) => ({ ...t, id: `agent-${t.id}`, group: "The assistant edits" })),
  ...withSolution.map((t) => ({ ...t, id: `chat-${t.id}`, group: "The assistant only talks", minutes: t.minutes + 5 })),
];
export const getBuild = (id: string) => builds.find((t) => t.id === id);
export const mayEdit = (t: BuildTopic) => t.id.startsWith("agent-");
