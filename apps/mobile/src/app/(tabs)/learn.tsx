import { useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Bookmark, Language } from '@/components/Library';
import { questions, type Question } from '@/features/practice/questions';
import { useStudy } from '@/providers/Study';
import { T, Tap, Button, Icon, useUI } from '@/theme/ui';

// Read when the page is, because the questions may come from the last download.
const readDecks = () => questions
  .filter((q) => q.track === 'tech' || q.track === 'behavior')
  .reduce((groups, q) => {
    const name = q.title.split(' · ')[0];
    const key = q.id.slice(0, q.id.lastIndexOf('/'));
    const deck = groups.get(key) ?? { name, cards: [] };
    deck.cards.push(q);
    return groups.set(key, deck);
  }, new Map<string, { name: string; cards: Question[] }>());

function Cards({ cards, name, exit }: { cards: Question[]; name: string; exit: () => void }) {
  const { ui, muted, green, progress } = useUI();
  const { tamil, finish } = useStudy();
  const [queue, setQueue] = useState(cards);
  const [revealed, show] = useState(false);
  const rated = useRef(false);
  function reveal() {
    rated.current = false;
    show(true);
  }
  const [again, repeat] = useState<Question[]>([]);
  const card = queue[0];
  function rate(known: boolean) {
    if (rated.current) return;
    rated.current = true;
    finish(card.id, known);
    if (!known) repeat([...again, card]);
    setQueue(queue.slice(1));
    show(false);
  }
  if (!card)
    return (
      <View style={ui.card}>
        <T bold size={23}>
          Deck complete
        </T>
        <T>
          {cards.length - again.length} of {cards.length} recalled
        </T>
        {again.length > 0 && (
          <Button
            title="Review missed cards"
            onPress={() => {
              setQueue(again);
              repeat([]);
            }}
          />
        )}
        <Button secondary title="All decks" onPress={exit} />
      </View>
    );
  return (
    <>
      <Tap onPress={exit} style={ui.row}>
        <Icon name="arrow-left" />
        <T bold>All decks</T>
      </Tap>
      <View style={ui.between}>
        <T style={ui.fill} bold size={19}>
          {name}
        </T>
        <T color={muted}>{queue.length} left</T>
      </View>
      <View style={{ ...ui.card, backgroundColor: progress, padding: 20, gap: 18 }}>
        <View style={ui.between}>
          <T bold color={green}>
            FLASHCARD
          </T>
          <Bookmark id={card.id} />
        </View>
        <T size={20}>{tamil ? card.tamil : card.prompt}</T>
        {revealed ? (
          (tamil ? card.reviewTa : card.review).map((point, i) => <T key={i}>• {point}</T>)
        ) : (
          <Button title={tamil ? 'விடையைக் காட்டு' : 'Reveal answer'} onPress={reveal} />
        )}
      </View>
      {revealed && (
        <>
          <T color={muted}>How much did you recall?</T>
          <Button title="I knew it" onPress={() => rate(true)} />
          <Button secondary title="Review again" onPress={() => rate(false)} />
        </>
      )}
      <Tap
        style={ui.row}
        onPress={() => router.push({ pathname: '/interview', params: { id: card.id } })}
      >
        <Icon name="mic" />
        <T bold>Interview me on this</T>
      </Tap>
    </>
  );
}
export default function Learn() {
  const { ui, green, muted } = useUI();
  const [deck, choose] = useState('');
  const [tech, filter] = useState(true);
  const { attempts } = useStudy();
  const [decks] = useState(readDecks);
  const seen = new Set(attempts.map((a) => a.id));
  const current = decks.get(deck);
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={ui.page}>
      <ScrollView key={deck} contentContainerStyle={ui.body}>
        <View style={ui.between}>
          <T bold size={29}>
            Learn
          </T>
          <Language />
        </View>
        {current ? (
          <Cards {...current} exit={() => choose('')} />
        ) : (
          <>
            <Tap onPress={() => router.push('/interview')} style={{ ...ui.card, ...ui.row }}>
              <Icon name="mic" color={green} />
              <View style={ui.fill}>
                <T bold>Voice interview</T>
                <T color={muted} size={14}>
                  Tech talk or behavioral · English or Tamil
                </T>
              </View>
              <Icon name="chevron-right" />
            </Tap>
            <Tap onPress={() => router.push('/resume')} style={{ ...ui.card, ...ui.row }}>
              <Icon name="file-text" color={green} />
              <View style={ui.fill}>
                <T bold>Résumé review</T>
                <T size={14} color={muted}>
                  Check a bullet on this device
                </T>
              </View>
              <Icon name="chevron-right" />
            </Tap>
            <Tap
              onPress={() => router.navigate({ pathname: '/practice', params: { track: 'system' } })}
              style={{ ...ui.card, ...ui.row }}
            >
              <Icon name="server" color={green} />
              <View style={ui.fill}>
                <T bold>System design lab</T>
                <T size={14} color={muted}>
                  Build a request path, then compare
                </T>
              </View>
              <Icon name="chevron-right" />
            </Tap>
            <T bold size={22}>
              Flashcards
            </T>
            <View style={ui.row}>
              {['Tech talk', 'Behavioral'].map((title, i) => (
                <Tap
                  key={title}
                  active={tech === !i}
                  style={{ ...ui.card, flex: 1, borderColor: tech === !i ? green : muted }}
                  onPress={() => filter(!i)}
                >
                  <T bold color={tech === !i ? green : muted}>
                    {title}
                  </T>
                </Tap>
              ))}
            </View>
            {[...decks]
              .filter(([, d]) => (d.cards[0].track === 'tech') === tech)
              .map(([id, d]) => (
                <Tap key={id} onPress={() => choose(id)} style={{ ...ui.row, ...ui.card }}>
                  <View style={ui.fill}>
                    <T bold>{d.name}</T>
                    <T color={muted} size={14}>
                      {d.cards.filter((q) => seen.has(q.id)).length} of {d.cards.length} reviewed
                    </T>
                  </View>
                  <Icon name="chevron-right" />
                </Tap>
              ))}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
