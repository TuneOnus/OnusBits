=== title
System design foundations quiz
=== en
**1.** An app gets 50 million requests a day. About how many is that per second at a peak of 4 times the average?

- A. About 600
- B. About 2,300
- C. About 23,000
- D. About 230

**2.** Users are logged out at random after you added a second app server. What is the best fix?

- A. Use a bigger server
- B. Use round robin with three servers
- C. Keep sessions in a shared store such as Redis
- D. Make the session timeout longer

**3.** A cache read takes 1 ms, a database read 20 ms more on a miss. What is the average read time at a 95% hit rate?

- A. 2 ms
- B. 10.5 ms
- C. 1 ms
- D. 20 ms

**4.** One popular key expires and the database gets the same query 500 times at once. What is this called, and what helps?

- A. Penetration, cache the "not found" answer
- B. Hot key, add more cache nodes
- C. Stale data, delete the key on write
- D. Stampede, let one loader refresh the key

**5.** A payment call times out and the app sends it again. What stops a second charge?

- A. A longer timeout
- B. The same idempotency key on both calls
- C. A new idempotency key for the retry
- D. Using GET instead of POST

**6.** A token bucket has a rate of 5 per second and a size of 20. After one quiet minute, how many requests can pass at the same moment?

- A. 20
- B. 5
- C. 300
- D. 25

**7.** A page only shows the progress of an export, sent from the server to the browser. Which is the simplest good fit for live updates?

- A. WebSocket
- B. gRPC from the browser
- C. SSE
- D. A message queue in the browser

**8.** A queue delivers each message at least once. What must the consumer do?

- A. Confirm each message before doing the work
- B. Handle the same message twice without a wrong result
- C. Use only one worker
- D. Nothing, duplicates cannot happen

### Answers

1. **B.** 50,000,000 / 86,400 is about 580 per second, and 4 times that is about 2,300.
2. **C.** Any server can then answer any request, because the session is not in one server's memory.
3. **A.** Every read pays 1 ms and 5% pay 20 ms more: 1 + 0.05 x 20 = 2 ms.
4. **D.** Many requests load the same expired key together, so let one load it and give the others the old value.
5. **B.** The server sees the same key and returns the saved answer, while a new key would look like a new payment.
6. **A.** The bucket never holds more than its size, however long it waits.
7. **C.** Data flows one way, SSE is plain HTTP, and the browser reconnects by itself.
8. **B.** A worker can finish the job and die before the ack, so the message comes again.
=== ta
**1.** ஒரு app-க்கு ஒரு நாளைக்கு 5 கோடி (50 million) request வருது. Average-ஐ விட 4 மடங்கு peak-ல, ஒரு second-க்கு சுமார் எத்தனை?

- A. சுமார் 600
- B. சுமார் 2,300
- C. சுமார் 23,000
- D. சுமார் 230

**2.** ரெண்டாவது app server சேர்த்ததுக்கு அப்புறம் user-கள் திடீர் திடீர்னு logout ஆகுறாங்க. நல்ல தீர்வு எது?

- A. பெரிய server வாங்குறது
- B. மூணு server-ஓட round robin
- C. Session-ஐ Redis மாதிரி shared store-ல வைக்கிறது
- D. Session timeout-ஐ நீளமாக்குறது

**3.** Cache read 1 ms; miss ஆனா database-க்கு இன்னும் 20 ms கூடுதல். Hit rate 95%-ன்னா average read நேரம் என்ன?

- A. 2 ms
- B. 10.5 ms
- C. 1 ms
- D. 20 ms

**4.** Popular-ஆன ஒரு key expire ஆகி, database-க்கு அதே query ஒரே நேரத்துல 500 தடவை போகுது. இதுக்கு பேர் என்ன, எது உதவும்?

- A. Penetration, "இல்ல"-ங்கிற பதிலை cache பண்றது
- B. Hot key, cache node சேர்க்கிறது
- C. Stale data, write-ல key-ஐ delete பண்றது
- D. Stampede, ஒரே loader key-ஐ refresh பண்றது

**5.** ஒரு payment call timeout ஆகி, app அதை திரும்ப அனுப்புது. ரெண்டாவது தடவை காசு போகாம எது தடுக்கும்?

- A. நீளமான timeout
- B. ரெண்டு call-லயும் அதே idempotency key
- C. Retry-க்கு புது idempotency key
- D. POST-க்கு பதிலா GET

**6.** Token bucket-ஓட rate ஒரு second-க்கு 5, size 20. ஒரு நிமிஷம் யாரும் கூப்பிடல. இப்போ ஒரே நேரத்துல எத்தனை request போகலாம்?

- A. 20
- B. 5
- C. 300
- D. 25

**7.** Export எவ்வளவு முடிஞ்சதுன்னு மட்டும் ஒரு page காட்டுது; server-ல இருந்து browser-க்கு மட்டும் data. Live update-க்கு ரொம்ப simple-ஆ பொருந்துறது எது?

- A. WebSocket
- B. Browser-ல இருந்து gRPC
- C. SSE
- D. Browser-ல ஒரு message queue

**8.** ஒரு queue ஒவ்வொரு message-ஐயும் at least once தரும். Consumer என்ன செய்யணும்?

- A. வேலை செய்றதுக்கு முன்னாடியே confirm பண்ணணும்
- B. அதே message ரெண்டு தடவை வந்தாலும் முடிவு தப்பாகாம பார்த்துக்கணும்
- C. ஒரே ஒரு worker மட்டும் வைக்கணும்
- D. ஒண்ணும் வேண்டாம், duplicate வராது

### Answers

1. **B.** 50,000,000 / 86,400 சுமார் 580; அதோட 4 மடங்கு சுமார் 2,300.
2. **C.** Session ஒரு server memory-ல இல்லாததால, எந்த server-ம் எந்த request-க்கும் பதில் சொல்லலாம்.
3. **A.** எல்லா read-க்கும் 1 ms, 5%-க்கு இன்னும் 20 ms: 1 + 0.05 x 20 = 2 ms.
4. **D.** Expire ஆன ஒரே key-ஐ பல request சேர்ந்து load பண்ணுது; ஒண்ணு மட்டும் load பண்ணட்டும், மத்ததுக்கு பழைய value.
5. **B.** Server அதே key-ஐ பார்த்து சேமிச்ச பதிலை தரும்; புது key-ன்னா புது payment மாதிரி தெரியும்.
6. **A.** எவ்வளவு நேரம் காத்திருந்தாலும் bucket-ல அதோட size-க்கு மேல நிக்காது.
7. **C.** Data ஒரு வழி தான் போகுது, SSE சாதாரண HTTP, browser தானே reconnect ஆகும்.
8. **B.** Worker வேலையை முடிச்சு ack-க்கு முன்னாடி சாகலாம், அப்போ message திரும்ப வரும்.
