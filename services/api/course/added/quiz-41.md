=== title
Data at scale quiz
=== en
**1.** An online shop has about 12 order writes per second, and money and stock must change together. What is the best first choice?

- A. A wide-column store, because it scales
- B. One relational database with transactions and read replicas
- C. A search engine
- D. Five different databases from the start

**2.** A table has an index on `(city, created_at)`. Which query can the index help least?

- A. `WHERE city = 'Madurai'`
- B. `WHERE city = 'Madurai' AND created_at > '2026-01-01'`
- C. `WHERE city = 'Madurai' ORDER BY created_at`
- D. `WHERE created_at > '2026-01-01'`

**3.** A user saves a new name, loads the page again and sees the old name. The write went to the leader and the read to an asynchronous replica. What fixes it?

- A. Read this user's own data from the leader for a short time after a write
- B. Add more asynchronous replicas
- C. Add an index on the name

**4.** Your data is sharded over 4 servers and you add a fifth. Why use consistent hashing and not `hash(key) % n`?

- A. It makes each lookup need no hash
- B. It keeps all keys in sorted order
- C. Only about one fifth of the keys move, not most of them
- D. It removes the need for replicas

**5.** Data has N = 3 copies. Which setting makes each read set meet the newest finished write set in at least one copy?

- A. W = 1, R = 1
- B. W = 2, R = 2
- C. W = 1, R = 2

**6.** The network between two data centres is cut. A system that chooses consistency (CP) does what?

- A. It refuses some requests until it can be sure of the answer
- B. It answers everything, perhaps with old data
- C. It makes the cut impossible

**7.** In a saga, the order service saves an order and must then publish "order created", so that the payment service does its step. A crash between the two steps must not lose the event. What do you use?

- A. Publish first, then save
- B. Save, then publish, and hope
- C. A longer timeout
- D. An outbox row in the same transaction, sent later by another process

**8.** A consumer does the work and then saves its offset. It crashes between the two. What happens, and what makes it safe?

- A. The event is lost; add partitions
- B. Nothing happens, because order is kept
- C. The event comes again; make the consumer idempotent

### Answers

1. **B.** The load fits one machine easily, and a transaction keeps money and stock right together.
2. **D.** The index is sorted by city first, so without a city the matching dates are spread all over it.
3. **A.** The replica is behind for a moment, and the leader always has the user's own write.
4. **C.** With `% n` a change of n gives most keys a new server, so most of the data would have to be copied at once.
5. **B.** 2 + 2 is more than 3, so the read set and the write set share at least one copy.
6. **A.** During a partition a CP system gives up some availability so that it does not give a wrong answer.
7. **D.** The order and the outbox row are saved together or not at all, and the sender tries again until the event is out.
8. **C.** This is at least once delivery, so a repeat must change nothing, for example by storing the event id with the result.
=== ta
**1.** ஒரு online shop-ல ஒரு second-க்கு சுமார் 12 order writes. பணமும் stock-உம் சேர்ந்தே மாறணும். முதல் தேர்வா எது நல்லது?

- A. Wide-column store, ஏன்னா scale ஆகும்
- B. Transactions, read replicas இருக்கிற ஒரே relational database
- C. Search engine
- D. ஆரம்பத்துலயே அஞ்சு வேற வேற database

**2.** ஒரு table-ல `(city, created_at)` மேல index இருக்கு. எந்த query-க்கு அது குறைவா உதவும்?

- A. `WHERE city = 'Madurai'`
- B. `WHERE city = 'Madurai' AND created_at > '2026-01-01'`
- C. `WHERE city = 'Madurai' ORDER BY created_at`
- D. `WHERE created_at > '2026-01-01'`

**3.** ஒரு user புது பெயரை save பண்ணி, page-ஐ திரும்ப load பண்ணா பழைய பெயர் வருது. Write leader-க்கு போச்சு, read ஒரு asynchronous replica-க்கு போச்சு. எது சரி பண்ணும்?

- A. Write-க்கு அப்புறம் கொஞ்ச நேரம் இந்த user-ஓட சொந்த data-ஐ leader-ல இருந்து படிக்கிறது
- B. இன்னும் asynchronous replicas சேர்க்கிறது
- C. பெயர் மேல ஒரு index சேர்க்கிறது

**4.** Data 4 servers-ல shard ஆகி இருக்கு, அஞ்சாவது சேர்க்குறீங்க. `hash(key) % n`-க்கு பதிலா consistent hashing ஏன்?

- A. Lookup-க்கு hash-ஏ வேண்டாம்
- B. எல்லா keys-ஐயும் sort ஆன வரிசையில வைக்கும்
- C. சுமார் அஞ்சுல ஒரு பங்கு keys மட்டும் நகரும், பெரும்பாலானது இல்ல
- D. Replicas தேவையே இல்லாம ஆக்கும்

**5.** Data-க்கு N = 3 copies. எந்த setting-ல ஒவ்வொரு read-உம், கடைசியா முடிஞ்ச write போன copies-ல குறைஞ்சது ஒண்ணையாவது தொடும்?

- A. W = 1, R = 1
- B. W = 2, R = 2
- C. W = 1, R = 2

**6.** ரெண்டு data centre-க்கு நடுவுல network அறுந்து போச்சு. Consistency-ஐ தேர்ந்தெடுக்கிற system (CP) என்ன பண்ணும்?

- A. பதில் சரின்னு உறுதி ஆகுற வரைக்கும் சில requests-ஐ மறுக்கும்
- B. எல்லாத்துக்கும் பதில் சொல்லும், பழைய data-ஆ இருக்கலாம்
- C. Network அறுந்து போறதையே தடுக்கும்

**7.** ஒரு saga-ல order service order-ஐ save பண்ணி, "order created"-னு publish பண்ணணும், அப்போ தான் payment service தன் step-ஐ பண்ணும். ரெண்டுக்கும் நடுவுல crash ஆனாலும் event தொலையக்கூடாது. எதை பயன்படுத்துவீங்க?

- A. முதல்ல publish, அப்புறம் save
- B. Save, அப்புறம் publish, நடக்கும்னு நம்புறது
- C. நீளமான timeout
- D. அதே transaction-ல ஒரு outbox row, அதை வேற process அப்புறம் அனுப்பும்

**8.** ஒரு consumer வேலையை முடிச்சுட்டு அப்புறம் offset-ஐ save பண்ணும். ரெண்டுக்கும் நடுவுல crash ஆகுது. என்ன ஆகும், எது பாதுகாப்பாக்கும்?

- A. Event தொலையும்; partitions சேர்க்கணும்
- B. எதுவும் ஆகாது, ஏன்னா வரிசை இருக்கு
- C. Event திரும்ப வரும்; consumer-ஐ idempotent ஆக்கணும்

### Answers

1. **B.** இந்த load-ஐ ஒரே machine சுலபமா தாங்கும், transaction பணத்தையும் stock-ஐயும் சேர்த்து சரியா வைக்கும்.
2. **D.** Index முதல்ல city படி sort ஆகி இருக்கு, அதனால city இல்லன்னா அந்த dates index முழுக்க சிதறி இருக்கும்.
3. **A.** Replica கொஞ்ச நேரம் பின்தங்கி இருக்கும், leader-ல user-ஓட சொந்த write எப்பவும் இருக்கும்.
4. **C.** `% n`-ல n மாறினா பெரும்பாலான keys-க்கு வேற server வரும், அதனால பெரும்பாலான data-ஐ ஒரே நேரத்துல copy பண்ணணும்.
5. **B.** 2 + 2, 3-ஐ விட பெருசு, அதனால read-க்கும் write-க்கும் குறைஞ்சது ஒரு copy பொதுவா இருக்கும்.
6. **A.** Partition நேரத்துல CP system தப்பான பதில் சொல்லாம இருக்க கொஞ்சம் availability-ஐ விட்டுக் கொடுக்கும்.
7. **D.** Order-உம் outbox row-உம் சேர்ந்தே save ஆகும், இல்லன்னா ரெண்டும் ஆகாது. Event வெளிய போற வரைக்கும் அனுப்புற process திரும்ப திரும்ப try பண்ணும்.
8. **C.** இது at least once delivery, அதனால திரும்ப வந்தாலும் எதுவும் மாறக்கூடாது, உதாரணமா event id-ஐ result-ஓட save பண்ணணும்.
