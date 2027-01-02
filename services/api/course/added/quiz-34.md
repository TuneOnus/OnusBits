=== title
Recursion & backtracking quiz
=== en
**1.** What decides the stack space of a recursive function?

- A. The total number of calls
- B. The deepest chain of calls that wait at the same time
- C. The size of the return value

**2.** How many subsets does a set of 10 different items have?

- A. 100
- B. 10!
- C. 1,024
- D. 512

**3.** In backtracking, why do you save `path[:]` and not `path`?

- A. `path` keeps changing, and all results would be the same list
- B. Slicing is faster
- C. `path` cannot be put in a list

**4.** In combination sum a number may be reused. What do you pass to the next call after choosing index i?

- A. 0
- B. i + 1
- C. len(nums)
- D. i

**5.** When is `break` correct if the next number is bigger than what is left?

- A. Always
- B. Only when the numbers are sorted and positive
- C. Only when there are no duplicates

**6.** In N-Queens, which value is the same for all squares on a diagonal from top left to bottom right?

- A. r - c
- B. r + c
- C. r × c

**7.** A good Sudoku solver fills which empty cell next?

- A. The first one in reading order
- B. A random one
- C. The one with the fewest allowed digits

**8.** While merging, you take a number from the right half. Which amount do you add to the inversions?

- A. 1
- B. How many numbers are still left in the left half
- C. How many numbers are still left in the right half

### Answers

1. **B.** Frames are removed when a call returns, so only waiting calls use space.
2. **C.** 2¹⁰ = 1,024, because each item is in or out.
3. **A.** Without a copy every saved result points to one list that is empty at the end.
4. **D.** Starting again from i allows reuse and never goes back to earlier numbers.
5. **B.** Only then is every later number too big as well.
6. **A.** One step down and right adds 1 to both, so the difference stays.
7. **C.** Few options mean few guesses, and zero options show a mistake at once.
8. **B.** All of them are bigger than the number taken, and came before it.
=== ta
**1.** Recursive function-ஓட stack space-ஐ எது முடிவு பண்ணும்?

- A. மொத்த call எண்ணிக்கை
- B. ஒரே நேரத்துல காத்திருக்குற call-களோட ரொம்ப ஆழமான chain
- C. Return value-ஓட size

**2.** வேற வேற 10 item உள்ள set-க்கு எத்தனை subset?

- A. 100
- B. 10!
- C. 1,024
- D. 512

**3.** Backtracking-ல `path` இல்லாம `path[:]`-ஐ ஏன் சேமிக்கிறீங்க?

- A. `path` மாறிக்கிட்டே இருக்கும், எல்லா result-உம் ஒரே list ஆகிடும்
- B. Slice பண்றது வேகம்
- C. `path`-ஐ list-க்குள்ள போட முடியாது

**4.** Combination sum-ல number-ஐ திரும்ப use பண்ணலாம். Index i-ஐ எடுத்த அப்புறம் அடுத்த call-க்கு என்ன அனுப்புவீங்க?

- A. 0
- B. i + 1
- C. len(nums)
- D. i

**5.** அடுத்த number மீதியை விட பெருசுன்னா `break` எப்போ சரி?

- A. எப்பவும்
- B. Number எல்லாம் sort ஆகி, positive-ஆ இருந்தா மட்டும்
- C. Duplicate இல்லன்னா மட்டும்

**6.** N-Queens-ல, மேல இடதுல இருந்து கீழ வலதுக்கு போற diagonal-ல எல்லா கட்டத்துக்கும் எது ஒண்ணா இருக்கும்?

- A. r - c
- B. r + c
- C. r × c

**7.** நல்ல Sudoku solver அடுத்து எந்த காலி கட்டத்தை நிரப்பும்?

- A. வரிசையில முதல்ல வர்றது
- B. Random-ஆ ஒண்ணு
- C. குறைஞ்ச digit மட்டும் அனுமதி உள்ளது

**8.** Merge பண்ணும்போது வலது பாதியில இருந்து ஒரு number எடுக்கிறீங்க. Inversion-ல எவ்ளோ கூட்டணும்?

- A. 1
- B. இடது பாதியில இன்னும் மீதி இருக்குற number எண்ணிக்கை
- C. வலது பாதியில இன்னும் மீதி இருக்குற number எண்ணிக்கை

### Answers

1. **B.** Call திரும்பினதும் frame போயிடும், அதனால காத்திருக்குற call மட்டும் space எடுக்கும்.
2. **C.** 2¹⁰ = 1,024, ஏன்னா ஒவ்வொரு item-உம் உள்ள அல்லது வெளிய.
3. **A.** Copy இல்லன்னா எல்லா result-உம் கடைசியில காலியாகுற ஒரே list-ஐ காட்டும்.
4. **D.** i-ல இருந்தே ஆரம்பிச்சா திரும்ப use பண்ணலாம், பழைய number-க்கு போகாது.
5. **B.** அப்போ தான் பின்னாடி வர்ற எல்லா number-உம் பெருசா இருக்கும்.
6. **A.** ஒரு step கீழ, வலது போனா ரெண்டும் 1 கூடும், வித்தியாசம் மாறாது.
7. **C.** Option கம்மின்னா யூகம் கம்மி, option இல்லன்னா தப்பு உடனே தெரியும்.
8. **B.** அது எல்லாமே எடுத்த number-ஐ விட பெருசு, அதுக்கு முன்னாடி இருந்தது.
