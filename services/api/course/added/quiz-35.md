=== title
Dynamic programming quiz
=== en
**1.** What are the two signs that DP can help?

- A. Sorted input and no duplicates
- B. Overlapping subproblems and answers built from smaller answers
- C. A graph with no cycles and positive weights

**2.** In 0/1 knapsack with one row, why do you loop the capacity from high to low?

- A. It is faster
- B. To sort the items
- C. So that one item is not used twice

**3.** In the LCS table, what happens when the two last letters are equal?

- A. Take the diagonal value plus 1
- B. Take the larger of left and above
- C. Set the cell to 0

**4.** In burst balloons, which choice splits a range into independent parts?

- A. The first balloon burst
- B. The balloon with the largest number
- C. The balloon burst last

**5.** With a cooldown after selling, which state do you need besides free and holding?

- A. Resting
- B. Waiting to sell twice
- C. None

**6.** Why is the assignment problem with a bitmask faster than trying every order?

- A. It skips expensive jobs
- B. Orders that take the same set of jobs share one state
- C. It sorts the costs first

**7.** In tree DP, why does a node often return two numbers?

- A. One for each child
- B. One for the depth and one for the size
- C. The parent needs the best with and without this node

**8.** How do you estimate the running time of a DP?

- A. The depth of the recursion
- B. Number of states times the work in each state
- C. The size of the input squared, always

### Answers

1. **B.** DP saves answers that are asked again and builds larger ones from them.
2. **C.** Going downwards reads values that do not yet include the current item.
3. **A.** The letter joins the common sequence of the two shorter prefixes.
4. **C.** Then its neighbours are the fixed ends of the range.
5. **A.** After a sale you must pass one day before you can buy.
6. **B.** There are 2ⁿ sets but n! orders.
7. **C.** The parent's choice depends on whether the child is used.
8. **B.** Each state is solved once, so multiply the two.
=== ta
**1.** DP உதவும்ங்கிறதுக்கு ரெண்டு அடையாளம் என்ன?

- A. Sort ஆன input, duplicate இல்லாமல் இருப்பது
- B. Subproblem திரும்ப வருவது, சின்ன பதில்களில் இருந்து பெரிய பதில் உருவாவது
- C. Cycle இல்லாத graph, positive weight

**2.** ஒரே row உள்ள 0/1 knapsack-ல capacity-ஐ ஏன் பெரிசுல இருந்து சின்னதுக்கு loop பண்றோம்?

- A. அது வேகமானது
- B. Item-களை sort பண்ண
- C. ஒரு item ரெண்டு தடவை பயன்படாம இருக்க

**3.** LCS table-ல கடைசி ரெண்டு letter ஒண்ணா இருந்தா என்ன?

- A. Diagonal value + 1
- B. இடது, மேல ரெண்டுல பெரிசு
- C. Cell-ஐ 0 ஆக்கு

**4.** Burst balloons-ல எந்த choice range-ஐ தனித்தனி பகுதிகளா பிரிக்கும்?

- A. முதல்ல உடைக்கிற balloon
- B. பெரிய number உள்ள balloon
- C. கடைசியா உடைக்கிற balloon

**5.** விற்ற அப்புறம் cooldown இருந்தா, free, holding தவிர வேற எந்த state வேணும்?

- A. Resting
- B. ரெண்டு தடவை விற்க காத்திருப்பது
- C. எதுவும் வேண்டாம்

**6.** Bitmask வைச்ச assignment, எல்லா வரிசையையும் try பண்றதை விட ஏன் வேகம்?

- A. Cost அதிகமான job-ஐ விட்டுடும்
- B. ஒரே job set-ஐ எடுக்கிற வரிசைகள் ஒரே state-ஐ பகிரும்
- C. Cost-ஐ முதல்ல sort பண்ணும்

**7.** Tree DP-ல ஒரு node ஏன் பெரும்பாலும் ரெண்டு number return பண்ணுது?

- A. ஒவ்வொரு child-க்கும் ஒண்ணு
- B. Depth-க்கு ஒண்ணு, size-க்கு ஒண்ணு
- C. இந்த node-ஐ எடுத்தா, விட்டா ரெண்டு best-உம் parent-க்கு வேணும்

**8.** DP-ஓட running time-ஐ எப்படி கணக்கு போடுவீங்க?

- A. Recursion-ஓட depth
- B. State எண்ணிக்கை × ஒவ்வொரு state-ஓட வேலை
- C. எப்பவும் input size-ஓட square

### Answers

1. **B.** திரும்ப கேட்கப்படுற பதிலை DP சேமிச்சு, அதுல இருந்து பெரிய பதிலை கட்டுது.
2. **C.** கீழ்நோக்கி போனா, இப்போதைய item இன்னும் சேராத value-களை தான் படிக்கிறோம்.
3. **A.** ரெண்டு சின்ன prefix-ஓட common sequence-ல அந்த letter சேருது.
4. **C.** அப்போ அதோட பக்கத்தாளுங்க range-ஓட நிலையான ரெண்டு ஓரம்.
5. **A.** விற்ற அப்புறம் வாங்குறதுக்கு முன்னாடி ஒரு நாள் போகணும்.
6. **B.** Set 2ⁿ தான், வரிசை n!.
7. **C.** Child-ஐ எடுத்தோமாங்கிறதை பொறுத்து தான் parent-ஓட choice.
8. **B.** ஒவ்வொரு state-உம் ஒரே தடவை தீருது, அதனால ரெண்டையும் பெருக்குங்க.
