=== title
Bit manipulation quiz
=== en
**1.** What is 12 & 10?

- A. 14
- B. 6
- C. 8

**2.** What does `x & (x - 1)` do?

- A. Drops the lowest 1 bit
- B. Flips every bit
- C. Doubles x
- D. Keeps only the lowest 1 bit

**3.** Which one turns on bit i and leaves the others alone?

- A. `x & (1 << i)`
- B. `x | (1 << i)`
- C. `x ^ i`

**4.** Every number appears twice except one. What is the XOR of `[6, 9, 6]`?

- A. 0
- B. 6
- C. 21
- D. 9

**5.** The other numbers appear three times. Why is plain XOR not enough?

- A. XOR works only on even numbers
- B. Three copies leave one copy behind
- C. XOR is too slow

**6.** In the set {a, b, c, d} with a as bit 0, which mask is {b, d}?

- A. 10
- B. 5
- C. 6

**7.** n is at most 16 and every subset matters. What does that hint at?

- A. Binary search
- B. Two pointers
- C. DP with a bitmask

**8.** What does `~5` give in Python?

- A. -5
- B. -6
- C. 2

### Answers

1. **C.** `1100` and `1010` share only the 8.
2. **A.** Subtracting 1 changes only the lowest 1 and the zeros after it, and AND removes them.
3. **B.** OR with a single 1 sets that bit and keeps all others.
4. **D.** 6 cancels 6, and 9 is left.
5. **B.** `x ^ x ^ x` is x, so count each bit place and take the remainder by 3.
6. **A.** b is 2 and d is 8, together 10.
7. **C.** 2^16 is only 65,536 states.
8. **B.** In two's complement, `~x` is `-x - 1`.
=== ta
**1.** 12 & 10 என்ன?

- A. 14
- B. 6
- C. 8

**2.** `x & (x - 1)` என்ன செய்யும்?

- A. கடைசி 1 bit-ஐ எடுத்துடும்
- B. எல்லா bit-ஐயும் மாத்தும்
- C. x-ஐ ரெண்டு மடங்காக்கும்
- D. கடைசி 1 bit-ஐ மட்டும் வைக்கும்

**3.** மத்ததை தொடாம bit i-ஐ on பண்றது எது?

- A. `x & (1 << i)`
- B. `x | (1 << i)`
- C. `x ^ i`

**4.** ஒண்ணை தவிர எல்லா number-உம் ரெண்டு தடவை வரும். `[6, 9, 6]`-ஓட XOR என்ன?

- A. 0
- B. 6
- C. 21
- D. 9

**5.** மத்த number எல்லாம் மூணு தடவை வருது. வெறும் XOR ஏன் போதாது?

- A. XOR இரட்டைப்படை number-ல மட்டும் தான் வேலை செய்யும்
- B. மூணு copy-ல ஒரு copy மிஞ்சும்
- C. XOR ரொம்ப slow

**6.** {a, b, c, d} set-ல a தான் bit 0. {b, d}-ஓட mask எது?

- A. 10
- B. 5
- C. 6

**7.** n அதிகபட்சம் 16, எல்லா subset-உம் முக்கியம். இது எதை காட்டுது?

- A. Binary search
- B. Two pointers
- C. Bitmask வெச்ச DP

**8.** Python-ல `~5` என்ன குடுக்கும்?

- A. -5
- B. -6
- C. 2

### Answers

1. **C.** `1100`, `1010` ரெண்டுலயும் பொதுவா இருக்கிறது 8 மட்டும் தான்.
2. **A.** 1-ஐ கழிச்சா கடைசி 1-உம் அதுக்கு அப்புறம் உள்ள 0-களும் மட்டும் மாறும், AND அதை எடுத்துடும்.
3. **B.** ஒரே ஒரு 1-ஓட OR பண்ணா அந்த bit on ஆகும், மத்தது அப்படியே இருக்கும்.
4. **D.** 6-ஐ 6 cancel பண்ணும், 9 மிஞ்சும்.
5. **B.** `x ^ x ^ x` என்பது x தான், அதனால ஒவ்வொரு bit இடத்தையும் எண்ணி 3-ஆல வகுத்த மீதியை எடுக்கணும்.
6. **A.** b என்பது 2, d என்பது 8, சேர்த்தா 10.
7. **C.** 2^16-னா 65,536 state தான்.
8. **B.** Two's complement-ல `~x` என்பது `-x - 1`.
