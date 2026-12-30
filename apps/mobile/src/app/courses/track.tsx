import { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Bar, Row, Screen } from '@/components/Screen';
import { type OneCourse, coursesOf, goOn } from '@/features/course/course';
import { Status } from '@/features/course/Status';
import { useCourse } from '@/features/course/store';
import { useStudy } from '@/providers/Study';
import { Button, Icon, T, Tap, useUI } from '@/theme/ui';

const openLesson = (id: string) => router.push({ pathname: '/courses/lesson', params: { id } });
export default function Track() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { value, failed, retry } = useCourse();
  const course = value && coursesOf(value).find((c) => c.id === id);
  return (
    <Screen home="/courses" title={course?.title}>
      {course ? (
        <Modules course={course} />
      ) : value ? (
        <T>This course is not available now.</T>
      ) : (
        <Status failed={failed} retry={retry} what="This course" />
      )}
    </Screen>
  );
}
function Modules({ course }: { course: OneCourse }) {
  const { ui, muted } = useUI();
  const { lessons: done, reading } = useStudy();
  const next = goOn(course.lessons, done, reading);
  const here = course.stages.find((s) => s.lessons.some((l) => l.id === next?.id)) ?? course.stages[0];
  const [open, show] = useState<number | null>(here.n);
  const read = course.lessons.filter((l) => done.includes(l.id)).length;
  return (
    <>
      <T color={muted}>
        {read} of {course.lessons.length} lessons done
      </T>
      <Bar done={read} of={course.lessons.length} label="Lessons done" />
      {next && (
        <Button
          title={read || next.id === reading ? 'Continue' : 'Start learning'}
          onPress={() => openLesson(next.id)}
        />
      )}
      {course.stages.map((s, i) => (
        <View key={s.n} style={{ gap: 10 }}>
          <Tap
            active={open === s.n}
            onPress={() => show(open === s.n ? null : s.n)}
            style={{ ...ui.between, paddingVertical: 8 }}
          >
            <View style={ui.fill}>
              <T size={13} color={muted}>
                Module {i + 1} · {s.lessons.filter((l) => done.includes(l.id)).length}/{s.lessons.length}
                {s.hold ? ' · On hold' : ''}
              </T>
              <T bold size={19}>
                {s.name}
              </T>
            </View>
            <Icon name={open === s.n ? 'chevron-up' : 'chevron-down'} />
          </Tap>
          {open === s.n &&
            [...s.lessons, ...s.notes].map((l) => (
              <Row
                key={l.id}
                icon={s.notes.includes(l) ? 'file-text' : 'book-open'}
                title={l.title}
                done={done.includes(l.id)}
                onPress={() => openLesson(l.id)}
              />
            ))}
        </View>
      ))}
    </>
  );
}
