import { useState } from 'react';
import { Keyboard, ScrollView, TextInput, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Button, T, Tap, Icon, useUI } from '@/theme/ui';
import { accountEnabled, request } from '@/features/account/client';
import { sync } from '@/features/account/sync';
import { useStudy } from '@/providers/Study';
import type { Remote } from '@/features/account/history';

const labels = { login: 'Sign in', register: 'Create account', reset: 'Reset password' };
type Action = keyof typeof labels;
type Response = { username?: string; recovery?: string; enabled?: boolean; ok?: boolean };
export default function Account() {
  const { ui, ink, green, muted, accent, dark } = useUI();
  const { owner, switchProfile, attempts, merge } = useStudy();
  const [mode, choose] = useState<Action>('login');
  const [username, name] = useState('');
  const [password, secret] = useState('');
  const [code, recover] = useState('');
  const [busy, wait] = useState(false);
  const [message, notify] = useState('');
  const [error, fail] = useState('');
  const [recovery, display] = useState('');
  const [web, history] = useState<Remote[]>([]);
  const input = { ...ui.card, color: ink, fontSize: 16 };
  async function perform(run: () => Promise<void>) {
    if (busy) return;
    Keyboard.dismiss();
    wait(true);
    fail('');
    notify('');
    try {
      await run();
    } catch (e) {
      fail(e instanceof Error ? e.message : 'Try again.');
    } finally {
      wait(false);
    }
  }
  async function connect() {
    const me = await request<Response>('me');
    if (!me.enabled) throw Error('Accounts are disabled on this server.');
    if (!me.username) throw Error('No active session. Sign in with your password.');
    if (username.trim() && me.username !== username.trim().toLowerCase())
      throw Error('The current session belongs to another account.');
    await switchProfile(me.username);
    name('');
    secret('');
    recover('');
    history([]);
    choose('login');
  }
  async function submit() {
    if (!username.trim() || !password || (mode === 'reset' && !code.trim()))
      throw Error('Fill in all fields.');
    const data = await request<Response>(mode, {
      username,
      password,
      ...(mode === 'reset' ? { code } : {}),
    });
    secret('');
    recover('');
    if (data.recovery) {
      display(data.recovery);
      return;
    }
    await connect();
  }
  async function synchronize() {
    const entries = await sync(owner, attempts);
    merge(entries);
    history(entries.filter((e) => e.kind !== 'mobile').slice(0, 6));
    notify('Mobile rounds synced. Bookmarks and notes stay on this device.');
  }
  async function logout() {
    const result = await request<Response>('logout', {});
    if (!result.ok) throw Error('Could not confirm sign out.');
    await switchProfile('');
    history([]);
    change('login');
  }
  function change(action: Action) {
    choose(action);
    secret('');
    recover('');
    fail('');
    notify('');
  }
  return (
    <SafeAreaView style={ui.page}>
      <ScrollView contentContainerStyle={ui.body} keyboardShouldPersistTaps="handled">
        <Tap style={ui.row} onPress={() => router.replace('/progress')}>
          <Icon name="arrow-left" />
          <T bold>Progress</T>
        </Tap>
        <T size={27} bold>
          Account & sync
        </T>
        {!accountEnabled ? (
          <View style={ui.card}>
            <T bold>Offline practice</T>
            <T>
              This build has no connected account server. Practice, saved questions and progress are
              available locally.
            </T>
          </View>
        ) : owner ? (
          <>
            <View style={ui.card}>
              <T bold size={21}>
                {owner}
              </T>
              <T>
                Sync uploads your signed-in practice results and downloads your mobile rounds. Guest
                history stays separate.
              </T>
            </View>
            {!busy && (
              <>
                <Button title="Sync now" onPress={() => perform(synchronize)} />
                <Button secondary title="Sign out" onPress={() => perform(logout)} />
              </>
            )}
            {web.length > 0 && (
              <>
                <T bold size={19}>
                  Recent web rounds
                </T>
                {web.map((e) => (
                  <View key={e.id} style={ui.card}>
                    <T bold>{e.title}</T>
                    <T>
                      {new Date(e.at).toLocaleDateString()} ·{' '}
                      {e.score === null ? 'Unscored' : e.score + ' / 100'}
                    </T>
                  </View>
                ))}
              </>
            )}
          </>
        ) : recovery ? (
          <View style={ui.card}>
            <T bold>Save your recovery code</T>
            <Text selectable style={{ color: ink, fontSize: 18 }}>
              {recovery}
            </Text>
            <T>Keep this somewhere private. It is shown once and replaces your previous code.</T>
            {!busy && (
              <Button
                title="I saved it"
                onPress={() => {
                  display('');
                  if (mode === 'register') perform(connect);
                  else change('login');
                }}
              />
            )}
          </View>
        ) : (
          <>
            <T>
              Sign in to keep account practice separate from guest results. Use Sync now to exchange
              results.
            </T>
            <T bold size={19}>
              {labels[mode]}
            </T>
            <TextInput
              accessibilityLabel="Username"
              placeholder="Username"
              placeholderTextColor={muted}
              keyboardAppearance={dark ? 'dark' : 'light'}
              autoCapitalize="none"
              autoCorrect={false}
              editable={!busy}
              value={username}
              onChangeText={name}
              style={input}
            />
            {mode === 'reset' && (
              <TextInput
                accessibilityLabel="Recovery code"
                autoCorrect={false}
                placeholder="Recovery code"
                placeholderTextColor={muted}
                value={code}
                editable={!busy}
                onChangeText={recover}
                style={input}
              />
            )}
            <TextInput
              accessibilityLabel="Password"
              autoCapitalize="none"
              autoCorrect={false}
              secureTextEntry
              placeholder={mode === 'login' ? 'Password' : 'New password · at least 8 characters'}
              placeholderTextColor={muted}
              keyboardAppearance={dark ? 'dark' : 'light'}
              editable={!busy}
              value={password}
              onChangeText={secret}
              style={input}
            />
            {!busy && (
              <>
                <Button title={labels[mode]} onPress={() => perform(submit)} />
                {mode === 'login' && (
                  <Button secondary title="Resume session" onPress={() => perform(connect)} />
                )}
                {(Object.keys(labels) as Action[])
                  .filter((k) => k !== mode)
                  .map((k) => (
                    <Tap key={k} style={{ padding: 8 }} onPress={() => change(k)}>
                      <T bold color={green}>
                        {labels[k]}
                      </T>
                    </Tap>
                  ))}
              </>
            )}
          </>
        )}
        {busy && <T>Connecting…</T>}
        {!!message && <T color={green}>{message}</T>}
        {!!error && <T color={accent}>{error}</T>}
      </ScrollView>
    </SafeAreaView>
  );
}
