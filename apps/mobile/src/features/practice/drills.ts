export const formats = {
  output: 'Predict the output',
  blank: 'Fill the gap',
  bug: 'Spot the bug',
  order: 'Arrange the lines',
  cost: 'Time complexity',
  trace: 'Dry run',
};
export type Drill = {
  id: string;
  title: string;
  language: 'Python' | 'JavaScript';
  kind: keyof typeof formats;
  ask: [string, string];
  why: [string, string];
  code: string;
  choices: string[];
  solution: number[];
  steps?: string[];
};
export const drills: Drill[] = [
  {
    id: 'slice',
    title: 'Reverse a list',
    language: 'Python',
    kind: 'output',
    ask: ['What does this print?', 'இந்த நிரல் என்ன அச்சிடும்?'],
    code: 'a = [1, 2, 3]\nprint(a[::-1])',
    choices: ['[1, 2, 3]', '[3, 2, 1]', '[3, 1]', '[]'],
    solution: [1],
    why: [
      'A step of −1 reads the list from the last item to the first. The original list stays unchanged.',
      '−1 என்ற படி கடைசி உறுப்பிலிருந்து முதல் உறுப்புவரை பின்னோக்கிப் படிக்கும். அசல் பட்டியல் மாறாது.',
    ],
  },
  {
    id: 'range',
    title: 'Count from zero',
    language: 'Python',
    kind: 'blank',
    ask: [
      'Print 0 through 4, one number per line.',
      '0 முதல் 4 வரை ஒவ்வொரு எண்ணையும் தனி வரியில் அச்சிடுங்கள்.',
    ],
    code: 'for i in ___(5):\n    print(i)',
    choices: ['len', 'list', 'range', 'int'],
    solution: [2],
    why: ['range(5) starts at 0 and stops before 5.', 'range(5) பூஜ்ஜியத்தில் தொடங்கி 5க்கு முன் நிற்கும்.'],
  },
  {
    id: 'sum',
    title: 'Add every price',
    language: 'Python',
    kind: 'bug',
    ask: [
      'The total should be 12. Tap the line that loses the earlier prices.',
      'மொத்தம் 12 வர வேண்டும். முந்தைய விலைகளை இழக்கும் வரியைத் தொடுங்கள்.',
    ],
    code: '',
    choices: [
      'prices = [3, 4, 5]',
      'total = 0',
      'for price in prices:',
      '    total = price',
      'print(total)',
    ],
    solution: [3],
    why: [
      'Use total += price inside the loop. Assignment alone replaces the previous total.',
      'சுழற்சியில் total += price என எழுதுங்கள். = மட்டும் பயன்படுத்தினால் முந்தைய மொத்தம் அழியும்.',
    ],
  },
  {
    id: 'square',
    title: 'Square a number',
    language: 'Python',
    kind: 'order',
    ask: ['Tap the lines in order to print 16.', '16 அச்சிட வரிகளைச் சரியான வரிசையில் தொடுங்கள்.'],
    code: '',
    choices: ['print(square(4))', '    return result', 'def square(n):', '    result = n * n'],
    solution: [2, 3, 1, 0],
    why: [
      'Define the function first. Calculate the square before returning it, then call the function.',
      'முதலில் செயல்பாட்டை வரையறுக்கவும். வர்க்கத்தைக் கணக்கிட்டு அதைத் திருப்பிய பிறகு செயல்பாட்டை அழைக்கவும்.',
    ],
  },
  {
    id: 'scan',
    title: 'Scan for a match',
    language: 'Python',
    kind: 'cost',
    ask: [
      'For n integers, what is the worst-case running time?',
      'n முழு எண்களுக்கு மிக மோசமான நிலையில் எவ்வளவு நேரம் தேவை?',
    ],
    code: 'def has_zero(nums):\n    for x in nums:\n        if x == 0:\n            return True\n    return False',
    choices: ['O(n²)', 'O(log n)', 'O(1)', 'O(n)'],
    solution: [3],
    why: [
      'If 0 is missing, all n values are checked once.',
      '0 இல்லையெனில் n மதிப்புகளும் தலா ஒரு முறை சோதிக்கப்படும்.',
    ],
  },
  {
    id: 'evens',
    title: 'Trace the even sum',
    language: 'Python',
    kind: 'trace',
    ask: [
      'Step through the loop. What is total after the last value?',
      'சுழற்சியைப் படிப்படியாகப் பாருங்கள். இறுதியில் total என்ன?',
    ],
    code: 'total = 0\nfor x in [2, 5, 4]:\n    if x % 2 == 0:\n        total += x',
    steps: ['total = 0', 'x = 2   →   total = 2', 'x = 5   →   total = 2', 'x = 4   →   total = ?'],
    choices: ['6', '11', '4', '2'],
    solution: [0],
    why: [
      'The condition skips 5. The two even values add up to 6.',
      '5 ஒற்றைப்படை என்பதால் தவிர்க்கப்படும். இரட்டைப்படை எண்களின் கூட்டுத்தொகை 6.',
    ],
  },
  {
    id: 'push',
    title: 'Append to an array',
    language: 'JavaScript',
    kind: 'output',
    ask: ['What does the console show?', 'கன்சோலில் என்ன தெரியும்?'],
    code: 'const a = [7, 8];\nconst n = a.push(9);\nconsole.log(n);',
    choices: ['9', '[7, 8, 9]', '3', '2'],
    solution: [2],
    why: [
      'push adds the item and returns the new length, 3.',
      'push உறுப்பைச் சேர்த்துப் புதிய நீளமான 3ஐத் திருப்பும்.',
    ],
  },
  {
    id: 'filter',
    title: 'Keep positive values',
    language: 'JavaScript',
    kind: 'blank',
    ask: ['Which method returns [2, 5]?', 'எந்த முறை [2, 5] எனத் திருப்பும்?'],
    code: 'const a = [-1, 2, 0, 5];\nconsole.log(a.___(x => x > 0));',
    choices: ['filter', 'map', 'find', 'some'],
    solution: [0],
    why: [
      'filter keeps every item that passes the test. Zero fails x > 0.',
      'filter நிபந்தனையை நிறைவேற்றும் உறுப்புகளை மட்டும் வைத்திருக்கும். பூஜ்ஜியம் x > 0 என்ற நிபந்தனையை நிறைவேற்றாது.',
    ],
  },
  {
    id: 'bounds',
    title: 'Stay inside the array',
    language: 'JavaScript',
    kind: 'bug',
    ask: [
      'One extra undefined appears. Tap the faulty line.',
      'கூடுதலாக undefined வருகிறது. தவறான வரியைத் தொடுங்கள்.',
    ],
    code: '',
    choices: ['const a = [2, 3];', 'for (let i=0; i<=a.length; i++) {', '  console.log(a[i]);', '}'],
    solution: [1],
    why: [
      'Use i < a.length. The last valid index is a.length − 1.',
      'i < a.length எனப் பயன்படுத்தவும். கடைசி சரியான குறியீடு a.length − 1.',
    ],
  },
  {
    id: 'double',
    title: 'Double the values',
    language: 'JavaScript',
    kind: 'order',
    ask: ['Arrange the lines to print [4, 6].', '[4, 6] அச்சிட வரிகளை வரிசைப்படுத்துங்கள்.'],
    code: '',
    choices: ['  return x * 2;', 'console.log(out);', '});', 'const out = [2, 3].map(x => {'],
    solution: [3, 0, 2, 1],
    why: [
      'Start the map call, return twice each value, close the call, then print the new array.',
      'map அழைப்பைத் தொடங்கி ஒவ்வொரு மதிப்பையும் இரட்டிப்பாக்கித் திருப்பவும். அழைப்பை முடித்துப் புதிய அணியை அச்சிடவும்.',
    ],
  },
  {
    id: 'pairs',
    title: 'Count ordered pairs',
    language: 'JavaScript',
    kind: 'cost',
    ask: ['How does the running time grow with n?', 'n அதிகரிக்கும்போது இயங்கும் நேரம் எப்படி வளரும்?'],
    code: 'let count = 0;\nfor (let i=0; i<n; i++) {\n  for (let j=0; j<n; j++) {\n    count++;\n  }\n}',
    choices: ['O(n)', 'O(n²)', 'O(log n)', 'O(1)'],
    solution: [1],
    why: [
      'For each of n outer iterations, the inner loop runs n times. That gives n × n increments.',
      'வெளிச் சுழற்சியின் ஒவ்வொரு முறையும் உள் சுழற்சி n முறை ஓடும். மொத்தம் n × n அதிகரிப்புகள்.',
    ],
  },
  {
    id: 'peak',
    title: 'Track the maximum',
    language: 'JavaScript',
    kind: 'trace',
    ask: ['What is best after the final comparison?', 'கடைசி ஒப்பீட்டுக்குப் பின் best என்ன?'],
    code: 'let best = 0;\nfor (const n of [4, 7, 2]) {\n  best = Math.max(best, n);\n}',
    steps: ['best = 0', 'n = 4   →   best = 4', 'n = 7   →   best = 7', 'n = 2   →   best = ?'],
    choices: ['2', '13', '4', '7'],
    solution: [3],
    why: [
      'Math.max keeps the larger value. The last value, 2, cannot replace 7.',
      'Math.max பெரிய மதிப்பை வைத்திருக்கும். கடைசி மதிப்பு 2 என்பதால் 7 மாறாது.',
    ],
  },
];
export const drillId = (d: Drill) => 'quick/' + d.id;
export const drillById = new Map(drills.map((d) => [drillId(d), d]));
export function selectChoice(d: Drill, picks: number[], index: number) {
  if (d.kind !== 'order') return [index];
  return picks.includes(index) ? picks.filter((i) => i !== index) : [...picks, index];
}
export function correct(d: Drill, picks: number[]) {
  return d.solution.length === picks.length && d.solution.every((v, i) => picks[i] === v);
}
export function nextDrill(latest: Map<string, boolean>, current?: Drill) {
  const pool = drills.filter((d) => d !== current);
  return pool.find((d) => !latest.has(drillId(d))) ?? pool.find((d) => !latest.get(drillId(d)));
}
