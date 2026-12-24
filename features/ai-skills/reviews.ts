import type { ReviewTopic } from "./types";

export const reviews: ReviewTopic[] = [
  {
    id: "refund-batch", title: "Refunds in one go", group: "Pull request", level: "Easy", minutes: 20, about: "An assistant wrote the refund job. Would you merge it?",
    description: ["Adds a job that applies a list of refunds to orders.", "A refund without an amount means 'give back everything that is left'. Nobody may get back more than they paid.", "Written by an AI assistant. It says that all tests pass."],
    ta: "AI எழுதின refund code. Amount இல்லன்னா மீதி எல்லாம் திருப்பி கொடுக்கணும். கட்டினதை விட அதிகமா போகக்கூடாது. Merge பண்ணலாமா?",
    code: `def refund_batch(orders, refunds):
    """Apply refunds to orders. Returns [order id, amount] for each refund made."""
    done = []
    for refund in refunds:
        order = orders.get(refund["order_id"])
        if order["status"] == "cancelled":
            continue
        left = order["paid"] - order["refunded"]
        amount = refund.get("amount") or left
        if amount > order["paid"]:
            amount = left
        order["refunded"] += amount
        if amount > 0:
            done.append([refund["order_id"], amount])
    return done
`,
    bugs: [
      { lines: [5, 6], severity: "must", say: "An order that doesn't exist gives None, and the next line crashes the whole batch halfway through.", ta: "Order இல்லன்னா None வரும், அடுத்த வரியில எல்லாமே நின்னுடும்." },
      { lines: [9, 9], severity: "must", say: "`or` treats an amount of 0 as missing, so a refund of 0 pays out everything that is left.", ta: "Amount 0-ஐ 'இல்ல'ன்னு எடுத்துக்கும், அதனால மீதி முழுசும் போயிடும்." },
      { lines: [10, 11], severity: "must", say: "It compares with what was paid, not with what is left, so two refunds can add up to more than was paid.", ta: "Paid-ஓட compare பண்ணுது, left-ஓட இல்ல. ரெண்டு refund சேர்ந்து கட்டினதை விட அதிகமாகலாம்." },
    ],
    fn: "refund_batch", params: ["orders", "refunds"],
    tests: [
      { args: [{ a: { status: "paid", paid: 500, refunded: 0 } }, [{ order_id: "a", amount: 200 }]], expected: [["a", 200]] },
      { args: [{ a: { status: "paid", paid: 500, refunded: 100 } }, [{ order_id: "a" }]], expected: [["a", 400]] },
      { args: [{ a: { status: "cancelled", paid: 500, refunded: 0 } }, [{ order_id: "a", amount: 200 }]], expected: [] },
      { args: [{ a: { status: "paid", paid: 500, refunded: 0 } }, [{ order_id: "zz", amount: 5 }, { order_id: "a", amount: 5 }]], expected: [["a", 5]], hidden: true },
      { args: [{ a: { status: "paid", paid: 500, refunded: 0 } }, [{ order_id: "a", amount: 0 }]], expected: [], hidden: true },
      { args: [{ a: { status: "paid", paid: 500, refunded: 0 } }, [{ order_id: "a", amount: 400 }, { order_id: "a", amount: 400 }]], expected: [["a", 400], ["a", 100]], hidden: true },
    ],
    solution: `def refund_batch(orders, refunds):
    """Apply refunds to orders. Returns [order id, amount] for each refund made."""
    done = []
    for refund in refunds:
        order = orders.get(refund["order_id"])
        if order is None or order["status"] == "cancelled":
            continue
        left = order["paid"] - order["refunded"]
        amount = refund.get("amount")
        amount = left if amount is None else min(amount, left)
        order["refunded"] += amount
        if amount > 0:
            done.append([refund["order_id"], amount])
    return done
`,
  },
  {
    id: "retry-waits", title: "Trying a model call again", group: "Pull request", level: "Medium", minutes: 25, about: "Waits between tries, limits, and errors that will never go away",
    description: ["Adds the waits between tries when a model API call fails. It gets the status code of each answer, in order, and returns the seconds waited before each new try.", "Try again only for 429 and for 500 and above. Make at most `max_tries` calls in all. Double the wait each time, from 1 second up to 30.", "Written by an AI assistant."],
    ta: "Model API fail ஆனா எவ்வளவு நேரம் கழிச்சு மறுபடி try பண்ணணும்னு கணக்கு. 429, 500+ மட்டும். மொத்தம் max_tries calls. Wait 1, 2, 4... அதிகபட்சம் 30.",
    code: `LIMIT = 30


def retry_waits(statuses, max_tries):
    """Seconds waited before each new try, given the status of each answer in order."""
    waits = []
    wait = 1
    for tries, status in enumerate(statuses):
        if status < 400:
            break
        if tries > max_tries:
            break
        if wait > LIMIT:
            wait = LIMIT
        waits.append(wait)
        wait = wait * 2
    return waits
`,
    bugs: [
      { lines: [9, 10], severity: "must", say: "Every error is tried again, also 400 and 401. Those never get better, and each try costs money or locks the key.", ta: "400, 401-க்கும் மறுபடி try பண்ணுது. அது எத்தனை தடவை பண்ணாலும் சரியாகாது." },
      { lines: [8, 12], severity: "must", say: "`tries` starts at 0 and is compared with >, so it makes two calls more than allowed.", ta: "tries 0-ல ஆரம்பிக்குது, > போட்டிருக்கு. அதனால ரெண்டு calls அதிகமா போகும்." },
      { lines: [13, 16], severity: "should", say: "All callers wait exactly the same time, so after an outage they all come back in the same second. A little randomness spreads them out.", ta: "எல்லாரும் ஒரே நேரம் காத்திருந்தா, எல்லாரும் ஒரே நேரத்துல திரும்ப வருவாங்க. கொஞ்சம் random சேர்க்கணும்." },
    ],
    fn: "retry_waits", params: ["statuses", "max_tries"],
    tests: [
      { args: [[200], 3], expected: [] },
      { args: [[503, 200], 3], expected: [1] },
      { args: [[429, 500, 200], 5], expected: [1, 2] },
      { args: [[400], 5], expected: [], hidden: true },
      { args: [[500, 401, 200], 5], expected: [1], hidden: true },
      { args: [[500, 500, 500, 500, 500], 3], expected: [1, 2], hidden: true },
      { args: [[500, 500, 500, 500, 500, 500, 500, 500], 8], expected: [1, 2, 4, 8, 16, 30, 30], hidden: true },
      { args: [[500], 1], expected: [], hidden: true },
    ],
    solution: `LIMIT = 30


def retry_waits(statuses, max_tries):
    """Seconds waited before each new try, given the status of each answer in order."""
    waits = []
    wait = 1
    for call, status in enumerate(statuses, start=1):
        if status != 429 and status < 500:
            break
        if call >= max_tries:
            break
        waits.append(min(wait, LIMIT))
        wait = wait * 2
    return waits
`,
  },
  {
    id: "split-overlap", title: "Splitting text with an overlap", group: "Pull request", level: "Medium", minutes: 25, about: "The piece of RAG everybody copies, with three quiet mistakes",
    description: ["Splits a list of words into pieces of `size` for search, where each piece repeats the last `overlap` words of the one before.", "The last piece may be shorter, but no word may be lost, and no piece may hold only words that the piece before already has.", "An overlap as big as the size is a mistake: raise ValueError. (The tests expect the text 'error' from `split_safe`.)", "Written by an AI assistant."],
    ta: "Words-ஐ size அளவு துண்டுகளா பிரிக்கணும், overlap சேர்த்து. ஒரு word-ம் தொலையக்கூடாது, கடைசியில வீணான துண்டும் வரக்கூடாது.",
    code: `def split_words(words, size, overlap, pieces=[]):
    start = 0
    while start + size <= len(words):
        pieces.append(words[start:start + size])
        start = start + size - overlap
    return pieces


def split_safe(words, size, overlap):
    try:
        return split_words(words, size, overlap)
    except ValueError:
        return "error"
`,
    bugs: [
      { lines: [1, 1], severity: "must", say: "The default list is made once and shared by every call, so the second document also gets the first one's pieces.", ta: "pieces=[] ஒரே list தான் எல்லா call-க்கும். ரெண்டாவது document-ல முதல் document-ம் வரும்." },
      { lines: [3, 3], severity: "must", say: "The loop stops when a full piece no longer fits, so the last words are lost.", ta: "முழு துண்டு கிடைக்கலன்னா நின்னுடும், கடைசி words தொலையும்." },
      { lines: [5, 5], severity: "must", say: "With an overlap as big as the size, start never moves and the loop never ends.", ta: "Overlap = size ஆனா start நகராது, loop முடியவே முடியாது." },
    ],
    fn: "split_safe", params: ["words", "size", "overlap"],
    tests: [
      { args: [["a", "b", "c", "d"], 2, 0], expected: [["a", "b"], ["c", "d"]] },
      { args: [["a", "b", "c", "d", "e"], 3, 1], expected: [["a", "b", "c"], ["c", "d", "e"]] },
      { args: [["a", "b", "c", "d"], 3, 1], expected: [["a", "b", "c"], ["c", "d"]], hidden: true },
      { args: [["a"], 3, 1], expected: [["a"]], hidden: true },
      { args: [[], 3, 1], expected: [], hidden: true },
      { args: [["a", "b", "c"], 3, 2], expected: [["a", "b", "c"]], hidden: true },
      { args: [["a", "b"], 2, 2], expected: "error", hidden: true },
    ],
    solution: `def split_words(words, size, overlap):
    if overlap >= size:
        raise ValueError("overlap must be smaller than size")
    pieces = []
    start = 0
    while start < len(words):
        pieces.append(words[start:start + size])
        if start + size >= len(words):
            break
        start = start + size - overlap
    return pieces


def split_safe(words, size, overlap):
    try:
        return split_words(words, size, overlap)
    except ValueError:
        return "error"
`,
  },
  {
    id: "tool-guard", title: "Which tools may an agent use", group: "Pull request", level: "Hard", minutes: 25, about: "A security check that looks right at first sight",
    description: ["Decides which of an agent's tool calls may run. Each call has a tool name and a path or address.", "Files: only inside the folder /work. Web: only https, and only example.com and its own subdomains. Everything else needs a person's yes.", "Returns 'run', 'ask' or 'no' for each call: 'no' is for a file outside the folder or a site that isn't allowed.", "Written by an AI assistant."],
    ta: "Agent எந்த tool-ஐ use பண்ணலாம்னு முடிவு பண்ற code. /work folder-க்குள்ள மட்டும், https example.com மட்டும். பார்க்க சரியா தெரியும், ஆனா ஓட்டை இருக்கு.",
    code: `import posixpath
from urllib.parse import urlparse

ALLOWED = "example.com"


def check_calls(calls):
    answers = []
    for call in calls:
        target = call.get("target", "")
        if "file" in call["tool"]:
            ok = target.startswith("/work")
        elif call["tool"] == "web":
            ok = target.startswith("https://") and ALLOWED in target
        else:
            ok = True
        answers.append("run" if ok else "no")
    return answers
`,
    bugs: [
      { lines: [11, 12], severity: "must", say: "A path such as /work/../etc/passwd starts with /work and leaves it. /workshop passes too. Clean up the path first, then compare whole folders.", ta: "/work/../etc/passwd-ம் /work-ல தான் ஆரம்பிக்குது, ஆனா வெளிய போயிடும். Path-ஐ முதல்ல சரி பண்ணி compare பண்ணணும்." },
      { lines: [13, 14], severity: "must", say: "The name may stand anywhere in the address: https://evil.test/?q=example.com passes. Read the host out of the address and compare that.", ta: "Address-ல எங்க example.com இருந்தாலும் விட்டுடும். Host-ஐ மட்டும் எடுத்து compare பண்ணணும்." },
      { lines: [15, 16], severity: "must", say: "A tool nobody thought of, such as 'send_mail', simply runs. The brief says to ask a person.", ta: "தெரியாத tool எல்லாம் அப்படியே ஓடுது. மனுஷன்கிட்ட கேக்கணும்." },
    ],
    fn: "check_calls", params: ["calls"],
    tests: [
      { args: [[{ tool: "file", target: "/work/a.txt" }, { tool: "file", target: "/etc/passwd" }]], expected: ["run", "no"] },
      { args: [[{ tool: "web", target: "https://example.com/a" }, { tool: "web", target: "http://example.com/a" }]], expected: ["run", "no"] },
      { args: [[{ tool: "file", target: "/work/../etc/passwd" }, { tool: "file", target: "/workshop/a" }, { tool: "file", target: "/work/a/../b" }]], expected: ["no", "no", "run"], hidden: true },
      { args: [[{ tool: "web", target: "https://evil.test/?q=example.com" }, { tool: "web", target: "https://notexample.com" }, { tool: "web", target: "https://docs.example.com/x" }]], expected: ["no", "no", "run"], hidden: true },
      { args: [[{ tool: "send_mail", target: "a@example.com" }, { tool: "delete_profile" }]], expected: ["ask", "ask"], hidden: true },
    ],
    solution: `import posixpath
from urllib.parse import urlparse

ALLOWED = "example.com"


def file_ok(target):
    path = posixpath.normpath(target)
    return path == "/work" or path.startswith("/work/")


def web_ok(target):
    url = urlparse(target)
    host = url.hostname or ""
    return url.scheme == "https" and (host == ALLOWED or host.endswith("." + ALLOWED))


def check_calls(calls):
    answers = []
    for call in calls:
        target = call.get("target", "")
        if call["tool"] == "file":
            answers.append("run" if file_ok(target) else "no")
        elif call["tool"] == "web":
            answers.append("run" if web_ok(target) else "no")
        else:
            answers.append("ask")
    return answers
`,
  },
];
export const getReview = (id: string) => reviews.find((t) => t.id === id);
