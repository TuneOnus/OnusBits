import { useState } from 'react';
import { ScrollView, TextInput, View, Keyboard } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Button, T, Tap, Icon, useUI } from '@/theme/ui';
import { reviewBullet } from '@/features/learn/tools';
export default function Resume() {
  const { ui, ink, muted, green, accent, dark } = useUI();
  const [text, write] = useState('');
  const [review, set] = useState(false);
  return (
    <SafeAreaView style={ui.page}>
      <ScrollView contentContainerStyle={ui.body} keyboardShouldPersistTaps="handled">
        <Tap
          style={ui.row}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/learn'))}
        >
          <Icon name="arrow-left" />
          <T bold>Learn</T>
        </Tap>
        <T bold size={26}>
          Résumé review
        </T>
        <T>
          Enter one English bullet without your name or contact details. These local writing checks look
          for common patterns. Your text is never saved or sent.
        </T>
        <TextInput
          accessibilityLabel="Résumé bullet"
          multiline
          maxLength={800}
          textAlignVertical="top"
          keyboardAppearance={dark ? 'dark' : 'light'}
          placeholder="Built a dashboard that…"
          placeholderTextColor={muted}
          style={{ ...ui.card, color: ink, minHeight: 140, fontSize: 17 }}
          value={text}
          onChangeText={(s) => {
            write(s);
            set(false);
          }}
        />
        <View style={ui.between}>
          <T color={muted}>{text.trim() ? text.trim().split(/\s+/).length : 0} words</T>
          <Tap
            onPress={() => {
              write('');
              set(false);
            }}
          >
            <T bold color={accent}>
              Clear
            </T>
          </Tap>
        </View>
        {!!text.trim() && (
          <Button
            title="Check my bullet"
            onPress={() => {
              Keyboard.dismiss();
              set(true);
            }}
          />
        )}
        {review &&
          reviewBullet(text).map(({ label, pass, tip }) => (
            <View key={label} style={ui.card}>
              <View style={ui.row}>
                <Icon name={pass ? 'check-circle' : 'edit-3'} color={pass ? green : accent} />
                <T style={ui.fill} bold>
                  {label}
                </T>
              </View>
              {!pass && <T>{tip}</T>}
            </View>
          ))}
      </ScrollView>
    </SafeAreaView>
  );
}
