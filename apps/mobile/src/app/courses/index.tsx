import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Bar, Row, Screen } from '@/components/Screen';
import { coursesOf } from '@/features/course/course';
import { Status } from '@/features/course/Status';
import { useCourse } from '@/features/course/store';
import { useStudy } from '@/providers/Study';
import { Button, Icon, T, Tap, useUI } from '@/theme/ui';

const openLesson = (id: string) => router.push({ pathname: '/courses/lesson', params: { id } });
export default function Courses() {
  const { ui, ink, muted, dark } = useUI();
  const { lessons: done, reading } = useStudy();
  const { value: course, failed, retry } = useCourse();
  const [query, search] = useState('');
  const courses = course ? coursesOf(course) : [];
  const lessons = courses.flatMap((c) => c.lessons);
  const last = lessons.find((l) => l.id === reading);
  const words = query.trim().toLowerCase();
  const found = words ? lessons.filter((l) => l.title.toLowerCase().includes(words)) : [];
  return (
    <Screen home="/learn" title="Courses">
      {!course ? (
        <Status failed={failed} retry={retry} what="Courses" />
      ) : (
        <>
          <T color={muted}>
            {courses.length} {courses.length === 1 ? 'course' : 'courses'} · {lessons.length} lessons ·
            English + தமிழ்
          </T>
          {last && <Button title={'Continue: ' + last.title} onPress={() => openLesson(last.id)} />}
          <View style={{ ...ui.card, ...ui.row, paddingVertical: 4 }}>
            <Icon name="search" color={muted} />
            <TextInput
              accessibilityLabel="Find a lesson"
              keyboardAppearance={dark ? 'dark' : 'light'}
              placeholder="Find a lesson in any course"
              placeholderTextColor={muted}
              value={query}
              onChangeText={search}
              style={{ flex: 1, height: 40, fontSize: 16, color: ink, fontFamily: 'Regular' }}
            />
          </View>
          {words ? (
            <>
              <T color={muted} size={14}>
                {found.length} {found.length === 1 ? 'lesson' : 'lessons'}
                {found.length > 40 && ', the first 40 shown'}
              </T>
              {found.slice(0, 40).map((l) => (
                <Row
                  key={l.id}
                  icon="book-open"
                  title={l.title}
                  done={done.includes(l.id)}
                  onPress={() => openLesson(l.id)}
                />
              ))}
            </>
          ) : (
            courses.map((c) => {
              const read = c.lessons.filter((l) => done.includes(l.id)).length;
              return (
                <Tap
                  key={c.id}
                  style={ui.card}
                  onPress={() => router.push({ pathname: '/courses/track', params: { id: c.id } })}
                >
                  <View style={ui.between}>
                    <T bold size={18} style={ui.fill}>
                      {c.title}
                    </T>
                    <Icon name="chevron-right" color={muted} />
                  </View>
                  <T size={14} color={muted}>
                    {read ? `${read} of ` : ''}
                    {c.lessons.length} lessons{read ? ' done' : ''}
                  </T>
                  <Bar done={read} of={c.lessons.length} label={c.title + ': lessons done'} />
                </Tap>
              );
            })
          )}
        </>
      )}
    </Screen>
  );
}
