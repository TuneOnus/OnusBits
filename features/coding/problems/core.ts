import type { Problem } from "../types.ts";

export const core: Problem[] = [
  {
    id: "refund-pair",
    title: "Find the refunded pair",
    track: "Core coding",
    level: "Easy",
    minutes: 20,
    topic: "Hashing",
    pattern: { en: "Hash map lookup", ta: "Hash map-ல தேடுறது" },
    statement: [
      "A payments app refunded a customer for exactly two of their orders, but the support ticket only shows the total. You have the order amounts in rupees, in the order they were placed.",
      "Return the positions (starting from 0) of the two orders that add up to the refund, smaller position first. If more than one pair fits, choose the pair whose second order was placed earliest. If that still ties, choose the earliest first order. If no pair fits, return [-1, -1].",
    ],
    tamil:
      "Order amounts list-ம் refund total-ம் இருக்கு. எந்த ரெண்டு orders-ஐ கூட்டினா அந்த total வருதோ, அதோட positions-ஐ return பண்ணணும். எதுவும் இல்லன்னா [-1, -1].",
    examples: [
      { input: "amounts = [250, 400, 150, 350], refund = 550", output: "[1, 2]", why: "400 + 150 = 550" },
      { input: "amounts = [100, 200], refund = 500", output: "[-1, -1]", why: "No two orders add up to 500" },
    ],
    limits: ["Up to 100,000 orders", "Amounts are whole numbers from 1 to 1,000,000", "One order can't be used twice"],
    fn: { python: "find_refund_pair", javascript: "findRefundPair" },
    params: ["amounts", "refund"],
    tests: [
      { args: [[250, 400, 150, 350], 550], expected: [1, 2] },
      { args: [[100, 200], 500], expected: [-1, -1] },
      { args: [[300, 300], 600], expected: [0, 1] },
      { args: [[300, 100, 200], 600], expected: [-1, -1], hidden: true },
      { args: [[5, 5, 5, 5], 10], expected: [0, 1], hidden: true },
      { args: [[1, 9, 4, 6, 9], 10], expected: [0, 1], hidden: true },
      { args: [[4, 4, 6, 1, 9], 10], expected: [0, 2], hidden: true },
      { args: [[], 10], expected: [-1, -1], hidden: true },
      { args: [[10], 10], expected: [-1, -1], hidden: true },
    ],
    time: { best: "O(n)", options: ["O(log n)", "O(n)", "O(n log n)", "O(n²)"] },
    space: { best: "O(n)", options: ["O(1)", "O(log n)", "O(n)", "O(n²)"] },
    hints: [
      {
        en: "Once you are standing on one order, the amount you need from the other one is fixed. What is it?",
        ta: "ஒரு order-ல நிக்கும்போது, இன்னொரு order எவ்வளவு இருக்கணும்னு முன்னாடியே தெரியும். அது என்ன?",
      },
      {
        en: "Asking 'have I seen this exact value before?' again and again points to a hash map.",
        ta: "'இந்த value-வை முன்னாடி பாத்தேனா?'-னு திரும்ப திரும்ப கேட்டா, அது hash map-க்கான clue.",
      },
      {
        en: "Walk once from the left. Look for refund minus the current amount in the map. If it is missing, store the current amount with its position, only if it isn't stored already.",
        ta: "இடது பக்கத்துல இருந்து ஒரே ஒரு தடவை போங்க. refund - amount map-ல இருக்கான்னு பாருங்க. இல்லன்னா, இந்த amount-ஐ position-ஓட store பண்ணுங்க. ஏற்கனவே இருந்தா மாத்த வேண்டாம்.",
      },
    ],
    followUps: [
      {
        en: "Why do you look in the map before you store the current order, and not after?",
        ta: "Current order-ஐ store பண்றதுக்கு முன்னாடியே map-ல ஏன் தேடுறீங்க? பின்னாடி தேடினா என்ன ஆகும்?",
      },
      {
        en: "Suppose the amounts arrive already sorted and memory is very tight. What would you change?",
        ta: "Amounts ஏற்கனவே sort ஆகி வருது, memory ரொம்ப கம்மின்னா, என்ன மாத்துவீங்க?",
      },
    ],
    explain: {
      en: [
        "Checking every pair is O(n²), which is too slow for 100,000 orders.",
        "For each order, the partner must be refund minus its amount. A hash map answers 'was that amount seen?' in constant time.",
        "Look first, then store. That way an order never pairs with itself.",
        "Keep only the first position of a repeated amount, because ties go to the earliest first order.",
      ],
      ta: [
        "எல்லா pair-ஐயும் check பண்ணா O(n²). 1 லட்சம் orders-க்கு அது ரொம்ப slow.",
        "ஒவ்வொரு order-க்கும் தேவையான ஜோடி refund - amount. அது முன்னாடி வந்துச்சான்னு hash map உடனே சொல்லும்.",
        "முதல்ல தேடணும், அப்புறம் தான் store பண்ணணும். அப்போ ஒரு order தன்னோடயே ஜோடி சேராது.",
        "ஒரே amount திரும்ப வந்தா, முதல் position-ஐ மட்டும் வச்சுக்கணும். Tie வந்தா முதல்ல வந்த order தான் வேணும்.",
      ],
    },
    solution: {
      python: `def find_refund_pair(amounts, refund):
    seen = {}
    for i, amount in enumerate(amounts):
        need = refund - amount
        if need in seen:
            return [seen[need], i]
        if amount not in seen:
            seen[amount] = i
    return [-1, -1]`,
      javascript: `function findRefundPair(amounts, refund) {
  const seen = new Map();
  for (let i = 0; i < amounts.length; i++) {
    const need = refund - amounts[i];
    if (seen.has(need)) return [seen.get(need), i];
    if (!seen.has(amounts[i])) seen.set(amounts[i], i);
  }
  return [-1, -1];
}`,
    },
  },
  {
    id: "rainy-streets",
    title: "Shortest way through flooded streets",
    track: "Core coding",
    level: "Medium",
    minutes: 30,
    topic: "Graphs",
    pattern: { en: "Breadth-first search on a grid", ta: "Grid-ல BFS (breadth-first search)" },
    statement: [
      "After heavy rain, a delivery rider has a map of the area as a grid. 0 is a street block that is clear, 1 is a block under water.",
      "The rider starts at the top-left block and must reach the bottom-right block, moving up, down, left or right through clear blocks. Return the smallest number of moves, or -1 if there is no way. If the start or the end is under water, there is no way.",
    ],
    tamil:
      "Grid-ல 0-ன்னா போகலாம், 1-ன்னா தண்ணி. மேல் இடது மூலையில இருந்து கீழ் வலது மூலைக்கு குறைஞ்ச moves-ல போகணும். வழியே இல்லன்னா -1.",
    examples: [
      { input: "grid = [[0,0,1],[1,0,1],[1,0,0]]", output: "4", why: "Right, down, down, right" },
      { input: "grid = [[0,1],[1,0]]", output: "-1", why: "Both ways out of the start are flooded" },
    ],
    limits: ["1 to 500 rows, 1 to 500 columns", "Every row has the same length", "No diagonal moves"],
    fn: { python: "fewest_moves", javascript: "fewestMoves" },
    params: ["grid"],
    tests: [
      { args: [[[0, 0, 1], [1, 0, 1], [1, 0, 0]]], expected: 4 },
      { args: [[[0, 1], [1, 0]]], expected: -1 },
      { args: [[[0]]], expected: 0 },
      { args: [[[1]]], expected: -1, hidden: true },
      { args: [[[0, 0, 0, 0]]], expected: 3, hidden: true },
      { args: [[[0, 0], [0, 1]]], expected: -1, hidden: true },
      { args: [[[0, 0, 0], [1, 1, 0], [0, 0, 0], [0, 1, 1], [0, 0, 0]]], expected: 10, hidden: true },
      { args: [[[0, 0, 0], [0, 0, 0], [0, 0, 0]]], expected: 4, hidden: true },
    ],
    time: { best: "O(rows × cols)", options: ["O(rows + cols)", "O(rows × cols)", "O((rows × cols)²)", "O(4^(rows × cols))"] },
    space: { best: "O(rows × cols)", options: ["O(1)", "O(rows + cols)", "O(rows × cols)", "O((rows × cols)²)"] },
    hints: [
      {
        en: "Every move costs the same, and the question asks for the fewest moves.",
        ta: "எல்லா move-க்கும் ஒரே cost. கேள்வி கேக்குறது குறைஞ்ச moves.",
      },
      {
        en: "Fewest steps with equal costs means breadth-first search: it reaches every block by the shortest way first.",
        ta: "ஒரே cost-ல குறைஞ்ச steps-ன்னா BFS. அது ஒவ்வொரு block-க்கும் முதல்ல shortest வழியில தான் போகும்.",
      },
      {
        en: "Put the start in a queue with distance 0. Take one block out at a time, add its clear unvisited neighbours with distance + 1, and mark them visited as you add them.",
        ta: "Start-ஐ distance 0-ஓட queue-ல போடுங்க. ஒவ்வொண்ணா எடுத்து, போகாத clear neighbours-ஐ distance + 1-ஓட சேருங்க. சேர்க்கும்போதே visited-னு mark பண்ணுங்க.",
      },
    ],
    followUps: [
      {
        en: "Why mark a block as visited when you add it to the queue, not when you take it out?",
        ta: "Queue-ல சேர்க்கும்போதே ஏன் visited-னு mark பண்றீங்க? வெளிய எடுக்கும்போது பண்ணா என்ன ஆகும்?",
      },
      {
        en: "Now some clear blocks are slow and cost 5 minutes instead of 1. Does your method still work?",
        ta: "சில blocks-ஐ தாண்ட 1 நிமிஷத்துக்கு பதிலா 5 நிமிஷம் ஆகும்னா, உங்க method இன்னும் சரியா வருமா?",
      },
    ],
    explain: {
      en: [
        "Depth-first search finds a way, but not the shortest one. BFS spreads out one move at a time, so the first time it reaches the end is the shortest.",
        "Check the start and the end first. If either is flooded, return -1.",
        "Mark each block as visited when it goes into the queue, so no block is added twice.",
        "Each block is handled once, so time and memory are both O(rows × cols).",
      ],
      ta: [
        "DFS ஒரு வழியை கண்டுபிடிக்கும், ஆனா அது shortest-ஆ இருக்காது. BFS ஒவ்வொரு move-ஆ பரவும், அதனால முடிவை முதல் தடவை தொடும்போதே அது shortest.",
        "முதல்ல start, end ரெண்டையும் check பண்ணுங்க. ஒண்ணுல தண்ணி இருந்தாலும் -1.",
        "Queue-ல போடும்போதே visited mark பண்ணணும். அப்போ ஒரு block ரெண்டு தடவை வராது.",
        "ஒவ்வொரு block-ம் ஒரே தடவை தான். அதனால time, memory ரெண்டும் O(rows × cols).",
      ],
    },
    solution: {
      python: `from collections import deque

def fewest_moves(grid):
    rows, cols = len(grid), len(grid[0])
    if grid[0][0] or grid[rows - 1][cols - 1]:
        return -1
    queue = deque([(0, 0, 0)])
    seen = {(0, 0)}
    while queue:
        r, c, moves = queue.popleft()
        if r == rows - 1 and c == cols - 1:
            return moves
        for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
            if 0 <= nr < rows and 0 <= nc < cols and not grid[nr][nc] and (nr, nc) not in seen:
                seen.add((nr, nc))
                queue.append((nr, nc, moves + 1))
    return -1`,
      javascript: `function fewestMoves(grid) {
  const rows = grid.length, cols = grid[0].length;
  if (grid[0][0] || grid[rows - 1][cols - 1]) return -1;
  const seen = grid.map((row) => row.map(() => false));
  seen[0][0] = true;
  const queue = [[0, 0, 0]];
  for (let head = 0; head < queue.length; head++) {
    const [r, c, moves] = queue[head];
    if (r === rows - 1 && c === cols - 1) return moves;
    for (const [nr, nc] of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]]) {
      if (nr < 0 || nc < 0 || nr >= rows || nc >= cols || grid[nr][nc] || seen[nr][nc]) continue;
      seen[nr][nc] = true;
      queue.push([nr, nc, moves + 1]);
    }
  }
  return -1;
}`,
    },
  },
];
