=== title
Reliability & operations quiz
=== en
**1.** What is an error budget?

- A. The money spent on fixing bugs
- B. The amount of failure the target still allows
- C. The number of errors in the logs

**2.** What does a circuit breaker do when a dependency keeps failing?

- A. Stops calling it for a while and fails fast
- B. Retries without any wait
- C. Restarts the database

**3.** What protects a resource when a lock holder pauses and its lock expires?

- A. A longer lock name
- B. A faster network
- C. A fencing token that the resource checks

**4.** Which release sends a small share of users to the new version first?

- A. Blue-green
- B. Canary
- C. Restarting everything at once

**5.** What does RPO measure?

- A. How long the service may be down
- B. How much recent data may be lost, in time
- C. How many regions you have

**6.** Why is replication not a backup?

- A. A wrong delete is copied to every replica
- B. Replicas are always slower
- C. Replicas cannot be read

**7.** A logged in user asks for another user's invoice. What must stop it?

- A. Encryption of the disk
- B. Authentication
- C. An authorisation check on the server

**8.** How should passwords be stored?

- A. Encrypted with one key
- B. As a salted hash made by a slow method
- C. As a plain SHA-256 hash

### Answers

1. **B.** A 99.9% target allows 0.1% to fail, and that is the budget.
2. **A.** Failing fast saves threads and gives the dependency time.
3. **C.** The resource refuses an older token than one it has seen.
4. **B.** A canary limits how many users a bad version can hurt.
5. **B.** RTO is the time to recover; RPO is the data you may lose.
6. **A.** Only a backup with history can bring the old data back.
7. **C.** Authentication only says who is asking.
8. **B.** The salt defeats shared tables and slowness makes guessing costly.
=== ta
**1.** Error budget-னா என்ன?

- A. Bug சரி பண்ண செலவான பணம்
- B. Target இன்னும் அனுமதிக்கிற failure அளவு
- C. Log-ல உள்ள error எண்ணிக்கை

**2.** ஒரு dependency தொடர்ந்து fail ஆனா circuit breaker என்ன பண்ணும்?

- A. கொஞ்ச நேரம் call பண்ணாம உடனே fail பண்ணும்
- B. காத்திருக்காம retry பண்ணும்
- C. Database-ஐ restart பண்ணும்

**3.** Lock வைச்சிருக்கிறவர் நின்னு போய் lock expire ஆனா resource-ஐ எது பாதுகாக்கும்?

- A. நீளமான lock பேர்
- B. வேகமான network
- C. Resource check பண்ற fencing token

**4.** முதல்ல கொஞ்சம் user-களுக்கு மட்டும் புது version அனுப்பற release எது?

- A. Blue-green
- B. Canary
- C. எல்லாத்தையும் ஒரே நேரத்துல restart

**5.** RPO எதை அளக்குது?

- A. Service எவ்வளவு நேரம் down-ஆ இருக்கலாம்
- B. எவ்வளவு நேரத்துக்கான சமீபத்திய data போகலாம்
- C. எத்தனை region இருக்கு

**6.** Replication ஏன் backup இல்ல?

- A. தப்பான delete எல்லா replica-க்கும் copy ஆகும்
- B. Replica எப்பவும் மெதுவு
- C. Replica-வை படிக்க முடியாது

**7.** Login ஆன user இன்னொருத்தரோட invoice கேட்கிறார். எது தடுக்கணும்?

- A. Disk encryption
- B. Authentication
- C. Server-ல authorisation check

**8.** Password-ஐ எப்படி store பண்ணணும்?

- A. ஒரே key-ஆல encrypt பண்ணி
- B. Salt போட்டு மெதுவான முறையில hash-ஆ
- C. வெறும் SHA-256 hash-ஆ

### Answers

1. **B.** 99.9% target-னா 0.1% fail ஆகலாம், அது தான் budget.
2. **A.** உடனே fail ஆனா thread மிச்சம், dependency-க்கும் நேரம் கிடைக்கும்.
3. **C.** பார்த்ததை விட பழைய token-ஐ resource ஏத்துக்காது.
4. **B.** தப்பான version எத்தனை user-ஐ பாதிக்கும்ங்கிறதை canary குறைக்கும்.
5. **B.** RTO recover ஆகுற நேரம்; RPO போகக்கூடிய data.
6. **A.** History உள்ள backup தான் பழைய data-வை திரும்ப தரும்.
7. **C.** Authentication யார் கேட்கிறாங்கன்னு மட்டும் சொல்லும்.
8. **B.** Salt பொதுவான table-ஐ தோற்கடிக்கும், மெதுவு guess-ஐ விலை அதிகமாக்கும்.
