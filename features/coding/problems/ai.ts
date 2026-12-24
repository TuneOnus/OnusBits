import type { Problem } from "../types.ts";

export const aiEngineer: Problem[] = [
  {
    id: "context-window",
    title: "Fit the chat into the context window",
    track: "AI engineer",
    level: "Medium",
    minutes: 25,
    topic: "Sliding window",
    pattern: { en: "Sliding window", ta: "Sliding window" },
    statement: [
      "You are building a chat assistant. Every message has a token count, and the model accepts at most `limit` tokens in one request.",
      "To give the model as much unbroken conversation as possible, find the longest run of messages that sit next to each other and whose tokens add up to `limit` or less. Return how many messages are in that run. Return 0 if not even one message fits.",
    ],
    tamil:
      "ஒவ்வொரு message-க்கும் token count இருக்கு. அடுத்தடுத்து இருக்கிற messages-ல, மொத்த tokens limit-ஐ தாண்டாம, அதிகபட்சம் எத்தனை messages சேர்க்க முடியும்னு return பண்ணணும்.",
    examples: [
      { input: "tokens = [4, 2, 1, 7, 3], limit = 8", output: "3", why: "4 + 2 + 1 = 7, which fits in 8" },
      { input: "tokens = [9, 12], limit = 5", output: "0", why: "Every message is bigger than the limit" },
    ],
    limits: ["Up to 200,000 messages", "Each token count is a whole number from 1 to 100,000", "The messages must be next to each other"],
    fn: { python: "longest_run", javascript: "longestRun" },
    params: ["tokens", "limit"],
    tests: [
      { args: [[4, 2, 1, 7, 3], 8], expected: 3 },
      { args: [[9, 12], 5], expected: 0 },
      { args: [[1, 1, 1, 1], 4], expected: 4 },
      { args: [[], 10], expected: 0, hidden: true },
      { args: [[5], 5], expected: 1, hidden: true },
      { args: [[10, 1, 1, 1, 10, 1, 1, 1, 1], 4], expected: 4, hidden: true },
      { args: [[3, 8, 2, 2, 2, 9, 1], 7], expected: 3, hidden: true },
      { args: [[2, 2, 50, 2, 2, 2], 6], expected: 3, hidden: true },
    ],
    time: { best: "O(n)", options: ["O(log n)", "O(n)", "O(n log n)", "O(n²)"] },
    space: { best: "O(1)", options: ["O(1)", "O(log n)", "O(n)", "O(n²)"] },
    hints: [
      {
        en: "The messages must be next to each other, and all counts are positive. So adding a message only makes the sum bigger.",
        ta: "Messages அடுத்தடுத்து இருக்கணும், எல்லா count-ம் positive. அதனால ஒரு message சேர்த்தா sum கூடும், குறையாது.",
      },
      {
        en: "'Longest stretch in a row that stays under a limit' is the sign of a sliding window.",
        ta: "'Limit-ஐ தாண்டாத நீளமான தொடர்ச்சி'-ன்னு கேட்டா, அது sliding window-க்கான clue.",
      },
      {
        en: "Move the right end one step at a time and add its tokens. While the sum is over the limit, remove from the left end. After each step, compare the window size with the best so far.",
        ta: "Right end-ஐ ஒவ்வொரு step-ஆ நகர்த்தி tokens-ஐ கூட்டுங்க. Limit-ஐ தாண்டினா left-ல இருந்து எடுங்க. ஒவ்வொரு step-லயும் window size-ஐ best-ஓட compare பண்ணுங்க.",
      },
    ],
    followUps: [
      {
        en: "There is a loop inside a loop here. How do you convince me it is still O(n)?",
        ta: "Loop-க்குள்ள இன்னொரு loop இருக்கு. ஆனாலும் இது O(n)-னு எப்படி சொல்றீங்க?",
      },
      {
        en: "In a real chat assistant, would you just keep the longest run? What would you do with the older messages you drop?",
        ta: "நிஜமான chat assistant-ல, நீளமான run-ஐ மட்டும் வச்சா போதுமா? விட்டுப்போன பழைய messages-ஐ என்ன பண்ணுவீங்க?",
      },
    ],
    explain: {
      en: [
        "Trying every start and end is O(n²). With 200,000 messages that is far too slow.",
        "All counts are positive, so when the window is too big, only removing from the left can help. The left end never has to move back.",
        "Each message enters the window once and leaves at most once, so the total work is O(n), even with the inner loop.",
        "Only a sum and two positions are stored, so extra memory is O(1).",
      ],
      ta: [
        "எல்லா start, end-ஐயும் try பண்ணா O(n²). 2 லட்சம் messages-க்கு அது ஆகாது.",
        "எல்லா count-ம் positive. அதனால window பெருசாயிட்டா, left-ல இருந்து எடுத்தா தான் குறையும். Left end பின்னாடி போகவே வேண்டாம்.",
        "ஒவ்வொரு message-ம் window-க்குள்ள ஒரு தடவை வருது, ஒரு தடவை தான் வெளிய போகுது. அதனால உள்ள loop இருந்தாலும் O(n) தான்.",
        "ஒரு sum, ரெண்டு positions மட்டும் தான் வச்சிருக்கோம். அதனால extra memory O(1).",
      ],
    },
    solution: {
      python: `def longest_run(tokens, limit):
    best = left = total = 0
    for right, count in enumerate(tokens):
        total += count
        while total > limit:
            total -= tokens[left]
            left += 1
        best = max(best, right - left + 1)
    return best`,
      javascript: `function longestRun(tokens, limit) {
  let best = 0, left = 0, total = 0;
  for (let right = 0; right < tokens.length; right++) {
    total += tokens[right];
    while (total > limit) total -= tokens[left++];
    best = Math.max(best, right - left + 1);
  }
  return best;
}`,
    },
  },
  {
    id: "prompt-brackets",
    title: "Find the break in a prompt template",
    track: "AI engineer",
    level: "Easy",
    minutes: 20,
    topic: "Stack",
    pattern: { en: "Stack", ta: "Stack" },
    statement: [
      "Your team writes prompt templates that use three kinds of brackets: ( ), [ ] and { }. A template with a broken bracket confuses the model, so you want to point the writer to the exact spot.",
      "Return the position (starting from 0) of the first closing bracket that doesn't match the bracket opened most recently. If every closing bracket is fine but some brackets were never closed, return the position of the earliest one left open. If the template is correct, return -1.",
    ],
    tamil:
      "Template-ல brackets சரியா match ஆகுதான்னு பாக்கணும். தப்பான closing bracket இருந்தா அதோட position. மூடாத bracket இருந்தா, அதுல முதல்ல வந்ததோட position. எல்லாம் சரின்னா -1.",
    examples: [
      { input: 'template = "Hi {name}, use [docs]"', output: "-1", why: "Every bracket is closed in the right order" },
      { input: 'template = "Hi {name], ok"', output: "8", why: "] can't close {" },
      { input: 'template = "a(b[c]"', output: "1", why: "The ( at position 1 is never closed" },
    ],
    limits: ["Up to 100,000 characters", "Other characters can be ignored", "An empty template is correct"],
    fn: { python: "find_break", javascript: "findBreak" },
    params: ["template"],
    tests: [
      { args: ["Hi {name}, use [docs]"], expected: -1 },
      { args: ["Hi {name], ok"], expected: 8 },
      { args: ["a(b[c]"], expected: 1 },
      { args: [""], expected: -1, hidden: true },
      { args: [")"], expected: 0, hidden: true },
      { args: ["([{}])"], expected: -1, hidden: true },
      { args: ["([)]"], expected: 2, hidden: true },
      { args: ["(){["], expected: 2, hidden: true },
      { args: ["{x}}"], expected: 3, hidden: true },
    ],
    time: { best: "O(n)", options: ["O(1)", "O(log n)", "O(n)", "O(n²)"] },
    space: { best: "O(n)", options: ["O(1)", "O(log n)", "O(n)", "O(n²)"] },
    hints: [
      {
        en: "A closing bracket only cares about one thing: the bracket that was opened most recently.",
        ta: "ஒரு closing bracket-க்கு ஒண்ணு தான் முக்கியம்: கடைசியா open ஆன bracket எது?",
      },
      {
        en: "Last opened, first closed. That is exactly how a stack works.",
        ta: "கடைசியா open ஆனது முதல்ல close ஆகணும். Stack இப்படித்தான் வேலை செய்யும்.",
      },
      {
        en: "Push the position of each opening bracket. On a closing one, pop and compare the pair, and return the position if it is wrong. At the end, if the stack isn't empty, its bottom item is the answer.",
        ta: "ஒவ்வொரு opening bracket-ஓட position-ஐ push பண்ணுங்க. Closing வந்தா pop பண்ணி compare பண்ணுங்க, தப்புன்னா அந்த position-ஐ return. கடைசியில stack-ல ஏதாவது இருந்தா, அடியில இருக்கிறது தான் answer.",
      },
    ],
    followUps: [
      {
        en: "You store positions and not the brackets themselves. What does that give you?",
        ta: "Bracket-ஐ store பண்ணாம position-ஐ store பண்றீங்க. அதனால என்ன நன்மை?",
      },
      {
        en: "Templates can also contain user text with stray brackets. How would you stop that from breaking the check?",
        ta: "User எழுதுற text-லயும் brackets வரலாம். அது இந்த check-ஐ கெடுக்காம எப்படி பாத்துப்பீங்க?",
      },
    ],
    explain: {
      en: [
        "Counting brackets isn't enough: \"([)]\" has equal counts but the order is wrong.",
        "The bracket opened last must be closed first, so keep the open ones on a stack.",
        "Store positions. From a position you can read the bracket, and you also have the answer ready.",
        "After the loop, the bottom of the stack is the earliest bracket that was never closed.",
      ],
      ta: [
        "Count மட்டும் பாத்தா போதாது. \"([)]\"-ல count சரி, ஆனா order தப்பு.",
        "கடைசியா open ஆனது முதல்ல close ஆகணும். அதனால open brackets-ஐ stack-ல வச்சுக்கணும்.",
        "Position-ஐ store பண்ணுங்க. அதை வச்சு bracket எதுன்னும் தெரியும், answer-ம் ready.",
        "Loop முடிஞ்சதும் stack-ஓட அடியில இருக்கிறது தான், மூடாததுல முதல்ல வந்தது.",
      ],
    },
    solution: {
      python: `def find_break(template):
    pairs = {")": "(", "]": "[", "}": "{"}
    open_at = []
    for i, ch in enumerate(template):
        if ch in "([{":
            open_at.append(i)
        elif ch in pairs:
            if not open_at or template[open_at.pop()] != pairs[ch]:
                return i
    return open_at[0] if open_at else -1`,
      javascript: `function findBreak(template) {
  const pairs = { ")": "(", "]": "[", "}": "{" };
  const openAt = [];
  for (let i = 0; i < template.length; i++) {
    const ch = template[i];
    if ("([{".includes(ch)) openAt.push(i);
    else if (pairs[ch] && template[openAt.pop()] !== pairs[ch]) return i;
  }
  return openAt.length ? openAt[0] : -1;
}`,
    },
  },
  {
    id: "merge-chunks",
    title: "Join overlapping document chunks",
    track: "AI engineer",
    level: "Medium",
    minutes: 25,
    topic: "Intervals",
    pattern: { en: "Sort, then merge intervals", ta: "Sort பண்ணி intervals-ஐ சேர்க்கிறது" },
    statement: [
      "Your search step returns pieces of one document as [start, end] character positions. The pieces come in any order and often overlap, so sending them as they are would repeat text and waste tokens.",
      "Join every group of pieces that overlap or touch (one ends exactly where the next starts) into a single piece. Return the joined pieces ordered by start.",
    ],
    tamil:
      "ஒரே document-ல இருந்து [start, end] pieces வருது, order இல்லாம, overlap ஆகி. Overlap ஆகுறதையும் தொட்டுக்கிட்டு இருக்கிறதையும் ஒண்ணா சேர்த்து, start order-ல return பண்ணணும்.",
    examples: [
      { input: "chunks = [[50, 90], [0, 20], [15, 40]]", output: "[[0, 40], [50, 90]]", why: "0–20 and 15–40 overlap" },
      { input: "chunks = [[0, 10], [10, 25]]", output: "[[0, 25]]", why: "They touch at 10" },
    ],
    limits: ["Up to 100,000 pieces", "0 ≤ start < end", "The list can be empty"],
    fn: { python: "join_chunks", javascript: "joinChunks" },
    params: ["chunks"],
    tests: [
      { args: [[[50, 90], [0, 20], [15, 40]]], expected: [[0, 40], [50, 90]] },
      { args: [[[0, 10], [10, 25]]], expected: [[0, 25]] },
      { args: [[[5, 100], [10, 20]]], expected: [[5, 100]] },
      { args: [[]], expected: [], hidden: true },
      { args: [[[3, 4]]], expected: [[3, 4]], hidden: true },
      { args: [[[100, 200], [9, 12], [10, 11]]], expected: [[9, 12], [100, 200]], hidden: true },
      { args: [[[1, 5], [1, 9], [1, 2]]], expected: [[1, 9]], hidden: true },
      { args: [[[0, 3], [4, 6], [2, 5], [20, 21]]], expected: [[0, 6], [20, 21]], hidden: true },
    ],
    time: { best: "O(n log n)", options: ["O(log n)", "O(n)", "O(n log n)", "O(n²)"] },
    space: { best: "O(n)", options: ["O(1)", "O(log n)", "O(n)", "O(n²)"] },
    hints: [
      {
        en: "The pieces come in any order. Would the problem be easier if they came ordered by start?",
        ta: "Pieces order இல்லாம வருது. Start order-ல வந்தா கேள்வி ஈஸி ஆகுமா?",
      },
      {
        en: "Start and end pairs that overlap are intervals. Sort them, then join as you walk.",
        ta: "Start, end ஜோடிகள் overlap ஆனா, அது intervals pattern. Sort பண்ணிட்டு, போகப்போக சேருங்க.",
      },
      {
        en: "After sorting by start, compare each piece with the last joined one. If it starts at or before that end, stretch the end to the larger of the two. Otherwise start a new piece.",
        ta: "Start வச்சு sort பண்ணுங்க. ஒவ்வொரு piece-ஐயும் கடைசியா சேர்த்ததோட compare பண்ணுங்க. அது முடியுறதுக்குள்ள இது ஆரம்பிச்சா, ரெண்டு end-ல பெருசை வச்சுக்கோங்க. இல்லன்னா புது piece.",
      },
    ],
    followUps: [
      {
        en: "Why take the larger of the two ends, and not simply the end of the new piece?",
        ta: "புது piece-ஓட end-ஐ அப்படியே எடுக்காம, ரெண்டுல பெரிய end-ஐ ஏன் எடுக்குறீங்க?",
      },
      {
        en: "When you split a document for retrieval, why would you let the chunks overlap in the first place?",
        ta: "Retrieval-க்காக document-ஐ பிரிக்கும்போது, chunks-ஐ வேணும்னே overlap பண்ண விடுறாங்க. ஏன்?",
      },
    ],
    explain: {
      en: [
        "Without order, every piece may have to be compared with every other piece: O(n²).",
        "Once sorted by start, a new piece can only overlap the last joined one, so a single walk is enough.",
        "Use the larger end. A small piece can sit completely inside a big one, like 10–20 inside 5–100.",
        "Sorting takes O(n log n) and the walk O(n), so the total is O(n log n).",
      ],
      ta: [
        "Order இல்லன்னா ஒவ்வொரு piece-ஐயும் மத்த எல்லாத்தோடயும் compare பண்ணணும்: O(n²).",
        "Start வச்சு sort பண்ணா, புது piece கடைசியா சேர்த்ததோட மட்டும் தான் overlap ஆக முடியும். அதனால ஒரே walk போதும்.",
        "பெரிய end-ஐ எடுக்கணும். சின்ன piece பெருசுக்குள்ளயே இருக்கலாம், 5–100-க்குள்ள 10–20 மாதிரி.",
        "Sort-க்கு O(n log n), walk-க்கு O(n). மொத்தம் O(n log n).",
      ],
    },
    solution: {
      python: `def join_chunks(chunks):
    joined = []
    for start, end in sorted(chunks):
        if joined and start <= joined[-1][1]:
            joined[-1][1] = max(joined[-1][1], end)
        else:
            joined.append([start, end])
    return joined`,
      javascript: `function joinChunks(chunks) {
  const joined = [];
  for (const [start, end] of [...chunks].sort((a, b) => a[0] - b[0])) {
    const last = joined[joined.length - 1];
    if (last && start <= last[1]) last[1] = Math.max(last[1], end);
    else joined.push([start, end]);
  }
  return joined;
}`,
    },
  },
  {
    id: "top-documents",
    title: "Pick the best k search results",
    track: "AI engineer",
    level: "Medium",
    minutes: 25,
    topic: "Heap",
    pattern: { en: "Heap of size k", ta: "k அளவு heap" },
    statement: [
      "A vector search gave every document a relevance score. `ids[i]` is a document's number and `scores[i]` is its score. You only want to send the best k documents to the model.",
      "Return the ids of the k documents with the highest scores, best first. If two scores are equal, the smaller id comes first. If there are fewer than k documents, return all of them in that order.",
    ],
    tamil:
      "ஒவ்வொரு document-க்கும் ஒரு score இருக்கு. அதிக score உள்ள k documents-ஓட ids-ஐ, best முதல்ல வர்ற மாதிரி return பண்ணணும். Score சமமா இருந்தா சின்ன id முதல்ல.",
    examples: [
      { input: "ids = [11, 7, 3, 9], scores = [40, 95, 60, 95], k = 3", output: "[7, 9, 3]", why: "7 and 9 tie at 95, so 7 comes first" },
      { input: "ids = [5], scores = [10], k = 4", output: "[5]", why: "There is only one document" },
    ],
    limits: ["Up to 1,000,000 documents, k is at most 100", "Every id is different", "Scores are whole numbers and can be negative"],
    fn: { python: "best_documents", javascript: "bestDocuments" },
    params: ["ids", "scores", "k"],
    tests: [
      { args: [[11, 7, 3, 9], [40, 95, 60, 95], 3], expected: [7, 9, 3] },
      { args: [[5], [10], 4], expected: [5] },
      { args: [[1, 2, 3], [-5, -1, -3], 2], expected: [2, 3] },
      { args: [[], [], 3], expected: [], hidden: true },
      { args: [[4, 2, 8, 6], [7, 7, 7, 7], 2], expected: [2, 4], hidden: true },
      { args: [[10, 20, 30, 40, 50], [1, 2, 3, 4, 5], 5], expected: [50, 40, 30, 20, 10], hidden: true },
      { args: [[9, 100, 20], [3, 3, 8], 2], expected: [20, 9], hidden: true },
    ],
    time: { best: "O(n log k)", fine: ["O(n log n)"], options: ["O(n)", "O(n log k)", "O(n log n)", "O(n²)"] },
    space: { best: "O(k)", fine: ["O(n)"], options: ["O(1)", "O(k)", "O(n)", "O(n²)"] },
    hints: [
      {
        en: "There can be a million documents but k is at most 100. Do you need all of them in order?",
        ta: "10 லட்சம் documents இருக்கலாம், ஆனா k அதிகபட்சம் 100. எல்லாத்தையும் sort பண்ண வேணுமா?",
      },
      {
        en: "'Best k out of many' is the sign of a heap that never grows past k.",
        ta: "'நிறையல இருந்து best k'-ன்னு கேட்டா, k-க்கு மேல வளராத heap தான் clue.",
      },
      {
        en: "Keep a min-heap of at most k items ordered by score, then by reversed id. When it grows past k, drop the worst. At the end, order the k that are left.",
        ta: "அதிகபட்சம் k items இருக்கிற min-heap வச்சுக்கோங்க. Order: score, அப்புறம் id (reverse). k-ஐ தாண்டினா மோசமானதை எடுத்துடுங்க. கடைசியில மீதி k-ஐ order பண்ணுங்க.",
      },
    ],
    followUps: [
      {
        en: "Sorting everything also gives the right answer. When is the heap really worth it?",
        ta: "எல்லாத்தையும் sort பண்ணாலும் சரியான answer வரும். அப்போ heap எப்போ நிஜமா உதவும்?",
      },
      {
        en: "The top 5 results are almost copies of each other. How would you give the model more useful context?",
        ta: "Top 5 results கிட்டத்தட்ட ஒரே மாதிரி இருக்கு. Model-க்கு இன்னும் useful context எப்படி குடுப்பீங்க?",
      },
    ],
    explain: {
      en: [
        "A full sort is O(n log n) and passes the tests, but it orders a million documents to use 100.",
        "A min-heap of size k keeps only the best k seen so far, with the weakest on top, ready to be dropped.",
        "The tie rule matters: with equal scores the larger id is weaker, so compare by (score, -id).",
        "Each document costs at most O(log k), so the total is O(n log k) with O(k) memory.",
      ],
      ta: [
        "முழுசா sort பண்ணா O(n log n). Tests pass ஆகும், ஆனா 100 documents-க்காக 10 லட்சத்தை order பண்றோம்.",
        "k அளவு min-heap-ல இதுவரை பாத்த best k மட்டும் இருக்கும். மோசமானது மேல இருக்கும், உடனே எடுத்துடலாம்.",
        "Tie rule முக்கியம்: score சமமா இருந்தா பெரிய id தான் மோசம். அதனால (score, -id) வச்சு compare பண்ணணும்.",
        "ஒவ்வொரு document-க்கும் அதிகபட்சம் O(log k). மொத்தம் O(n log k), memory O(k).",
      ],
    },
    solution: {
      python: `import heapq

def best_documents(ids, scores, k):
    heap = []
    for doc, score in zip(ids, scores):
        heapq.heappush(heap, (score, -doc))
        if len(heap) > k:
            heapq.heappop(heap)
    return [-doc for _, doc in sorted(heap, reverse=True)]`,
      javascript: `function bestDocuments(ids, scores, k) {
  // JavaScript has no built-in heap. With k at most 100, a small ordered list does the same job.
  const best = [];
  const better = (a, b) => scores[a] - scores[b] || ids[b] - ids[a];
  for (let i = 0; i < ids.length; i++) {
    if (best.length === k && better(i, best[k - 1]) < 0) continue;
    let at = best.length;
    while (at > 0 && better(i, best[at - 1]) > 0) at--;
    best.splice(at, 0, i);
    if (best.length > k) best.pop();
  }
  return best.map((i) => ids[i]);
}`,
    },
  },
  {
    id: "embedding-speed",
    title: "Slowest safe embedding speed",
    track: "AI engineer",
    level: "Medium",
    minutes: 30,
    topic: "Binary search",
    pattern: { en: "Binary search on the answer", ta: "Answer மேல binary search" },
    statement: [
      "A nightly job turns documents into embeddings, one folder at a time. In each minute the job works on a single folder and embeds up to `speed` documents from it. If the folder finishes early, the rest of that minute is lost.",
      "`folders[i]` is the number of documents in folder i. A higher speed costs more, so return the smallest whole-number speed that finishes every folder within `minutes` minutes.",
    ],
    tamil:
      "ஒவ்வொரு நிமிஷமும் ஒரே folder-ல இருந்து அதிகபட்சம் speed அளவு documents process ஆகும். குடுத்த minutes-க்குள்ள எல்லா folders-ம் முடிய, குறைஞ்சபட்ச speed என்ன?",
    examples: [
      { input: "folders = [30, 11, 23], minutes = 5", output: "15", why: "At 15 it takes 2 + 1 + 2 = 5 minutes. At 14 it takes 3 + 1 + 2 = 6, which is too long" },
      { input: "folders = [8, 4], minutes = 2", output: "8", why: "One minute per folder, so the biggest folder decides" },
    ],
    limits: ["1 to 100,000 folders, each with 1 to 1,000,000,000 documents", "minutes is at least the number of folders"],
    fn: { python: "slowest_speed", javascript: "slowestSpeed" },
    params: ["folders", "minutes"],
    tests: [
      { args: [[30, 11, 23], 5], expected: 15 },
      { args: [[8, 4], 2], expected: 8 },
      { args: [[30, 11, 23], 6], expected: 12 },
      { args: [[1], 1], expected: 1, hidden: true },
      { args: [[5, 9, 2], 20], expected: 1, hidden: true },
      { args: [[10, 10, 10], 7], expected: 5, hidden: true },
      { args: [[12, 7, 3, 20], 9], expected: 6, hidden: true },
      { args: [[1000000000], 2], expected: 500000000, hidden: true },
    ],
    time: { best: "O(n log m)", options: ["O(n)", "O(n log m)", "O(n × m)", "O(n²)"] },
    space: { best: "O(1)", options: ["O(1)", "O(log m)", "O(n)", "O(m)"] },
    hints: [
      {
        en: "If some speed is fast enough, every higher speed is fast enough too.",
        ta: "ஒரு speed போதும்னா, அதைவிட அதிகமான எல்லா speed-ம் போதும்.",
      },
      {
        en: "'Smallest value that works', with a clean switch from no to yes, means binary search on the answer itself.",
        ta: "'வேலை செய்யுற குறைஞ்ச value' கேட்டு, no-ல இருந்து yes-க்கு ஒரே இடத்துல மாறினா, answer மேலயே binary search பண்ணலாம்.",
      },
      {
        en: "Search between 1 and the biggest folder. For the middle speed, add up the minutes, rounding each folder up. If it fits, go lower and keep it. If not, go higher.",
        ta: "1-ல இருந்து பெரிய folder வரை தேடுங்க. நடு speed-க்கு எத்தனை minutes ஆகும்னு கூட்டுங்க, ஒவ்வொரு folder-க்கும் round up. முடிஞ்சா கீழ போங்க, இல்லன்னா மேல போங்க.",
      },
    ],
    followUps: [
      {
        en: "Why is the biggest folder a safe upper end for the search?",
        ta: "தேடலோட மேல் எல்லையா பெரிய folder-ஐ வச்சா ஏன் போதும்?",
      },
      {
        en: "The embedding API now answers 'too many requests' sometimes. How would you change the job?",
        ta: "Embedding API சில சமயம் 'too many requests'-னு சொல்லுது. Job-ஐ எப்படி மாத்துவீங்க?",
      },
    ],
    explain: {
      en: [
        "Trying speed 1, 2, 3 and so on could take a billion rounds.",
        "The answers have a clean order: too slow, too slow, then fast enough for ever after. Binary search finds the switch.",
        "Each check walks through all folders and rounds up, because a half-used minute is still a full minute.",
        "m is the biggest folder. There are about log m checks of n folders, so the time is O(n log m).",
      ],
      ta: [
        "Speed 1, 2, 3-னு ஒவ்வொண்ணா try பண்ணா 100 கோடி rounds ஆகலாம்.",
        "Answers-ல ஒரு order இருக்கு: போதாது, போதாது, அப்புறம் எல்லாமே போதும். அந்த மாறுற இடத்தை binary search கண்டுபிடிக்கும்.",
        "ஒவ்வொரு check-லயும் எல்லா folders-ஐயும் பாத்து round up பண்ணணும். பாதி நிமிஷம் use ஆனாலும் முழு நிமிஷம் தான்.",
        "m-ன்னா பெரிய folder. சுமார் log m தடவை n folders-ஐ பாக்குறோம். அதனால O(n log m).",
      ],
    },
    solution: {
      python: `def slowest_speed(folders, minutes):
    low, high = 1, max(folders)
    while low < high:
        speed = (low + high) // 2
        needed = sum((docs + speed - 1) // speed for docs in folders)
        if needed <= minutes:
            high = speed
        else:
            low = speed + 1
    return low`,
      javascript: `function slowestSpeed(folders, minutes) {
  let low = 1, high = 0;
  for (const docs of folders) high = Math.max(high, docs);
  while (low < high) {
    const speed = Math.floor((low + high) / 2);
    let needed = 0;
    for (const docs of folders) needed += Math.ceil(docs / speed);
    if (needed <= minutes) high = speed;
    else low = speed + 1;
  }
  return low;
}`,
    },
  },
  {
    id: "pipeline-order",
    title: "Order the steps of an ML pipeline",
    track: "AI engineer",
    level: "Medium",
    minutes: 30,
    topic: "Graphs",
    pattern: { en: "Topological sort", ta: "Topological sort" },
    statement: [
      "A machine learning pipeline has `n` steps numbered 0 to n - 1. Some steps need the result of another step: `needs` holds pairs [step, before], which means `before` must finish before `step` can start.",
      "The steps run one at a time. Return the order to run them. When more than one step is ready, run the one with the smallest number. If the steps wait for each other in a circle and can't all run, return an empty list.",
    ],
    tamil:
      "[step, before]-னா before முடிஞ்சா தான் step ஆரம்பிக்க முடியும். எல்லா steps-ஐயும் எந்த order-ல run பண்ணணும்னு return பண்ணணும். நிறைய ready-ஆ இருந்தா சின்ன number முதல்ல. ஒண்ணுக்கொண்ணு காத்திருந்து மாட்டிக்கிட்டா, காலி list.",
    examples: [
      { input: "n = 4, needs = [[2, 0], [2, 3], [1, 2]]", output: "[0, 3, 2, 1]", why: "2 waits for 0 and 3, and 1 waits for 2" },
      { input: "n = 2, needs = [[0, 1], [1, 0]]", output: "[]", why: "Each step waits for the other" },
    ],
    limits: ["1 to 50,000 steps, up to 200,000 pairs", "No pair is repeated"],
    fn: { python: "run_order", javascript: "runOrder" },
    params: ["n", "needs"],
    tests: [
      { args: [4, [[2, 0], [2, 3], [1, 2]]], expected: [0, 3, 2, 1] },
      { args: [2, [[0, 1], [1, 0]]], expected: [] },
      { args: [3, []], expected: [0, 1, 2] },
      { args: [1, []], expected: [0], hidden: true },
      { args: [1, [[0, 0]]], expected: [], hidden: true },
      { args: [5, [[0, 4], [1, 4], [3, 1]]], expected: [2, 4, 0, 1, 3], hidden: true },
      { args: [4, [[1, 0], [2, 1], [1, 2]]], expected: [], hidden: true },
      { args: [6, [[0, 5], [1, 5], [2, 0], [2, 1], [4, 2]]], expected: [3, 5, 0, 1, 2, 4], hidden: true },
    ],
    time: {
      best: "O((n + e) log n)",
      options: ["O(n)", "O((n + e) log n)", "O(n × e)", "O(2ⁿ)"],
    },
    space: { best: "O(n + e)", options: ["O(1)", "O(n)", "O(n + e)", "O(n²)"] },
    hints: [
      {
        en: "Which steps can run right now, before anything else? What changes for the others once one of them has run?",
        ta: "இப்போ உடனே எந்த steps run ஆக முடியும்? அதுல ஒண்ணு முடிஞ்சா மத்ததுக்கு என்ன மாறும்?",
      },
      {
        en: "'This must come before that' is a graph, and putting it in order is a topological sort.",
        ta: "'இது முடிஞ்சா தான் அது'-ன்னு வந்தா அது graph. அதை order பண்றது topological sort.",
      },
      {
        en: "Count how many steps each one waits for. Put those waiting for 0 in a min-heap. Take the smallest, and lower the count of everything that needed it. If some steps never reach 0, there is a circle.",
        ta: "ஒவ்வொரு step-ம் எத்தனைக்கு காத்திருக்குன்னு எண்ணுங்க. 0 இருக்கிறதை min-heap-ல போடுங்க. சின்னதை எடுத்து, அதுக்காக காத்திருந்ததோட count-ஐ குறைங்க. சிலது 0-க்கு வரவே இல்லன்னா circle இருக்கு.",
      },
    ],
    followUps: [
      {
        en: "How does your code notice that the steps are waiting in a circle?",
        ta: "Steps ஒண்ணுக்கொண்ணு circle-ஆ காத்திருக்குன்னு உங்க code எப்படி கண்டுபிடிக்குது?",
      },
      {
        en: "Two GPUs are free now, so two steps can run together. What would you change?",
        ta: "இப்போ ரெண்டு GPU இருக்கு, ஒரே நேரத்துல ரெண்டு steps run ஆகலாம். என்ன மாத்துவீங்க?",
      },
    ],
    explain: {
      en: [
        "Treat each step as a point and each need as an arrow. A step is ready when no arrow is left pointing at it.",
        "Keep the ready steps in a min-heap, because the rule asks for the smallest number first.",
        "After a step runs, lower the count of the steps that needed it. Any that reach 0 become ready.",
        "If fewer than n steps ran, the rest form a circle. With e pairs, the time is O((n + e) log n).",
      ],
      ta: [
        "ஒவ்வொரு step-ஐயும் ஒரு point, ஒவ்வொரு need-ஐயும் ஒரு arrow-னு நினைங்க. தன்னை நோக்கி arrow இல்லாத step ready.",
        "சின்ன number முதல்ல வேணும். அதனால ready steps-ஐ min-heap-ல வைக்கணும்.",
        "ஒரு step முடிஞ்சதும், அதுக்காக காத்திருந்ததோட count-ஐ குறைங்க. 0 ஆனா அதுவும் ready.",
        "n steps-ம் run ஆகலன்னா, மீதி circle-ல மாட்டிக்கிச்சு. e pairs இருந்தா time O((n + e) log n).",
      ],
    },
    solution: {
      python: `import heapq

def run_order(n, needs):
    waiting = [0] * n
    unlocks = [[] for _ in range(n)]
    for step, before in needs:
        waiting[step] += 1
        unlocks[before].append(step)
    ready = [step for step in range(n) if waiting[step] == 0]
    order = []
    while ready:
        step = heapq.heappop(ready)
        order.append(step)
        for nxt in unlocks[step]:
            waiting[nxt] -= 1
            if waiting[nxt] == 0:
                heapq.heappush(ready, nxt)
    return order if len(order) == n else []`,
      javascript: `function runOrder(n, needs) {
  const waiting = Array(n).fill(0);
  const unlocks = Array.from({ length: n }, () => []);
  for (const [step, before] of needs) {
    waiting[step]++;
    unlocks[before].push(step);
  }
  // Small min-heap
  const heap = [];
  const push = (x) => {
    let i = heap.push(x) - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heap[p] <= heap[i]) break;
      [heap[p], heap[i]] = [heap[i], heap[p]];
      i = p;
    }
  };
  const pop = () => {
    const top = heap[0], last = heap.pop();
    if (heap.length) {
      heap[0] = last;
      for (let i = 0; ; ) {
        let s = i;
        for (const c of [2 * i + 1, 2 * i + 2]) if (c < heap.length && heap[c] < heap[s]) s = c;
        if (s === i) break;
        [heap[s], heap[i]] = [heap[i], heap[s]];
        i = s;
      }
    }
    return top;
  };
  waiting.forEach((count, step) => count === 0 && push(step));
  const order = [];
  while (heap.length) {
    const step = pop();
    order.push(step);
    for (const next of unlocks[step]) if (--waiting[next] === 0) push(next);
  }
  return order.length === n ? order : [];
}`,
    },
  },
];
