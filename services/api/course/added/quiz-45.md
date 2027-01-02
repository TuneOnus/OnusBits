=== title
Low-level design problems quiz
=== en
**1.** A parking lot must charge bikes, cars and trucks differently, and the prices change often. Where does the price rule go?

- A. In a big `if` inside the gate class
- B. In each parking spot
- C. In a separate pricing object that is given to the parking lot

**2.** A vending machine must behave differently when it waits for money, has money, or gives out a product. What keeps this clean?

- A. Explicit states, each saying which actions are allowed and what comes next
- B. Many true/false flags that are checked in each method
- C. One class for each product

**3.** An elevator is at floor 3 and goes up. People wait for floors 5, 2 and 8. Which order makes the usual "keep the direction" rule?

- A. 2, 5, 8
- B. 5, 8, 2
- C. 5, 2, 8
- D. 8, 5, 2

**4.** Three friends split 100 rupees equally in an expense splitter. What is right?

- A. Store 33.33 for each as a `float`
- B. Ignore the small rest
- C. Round each share up to 34
- D. Count in paise, and give the one paisa left over to one person

**5.** Which two structures make both `get` and `put` of an LRU cache O(1)?

- A. A hash map and a doubly linked list
- B. A sorted list and a counter
- C. A heap and an array
- D. Two stacks

**6.** A logger must write to the screen today, and to a file tomorrow as well. What is the best design?

- A. Copy the logger class and change the copy
- B. Loggers hold a list of handlers with the same `write` method
- C. An `if` for each place inside `log`

**7.** Two people press the same movie seat in the same moment. What stops a double sale?

- A. A faster server
- B. Checking if the seat is free before the payment page opens
- C. Checking and taking the seat as one step, under a lock or in one transaction

**8.** A worker of a publish-subscribe queue finishes its work and crashes before `ack`. What happens?

- A. The message is lost
- B. The message is given out again, so the work must be safe to repeat
- C. All other subscriptions stop

### Answers

1. **C.** A pricing object can be swapped when prices change, and the parking lot stays as it is.
2. **A.** With states, each action has one clear meaning; flags soon allow mixtures that make no sense.
3. **B.** It serves everything above on the way up, then turns around for floor 2.
4. **D.** Whole paise add up exactly to 10,000; rounding or `float` loses or invents money.
5. **A.** The map finds the entry at once, and the linked list moves it to the front or drops the last one at once.
6. **B.** A new place is a new handler, and the logger itself does not change.
7. **C.** If checking and taking are separate, both people can see a free seat before either takes it.
8. **B.** Without an `ack` the lending time ends and the message returns to the line: delivery is at least once.
=== ta
**1.** Parking lot-ல bike, car, truck-க்கு வேற வேற விலை; விலையும் அடிக்கடி மாறும். விலை rule எங்க இருக்கணும்?

- A. Gate class-க்குள்ள ஒரு பெரிய `if`-ல
- B. ஒவ்வொரு parking spot-லயும்
- C. Parking lot-க்கு கொடுக்கிற தனி pricing object-ல

**2.** Vending machine பணத்துக்காக காத்திருக்கும்போது, பணம் வந்த அப்புறம், product தரும்போது வேற வேற மாதிரி நடந்துக்கணும். இதை எப்படி சுத்தமா வைக்கலாம்?

- A. தெளிவான state-கள்; எந்த action செய்யலாம், அடுத்து என்னன்னு ஒவ்வொண்ணும் சொல்லும்
- B. ஒவ்வொரு method-லயும் check பண்ற நிறைய true/false flag
- C. ஒவ்வொரு product-க்கும் ஒரு class

**3.** Elevator 3-வது floor-ல இருக்கு, மேல போகுது. 5, 2, 8 floor-க்கு request இருக்கு. வழக்கமான "அதே திசையில போ" rule-படி எந்த வரிசை?

- A. 2, 5, 8
- B. 5, 8, 2
- C. 5, 2, 8
- D. 8, 5, 2

**4.** Expense splitter-ல மூணு friends 100 ரூபாயை சமமா பிரிக்கிறாங்க. எது சரி?

- A. ஒவ்வொருத்தருக்கும் 33.33-ஐ `float`-ஆ வை
- B. மீதி சின்னதை விட்டுடு
- C. ஒவ்வொரு பங்கையும் 34-க்கு ஏத்து
- D. Paise-ல எண்ணி, மீதி வர்ற ஒரு paisa-வை ஒருத்தருக்கு கொடு

**5.** LRU cache-ல `get`, `put` ரெண்டும் O(1) ஆக, எந்த ரெண்டு structure வேணும்?

- A. Hash map, doubly linked list
- B. Sorted list, counter
- C. Heap, array
- D. ரெண்டு stack

**6.** Logger இன்னைக்கு screen-ல எழுதணும், நாளைக்கு file-லயும் எழுதணும். எந்த design நல்லது?

- A. Logger class-ஐ copy பண்ணி, copy-ஐ மாத்து
- B. ஒரே `write` method உள்ள handler-களோட list-ஐ logger வெச்சுக்கும்
- C. `log`-க்குள்ள ஒவ்வொரு இடத்துக்கும் ஒரு `if`

**7.** ரெண்டு பேர் ஒரே நொடியில ஒரே movie seat-ஐ அழுத்துறாங்க. ரெண்டு தடவை விக்காம எது தடுக்கும்?

- A. வேகமான server
- B. Payment page திறக்கிறதுக்கு முன்னாடி seat free-யான்னு பார்க்கிறது
- C. பார்க்கிறதையும் எடுக்கிறதையும் ஒரே step-ஆ, lock-க்குள்ள இல்ல ஒரே transaction-ல செய்யுறது

**8.** Publish-subscribe queue-ல ஒரு worker வேலையை முடிச்சு, `ack`-க்கு முன்னாடி crash ஆகுது. என்ன ஆகும்?

- A. Message போயிடும்
- B. Message திரும்ப வெளிய போகும்; அதனால வேலை ரெண்டு தடவை நடந்தாலும் பாதிப்பு இருக்கக்கூடாது
- C. மத்த subscription எல்லாம் நின்னுடும்

### பதில்கள்

1. **C.** விலை மாறும்போது pricing object-ஐ மட்டும் மாத்தலாம்; parking lot அப்படியே இருக்கும்.
2. **A.** State இருந்தா ஒவ்வொரு action-க்கும் ஒரு தெளிவான அர்த்தம்; flag-கள் சீக்கிரமே அர்த்தமில்லாத கலவையை உருவாக்கும்.
3. **B.** மேல போகும்போது மேல இருக்கிறதை எல்லாம் முடிச்சுட்டு, அப்புறம் திரும்பி 2-வது floor-க்கு போகும்.
4. **D.** முழு paise-ஆ எண்ணினா கூட்டல் சரியா 10,000 வரும்; round பண்ணா இல்ல `float`-னா பணம் குறையும் இல்ல கூடும்.
5. **A.** Map entry-ஐ உடனே கண்டுபிடிக்கும்; linked list அதை உடனே முன்னாடி நகர்த்தும், இல்ல கடைசியை எடுத்துடும்.
6. **B.** புது இடம்னா புது handler; logger மாறவே மாறாது.
7. **C.** பார்க்கிறதும் எடுக்கிறதும் தனித்தனின்னா, ஒருத்தர் எடுக்கிறதுக்கு முன்னாடி ரெண்டு பேருக்குமே free-னு தெரியும்.
8. **B.** `ack` இல்லன்னா கடன் நேரம் முடிஞ்சு message வரிசைக்கு திரும்பும்: குறைஞ்சது ஒரு தடவை வரும்.
