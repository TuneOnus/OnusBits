import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { CodeBox } from '@/components/CodeBox';
import { Screen } from '@/components/Screen';
import { webOrigin } from '@/features/account/client';
import { type Lab, type Page, minutes, placeOf } from '@/features/course/course';
import { Markdown, Spans } from '@/features/course/Markdown';
import { inline } from '@/features/course/markdown';
import { Quiz } from '@/features/course/Quiz';
import { parseQuiz } from '@/features/course/quiz';
import { Status } from '@/features/course/Status';
import { useCourse, useLesson } from '@/features/course/store';
import { useStudy } from '@/providers/Study';
import { Button, Icon, T, Tap, useUI } from '@/theme/ui';

export default function Lesson() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <Reader key={id} id={id} />;
}
function Reader({ id }: { id: string }) {
  const { ui, green, muted } = useUI();
  const { lessons: done, read, learned, tamil } = useStudy();
  const { value: course } = useCourse();
  const { value: page, failed, retry } = useLesson(id);
  const found = !!page;
  // Kept as the place to continue from only once it could be opened.
  useEffect(() => {
    if (found) read(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [found, id]);
  if (!page)
    return (
      <Screen home="/courses">
        <Status failed={failed} retry={retry} what="This lesson" />
      </Screen>
    );
  const place = course && placeOf(course, id);
  const words = (tamil ? (page.ta ?? page.en) : (page.en ?? page.ta))!;
  const finished = done.includes(id);
  const go = (to: string) => router.replace({ pathname: '/courses/lesson', params: { id: to } });
  return (
    <Screen home="/courses">
      <T size={14} color={green} bold>
        {place?.stage ? place.stage.name + ' · ' : ''}
        {minutes(words)} min read{finished ? ' · Done ✓' : ''}
      </T>
      <T bold size={26}>
        {page.title}
      </T>
      <Content page={page} quiz={id.endsWith('-quiz')} />
      {!!webOrigin && !!course && (
        <Tap
          style={ui.row}
          onPress={() =>
            WebBrowser.openBrowserAsync(`${webOrigin}/courses/${course.id}/${id}`).catch(() => {})
          }
        >
          <Icon name="external-link" size={17} color={muted} />
          <T size={14} color={muted}>
            Open on the website to run the code or ask the tutor
          </T>
        </Tap>
      )}
      {place?.next ? (
        <Button
          title="Done, next lesson"
          onPress={() => {
            learned(id, true);
            go(place.next!.id);
          }}
        />
      ) : (
        !finished && <Button title="Mark as done" onPress={() => learned(id, true)} />
      )}
      {finished && <Button secondary title="Mark as not done" onPress={() => learned(id, false)} />}
      {place?.before && (
        <Tap style={ui.row} onPress={() => go(place.before!.id)}>
          <Icon name="arrow-left" size={18} />
          <T style={ui.fill}>{place.before.title}</T>
        </Tap>
      )}
    </Screen>
  );
}
function Content({ page, quiz }: { page: Page; quiz: boolean }) {
  const { ui, muted, hint } = useUI();
  const { tamil } = useStudy();
  const mine = tamil ? page.ta : page.en;
  // A page that is not written in this language yet still shows, in the other one.
  const written = mine && mine.before !== null;
  const words = written ? mine : ((tamil ? page.en : page.ta) ?? mine!);
  const questions = quiz && words.before ? parseQuiz(words.before) : null;
  return (
    <>
      {!written && (
        <View style={{ ...ui.card, backgroundColor: hint }}>
          <T size={14}>
            {tamil
              ? 'இந்தப் பக்கம் இன்னும் தமிழில் எழுதப்படவில்லை.'
              : 'This page is only written in Tamil so far.'}
          </T>
        </View>
      )}
      {questions ? (
        <Quiz key={String(tamil)} questions={questions} tamil={tamil} />
      ) : (
        words.before && <Markdown>{words.before}</Markdown>
      )}
      {page.lab && <Code lab={page.lab} tamil={tamil} />}
      {words.qa.length > 0 && (
        <T bold size={21}>
          {tamil ? 'Interview கேள்விகள்' : 'Interview questions'}
        </T>
      )}
      {words.qa.map((x, i) => (
        <Answer key={i} {...x} tamil={tamil} />
      ))}
      {!!words.after && <Markdown>{words.after}</Markdown>}
      {!words.before && !words.after && !words.qa.length && <T color={muted}>Nothing here yet.</T>}
    </>
  );
}
function Answer({ q, a, short, tamil }: { q: string; a: string | null; short?: boolean; tamil: boolean }) {
  const { ui, green, muted } = useUI();
  const [open, show] = useState(false);
  return (
    <View style={ui.card}>
      {short && (
        <T size={13} color={green} bold>
          {tamil ? '30 வினாடி பதில்' : '30-second answer'}
        </T>
      )}
      <T bold>
        <Spans spans={inline(q)} />
      </T>
      {a === null ? (
        <T color={muted} size={14}>
          {tamil ? 'இந்தப் பதில் இன்னும் எழுதப்படவில்லை.' : 'This answer is not written yet.'}
        </T>
      ) : (
        <Tap active={open} onPress={() => show(!open)}>
          <T bold color={green} size={14}>
            {open
              ? tamil
                ? 'பதிலை மறை'
                : 'Hide the answer'
              : tamil
                ? 'பதிலைக் காட்டு'
                : 'Answer it aloud, then show the answer'}
          </T>
        </Tap>
      )}
      {open && a !== null && <Markdown>{a}</Markdown>}
    </View>
  );
}
function Code({ lab, tamil }: { lab: Lab; tamil: boolean }) {
  return (
    <>
      <T bold size={21}>
        Code
      </T>
      {!!lab.what[tamil ? 'ta' : 'en'] && <T>{lab.what[tamil ? 'ta' : 'en']}</T>}
      {lab.files.map((f) => (
        <CodeBox key={f.name} title={f.name} code={f.text} />
      ))}
      {!!lab.output && <CodeBox title="Output" code={lab.output} />}
    </>
  );
}
