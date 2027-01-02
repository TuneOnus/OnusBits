# Writing lessons for OnusBits

The reader learns from these lessons alone, in simple English or in spoken Tamil, to pass tech interviews and to do the job.
Write so that a beginner understands, and an interviewer would accept it. Be correct first. Invent no facts, prices or
statistics; an assumed number is called assumed. Facts that change (versions, prices, limits) are left out.

## Files
Write into this folder: one `<stage>.<part>.<number>.md` per lesson and one
`quiz-<stage>.md` per NEW stage. Check your own files often: `node apps/web/scripts/add-lessons.mjs --check <your files>`.
`40.1.1.md` and `41.1.6.md` show the exact format and the level.

## A lesson
Parts, in this order: `=== title`, `=== en`, `=== ta`, `=== after.en`, `=== after.ta`, `=== qa`.
- Title: a few words, without the number.
- `en` and `ta` have the same sections, each heading alone on its line as `**1. Heading**`, numbered 1, 2, 3 ... (5 to 8).
  Good order: what and why; an everyday picture; how it works, step by step; a worked example with real numbers;
  code or a text diagram; cost and trade-offs (table); traps in interviews; practise or what to say aloud.
- 300 to 600 words of text in each language, not counting code. Every lesson must teach, not list keywords: say WHY.
- Code blocks: byte for byte the same in both languages, English only. Use ```python for Python that runs alone with the
  standard library (it gets a Run button), ```text for diagrams and output, ```sql, ```bash and so on.
  RUN every Python block yourself with python3 before you finish. It must print something, finish in under 2 seconds, and need
  no input, files, network or packages. Show expected output in a comment or sentence only after seeing it.
- Diagrams: ASCII in ```text, at most 46 characters wide, because people read on phones. Code lines: at most 72.
- Tables: 2 or 3 columns, short cells. Markdown that works: paragraphs, `- ` and `1. ` lists, tables, bold, `code`, links.
  No HTML, no images, no long dashes (—), no `#` headings.
- Tamil: natural spoken Tamil as a friend would teach, in Tamil script, with the technical words in English
  (`load balancer`, `cache`, `index`). Not a stiff literal translation, no Tamil words in English letters. The same
  content as the English, no shorter in meaning.
- `after.en` / `after.ta`: starts with `**Try it**` and 2 or 3 things to do or answer.
- `qa`: 3 to 5 interview questions split by a line `@@`. Each has Q:, A:, TQ:, TA: lines, each on ONE line. Answers are
  real answers of 1 to 4 sentences. Exactly one block is the 30-second answer: a line `30S`, then A: and TA: only.
- No greetings, no "in this lesson", no marketing. Do not name or copy a book, course or company's text.

## A quiz (one per new stage, 6 to 8 questions)
`=== title` (`<Stage name> quiz`), `=== en`, `=== ta`. Format, exactly:
`**1.** Question?` then blank line, then `- A. ...` to `- C.` or `- D.`, and after all questions `### Answers` and
`1. **B.** One sentence why.` Mix the right letters. The same questions and letters in both languages.
- Algorithm lessons show the brute force first (idea, cost, short code), then better, then best, with a table `| Way | Time | Space |`.
  They may have up to 800 words of text.
- The browser runner has no threads, so a block that uses `threading` gets no Run button. `sqlite3` works.

## Not written yet (17 of 169 files)
- Stage 35 Dynamic programming: 35.1.7 Longest common subsequence and edit distance; 35.1.8 Palindrome DP; 35.1.9 Buying and selling
  stocks: states; 35.1.10 Interval DP: matrix chain and burst balloons; 35.1.11 DP on trees; 35.1.12 Bitmask DP; 35.1.13 How to find the
  state and the recurrence in an interview; quiz-35
- Stage 39 Advanced graphs: 39.1.1 Bipartite check and cycle detection; 39.1.2 Strongly connected components; 39.1.3 Bridges and
  articulation points; 39.1.4 Eulerian path; 39.1.5 Maximum flow and minimum cut; quiz-39
- Stage 42 Reliability & operations: 42.1.9 Many regions and disaster recovery; 42.1.10 Security basics: authentication, authorisation,
  encryption; quiz-42

Stage 39 is in `outline.json` and appears in the course once it has a lesson. Take a line out of this list when its file is there.

## Putting them into the course
1. `node apps/web/scripts/add-lessons.mjs`
2. `cd apps/web && node scripts/tag-runnable.mjs ../../services/api/course/course-tracks.json`
3. Run the tests of `services/api`, `apps/web` and `apps/mobile`.
