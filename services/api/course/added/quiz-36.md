=== title
Tries quiz
=== en
**1.** What does a trie do well that a hash set of words cannot?

- A. Check a whole word
- B. Tell if any word begins with given letters
- C. Count the words

**2.** A trie holds 1,000,000 words. What does searching a word of 5 letters cost?

- A. About 5 steps
- B. About 20 steps
- C. About 1,000,000 steps
- D. About 5,000,000 steps

**3.** Only `card` was inserted. What should `search("car")` return?

- A. True, because the path is there
- B. An error
- C. False, because no end mark is at `r`

**4.** In word search II, why carry a trie node during the walk?

- A. To stop as soon as no word can go that way
- B. To sort the words
- C. To visit a cell twice

**5.** How many nodes, without the root, do `tea` and `ten` need?

- A. 6
- B. 5
- C. 3
- D. 4

**6.** In a bit trie for maximum XOR, which child do you try first?

- A. The same bit
- B. The opposite bit
- C. Always 1

**7.** Why does the bit trie start from the highest bit?

- A. It uses less memory
- B. Small numbers have no low bits
- C. One higher bit is worth more than all lower bits together

### Answers

1. **B.** All words with the same prefix share a path, but a hash of the whole word says nothing about its beginning.
2. **A.** The walk takes one step per letter, whatever the number of words.
3. **C.** The path exists only because of `card`; the end mark says what was really inserted.
4. **A.** A missing child rejects every word below it at once.
5. **D.** `t` and `e` are shared, then `a` and `n` are separate.
6. **B.** Different bits give a 1 in the XOR.
7. **C.** So taking a 1 there first is always right.
=== ta
**1.** Word-களோட hash set-ஆல முடியாத எதை trie நல்லா செய்யும்?

- A. முழு word இருக்கான்னு பார்க்கிறது
- B. குடுத்த எழுத்துல ஏதாவது word ஆரம்பிக்குதான்னு சொல்றது
- C. Word-களை எண்ணுறது

**2.** ஒரு trie-ல 1,000,000 word இருக்கு. 5 எழுத்து word-ஐ தேட எவ்வளவு ஆகும்?

- A. சுமார் 5 step
- B. சுமார் 20 step
- C. சுமார் 1,000,000 step
- D. சுமார் 5,000,000 step

**3.** `card` மட்டும் தான் insert பண்ணோம். `search("car")` என்ன return பண்ணணும்?

- A. True, ஏன்னா path இருக்கு
- B. ஒரு error
- C. False, ஏன்னா `r`-ல end mark இல்ல

**4.** Word search II-ல நடக்கும்போது trie node-ஐ ஏன் எடுத்துட்டு போறோம்?

- A. எந்த word-உம் அந்த வழியில போகாதுன்னு தெரிஞ்சதும் நிறுத்த
- B. Word-களை sort பண்ண
- C. ஒரு cell-ஐ ரெண்டு தடவை பார்க்க

**5.** `tea`, `ten`-க்கு root-ஐ விட்டு எத்தனை node வேணும்?

- A. 6
- B. 5
- C. 3
- D. 4

**6.** Maximum XOR-க்கான bit trie-ல எந்த child-ஐ முதல்ல try பண்ணுவீங்க?

- A. அதே bit
- B. எதிர் bit
- C. எப்பவும் 1

**7.** Bit trie ஏன் பெரிய bit-ல இருந்து ஆரம்பிக்குது?

- A. Memory குறையும்
- B. சின்ன number-க்கு கீழ் bit இல்ல
- C. மேல இருக்கிற ஒரு bit, கீழ இருக்கிற எல்லா bit-ஐயும் சேர்த்ததை விட பெருசு

### Answers

1. **B.** ஒரே prefix உள்ள word எல்லாம் ஒரே path-ஐ share பண்ணும்; முழு word-ஓட hash அதோட ஆரம்பத்தை பத்தி எதுவும் சொல்லாது.
2. **A.** எத்தனை word இருந்தாலும் ஒரு எழுத்துக்கு ஒரு step தான்.
3. **C.** `card` இருக்கிறதால தான் path இருக்கு; உண்மையில என்ன insert ஆச்சுன்னு end mark தான் சொல்லும்.
4. **A.** ஒரு child இல்லைன்னா அதுக்கு கீழ உள்ள எல்லா word-உம் ஒரே நேரத்துல போயிடும்.
5. **D.** `t`, `e` share ஆகும், அப்புறம் `a`-உம் `n`-உம் தனித்தனி.
6. **B.** வேற வேற bit இருந்தா தான் XOR-ல 1 வரும்.
7. **C.** அதனால அங்க முதல்ல 1-ஐ எடுக்கிறது எப்பவும் சரி.
