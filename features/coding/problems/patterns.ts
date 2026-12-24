import type { Both, Level } from "@/shared/types";
import type { Problem } from "../types";

const TIMES = ["O(log n)", "O(n)", "O(n log n)", "O(n²)", "O(2ⁿ)"];
const SPACES = ["O(1)", "O(log n)", "O(n)", "O(n²)"];
const b = (en: string, ta: string): Both => ({ en, ta });

type Short = Omit<Problem, "track" | "time" | "space" | "minutes" | "pattern"> & { time: Partial<Problem["time"]> & { best: string }; space: Partial<Problem["space"]> & { best: string }; pattern?: Both };
const minutes: Record<Level, number> = { Easy: 15, Medium: 25, Hard: 35 };
const full = (p: Short): Problem => ({
  ...p, track: "Core coding", minutes: minutes[p.level], pattern: p.pattern ?? b(p.topic, p.topic),
  time: { options: TIMES, ...p.time }, space: { options: SPACES, ...p.space },
});

const short: Short[] = [
  {
    id: "clean-duplicates", title: "Remove repeats from a sorted log", level: "Easy", topic: "Two pointers",
    statement: ["A log holds sorted ids, and some appear many times. Return the ids with each one kept at most twice, still in order.", "Try to do it with no second list: move the kept ids to the front of the same one."],
    tamil: "Sorted ids-ல ஒவ்வொரு id-ம் அதிகபட்சம் ரெண்டு தடவை தான் இருக்கணும். வேற list use பண்ணாம செய்ய முயற்சி பண்ணுங்க.",
    examples: [{ input: "ids = [1, 1, 1, 2, 3, 3]", output: "[1, 1, 2, 3, 3]", why: "The third 1 is dropped" }],
    limits: ["Up to 100,000 ids", "The ids are sorted"],
    fn: { python: "keep_two", javascript: "keepTwo" }, params: ["ids"],
    tests: [{ args: [[1, 1, 1, 2, 3, 3]], expected: [1, 1, 2, 3, 3] }, { args: [[5]], expected: [5] }, { args: [[]], expected: [], hidden: true }, { args: [[2, 2, 2, 2]], expected: [2, 2], hidden: true }, { args: [[1, 2, 3]], expected: [1, 2, 3], hidden: true }, { args: [[0, 0, 0, 1, 1, 1, 1, 2]], expected: [0, 0, 1, 1, 2], hidden: true }],
    time: { best: "O(n)" }, space: { best: "O(1)", fine: ["O(n)"] },
    hints: [b("The list is sorted, so equal ids stand together.", "Sorted-ஆ இருக்கிறதால ஒரே ids பக்கத்துல பக்கத்துல இருக்கும்."), b("Two pointers: one reads every id, the other marks where the next kept id goes.", "ரெண்டு pointers: ஒண்ணு படிக்கும், இன்னொண்ணு அடுத்து எங்க எழுதணும்னு காட்டும்."), b("Keep an id if fewer than two are kept, or if it differs from the one kept two places back.", "ரெண்டு இடம் முன்னாடி வெச்சதும் இதுவும் வேற வேறன்னா மட்டும் வைங்க.")],
    followUps: [b("How would you allow at most k repeats?", "k தடவை வரை விடணும்னா என்ன மாத்துவீங்க?"), b("What changes if the ids are not sorted?", "Ids sorted-ஆ இல்லன்னா என்ன மாறும்?")],
    explain: { en: ["Keep a write position that starts at 0.", "Read each id once. If it equals the id two places before the write position, it is a third copy: skip it.", "Otherwise write it and move on. Everything before the write position is the answer."], ta: ["எழுதுற இடத்தை 0-ல ஆரம்பிங்க.", "ஒவ்வொரு id-ஐயும் ஒரு தடவை படிங்க. எழுதின இடத்துக்கு ரெண்டு இடம் முன்னாடி அதே id இருந்தா விட்டுடுங்க.", "இல்லன்னா எழுதி நகருங்க. எழுதின வரைக்கும் தான் answer."] },
    solution: { python: `def keep_two(ids):
    write = 0
    for x in ids:
        if write < 2 or ids[write - 2] != x:
            ids[write] = x
            write += 1
    return ids[:write]
`, javascript: `function keepTwo(ids) {
  let write = 0;
  for (const x of ids) {
    if (write < 2 || ids[write - 2] !== x) ids[write++] = x;
  }
  return ids.slice(0, write);
}
` },
  },
  {
    id: "even-spend", title: "Days that add up to the budget", level: "Medium", topic: "Prefix sums",
    statement: ["`spend` lists what was spent each day; refunds are negative. Count the runs of days in a row that add up to exactly `budget`."],
    tamil: "அடுத்தடுத்த நாட்கள்ல செலவு சரியா budget-க்கு சமமா வர எத்தனை தொடர்ச்சி இருக்குன்னு எண்ணணும். Refund negative-ஆ வரும்.",
    examples: [{ input: "spend = [3, 4, -7, 7, 1], budget = 7", output: "3", why: "[3, 4], then [7], then [3, 4, -7, 7]" }],
    limits: ["Up to 100,000 days", "Amounts can be negative"],
    fn: { python: "count_runs", javascript: "countRuns" }, params: ["spend", "budget"],
    tests: [{ args: [[1, 2, 3], 3], expected: 2 }, { args: [[1, 1, 1], 2], expected: 2 }, { args: [[3, 4, -7, 7, 1], 7], expected: 3, hidden: true }, { args: [[0, 0], 0], expected: 3, hidden: true }, { args: [[], 5], expected: 0, hidden: true }, { args: [[-1, -1, 1], 0], expected: 1, hidden: true }],
    time: { best: "O(n)" }, space: { best: "O(n)" },
    hints: [b("Negative amounts mean a longer run can have a smaller sum, so a sliding window doesn't work.", "Negative இருக்கிறதால sliding window வேலை செய்யாது."), b("The sum of a run is one running total minus an earlier one: prefix sums.", "ஒரு தொடர்ச்சியோட sum = இப்ப வரை total − முன்னாடி total. இது prefix sum."), b("Count how often each running total was seen. For each day add the count of (total − budget).", "ஒவ்வொரு total-ம் எத்தனை தடவை வந்ததுன்னு எண்ணுங்க. (total − budget)-ன் count-ஐ சேருங்க.")],
    followUps: [b("Why must the map start with total 0 seen once?", "Map ஏன் {0: 1}-ல ஆரம்பிக்கணும்?"), b("How would you return the longest such run?", "ரொம்ப நீளமான தொடர்ச்சி வேணும்னா என்ன மாத்துவீங்க?")],
    explain: { en: ["Keep a running total.", "A run that ends today adds up to the budget when an earlier total was exactly today's total minus the budget.", "A map from total to 'times seen' gives that count at once. It starts with 0 seen once, for runs from the first day."], ta: ["ஓடுற total-ஐ வெச்சுக்கோங்க.", "இன்னைக்கு முடியுற தொடர்ச்சி budget-க்கு சமம்னா, முன்னாடி ஒரு total = இப்ப total − budget.", "Total → எத்தனை தடவை-ன்னு map வெச்சா உடனே எண்ணலாம். {0: 1}-ல ஆரம்பிக்கணும்."] },
    solution: { python: `def count_runs(spend, budget):
    seen = {0: 1}
    total = runs = 0
    for x in spend:
        total += x
        runs += seen.get(total - budget, 0)
        seen[total] = seen.get(total, 0) + 1
    return runs
`, javascript: `function countRuns(spend, budget) {
  const seen = new Map([[0, 1]]);
  let total = 0, runs = 0;
  for (const x of spend) {
    total += x;
    runs += seen.get(total - budget) ?? 0;
    seen.set(total, (seen.get(total) ?? 0) + 1);
  }
  return runs;
}
` },
  },
  {
    id: "warmer-day", title: "Days until a busier one", level: "Medium", topic: "Monotonic stack",
    statement: ["`visits` holds a site's visits per day. For each day, return how many days pass until a day with more visits, or 0 if none comes."],
    tamil: "ஒவ்வொரு நாளுக்கும், அதை விட அதிக visits வர எத்தனை நாள் ஆகும்? வரவே இல்லன்னா 0.",
    examples: [{ input: "visits = [5, 3, 4, 6]", output: "[3, 1, 1, 0]", why: "Day 0 waits for the 6, three days later" }],
    limits: ["Up to 100,000 days"],
    fn: { python: "days_until_busier", javascript: "daysUntilBusier" }, params: ["visits"],
    tests: [{ args: [[5, 3, 4, 6]], expected: [3, 1, 1, 0] }, { args: [[3, 2, 1]], expected: [0, 0, 0] }, { args: [[]], expected: [], hidden: true }, { args: [[2, 2, 3]], expected: [2, 1, 0], hidden: true }, { args: [[1, 2, 3]], expected: [1, 1, 0], hidden: true }],
    time: { best: "O(n)" }, space: { best: "O(n)" },
    hints: [b("One busy day can answer many days before it at once.", "ஒரு busy நாள், முன்னாடி காத்திருக்கிற பல நாட்களுக்கு ஒரே நேரத்துல பதில் கொடுக்கும்."), b("Keep the days that still wait on a stack. Their visits only go down.", "இன்னும் காத்திருக்கிற நாட்களை stack-ல வைங்க. அதுல visits குறைஞ்சுக்கிட்டே போகும்."), b("For each day, pop every waiting day with fewer visits and write the distance. Then push today.", "இன்னைக்கு விட குறைவா இருக்கிறதை எல்லாம் pop பண்ணி தூரத்தை எழுதுங்க. அப்புறம் இன்னைக்கை push பண்ணுங்க.")],
    followUps: [b("There is a loop inside a loop. Why is it still O(n)?", "Loop-க்குள்ள loop இருக்கு. ஆனாலும் ஏன் O(n)?"), b("How would you find the previous busier day?", "முன்னாடி வந்த busy நாளை எப்படி கண்டுபிடிப்பீங்க?")],
    explain: { en: ["A stack holds the days that haven't found a busier day yet.", "Today answers every day on top of the stack that had fewer visits: pop them and write the gap.", "Each day is pushed once and popped at most once, so the work is O(n)."], ta: ["இன்னும் பதில் கிடைக்காத நாட்கள் stack-ல இருக்கும்.", "இன்னைக்கு விட குறைவான நாட்களை எல்லாம் pop பண்ணி இடைவெளியை எழுதுங்க.", "ஒவ்வொரு நாளும் ஒரு தடவை push, ஒரு தடவை pop. அதனால O(n)."] },
    solution: { python: `def days_until_busier(visits):
    wait = [0] * len(visits)
    stack = []
    for day, v in enumerate(visits):
        while stack and visits[stack[-1]] < v:
            old = stack.pop()
            wait[old] = day - old
        stack.append(day)
    return wait
`, javascript: `function daysUntilBusier(visits) {
  const wait = new Array(visits.length).fill(0);
  const stack = [];
  visits.forEach((v, day) => {
    while (stack.length && visits[stack.at(-1)] < v) {
      const old = stack.pop();
      wait[old] = day - old;
    }
    stack.push(day);
  });
  return wait;
}
` },
  },
  {
    id: "loop-in-chain", title: "Where the chain turns back", level: "Medium", topic: "Linked list",
    statement: ["Steps of a workflow are linked: `next[i]` is the step after step i, or -1 at the end. A wrong link can send the chain back to an earlier step.", "Starting at step 0, return the step where the loop begins, or -1 if the chain ends. An empty list gives -1."],
    tamil: "Step 0-ல ஆரம்பிச்சு next-ஐ பின்தொடர்ந்தா, chain முடியுமா, இல்ல பழைய step-க்கு திரும்ப போகுமா? Loop ஆரம்பிக்கிற step-ஐ return பண்ணணும்.",
    examples: [{ input: "next = [1, 2, 3, 1]", output: "1", why: "0 → 1 → 2 → 3 → back to 1" }, { input: "next = [2, -1, 1]", output: "-1", why: "0 → 2 → 1 → end" }],
    limits: ["Up to 100,000 steps", "Try to use no extra memory"],
    fn: { python: "loop_start", javascript: "loopStart" }, params: ["next"],
    tests: [{ args: [[1, 2, 3, 1]], expected: 1 }, { args: [[2, -1, 1]], expected: -1 }, { args: [[0]], expected: 0, hidden: true }, { args: [[]], expected: -1, hidden: true }, { args: [[-1]], expected: -1, hidden: true }, { args: [[1, 2, 0]], expected: 0, hidden: true }, { args: [[3, 0, 1, 4, 5, 4]], expected: 4, hidden: true }],
    time: { best: "O(n)" }, space: { best: "O(1)", fine: ["O(n)"] },
    pattern: b("Slow and fast pointers", "Slow, fast pointers"),
    hints: [b("Two runners at different speeds on a round track must meet.", "வட்டமான பாதையில வேற வேற வேகத்துல ஓடுறவங்க கண்டிப்பா சந்திப்பாங்க."), b("Move one pointer by one step and another by two: slow and fast.", "ஒரு pointer ஒரு step, இன்னொண்ணு ரெண்டு step நகரட்டும்."), b("After they meet, put one back at the start and move both by one. They meet again where the loop begins.", "சந்திச்ச பிறகு ஒண்ணை ஆரம்பத்துக்கு கொண்டு வந்து ரெண்டையும் ஒவ்வொரு step நகர்த்துங்க. Loop ஆரம்பத்துல சந்திக்கும்.")],
    followUps: [b("Why do they meet exactly at the start of the loop?", "ஏன் சரியா loop ஆரம்பத்துல சந்திக்குது?"), b("How would you get the length of the loop?", "Loop-ன் நீளத்தை எப்படி கண்டுபிடிப்பீங்க?")],
    explain: { en: ["Fast moves two steps for each step of slow. If fast reaches the end, there is no loop.", "Inside a loop fast gains one step each time, so they meet.", "The way from the start to the loop is as long as the way from the meeting point to the loop's start (plus full rounds), so two pointers moving by one meet there."], ta: ["Fast ரெண்டு step, slow ஒரு step. Fast முடிவுக்கு வந்தா loop இல்ல.", "Loop-க்குள்ள fast ஒவ்வொரு தடவையும் ஒரு step நெருங்கும், அதனால சந்திக்கும்.", "ஆரம்பத்துல இருந்து loop வரை இருக்கிற தூரமும், சந்திச்ச இடத்துல இருந்து loop ஆரம்பம் வரை இருக்கிற தூரமும் சமம்."] },
    solution: { python: `def loop_start(next):
    slow = fast = 0 if next else -1
    while fast != -1 and next[fast] != -1:
        slow = next[slow]
        fast = next[next[fast]]
        if slow == fast:
            slow = 0
            while slow != fast:
                slow = next[slow]
                fast = next[fast]
            return slow
    return -1
`, javascript: `function loopStart(next) {
  let slow = next.length ? 0 : -1, fast = slow;
  while (fast !== -1 && next[fast] !== -1) {
    slow = next[slow];
    fast = next[next[fast]];
    if (slow === fast) {
      slow = 0;
      while (slow !== fast) {
        slow = next[slow];
        fast = next[fast];
      }
      return slow;
    }
  }
  return -1;
}
` },
  },
  {
    id: "team-depth", title: "The deepest reporting line", level: "Easy", topic: "Trees",
    statement: ["`boss[i]` is the manager of person i, or -1 for the head of the company. Return how many people are in the longest line from the head down."],
    tamil: "boss[i] = i-ன் manager. தலைவர்ல இருந்து கீழ வரை இருக்கிற நீளமான வரிசையில எத்தனை பேர்?",
    examples: [{ input: "boss = [-1, 0, 0, 1]", output: "3", why: "0 → 1 → 3" }],
    limits: ["Up to 50,000 people, sometimes in one long line", "Nobody is their own manager, directly or not"],
    fn: { python: "deepest_line", javascript: "deepestLine" }, params: ["boss"],
    tests: [{ args: [[-1, 0, 0, 1]], expected: 3 }, { args: [[-1]], expected: 1 }, { args: [[]], expected: 0, hidden: true }, { args: [[1, 2, 3, -1]], expected: 4, hidden: true }, { args: [[-1, 0, 0, 0]], expected: 2, hidden: true }],
    time: { best: "O(n)" }, space: { best: "O(n)" },
    pattern: b("Tree, level by level", "Tree, level level-ஆ"),
    hints: [b("The people and their managers form a tree. What is the question really asking about it?", "இது ஒரு tree. கேள்வி உண்மையில அதோட எதை கேக்குது?"), b("Go through the tree level by level and count the levels.", "Level level-ஆ போய் எத்தனை level-னு எண்ணுங்க."), b("First list the people under each manager. Then start with the head, and replace each level by everyone under it.", "முதல்ல ஒவ்வொரு manager-க்கு கீழ யார்னு list. அப்புறம் ஒவ்வொரு level-ஐயும் அடுத்த level-ஆ மாத்துங்க.")],
    followUps: [b("What goes wrong with recursion when 50,000 people are in one line?", "50,000 பேர் ஒரே வரிசையில இருந்தா recursion-ல என்ன ஆகும்?"), b("How would you return the names in that line?", "அந்த வரிசையில இருக்கிறவங்களை எப்படி return பண்ணுவீங்க?")],
    explain: { en: ["Build the list of direct reports for each person.", "Start with the head as level 1, then move to all their reports, and so on.", "The number of levels is the answer. No recursion, so a long line can't overflow the stack."], ta: ["ஒவ்வொருத்தருக்கும் கீழ யார்னு list பண்ணுங்க.", "தலைவர் level 1. அவருக்கு கீழ இருக்கிறவங்க level 2, இப்படியே.", "எத்தனை level வந்ததோ அது தான் answer. Recursion இல்லாததால stack overflow வராது."] },
    solution: { python: `def deepest_line(boss):
    under = [[] for _ in boss]
    level = []
    for person, b in enumerate(boss):
        if b == -1:
            level.append(person)
        else:
            under[b].append(person)
    depth = 0
    while level:
        depth += 1
        level = [r for person in level for r in under[person]]
    return depth
`, javascript: `function deepestLine(boss) {
  const under = boss.map(() => []);
  let level = [];
  boss.forEach((b, person) => (b === -1 ? level : under[b]).push(person));
  let depth = 0;
  while (level.length) {
    depth++;
    level = level.flatMap((person) => under[person]);
  }
  return depth;
}
` },
  },
  {
    id: "word-suggest", title: "Suggestions for a prefix", level: "Medium", topic: "Trie",
    statement: ["Given past searches and what a person has typed so far, return up to three past searches that start with it, in alphabetical order. Do this for every typed text in `typed`."],
    tamil: "Type பண்ணின எழுத்துல ஆரம்பிக்கிற பழைய searches-ல முதல் மூணை alphabetical order-ல கொடுக்கணும்.",
    examples: [{ input: 'searches = ["rag", "react", "redis", "rails", "go"], typed = ["r", "re", "x"]', output: '[["rag", "rails", "react"], ["react", "redis"], []]', why: "Only the first three for r" }],
    limits: ["Up to 20,000 searches and 20,000 typed texts", "All small letters a to z, no repeats"],
    fn: { python: "suggest", javascript: "suggest" }, params: ["searches", "typed"],
    tests: [{ args: [["rag", "react", "redis", "rails", "go"], ["r", "re", "x"]], expected: [["rag", "rails", "react"], ["react", "redis"], []] }, { args: [[], ["a"]], expected: [[]] }, { args: [["a", "ab", "abc", "abcd"], ["a", "abc", ""]], expected: [["a", "ab", "abc"], ["abc", "abcd"], ["a", "ab", "abc"]], hidden: true }, { args: [["zoo"], ["zoom"]], expected: [[]], hidden: true }],
    time: { best: "O(total letters)", fine: ["O(n log n)"], options: ["O(log n)", "O(total letters)", "O(n log n)", "O(searches × typed)"] }, space: { best: "O(total letters)", fine: ["O(n)"], options: ["O(1)", "O(n)", "O(total letters)", "O(n²)"] },
    hints: [b("Checking every search for every typed text is too slow. What do searches with the same beginning share?", "ஒவ்வொண்ணையும் ஒப்பிட்டா மெதுவு. ஒரே ஆரம்பம் இருக்கிற வார்த்தைகள் எதை பகிர்ந்துக்குது?"), b("A trie: a tree with one letter on each step.", "Trie: ஒவ்வொரு step-க்கும் ஒரு எழுத்து இருக்கிற tree."), b("Add the searches in sorted order, and let every node keep the first three that pass through it.", "Sort பண்ணி சேருங்க. ஒவ்வொரு node-ம் அது வழியா போன முதல் மூணை வெச்சுக்கட்டும்.")],
    followUps: [b("Sorting plus binary search also works. When would you choose it?", "Sort + binary search-ம் வேலை செய்யும். எப்ப அதை தேர்ந்தெடுப்பீங்க?"), b("How would you put the most popular searches first?", "அதிகம் தேடப்பட்டதை முதல்ல காட்ட என்ன மாத்துவீங்க?")],
    explain: { en: ["Sort the searches, then add each to a trie, letter by letter.", "Every node on the way keeps the search if it has fewer than three. Because they arrive sorted, those are the first three.", "A typed text walks down its letters and reads the list there, or finds nothing."], ta: ["Searches-ஐ sort பண்ணி ஒவ்வொண்ணா trie-ல சேருங்க.", "வழியில இருக்கிற ஒவ்வொரு node-ம் மூணு வரை வெச்சுக்கும். Sorted-ஆ வரதால அது தான் முதல் மூணு.", "Type பண்ணின எழுத்து வழியா கீழ போய் அங்க இருக்கிற list-ஐ எடுங்க."] },
    solution: { python: `def suggest(searches, typed):
    root = {"top": [], "next": {}}
    for word in sorted(searches):
        node = root
        if len(node["top"]) < 3:
            node["top"].append(word)
        for letter in word:
            node = node["next"].setdefault(letter, {"top": [], "next": {}})
            if len(node["top"]) < 3:
                node["top"].append(word)
    answers = []
    for text in typed:
        node = root
        for letter in text:
            node = node["next"].get(letter)
            if node is None:
                break
        answers.append(node["top"] if node else [])
    return answers
`, javascript: `function suggest(searches, typed) {
  const make = () => ({ top: [], next: new Map() });
  const root = make();
  for (const word of [...searches].sort()) {
    let node = root;
    if (node.top.length < 3) node.top.push(word);
    for (const letter of word) {
      if (!node.next.has(letter)) node.next.set(letter, make());
      node = node.next.get(letter);
      if (node.top.length < 3) node.top.push(word);
    }
  }
  return typed.map((text) => {
    let node = root;
    for (const letter of text) {
      node = node.next.get(letter);
      if (!node) return [];
    }
    return node.top;
  });
}
` },
  },
  {
    id: "tool-combos", title: "Tools that fit the budget", level: "Medium", topic: "Backtracking",
    statement: ["Each tool has a price and can be bought once. Return every set of prices that adds up to exactly `budget`.", "Prices inside a set go from small to large, the sets are in the same order as a dictionary would put them, and the same set appears only once."],
    tamil: "சரியா budget-க்கு சமமா வர எல்லா set-ஐயும் கொடுக்கணும். ஒவ்வொரு tool-ம் ஒரு தடவை தான். ஒரே set ரெண்டு தடவை வரக்கூடாது.",
    examples: [{ input: "prices = [2, 5, 2, 1, 2], budget = 5", output: "[[1, 2, 2], [5]]", why: "The three tools of price 2 give the same set" }],
    limits: ["Up to 25 tools", "All prices are positive"],
    fn: { python: "tool_sets", javascript: "toolSets" }, params: ["prices", "budget"],
    tests: [{ args: [[2, 5, 2, 1, 2], 5], expected: [[1, 2, 2], [5]] }, { args: [[3], 2], expected: [] }, { args: [[1, 1, 6, 7, 2, 5, 10], 8], expected: [[1, 1, 6], [1, 2, 5], [1, 7], [2, 6]], hidden: true }, { args: [[4, 4, 4], 8], expected: [[4, 4]], hidden: true }, { args: [[1, 2], 0], expected: [[]], hidden: true }],
    time: { best: "O(2ⁿ)" }, space: { best: "O(n)" },
    hints: [b("All sets are asked for, so you must try choices and take them back.", "எல்லா set-ம் வேணும். தேர்ந்தெடுத்து பார்த்து, திரும்ப எடுக்கணும்."), b("Backtracking over sorted prices: choose one, go deeper, undo it.", "Sort பண்ணி backtracking: ஒண்ணை எடு, உள்ள போ, திரும்ப வை."), b("At one depth, skip a price equal to the one just tried. Stop when a price is bigger than what is left.", "ஒரே ஆழத்துல அதே price-ஐ மறுபடி எடுக்காதீங்க. மீதியை விட பெருசுன்னா நிறுத்துங்க.")],
    followUps: [b("Why does skipping equal prices not lose a set?", "ஒரே price-ஐ விட்டா ஏன் எந்த set-ம் தொலையாது?"), b("If only the number of sets were asked, what would you do?", "எத்தனை set-னு மட்டும் கேட்டா என்ன செய்வீங்க?")],
    explain: { en: ["Sort the prices.", "From a start position try each price: add it, look for the rest after it, then remove it.", "Equal prices at the same depth start the same sets, so only the first is tried. Sorted prices also let you stop early."], ta: ["Prices-ஐ sort பண்ணுங்க.", "ஒரு இடத்துல இருந்து ஒவ்வொண்ணா சேர்த்து, மீதியை அதுக்கு பின்னாடி தேடி, அப்புறம் எடுத்துடுங்க.", "ஒரே ஆழத்துல ஒரே price ஒரே set-ஐ தான் கொடுக்கும், அதனால முதல்ல வந்ததை மட்டும் எடுங்க."] },
    solution: { python: `def tool_sets(prices, budget):
    prices = sorted(prices)
    found, chosen = [], []

    def search(start, left):
        if left == 0:
            found.append(chosen[:])
            return
        for i in range(start, len(prices)):
            if prices[i] > left:
                break
            if i > start and prices[i] == prices[i - 1]:
                continue
            chosen.append(prices[i])
            search(i + 1, left - prices[i])
            chosen.pop()

    search(0, budget)
    return found
`, javascript: `function toolSets(prices, budget) {
  const sorted = [...prices].sort((a, b) => a - b);
  const found = [], chosen = [];
  const search = (start, left) => {
    if (left === 0) return found.push([...chosen]);
    for (let i = start; i < sorted.length && sorted[i] <= left; i++) {
      if (i > start && sorted[i] === sorted[i - 1]) continue;
      chosen.push(sorted[i]);
      search(i + 1, left - sorted[i]);
      chosen.pop();
    }
  };
  search(0, budget);
  return found;
}
` },
  },
  {
    id: "rest-days", title: "Paid work with a day off between", level: "Easy", topic: "DP, one line",
    statement: ["You are offered work every day for the pay in `pay`, but you never work two days in a row. Return the most you can earn."],
    tamil: "அடுத்தடுத்த ரெண்டு நாள் வேலை செய்யக்கூடாது. அதிகபட்சம் எவ்வளவு சம்பாதிக்கலாம்?",
    examples: [{ input: "pay = [5, 1, 1, 5]", output: "10", why: "Work on the first and the last day" }],
    limits: ["Up to 100,000 days", "Pay is never negative"],
    fn: { python: "best_pay", javascript: "bestPay" }, params: ["pay"],
    tests: [{ args: [[5, 1, 1, 5]], expected: 10 }, { args: [[2, 7, 9, 3, 1]], expected: 12 }, { args: [[]], expected: 0, hidden: true }, { args: [[4]], expected: 4, hidden: true }, { args: [[2, 9, 2]], expected: 9, hidden: true }],
    time: { best: "O(n)" }, space: { best: "O(1)", fine: ["O(n)"] },
    pattern: b("Dynamic programming", "Dynamic programming"),
    hints: [b("Taking every second day isn't always best. What do you decide on each day?", "ஒரு நாள் விட்டு ஒரு நாள் எப்பவும் சரியில்ல. ஒவ்வொரு நாளும் என்ன முடிவு எடுக்கிறீங்க?"), b("Dynamic programming: the best up to today comes from the best of the two days before.", "Dynamic programming: இன்னைக்கு வரை best = முந்தின ரெண்டு நாட்கள்ல இருந்து வரும்."), b("best(today) = the larger of best(yesterday) and best(two days ago) + today's pay.", "best(இன்னைக்கு) = max(best(நேத்து), best(முந்தாநாள்) + இன்னைய pay).")],
    followUps: [b("Why do you need only two numbers and not a list?", "ஏன் ரெண்டு numbers மட்டும் போதும்?"), b("What if you need two days off after each working day?", "ஒவ்வொரு வேலை நாளுக்கும் பிறகு ரெண்டு நாள் ஓய்வு வேணும்னா?")],
    explain: { en: ["On each day there are two choices: skip it, or work and add its pay to the best of two days before.", "Keep the best up to yesterday and up to the day before.", "Move both forward one day at a time."], ta: ["ஒவ்வொரு நாளும் ரெண்டு வழி: விடலாம், இல்ல வேலை செஞ்சு முந்தாநாள் best-ஓட சேர்க்கலாம்.", "நேத்து வரை best, முந்தாநாள் வரை best, ரெண்டை மட்டும் வைங்க.", "ஒவ்வொரு நாளா முன்னாடி நகருங்க."] },
    solution: { python: `def best_pay(pay):
    before = best = 0
    for p in pay:
        before, best = best, max(best, before + p)
    return best
`, javascript: `function bestPay(pay) {
  let before = 0, best = 0;
  for (const p of pay) [before, best] = [best, Math.max(best, before + p)];
  return best;
}
` },
  },
  {
    id: "typo-distance", title: "How far apart are two words", level: "Medium", topic: "DP, two lines",
    statement: ["A search box wants to know how close a typed word is to a real one. Return the smallest number of single-letter steps that turn `typed` into `word`.", "A step adds a letter, removes a letter, or changes one."],
    tamil: "ஒரு வார்த்தையை இன்னொண்ணா மாத்த குறைஞ்சது எத்தனை step? ஒரு எழுத்தை சேர்க்கலாம், எடுக்கலாம், மாத்தலாம்.",
    examples: [{ input: 'typed = "pyhton", word = "python"', output: "2", why: "Change h to t, and t to h" }],
    limits: ["Up to 1,000 letters each"],
    fn: { python: "distance", javascript: "distance" }, params: ["typed", "word"],
    tests: [{ args: ["pyhton", "python"], expected: 2 }, { args: ["cat", "cart"], expected: 1 }, { args: ["", "abc"], expected: 3, hidden: true }, { args: ["same", "same"], expected: 0, hidden: true }, { args: ["kitten", "sitting"], expected: 3, hidden: true }, { args: ["abc", ""], expected: 3, hidden: true }],
    time: { best: "O(m × n)", options: ["O(m + n)", "O(m × n)", "O(2ⁿ)", "O(n²·m)"] }, space: { best: "O(n)", fine: ["O(m × n)"], options: ["O(1)", "O(n)", "O(m × n)", "O(2ⁿ)"] },
    pattern: b("Dynamic programming on two words", "ரெண்டு வார்த்தையில dynamic programming"),
    hints: [b("Look only at the last letters. If they are equal, what is left to solve?", "கடைசி எழுத்துகளை மட்டும் பாருங்க. சமமா இருந்தா மீதி என்ன?"), b("Two-dimensional DP: the answer for every pair of beginnings.", "ஒவ்வொரு ஆரம்ப ஜோடிக்கும் பதில்: 2D DP."), b("Equal letters: take the diagonal. Otherwise 1 + the smallest of left, above and diagonal.", "சமம்னா diagonal. இல்லன்னா 1 + (இடது, மேல, diagonal)-ல சின்னது.")],
    followUps: [b("Which step does each of the three neighbours stand for?", "அந்த மூணு பக்கமும் எந்த step-ஐ குறிக்குது?"), b("How would you also allow swapping two neighbouring letters?", "பக்கத்து எழுத்துகளை மாத்திக்கிறதையும் ஒரு step-ஆ சேர்க்க என்ன செய்வீங்க?")],
    explain: { en: ["Row i, column j holds the distance between the first i typed letters and the first j letters of the word.", "The first row and column are simply their lengths: add or remove everything.", "Equal letters cost nothing extra. Otherwise take the cheapest neighbour plus one. Only the row before is needed."], ta: ["Row i, column j: முதல் i எழுத்துக்கும் முதல் j எழுத்துக்கும் உள்ள தூரம்.", "முதல் row, column-ல நீளம் தான் பதில்.", "எழுத்து சமம்னா கூடுதல் செலவு இல்ல. இல்லன்னா சின்ன பக்கம் + 1. முந்தின row மட்டும் போதும்."] },
    solution: { python: `def distance(typed, word):
    above = list(range(len(word) + 1))
    for i, a in enumerate(typed, start=1):
        row = [i]
        for j, b in enumerate(word, start=1):
            row.append(above[j - 1] if a == b else 1 + min(above[j - 1], above[j], row[j - 1]))
        above = row
    return above[-1]
`, javascript: `function distance(typed, word) {
  let above = Array.from({ length: word.length + 1 }, (_, j) => j);
  for (let i = 1; i <= typed.length; i++) {
    const row = [i];
    for (let j = 1; j <= word.length; j++)
      row.push(typed[i - 1] === word[j - 1] ? above[j - 1] : 1 + Math.min(above[j - 1], above[j], row[j - 1]));
    above = row;
  }
  return above.at(-1);
}
` },
  },
  {
    id: "talks-attended", title: "The most talks in one day", level: "Medium", topic: "Greedy",
    statement: ["Each talk is [start, end]. You can go to a talk if it starts when the last one has ended, or later. Return the most talks you can attend."],
    tamil: "ஒரு நாள்ல அதிகபட்சம் எத்தனை talks-க்கு போகலாம்? ஒண்ணு முடிஞ்ச பிறகு தான் அடுத்தது.",
    examples: [{ input: "talks = [[1, 4], [2, 3], [3, 5], [5, 6]]", output: "3", why: "[2, 3], [3, 5], [5, 6]" }],
    limits: ["Up to 100,000 talks", "Every talk ends after it starts"],
    fn: { python: "most_talks", javascript: "mostTalks" }, params: ["talks"],
    tests: [{ args: [[[1, 4], [2, 3], [3, 5], [5, 6]]], expected: 3 }, { args: [[[1, 10], [2, 3], [4, 5]]], expected: 2 }, { args: [[]], expected: 0, hidden: true }, { args: [[[1, 2], [1, 2], [1, 2]]], expected: 1, hidden: true }, { args: [[[1, 5], [4, 7], [6, 9]]], expected: 2, hidden: true }],
    time: { best: "O(n log n)" }, space: { best: "O(n)", fine: ["O(1)", "O(log n)"] },
    hints: [b("Which first talk leaves you the most free time after it?", "எந்த முதல் talk உங்களுக்கு அதிக நேரத்தை மிச்சம் வைக்கும்?"), b("Greedy: always the talk that ends first.", "Greedy: எப்பவும் முதல்ல முடியுறதை எடுங்க."), b("Sort by end time. Take a talk when it starts at or after the end of the last one you took.", "முடியுற நேரத்தால sort பண்ணுங்க. கடைசியா எடுத்தது முடிஞ்ச பிறகு ஆரம்பிச்சா எடுங்க.")],
    followUps: [b("Give an input where choosing the shortest talk first fails.", "சின்ன talk-ஐ முதல்ல எடுத்தா தப்பாகுற ஒரு input சொல்லுங்க."), b("If talks had different values, would this still work?", "ஒவ்வொரு talk-க்கும் வேற மதிப்பு இருந்தா இது வேலை செய்யுமா?")],
    explain: { en: ["Sort by end time.", "The talk that ends first can replace the first talk of any best plan without a clash, so taking it is never worse.", "Repeat with the talks that start after it."], ta: ["முடியுற நேரத்தால sort பண்ணுங்க.", "முதல்ல முடியுற talk-ஐ எடுத்தா எந்த best plan-ம் மோசமாகாது.", "அது முடிஞ்ச பிறகு ஆரம்பிக்கிறதை வெச்சு திரும்ப செய்யுங்க."] },
    solution: { python: `def most_talks(talks):
    count, free_from = 0, float("-inf")
    for start, end in sorted(talks, key=lambda t: t[1]):
        if start >= free_from:
            count += 1
            free_from = end
    return count
`, javascript: `function mostTalks(talks) {
  let count = 0, freeFrom = -Infinity;
  for (const [start, end] of [...talks].sort((a, b) => a[1] - b[1])) {
    if (start >= freeFrom) {
      count++;
      freeFrom = end;
    }
  }
  return count;
}
` },
  },
  {
    id: "friend-groups", title: "Accounts that belong together", level: "Medium", topic: "Union-find",
    statement: ["Two accounts belong to the same person when they share an email, directly or through other accounts. `accounts[i]` lists the emails of account i.", "Return how many different people there are."],
    tamil: "ஒரே email இருக்கிற accounts ஒரே ஆளோடது (நேராவோ, வேற account வழியாவோ). மொத்தம் எத்தனை பேர்?",
    examples: [{ input: 'accounts = [["a", "b"], ["c"], ["b", "d"], ["d"]]', output: "2", why: "Accounts 0, 2 and 3 are linked through b and d" }],
    limits: ["Up to 50,000 accounts and 200,000 emails", "An account can have no email"],
    fn: { python: "count_people", javascript: "countPeople" }, params: ["accounts"],
    tests: [{ args: [[["a", "b"], ["c"], ["b", "d"], ["d"]]], expected: 2 }, { args: [[]], expected: 0 }, { args: [[["a"], ["a"], ["a"]]], expected: 1, hidden: true }, { args: [[[], []]], expected: 2, hidden: true }, { args: [[["a", "b"], ["c", "d"], ["e"], ["b", "c"]]], expected: 2, hidden: true }],
    time: { best: "O(n)", fine: ["O(n log n)"] }, space: { best: "O(n)" },
    hints: [b("The link can go through other accounts. Which structure answers 'are these two connected?'", "இணைப்பு வேற account வழியாவும் வரலாம். 'இது ரெண்டும் இணைஞ்சிருக்கா?'-க்கு எது பதில் சொல்லும்?"), b("Union-find, or a search through a graph.", "Union-find, இல்ல graph search."), b("Remember the first account of each email. When the email comes again, join the two. Count down from n at each real join.", "ஒவ்வொரு email-ஐயும் முதல்ல வெச்சிருந்த account-ஐ ஞாபகம் வைங்க. மறுபடி வந்தா சேருங்க. சேரும்போது count-ஐ ஒண்ணு குறைங்க.")],
    followUps: [b("What does path compression do, and why does it matter?", "Path compression என்ன பண்ணுது? ஏன் முக்கியம்?"), b("Accounts arrive one by one all day. Which approach copes better?", "Accounts நாள் முழுக்க ஒவ்வொண்ணா வந்தா எந்த வழி நல்லது?")],
    explain: { en: ["Every account starts as its own group.", "For each email, join this account's group with the group of the first account that had it.", "Each join of two different groups makes one person fewer. Shortening the path during lookups keeps it almost constant time."], ta: ["ஆரம்பத்துல ஒவ்வொரு account-ம் தனி group.", "Email மறுபடி வந்தா ரெண்டு group-ஐயும் சேருங்க.", "வேற வேற group சேரும்போது ஒரு ஆள் குறையும். தேடும்போது path-ஐ சுருக்கினா ரொம்ப வேகம்."] },
    solution: { python: `def count_people(accounts):
    parent = list(range(len(accounts)))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    first = {}
    people = len(accounts)
    for i, emails in enumerate(accounts):
        for email in emails:
            a, b = find(i), find(first.setdefault(email, i))
            if a != b:
                parent[a] = b
                people -= 1
    return people
`, javascript: `function countPeople(accounts) {
  const parent = accounts.map((_, i) => i);
  const find = (x) => {
    while (parent[x] !== x) x = parent[x] = parent[parent[x]];
    return x;
  };
  const first = new Map();
  let people = accounts.length;
  accounts.forEach((emails, i) => {
    for (const email of emails) {
      if (!first.has(email)) first.set(email, i);
      const a = find(i), b = find(first.get(email));
      if (a !== b) {
        parent[a] = b;
        people--;
      }
    }
  });
  return people;
}
` },
  },
  {
    id: "lonely-ticket", title: "The ticket that was scanned once", level: "Easy", topic: "Bits",
    statement: ["Every ticket number was scanned twice, except one. Return that one, using no extra list or map."],
    tamil: "எல்லா ticket-ம் ரெண்டு தடவை scan ஆச்சு, ஒண்ணை தவிர. அது எது? Extra memory இல்லாம.",
    examples: [{ input: "scans = [7, 3, 7]", output: "3", why: "7 was scanned twice" }],
    limits: ["Up to 200,001 scans", "Numbers fit in 31 bits"],
    fn: { python: "scanned_once", javascript: "scannedOnce" }, params: ["scans"],
    tests: [{ args: [[7, 3, 7]], expected: 3 }, { args: [[1]], expected: 1 }, { args: [[4, 1, 2, 1, 2]], expected: 4, hidden: true }, { args: [[0, 9, 0]], expected: 9, hidden: true }, { args: [[2147483647, 5, 5]], expected: 2147483647, hidden: true }],
    time: { best: "O(n)" }, space: { best: "O(1)" },
    pattern: b("XOR", "XOR"),
    hints: [b("Which operation makes two equal numbers disappear, in any order?", "எந்த operation ரெண்டு ஒரே numbers-ஐ மறைய வைக்கும்?"), b("XOR: x ^ x is 0, and x ^ 0 is x.", "XOR: x ^ x = 0, x ^ 0 = x."), b("XOR all scans together. The pairs cancel.", "எல்லாத்தையும் XOR பண்ணுங்க. ஜோடிகள் மறைஞ்சிடும்.")],
    followUps: [b("Why does the order of the scans not matter?", "Scan வந்த வரிசை ஏன் முக்கியம் இல்ல?"), b("What if two tickets were scanned once?", "ரெண்டு tickets ஒரு தடவை மட்டும் scan ஆகியிருந்தா?")],
    explain: { en: ["XOR compares two numbers bit by bit: equal bits give 0.", "Any number XOR itself is 0, and the order doesn't matter.", "So everything scanned twice cancels, and the lonely ticket remains."], ta: ["XOR ஒவ்வொரு bit-ஆ compare பண்ணும், ஒரே bit-னா 0.", "ஒரு number-ஐ அதோடவே XOR பண்ணா 0. வரிசை முக்கியம் இல்ல.", "அதனால ஜோடிகள் மறைஞ்சு, தனியா இருக்கிறது மிஞ்சும்."] },
    solution: { python: `def scanned_once(scans):
    left = 0
    for x in scans:
        left ^= x
    return left
`, javascript: `function scannedOnce(scans) {
  return scans.reduce((left, x) => left ^ x, 0);
}
` },
  },
  {
    id: "smallest-cover", title: "The shortest passage with every word", level: "Hard", topic: "Sliding window",
    statement: ["A document is a list of words. Return [start, end], the positions of the shortest run of words that contains every word in `need`, as often as it appears there.", "If several are equally short, take the first. If there is none, return [-1, -1]."],
    tamil: "need-ல இருக்கிற எல்லா வார்த்தையும் இருக்கிற ரொம்ப சின்ன பகுதி எது? [start, end] கொடுக்கணும்.",
    examples: [{ input: 'words = ["a", "b", "x", "a", "c", "b"], need = ["a", "b", "c"]', output: "[3, 5]", why: "a c b is shorter than any run before it" }],
    limits: ["Up to 100,000 words", "`need` has at least one word, and can hold repeats"],
    fn: { python: "shortest_passage", javascript: "shortestPassage" }, params: ["words", "need"],
    tests: [{ args: [["a", "b", "x", "a", "c", "b"], ["a", "b", "c"]], expected: [3, 5] }, { args: [["a"], ["b"]], expected: [-1, -1] }, { args: [["a", "x", "a"], ["a", "a"]], expected: [0, 2], hidden: true }, { args: [["b", "a", "b", "a"], ["a", "b"]], expected: [0, 1], hidden: true }, { args: [[], ["a"]], expected: [-1, -1], hidden: true }, { args: [["a", "b", "b", "b", "a", "c"], ["a", "b", "c"]], expected: [3, 5], hidden: true }],
    time: { best: "O(n)" }, space: { best: "O(n)" },
    hints: [b("Once a run holds everything, making it longer never helps. What can you do instead?", "எல்லாம் கிடைச்ச பிறகு நீளம் கூட்டினா பயன் இல்ல. வேற என்ன செய்யலாம்?"), b("A sliding window: grow on the right until it is complete, then shrink from the left.", "Sliding window: வலது பக்கம் வளர்த்து, எல்லாம் வந்ததும் இடது பக்கம் சுருக்குங்க."), b("Count what is still missing. When it reaches 0, note the length and drop the leftmost word until something is missing again.", "இன்னும் எத்தனை வேணும்னு எண்ணுங்க. 0 ஆனதும் நீளத்தை குறிச்சுட்டு, இடது பக்கத்துல இருந்து எடுத்துக்கிட்டே வாங்க.")],
    followUps: [b("How do you know that the window is complete without checking every needed word?", "ஒவ்வொரு வார்த்தையையும் check பண்ணாம window முழுசுன்னு எப்படி தெரியும்?"), b("The words arrive as an endless stream. What can you still answer?", "Words முடிவே இல்லாம வந்துக்கிட்டே இருந்தா எதுக்கு பதில் சொல்ல முடியும்?")],
    explain: { en: ["Keep a count of how many of each word are still needed, and one number for how many are missing in all.", "Move the right end. A word that was still needed lowers the missing number.", "While nothing is missing, the window is a candidate: note it, then let the left word go. Each word enters and leaves once."], ta: ["ஒவ்வொரு வார்த்தையும் இன்னும் எத்தனை வேணும், மொத்தம் எத்தனை குறையுதுன்னு வெச்சுக்கோங்க.", "வலது பக்கம் நகருங்க. தேவையான வார்த்தை வந்தா குறைவு ஒண்ணு குறையும்.", "எதுவும் குறையலன்னா குறிச்சுட்டு இடது வார்த்தையை விடுங்க. ஒவ்வொண்ணும் ஒரு தடவை உள்ள வரும், ஒரு தடவை வெளிய போகும்."] },
    solution: { python: `def shortest_passage(words, need):
    left_of = {}
    for w in need:
        left_of[w] = left_of.get(w, 0) + 1
    missing = len(need)
    best, start = [-1, -1], 0
    for end, w in enumerate(words):
        if w in left_of:
            missing -= left_of[w] > 0
            left_of[w] -= 1
        while missing == 0:
            if best[0] == -1 or end - start < best[1] - best[0]:
                best = [start, end]
            out = words[start]
            if out in left_of:
                left_of[out] += 1
                missing += left_of[out] > 0
            start += 1
    return best
`, javascript: `function shortestPassage(words, need) {
  const leftOf = new Map();
  for (const w of need) leftOf.set(w, (leftOf.get(w) ?? 0) + 1);
  let missing = need.length, start = 0, best = [-1, -1];
  words.forEach((w, end) => {
    if (leftOf.has(w)) {
      if (leftOf.get(w) > 0) missing--;
      leftOf.set(w, leftOf.get(w) - 1);
    }
    while (missing === 0) {
      if (best[0] === -1 || end - start < best[1] - best[0]) best = [start, end];
      const out = words[start++];
      if (leftOf.has(out)) {
        leftOf.set(out, leftOf.get(out) + 1);
        if (leftOf.get(out) > 0) missing++;
      }
    }
  });
  return best;
}
` },
  },
  {
    id: "merge-feeds", title: "One feed from many", level: "Hard", topic: "Heap",
    statement: ["Each source gives its posts as a sorted list of times. Return the first `count` times over all sources, in order.", "There are many sources and long lists, and only a few posts are wanted."],
    tamil: "ஒவ்வொரு source-ம் sorted list. எல்லாத்தையும் சேர்த்து முதல் count-ஐ வரிசையா கொடுக்கணும். எல்லாத்தையும் sort பண்ணக்கூடாது.",
    examples: [{ input: "sources = [[1, 5, 9], [2, 3], [4]], count = 4", output: "[1, 2, 3, 4]", why: "Taken from three lists in turn" }],
    limits: ["Up to 10,000 sources with 200,000 posts in all", "count can be more than there is"],
    fn: { python: "first_posts", javascript: "firstPosts" }, params: ["sources", "count"],
    tests: [{ args: [[[1, 5, 9], [2, 3], [4]], 4], expected: [1, 2, 3, 4] }, { args: [[[], [1]], 5], expected: [1] }, { args: [[], 3], expected: [], hidden: true }, { args: [[[1, 1], [1]], 2], expected: [1, 1], hidden: true }, { args: [[[7, 8], [1, 9], [3]], 5], expected: [1, 3, 7, 8, 9], hidden: true }, { args: [[[1, 2]], 0], expected: [], hidden: true }],
    time: { best: "O(count log k)", fine: ["O(n log k)"], options: ["O(count)", "O(count log k)", "O(n log k)", "O(n log n)"] }, space: { best: "O(k)", options: ["O(1)", "O(k)", "O(n)", "O(n·k)"] },
    pattern: b("K-way merge with a heap", "Heap-ஆல k lists-ஐ சேர்த்தல்"),
    hints: [b("The next post is always the first unread one of some source.", "அடுத்த post எப்பவும் ஏதோ ஒரு source-ன் முதல்ல இருக்கிறது தான்."), b("A min-heap that holds one post from each source.", "ஒவ்வொரு source-ல இருந்தும் ஒண்ணை மட்டும் வெச்சிருக்கிற min-heap."), b("Take the smallest, add it to the answer, and put the next post of that same source on the heap.", "சின்னதை எடுத்து answer-ல சேர்த்து, அதே source-ன் அடுத்ததை heap-ல போடுங்க.")],
    followUps: [b("Why is the heap never bigger than the number of sources?", "Heap ஏன் sources எண்ணிக்கையை தாண்டாது?"), b("Each source is an API that gives 20 posts a page. What changes?", "ஒவ்வொரு source-ம் 20 posts கொடுக்கிற API-ன்னா என்ன மாறும்?")],
    explain: { en: ["Put the first post of each source on a min-heap, with its source and place.", "Pop the smallest: it is the next post overall. Push the one after it from the same source.", "Stop after `count`. The rest of the lists is never read."], ta: ["ஒவ்வொரு source-ன் முதல் post-ஐ heap-ல போடுங்க.", "சின்னதை எடுங்க, அது தான் அடுத்தது. அதே source-ன் அடுத்ததை போடுங்க.", "count ஆனதும் நிறுத்துங்க. மீதியை படிக்கவே வேண்டாம்."] },
    solution: { python: `import heapq


def first_posts(sources, count):
    heap = [(posts[0], s, 0) for s, posts in enumerate(sources) if posts]
    heapq.heapify(heap)
    feed = []
    while heap and len(feed) < count:
        time, s, i = heapq.heappop(heap)
        feed.append(time)
        if i + 1 < len(sources[s]):
            heapq.heappush(heap, (sources[s][i + 1], s, i + 1))
    return feed
`, javascript: `function firstPosts(sources, count) {
  const heap = [];
  const less = (a, b) => heap[a][0] < heap[b][0];
  const swap = (a, b) => ([heap[a], heap[b]] = [heap[b], heap[a]]);
  const push = (x) => {
    let i = heap.push(x) - 1;
    for (let up = (i - 1) >> 1; i > 0 && less(i, up); up = (i - 1) >> 1) (swap(i, up), (i = up));
  };
  const pop = () => {
    swap(0, heap.length - 1);
    const top = heap.pop();
    for (let i = 0; ; ) {
      let small = i;
      for (const c of [2 * i + 1, 2 * i + 2]) if (c < heap.length && less(c, small)) small = c;
      if (small === i) return top;
      swap(i, small);
      i = small;
    }
  };
  sources.forEach((posts, s) => posts.length && push([posts[0], s, 0]));
  const feed = [];
  while (heap.length && feed.length < count) {
    const [time, s, i] = pop();
    feed.push(time);
    if (i + 1 < sources[s].length) push([sources[s][i + 1], s, i + 1]);
  }
  return feed;
}
` },
  },
];

export const patterns = short.map(full);
