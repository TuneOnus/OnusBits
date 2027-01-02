=== title
Complexity & sorting quiz
=== en
**1.** A loop runs n times, and inside it you write `if x in some_list` with a list of n items. What is the worst-case time?

- A. O(n)
- B. O(n log n)
- C. O(n²)
- D. O(log n)

**2.** You find duplicates with a set instead of comparing every pair. What did you trade?

- A. More memory for less time
- B. More time for less memory
- C. Nothing, it is better in every way

**3.** Which simple sort is fastest on a list that is almost sorted?

- A. Selection sort
- B. Insertion sort
- C. All three are the same

**4.** Why does quickselect take O(n) on average, and not O(n log n)?

- A. It does not compare items
- B. It uses a heap
- C. It sorts only the first half
- D. It continues in only one side, so the work shrinks each time

**5.** Quick sort always takes the first item as pivot. Which input is bad?

- A. An already sorted list
- B. A list in random order
- C. A list with two items

**6.** When is counting sort a bad choice?

- A. 1,000,000 marks between 0 and 100
- B. 10 numbers that can be up to one billion
- C. Letters of the alphabet

**7.** Radix sort needs a stable sort for each digit. Why?

- A. To use less memory
- B. To handle negative numbers
- C. To keep the order made by the earlier digits

**8.** A question says n is at most 20. Which technique does that suggest?

- A. Trying every subset, O(2ⁿ)
- B. Only O(n) can pass
- C. Binary search on the answer

### Answers

1. **C.** Looking in a list is O(n), and it happens n times.
2. **A.** The set needs O(n) memory and brings the time from O(n²) to O(n).
3. **B.** Each item moves only a few places, so the time is close to O(n).
4. **D.** n + n/2 + n/4 + ... stays below 2n.
5. **A.** Every pivot is then the smallest item, and only one item is removed per step.
6. **B.** The list of counts would be far bigger than the data.
7. **C.** When the current digit is equal, the earlier order must survive.
8. **A.** 2²⁰ is about one million, which is fine.
=== ta
**1.** ஒரு loop n தடவை ஓடுது, உள்ள n item உள்ள list-ல `if x in some_list`-னு எழுதுறீங்க. Worst-case time என்ன?

- A. O(n)
- B. O(n log n)
- C. O(n²)
- D. O(log n)

**2.** ஒவ்வொரு ஜோடியையும் ஒப்பிடாம set வெச்சு duplicate கண்டுபிடிக்கிறீங்க. எதை கொடுத்து எதை வாங்கினீங்க?

- A. அதிக memory கொடுத்து குறைஞ்ச time
- B. அதிக time கொடுத்து குறைஞ்ச memory
- C. எதுவும் இல்ல, எல்லா விதத்துலயும் நல்லது

**3.** கிட்டத்தட்ட sort ஆன list-ல எந்த simple sort வேகம்?

- A. Selection sort
- B. Insertion sort
- C. மூணும் ஒண்ணு தான்

**4.** Quickselect average-ஆ ஏன் O(n), O(n log n) இல்ல?

- A. அது item-ஐ ஒப்பிடாது
- B. அது heap use பண்ணும்
- C. முதல் பாதியை மட்டும் sort பண்ணும்
- D. ஒரு பக்கம் மட்டும் போகும், அதனால வேலை ஒவ்வொரு தடவையும் குறையும்

**5.** Quick sort எப்பவும் முதல் item-ஐ pivot-ஆ எடுக்குது. எந்த input கெட்டது?

- A. ஏற்கனவே sort ஆன list
- B. Random வரிசையில உள்ள list
- C. ரெண்டு item உள்ள list

**6.** Counting sort எப்போ மோசமான தேர்வு?

- A. 0 முதல் 100 வரை உள்ள 1,000,000 mark
- B. நூறு கோடி வரை போகக்கூடிய 10 number
- C. Alphabet எழுத்துகள்

**7.** Radix sort-ல ஒவ்வொரு digit-க்கும் stable sort வேணும். ஏன்?

- A. Memory குறைக்க
- B. Negative number-க்காக
- C. முந்தின digit-கள் போட்ட வரிசை கலையாம இருக்க

**8.** n அதிகபட்சம் 20-னு கேள்வி சொல்லுது. இது எந்த technique-ஐ காட்டுது?

- A. எல்லா subset-ஐயும் try பண்றது, O(2ⁿ)
- B. O(n) மட்டும் தான் பாஸ் ஆகும்
- C. Binary search on the answer

### Answers

1. **C.** List-ல தேடுறது O(n), அது n தடவை நடக்குது.
2. **A.** Set-க்கு O(n) memory வேணும், time O(n²)-ல இருந்து O(n)-க்கு வரும்.
3. **B.** ஒவ்வொரு item-உம் கொஞ்ச இடம் தான் நகரும், அதனால time O(n)-க்கு கிட்ட.
4. **D.** n + n/2 + n/4 + ... 2n-ஐ தாண்டாது.
5. **A.** ஒவ்வொரு pivot-உம் சின்ன item-ஆ வரும், ஒரு step-க்கு ஒரு item தான் போகும்.
6. **B.** Data-வை விட count list ரொம்ப பெருசா ஆகிடும்.
7. **C.** இப்போ உள்ள digit சமமா இருந்தா முந்தின வரிசை அப்படியே இருக்கணும்.
8. **A.** 2²⁰ சுமார் பத்து லட்சம், அது சரி தான்.
