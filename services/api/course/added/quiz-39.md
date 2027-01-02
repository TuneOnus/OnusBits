=== title
Advanced graphs quiz
=== en
**1.** When is a graph bipartite?

- A. When it has no cycle at all
- B. When it has no cycle of odd length
- C. When every node has even degree

**2.** Why do directed graphs need three node states for cycle detection?

- A. Reaching a finished node again is not a cycle
- B. To save memory
- C. To count the edges

**3.** What do you get after shrinking every strongly connected component to one node?

- A. A tree
- B. A complete graph
- C. A graph with no directed cycle

**4.** Which test shows that the DFS tree edge u to v is a bridge?

- A. low[v] >= number[u]
- B. low[v] > number[u]
- C. low[u] > number[v]

**5.** An undirected connected graph has exactly two nodes of odd degree. What is true?

- A. It has an Eulerian path that starts at one of them
- B. It has an Eulerian circuit
- C. Neither exists

**6.** What does Hierholzer's method record first?

- A. The start node
- B. The node with the most edges
- C. The node where it gets stuck

**7.** What does the maximum flow equal?

- A. The sum of all capacities
- B. The capacity of the minimum cut
- C. The largest single capacity

**8.** Why does each push also add capacity in the reverse direction?

- A. So that a later path can undo it
- B. To make the graph undirected
- C. To find the shortest path

### Answers

1. **B.** Two colours can alternate exactly when no cycle is odd.
2. **A.** Only an edge into a node on the current path closes a cycle.
3. **C.** A cycle between components would have merged them into one.
4. **B.** The subtree under v has no way up to u or above except that edge.
5. **A.** The two odd nodes are the start and the end.
6. **C.** The record is built from the end of the route and then reversed.
7. **B.** No flow can pass a cut by more than its size, and the method reaches it.
8. **A.** Residual edges let the method reroute earlier flow.
=== ta
**1.** ஒரு graph எப்போ bipartite?

- A. Cycle-ஏ இல்லாதப்போ
- B. Odd நீள cycle இல்லாதப்போ
- C. எல்லா node-க்கும் even degree இருக்கும்போது

**2.** Directed graph-ல cycle கண்டுபிடிக்க ஏன் மூணு node state?

- A. முடிஞ்ச node-க்கு மறுபடி போறது cycle இல்ல
- B. Memory மிச்சம் பண்ண
- C. Edge-களை எண்ண

**3.** ஒவ்வொரு strongly connected component-ஐயும் ஒரு node-ஆ சுருக்கினா என்ன கிடைக்கும்?

- A. ஒரு tree
- B. Complete graph
- C. Directed cycle இல்லாத graph

**4.** DFS tree edge u-v bridge-ன்னு எந்த test சொல்லும்?

- A. low[v] >= number[u]
- B. low[v] > number[u]
- C. low[u] > number[v]

**5.** Undirected connected graph-ல சரியா ரெண்டு node-க்கு odd degree. எது உண்மை?

- A. அதுல ஒண்ணுல ஆரம்பிக்கிற Eulerian path இருக்கு
- B. Eulerian circuit இருக்கு
- C. ரெண்டும் இல்ல

**6.** Hierholzer முதல்ல எதை பதியும்?

- A. Start node
- B. அதிக edge உள்ள node
- C. மாட்டிக்கிற node

**7.** Maximum flow எதுக்கு சமம்?

- A. எல்லா capacity-யோட கூட்டல்
- B. Minimum cut-ஓட capacity
- C. பெரிய ஒற்றை capacity

**8.** ஒவ்வொரு push-லயும் எதிர் திசையில ஏன் capacity சேர்க்கிறோம்?

- A. பின்னாடி ஒரு path அதை திரும்ப பெற
- B. Graph-ஐ undirected ஆக்க
- C. குறைஞ்ச path கண்டுபிடிக்க

### Answers

1. **B.** Odd cycle இல்லன்னா மட்டும் தான் ரெண்டு colour மாறி மாறி வர முடியும்.
2. **A.** இப்போதைய path-ல உள்ள node-க்கு போற edge தான் cycle-ஐ முடிக்கும்.
3. **C.** Component-களுக்கு நடுவுல cycle இருந்தா அவை ஒண்ணாகியிருக்கும்.
4. **B.** அந்த edge தவிர v-க்கு கீழ இருந்து u-வுக்கோ மேலயோ போக வழி இல்ல.
5. **A.** அந்த ரெண்டு odd node தான் start-உம் end-உம்.
6. **C.** பதிவு route-ஓட கடைசியில இருந்து உருவாகி, அப்புறம் திருப்பப்படுது.
7. **B.** எந்த flow-உம் cut அளவை தாண்ட முடியாது, இந்த method அதை எட்டுது.
8. **A.** Residual edge முன்னாடி அனுப்பின flow-ஐ வேற வழியில திருப்ப விடுது.
