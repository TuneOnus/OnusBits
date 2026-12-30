import { useCallback, useEffect, useState } from 'react';
import { Keyboard, Text, TextInput, View } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import Constants from 'expo-constants';
import { confirmLoss, Screen } from '@/components/Screen';
import { accountEnabled, request, webOrigin } from '@/features/account/client';
import type { Remote } from '@/features/account/history';
import { sync } from '@/features/account/sync';
import { useStudy } from '@/providers/Study';
import { Button, Icon, T, Tap, useUI } from '@/theme/ui';

const labels = { login: 'Sign in', register: 'Create account', reset: 'Reset password' };
type Action = keyof typeof labels;
type Response = { username?: string; recovery?: string; enabled?: boolean; ok?: boolean };
const site = webOrigin || 'https://bits.tuneonus.com';

/** Runs one request at a time and says how it ended. */
function useRequest() {
  const [busy, wait] = useState(false);
  const [message, notify] = useState('');
  const [error, fail] = useState('');
  async function perform(run: () => Promise<string | void>) {
    if (busy) return;
    Keyboard.dismiss();
    wait(true);
    fail('');
    notify('');
    try {
      notify((await run()) || '');
    } catch (e) {
      fail(e instanceof Error ? e.message : 'Try again.');
    } finally {
      wait(false);
    }
  }
  const clear = () => {
    fail('');
    notify('');
  };
  return { busy, message, error, perform, clear };
}
type Run = ReturnType<typeof useRequest>['perform'];

export default function Account() {
  const { owner } = useStudy();
  const { ui, green, accent, muted } = useUI();
  const { busy, message, error, perform, clear } = useRequest();
  const [recovery, display] = useState('');
  return (
    <Screen home="/progress" title="Account & sync">
      {!accountEnabled ? (
        <View style={ui.card}>
          <T bold>Offline practice</T>
          <T>
            This build has no connected account server. Practice, saved questions and progress are
            available locally.
          </T>
        </View>
      ) : recovery ? (
        <Recovery code={recovery} done={() => display('')} />
      ) : owner ? (
        <SignedIn key={owner} owner={owner} busy={busy} perform={perform} display={display} />
      ) : (
        <SignIn busy={busy} perform={perform} clear={clear} display={display} />
      )}
      <View accessibilityLiveRegion="polite" style={{ gap: 6 }}>
        {busy && <T>Connecting…</T>}
        {!!message && <T color={green}>{message}</T>}
        {!!error && <T color={accent}>{error}</T>}
      </View>
      <View style={{ ...ui.row, flexWrap: 'wrap', gap: 18 }}>
        {['privacy', 'terms'].map((page) => (
          <Tap
            key={page}
            style={{ paddingVertical: 8 }}
            onPress={() => WebBrowser.openBrowserAsync(site + '/' + page).catch(() => {})}
          >
            <T size={14} color={muted}>
              {page === 'privacy' ? 'Privacy' : 'Terms'} ↗
            </T>
          </Tap>
        ))}
        <T size={14} color={muted}>
          Version {Constants.expoConfig?.version ?? '1'}
        </T>
      </View>
    </Screen>
  );
}

function Recovery({ code, done }: { code: string; done: () => void }) {
  const { ui, ink } = useUI();
  return (
    <View style={ui.card}>
      <T bold>Save your recovery code</T>
      <Text selectable style={{ color: ink, fontSize: 18 }}>
        {code}
      </Text>
      <T>
        Keep this somewhere private. It is shown once, replaces your previous code, and is the only way
        back in if you forget your password.
      </T>
      <Button title="I saved it" onPress={done} />
    </View>
  );
}

function Field({
  label,
  value,
  write,
  secret = false,
  busy,
}: {
  label: string;
  value: string;
  write: (v: string) => void;
  secret?: boolean;
  busy: boolean;
}) {
  const { ui, ink, muted, dark } = useUI();
  const [shown, show] = useState(false);
  return (
    <View style={{ ...ui.card, ...ui.row, paddingVertical: 4 }}>
      <TextInput
        accessibilityLabel={label}
        placeholder={label}
        placeholderTextColor={muted}
        keyboardAppearance={dark ? 'dark' : 'light'}
        autoCapitalize="none"
        autoCorrect={false}
        secureTextEntry={secret && !shown}
        editable={!busy}
        value={value}
        onChangeText={write}
        style={{ flex: 1, height: 46, fontSize: 16, color: ink }}
      />
      {secret && (
        <Tap label={shown ? 'Hide password' : 'Show password'} onPress={() => show(!shown)}>
          <Icon name={shown ? 'eye-off' : 'eye'} color={muted} />
        </Tap>
      )}
    </View>
  );
}

function SignIn({
  busy,
  perform,
  clear,
  display,
}: {
  busy: boolean;
  perform: Run;
  clear: () => void;
  display: (code: string) => void;
}) {
  const { ui, green, muted } = useUI();
  const { switchProfile } = useStudy();
  const [mode, choose] = useState<Action>('login');
  const [username, name] = useState('');
  const [password, secret] = useState('');
  const [code, recover] = useState('');
  function change(action: Action) {
    choose(action);
    secret('');
    recover('');
    clear();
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
    if (mode === 'reset') {
      choose('login');
      if (data.recovery) display(data.recovery);
      return 'Password changed. Sign in with the new one.';
    }
    // Shown whatever happens next, because the server gives it only once.
    if (data.recovery) display(data.recovery);
    // Asked again, because only the server knows whether the session was kept.
    const me = await request<Response>('me');
    if (!me.enabled) throw Error('Accounts are disabled on this server.');
    if (me.username !== username.trim().toLowerCase())
      throw Error('Your sign-in was not kept. Try again.');
    await switchProfile(me.username);
  }
  return (
    <>
      <T>
        Your results on every device where you sign in. No email or phone needed. You can practise
        without an account too.
      </T>
      <T bold size={19}>
        {labels[mode]}
      </T>
      <Field label="Username" value={username} write={name} busy={busy} />
      {mode === 'register' && (
        <T size={14} color={muted}>
          4 to 30 letters, digits or _, starting with a letter.
        </T>
      )}
      {mode === 'reset' && <Field label="Recovery code" value={code} write={recover} busy={busy} />}
      <Field
        secret
        label={mode === 'login' ? 'Password' : 'New password · at least 8 characters'}
        value={password}
        write={secret}
        busy={busy}
      />
      {!busy && (
        <>
          <Button title={labels[mode]} onPress={() => perform(submit)} />
          <View style={{ ...ui.row, flexWrap: 'wrap', gap: 18 }}>
            {(Object.keys(labels) as Action[])
              .filter((k) => k !== mode)
              .map((k) => (
                <Tap key={k} style={{ paddingVertical: 8 }} onPress={() => change(k)}>
                  <T bold color={green}>
                    {k === 'reset' ? 'I forgot my password' : labels[k]}
                  </T>
                </Tap>
              ))}
          </View>
        </>
      )}
    </>
  );
}

function SignedIn({
  owner,
  busy,
  perform,
  display,
}: {
  owner: string;
  busy: boolean;
  perform: Run;
  display: (code: string) => void;
}) {
  const { ui, green, muted } = useUI();
  const { attempts, merge, switchProfile, forget, guestRounds, addGuest } = useStudy();
  const [web, history] = useState<Remote[]>([]);
  const [guest, count] = useState(0);
  const [password, secret] = useState('');
  const [manage, open] = useState(false);
  const recount = useCallback(() => {
    guestRounds().then(count, () => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(recount, [recount]);
  async function synchronize() {
    const entries = await sync(owner, attempts);
    merge(entries, owner);
    history(entries.filter((e) => e.kind !== 'mobile').slice(0, 6));
    return 'Everything is up to date.';
  }
  async function logout() {
    const result = await request<Response>('logout', {});
    if (!result.ok) throw Error('Could not confirm sign out.');
    await switchProfile('');
  }
  async function newCode() {
    if (!password) throw Error('Enter your password first.');
    const { recovery } = await request<Response>('recovery', { password });
    secret('');
    if (recovery) display(recovery);
  }
  async function remove() {
    const result = await request<Response>('delete', { password });
    if (!result.ok) throw Error('Could not confirm that the account was deleted.');
    await forget(owner);
    return 'Your account and its rounds were deleted.';
  }
  return (
    <>
      <View style={ui.card}>
        <T bold size={21}>
          {owner}
        </T>
        <T>
          Rounds are saved to your account by themselves, and come back on your other devices. Bookmarks,
          lessons and notes stay on this device.
        </T>
      </View>
      {guest > 0 && (
        <View style={{ ...ui.card, borderColor: green }}>
          <T>
            This device has {guest} {guest === 1 ? 'round' : 'rounds'} done without an account. If they
            are yours, you can add them.
          </T>
          {!busy && (
            <Button
              secondary
              title="Add to my account"
              onPress={() =>
                perform(async () => {
                  await addGuest();
                  recount();
                  return 'Added. They are saved to your account next.';
                })
              }
            />
          )}
        </View>
      )}
      {!busy && (
        <>
          <Button title="Sync now" onPress={() => perform(synchronize)} />
          <Button secondary title="Sign out" onPress={() => perform(logout)} />
          <Tap onPress={() => switchProfile('')} style={{ paddingVertical: 6 }}>
            <T color={muted} size={14}>
              Session ended? Sign in again. Your rounds stay here.
            </T>
          </Tap>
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
      <Tap active={manage} onPress={() => open(!manage)} style={{ ...ui.between, paddingVertical: 8 }}>
        <T bold>Recovery code and deletion</T>
        <Icon name={manage ? 'chevron-up' : 'chevron-down'} />
      </Tap>
      {manage && (
        <>
          <Field secret label="Your password" value={password} write={secret} busy={busy} />
          {!busy && (
            <>
              <Button secondary title="Make a new recovery code" onPress={() => perform(newCode)} />
              <Button
                secondary
                title="Delete my account"
                onPress={() =>
                  password
                    ? confirmLoss(
                        'Delete your account?',
                        'The account and every round saved in it are removed at once and cannot be brought back.',
                        'Delete',
                        () => perform(remove),
                      )
                    : perform(async () => {
                        throw Error('Enter your password first.');
                      })
                }
              />
            </>
          )}
        </>
      )}
    </>
  );
}
