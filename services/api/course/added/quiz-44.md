=== title
Object-oriented & low-level design quiz
=== en
**1.** In a low-level design round, what should you do first?

- A. Write the class with the most methods
- B. Choose the design patterns
- C. Ask questions and agree the scope

**2.** Which design protects the rule "the balance is never below zero" best?

- A. `withdraw(amount)` that checks before it changes
- B. A public `balance` field
- C. A `set_balance(x)` method
- D. A comment that explains the rule

**3.** A robot can move in 4 ways and hold 5 tools. Why choose composition?

- A. It runs faster than inheritance
- B. 9 small parts cover all 20 combinations
- C. Python does not allow deep inheritance

**4.** A child class raises "not supported" for a method its parent offers. Which rule is broken?

- A. Single responsibility
- B. DRY
- C. YAGNI
- D. Liskov substitution

**5.** You want to add caching to an object and keep the same interface. Which pattern fits?

- A. Facade
- B. Decorator
- C. Adapter
- D. Builder

**6.** An order refuses `ship` before `pay`, and its behaviour changes as its life moves on. Which pattern fits?

- A. State
- B. Strategy
- C. Singleton

**7.** Two threads move money between accounts 1 and 2 in opposite directions. What prevents a deadlock?

- A. Give each transfer a new lock
- B. Lock the account with the lower number first, always
- C. Lock the source account first, always

**8.** Two servers accept sign-ups. Where must "one account per email" be enforced?

- A. In a lock inside each server
- B. In the sign-up form
- C. In a singleton
- D. In a unique constraint in the database

### Answers

1. **C.** Agreeing the scope first stops you from solving a different problem.
2. **A.** The rule is checked in one place, and no caller can go around it by setting a value.
3. **B.** Parts add up (4 + 5), while inheritance needs a class for each pair (4 x 5).
4. **D.** A child must be usable everywhere the parent is, so it may not refuse what the parent accepts.
5. **B.** A decorator wraps an object, keeps its interface and adds an ability.
6. **A.** Each state allows only its own moves and changes the order to the next state.
7. **B.** With one fixed order no circle of waiting can form; "source first" gives opposite orders here.
8. **D.** Only the database sees every server, so it must refuse the second row.
=== ta
**1.** Low-level design round-ல முதல்ல என்ன பண்ணணும்?

- A. நிறைய method இருக்கிற class-ஐ எழுதணும்
- B. Design pattern-ஐ தேர்ந்தெடுக்கணும்
- C. கேள்வி கேட்டு scope-ஐ பேசி முடிக்கணும்

**2.** "Balance ஒருநாளும் zero-க்கு கீழ போகாது"-ங்கிற rule-ஐ எது நல்லா காக்கும்?

- A. மாத்துறதுக்கு முன்னாடி check பண்ற `withdraw(amount)`
- B. Public-ஆன `balance` field
- C. `set_balance(x)` method
- D. Rule-ஐ விளக்குற ஒரு comment

**3.** ஒரு robot 4 விதமா நகரும், 5 tool பிடிக்கும். ஏன் composition?

- A. Inheritance-ஐ விட வேகமா ஓடும்
- B. 9 சின்ன part, 20 combination-ஐயும் தரும்
- C. ஆழமான inheritance-ஐ Python விடாது

**4.** Parent தர்ற ஒரு method-க்கு child class "not supported"-னு error தருது. எந்த rule உடையுது?

- A. Single responsibility
- B. DRY
- C. YAGNI
- D. Liskov substitution

**5.** அதே interface-ஐ வச்சுக்கிட்டு ஒரு object-க்கு caching சேர்க்கணும். எந்த pattern?

- A. Facade
- B. Decorator
- C. Adapter
- D. Builder

**6.** ஒரு order `pay`-க்கு முன்னாடி `ship`-ஐ மறுக்குது, கட்டம் மாற மாற நடத்தையும் மாறுது. எந்த pattern?

- A. State
- B. Strategy
- C. Singleton

**7.** ரெண்டு thread, account 1, 2-க்கு நடுவுல எதிர் எதிர் பக்கமா பணம் அனுப்புது. Deadlock-ஐ எது தடுக்கும்?

- A. ஒவ்வொரு transfer-க்கும் ஒரு புது lock
- B. எப்பவும் சின்ன number account-ஐ முதல்ல lock பண்றது
- C. எப்பவும் பணம் அனுப்புற account-ஐ முதல்ல lock பண்றது

**8.** ரெண்டு server sign-up வாங்குது. "ஒரு email-க்கு ஒரு account"-ஐ எங்க கட்டாயப்படுத்தணும்?

- A. ஒவ்வொரு server-க்குள்ள இருக்கிற lock-ல
- B. Sign-up form-ல
- C. ஒரு singleton-ல
- D. Database-ல unique constraint-ஆ

### Answers

1. **C.** முதல்ல scope பேசிக்கிட்டா வேற problem-ஐ solve பண்ண மாட்டீங்க.
2. **A.** Rule ஒரே இடத்துல check ஆகுது, value-ஐ நேரா வச்சு யாரும் அதை தாண்ட முடியாது.
3. **B.** Part கூட்டல் (4 + 5), inheritance-ல ஒவ்வொரு ஜோடிக்கும் ஒரு class (4 x 5).
4. **D.** Parent இருக்கிற எல்லா இடத்துலயும் child நிக்க முடியணும், அதனால parent ஏத்துக்கிறதை அது மறுக்கக்கூடாது.
5. **B.** Decorator ஒரு object-ஐ சுத்தி, interface-ஐ அப்படியே வச்சு, திறமையை சேர்க்கும்.
6. **A.** ஒவ்வொரு state-உம் தன்னோட நகர்வை மட்டும் விட்டு, order-ஐ அடுத்த state-க்கு மாத்தும்.
7. **B.** ஒரே நிலையான வரிசை இருந்தா காத்திருக்கிற வட்டம் உருவாகாது; "அனுப்புறதை முதல்ல"-னா இங்க எதிர் எதிர் வரிசை வரும்.
8. **D.** எல்லா server-ஐயும் பார்க்கிறது database மட்டும் தான், அதனால ரெண்டாவது row-ஐ அது தான் மறுக்கணும்.
