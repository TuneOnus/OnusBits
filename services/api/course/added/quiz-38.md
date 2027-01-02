=== title
Range queries quiz
=== en
**1.** The list never changes and you need many range sums. What is the simplest good choice?

- A. A lazy segment tree
- B. A sparse table with two overlapping windows
- C. Prefix sums
- D. A plain loop for each question

**2.** You need range minimums, and single values change often. Which one fits?

- A. Segment tree
- B. Sparse table
- C. Prefix sums
- D. Difference array

**3.** In a segment tree for minimums, what should a node give back when it is fully outside the range?

- A. 0
- B. Infinity
- C. -1
- D. Its own minimum

**4.** In a lazy segment tree for sums, what does a note on a node mean?

- A. The node's sum is wrong until the note is pushed
- B. The node must be deleted
- C. Only the left child is right
- D. The node's sum is right, but its children do not know the change yet

**5.** In a Fenwick tree, which items does place 12 (binary `1100`) hold?

- A. Items 9 to 12
- B. Items 1 to 12
- C. Only item 12
- D. Items 11 and 12

**6.** Why may the two windows of a sparse table overlap when you ask for a minimum?

- A. They never overlap
- B. The overlap is taken away afterwards
- C. Seeing the same number twice does not change the minimum
- D. The list is sorted

**7.** All range adds come first, and only then are the final values read. What is the best choice?

- A. Lazy segment tree
- B. Difference array
- C. Sparse table
- D. Square root blocks

### Answers

1. **C.** With no changes, prefix sums answer in O(1) after O(n) work and are very short to write.
2. **A.** It does both the minimum and the change in O(log n), while a sparse table would have to rebuild many windows.
3. **B.** Infinity changes nothing in a minimum, but 0 could be smaller than the true answer.
4. **D.** The sum is corrected at once, and the note is only owed to the children.
5. **A.** The low bit of 12 is 4, so it holds the last 4 items that end at 12.
6. **C.** A repeat does no harm for min and max, but it would for a sum.
7. **B.** Each add is O(1) and one pass of prefix sums gives all the final values.
=== ta
**1.** List மாறவே மாறாது, நிறைய range sum வேணும். ரொம்ப simple-ஆன நல்ல வழி எது?

- A. Lazy segment tree
- B. ஒண்ணு மேல ஒண்ணு வர்ற ரெண்டு window-ஓட sparse table
- C. Prefix sum
- D. ஒவ்வொரு கேள்விக்கும் சாதாரண loop

**2.** Range minimum வேணும், ஒரு ஒரு value-ஆ அடிக்கடி மாறுது. எது பொருந்தும்?

- A. Segment tree
- B. Sparse table
- C. Prefix sum
- D. Difference array

**3.** Minimum-க்கான segment tree-ல, range-க்கு முழுசா வெளிய இருக்கிற node என்ன குடுக்கணும்?

- A. 0
- B. Infinity
- C. -1
- D. அதோட சொந்த minimum

**4.** Sum-க்கான lazy segment tree-ல, ஒரு node-ல இருக்கிற note-க்கு என்ன அர்த்தம்?

- A. Push பண்ற வரைக்கும் அந்த node-ஓட sum தப்பு
- B. அந்த node-ஐ delete பண்ணணும்
- C. Left child மட்டும் சரி
- D. Node-ஓட sum சரி, ஆனா children-க்கு மாற்றம் இன்னும் தெரியாது

**5.** Fenwick tree-ல இடம் 12 (binary `1100`) எந்த item-களை வச்சிருக்கும்?

- A. Item 9 முதல் 12 வரைக்கும்
- B. Item 1 முதல் 12 வரைக்கும்
- C. Item 12 மட்டும்
- D. Item 11, 12

**6.** Minimum கேட்கும்போது sparse table-ஓட ரெண்டு window ஏன் ஒண்ணு மேல ஒண்ணு வரலாம்?

- A. அது வரவே வராது
- B. அந்த பகுதியை அப்புறம் கழிச்சிடுவோம்
- C. ஒரே எண்ணை ரெண்டு தடவை பார்த்தாலும் minimum மாறாது
- D. List sort ஆகி இருக்கு

**7.** எல்லா range add-உம் முதல்ல வரும், அப்புறம் தான் கடைசி value-களை படிப்போம். எது best?

- A. Lazy segment tree
- B. Difference array
- C. Sparse table
- D. Square root block-கள்

### Answers

1. **C.** மாற்றமே இல்லாததால, O(n) வேலைக்கு அப்புறம் prefix sum O(1)-ல பதில் சொல்லும், எழுதவும் ரொம்ப சின்னது.
2. **A.** Minimum, மாற்றம் ரெண்டையும் O(log n)-ல பண்ணும். Sparse table-னா நிறைய window-ஐ திரும்ப கட்டணும்.
3. **B.** Infinity minimum-ஐ மாத்தாது. 0 குடுத்தா அது உண்மையான பதிலை விட சின்னதா இருக்கலாம்.
4. **D.** Sum-ஐ உடனே திருத்திடுவோம், note children-க்கு குடுக்க வேண்டிய பாக்கி மட்டும் தான்.
5. **A.** 12-ஓட low bit 4, அதனால 12-ல முடியுற கடைசி 4 item-களை வச்சிருக்கும்.
6. **C.** Min, max-க்கு திரும்ப வந்தாலும் பிரச்சனை இல்ல, ஆனா sum-க்கு தப்பாகும்.
7. **B.** ஒவ்வொரு add-உம் O(1), கடைசியில ஒரு prefix sum pass எல்லா value-ஐயும் குடுத்துடும்.
