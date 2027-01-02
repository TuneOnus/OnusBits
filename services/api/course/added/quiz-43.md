=== title
System design practice quiz
=== en
**1.** A URL shortener makes codes of 7 characters from 62 letters and digits. How many codes are possible, and what does that tell you?

- A. About 434, far too few
- B. About 3.5 trillion, so 7 characters are enough for a long time
- C. About 62 million, so it fills up in a day

**2.** A rate limiter runs on 10 servers. Each reads the shared counter, adds 1 in its own memory and writes it back. What goes wrong?

- A. Nothing, the counter is shared
- B. The counter becomes too large to store
- C. All users are blocked
- D. Two servers read the same number, so more requests pass than allowed

**3.** A key-value store keeps 3 copies of each key. A write waits for 2 copies. How many copies must a read ask, so that it always meets the newest finished write?

- A. 2
- B. 1
- C. 0, the cache is enough

**4.** In a news feed, each post is written into the feeds of all followers. A person with 20 million followers posts. What is the usual fix?

- A. Write all 20 million feeds before answering
- B. Refuse accounts with so many followers
- C. Do not write this post to feeds; merge it in when a follower reads
- D. Send the post by e-mail

**5.** A payment request times out, and the phone sends it again. A job scheduler and a notification queue can repeat work in the same way. Which one idea protects all three?

- A. A longer timeout
- B. A unique id for the work, saved together with the result, so a repeat changes nothing
- C. More servers
- D. Never trying again

**6.** One ticket is left, and two people press "buy" at the same moment, in a ticket booking or a flash sale. Which is safe?

- A. Read the stock, check it in the code, then write stock minus 1
- B. Show the stock on the page every second
- C. Take both payments and say sorry later
- D. One update: lower the stock only where stock is above 0, and check that a row changed

**7.** Which system and idea belong together?

- A. File sync: split a file into blocks and send only the changed blocks
- B. Video: one file in the highest quality for every viewer
- C. Search suggestions: scan all past searches at each key press
- D. Crawler: 200 workers on one site at once

**8.** Why does a collaborative editor send all edits of one document through one owner server, while a leaderboard keeps a sorted set?

- A. Both only to save disk space
- B. Both because a database cannot store text or numbers
- C. The editor needs one agreed order of edits; the leaderboard needs a rank without counting every player

### Answers

1. **B.** 62 to the power of 7 is about 3.5 trillion.
2. **D.** Reading and writing must be one atomic step, such as an atomic increment.
3. **A.** 2 + 2 is more than 3, so the read group and the write group share at least one copy.
4. **C.** Reading a few big accounts is far cheaper than 20 million writes for one post.
5. **B.** The repeat finds the saved id and returns the first result instead of doing the work again.
6. **D.** The database handles the two updates one after the other, so only one of them changes the row.
7. **A.** A small change in a big file then sends only a little data.
8. **C.** Each design follows from the one question that is hard to answer.
=== ta
**1.** URL shortener 62 எழுத்து, digit-ல இருந்து 7 character code உருவாக்குது. எத்தனை code முடியும், அதுல இருந்து என்ன தெரியுது?

- A. சுமார் 434, ரொம்ப கம்மி
- B. சுமார் 3.5 trillion, அதனால 7 character ரொம்ப நாளைக்கு போதும்
- C. சுமார் 62 million, அதனால ஒரே நாள்ல நிறைஞ்சிடும்

**2.** Rate limiter 10 server-ல ஓடுது. ஒவ்வொண்ணும் shared counter-ஐ படிச்சு, தன் memory-ல 1 கூட்டி, திரும்ப எழுதுது. என்ன தப்பாகும்?

- A. ஒண்ணும் இல்ல, counter shared தானே
- B. Counter store பண்ண முடியாத அளவு பெருசாகும்
- C. எல்லா user-உம் block ஆவாங்க
- D. ரெண்டு server ஒரே number-ஐ படிக்கும், அதனால அனுமதிச்சதை விட அதிக request போகும்

**3.** Key-value store ஒவ்வொரு key-க்கும் 3 copy வெச்சிருக்கு. Write 2 copy-க்கு காத்திருக்கும். முடிஞ்ச கடைசி write-ஐ read எப்பவும் பார்க்கணும்னா எத்தனை copy-ஐ கேட்கணும்?

- A. 2
- B. 1
- C. 0, cache போதும்

**4.** News feed-ல ஒவ்வொரு post-உம் எல்லா follower feed-லயும் எழுதப்படுது. 20 million follower உள்ளவங்க post போடுறாங்க. வழக்கமான தீர்வு என்ன?

- A. பதில் சொல்றதுக்கு முன்னாடி 20 million feed-லயும் எழுதுறது
- B. அவ்வளவு follower உள்ள account-ஐ மறுக்கிறது
- C. இந்த post-ஐ feed-ல எழுதாம, follower படிக்கும்போது சேர்த்துக்கிறது
- D. Post-ஐ e-mail-ல அனுப்புறது

**5.** Payment request timeout ஆகுது, phone திரும்ப அனுப்புது. Job scheduler, notification queue-லயும் இதே மாதிரி வேலை திரும்ப வரலாம். மூணையும் காப்பாத்துற ஒரே idea எது?

- A. இன்னும் நீளமான timeout
- B. வேலைக்கு ஒரு unique id, அதை result-ஓட சேர்த்து save பண்றது; திரும்ப வந்தா எதுவும் மாறாது
- C. இன்னும் நிறைய server
- D. திரும்ப முயற்சி பண்ணவே கூடாது

**6.** ஒரே ஒரு ticket மீதி; ticket booking-லயோ flash sale-லயோ ரெண்டு பேர் ஒரே நேரத்துல "buy" அழுத்துறாங்க. எது safe?

- A. Stock-ஐ படிச்சு, code-ல check பண்ணி, அப்புறம் stock minus 1 எழுதுறது
- B. Page-ல ஒவ்வொரு second-உம் stock காட்டுறது
- C. ரெண்டு payment-உம் வாங்கிட்டு அப்புறம் sorry சொல்றது
- D. ஒரே update: stock 0-க்கு மேல இருந்தா மட்டும் குறைச்சு, row மாறுச்சான்னு பார்க்கிறது

**7.** எந்த system-உம் idea-வும் சரியா சேரும்?

- A. File sync: file-ஐ block-ஆ பிரிச்சு, மாறின block மட்டும் அனுப்புறது
- B. Video: எல்லா viewer-க்கும் உயர்ந்த quality-ல ஒரே file
- C. Search suggestions: ஒவ்வொரு key அழுத்துறப்பவும் பழைய search எல்லாத்தையும் scan பண்றது
- D. Crawler: ஒரே site-ல ஒரே நேரத்துல 200 worker

**8.** Collaborative editor ஒரு document-ஓட எல்லா edit-ஐயும் ஒரே owner server வழியா அனுப்புது; leaderboard sorted set வெச்சுக்குது. ஏன்?

- A. ரெண்டும் disk space மிச்சம் பண்ண மட்டும்
- B. Database-ல text, number store பண்ண முடியாது, அதனால
- C. Editor-க்கு எல்லாரும் ஒத்துக்கிற ஒரே edit வரிசை வேணும்; leaderboard-க்கு எல்லா player-ஐயும் எண்ணாம rank வேணும்

### Answers

1. **B.** 62-ஓட 7-வது power சுமார் 3.5 trillion.
2. **D.** படிக்கிறதும் எழுதுறதும் ஒரே atomic step-ஆ இருக்கணும், atomic increment மாதிரி.
3. **A.** 2 + 2, 3-ஐ விட பெருசு; அதனால read கூட்டத்துக்கும் write கூட்டத்துக்கும் குறைஞ்சது ஒரு copy பொதுவா இருக்கும்.
4. **C.** ஒரு post-க்கு 20 million write பண்றதை விட, சில பெரிய account-ஐ படிக்கிறது ரொம்ப மலிவு.
5. **B.** திரும்ப வந்த request save பண்ண id-ஐ பார்த்து, வேலையை திரும்ப செய்யாம முதல் result-ஐயே கொடுக்கும்.
6. **D.** Database ரெண்டு update-ஐயும் ஒண்ணுக்கு அப்புறம் ஒண்ணா செய்யும், அதனால ஒண்ணு மட்டும் தான் row-ஐ மாத்தும்.
7. **A.** பெரிய file-ல சின்ன மாற்றம்னா கொஞ்சம் data மட்டும் தான் போகும்.
8. **C.** பதில் சொல்ல கஷ்டமான அந்த ஒரு கேள்வியில இருந்து தான் ஒவ்வொரு design-உம் வருது.
