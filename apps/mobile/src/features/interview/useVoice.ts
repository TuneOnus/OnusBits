import { useCallback, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { useFocusEffect } from 'expo-router';
import * as Speech from 'expo-speech';
import { recognition } from './recognition';

type State = 'idle' | 'speaking' | 'asking' | 'listening' | 'stopping';
export function useVoice(lang: string, write: (s: string) => void) {
  const [state, set] = useState<State>('idle');
  const [notice, tell] = useState('');
  const run = useRef(0);
  const listening = useRef(false);
  const prefix = useRef('');
  const stop = useCallback(() => {
    run.current++;
    if (listening.current) {
      listening.current = false;
      recognition?.abort();
    }
    Speech.stop().catch(() => {});
    set('idle');
  }, []);
  useFocusEffect(
    useCallback(() => {
      const app = AppState.addEventListener('change', (s) => {
        if (s === 'background') stop();
      });
      const results = recognition?.addListener('result', (event) => {
        if (!listening.current) return;
        const words = event.results[0]?.transcript?.trim();
        if (words) write([prefix.current, words].filter(Boolean).join(' ').slice(0, 4000));
      });
      const end = recognition?.addListener('end', () => {
        if (listening.current) {
          listening.current = false;
          set('idle');
        }
      });
      const error = recognition?.addListener('error', (e) => {
        if (!listening.current) return;
        listening.current = false;
        set('idle');
        tell(
          e.error === 'not-allowed'
            ? 'Microphone access denied. Type your answer or allow access in Settings.'
            : 'Could not capture speech. Try again or type your answer.',
        );
      });
      return () => {
        app.remove();
        results?.remove();
        end?.remove();
        error?.remove();
        stop();
      };
    }, [stop, write]),
  );
  function speak(text: string) {
    if (state === 'speaking') {
      stop();
      return;
    }
    const id = ++run.current;
    tell('');
    const done = () => {
      if (run.current === id) set('idle');
    };
    const failed = () => {
      if (run.current === id) {
        done();
        tell('Playback unavailable. Read the prompt on screen.');
      }
    };
    try {
      if (Platform.OS === 'web' && !globalThis.speechSynthesis) {
        failed();
        return;
      }
      set('speaking');
      Speech.speak(text, { language: lang, onDone: done, onStopped: done, onError: failed });
    } catch {
      failed();
    }
  }
  async function dictate(text: string) {
    if (state === 'listening') {
      set('stopping');
      recognition?.stop();
      return;
    }
    if (state !== 'idle') return;
    tell('');
    const id = ++run.current;
    try {
      if (!recognition?.isRecognitionAvailable()) {
        tell('Speech recognition is unavailable here. Type or use keyboard dictation.');
        return;
      }
      set('asking');
      const granted = Platform.OS === 'web' || (await recognition.requestPermissionsAsync()).granted;
      if (run.current !== id) return;
      if (!granted) {
        tell('Microphone permission was not granted. You can type instead.');
        set('idle');
        return;
      }
      prefix.current = text.trim();
      listening.current = true;
      set('listening');
      recognition.start({ lang, interimResults: true, continuous: false, maxAlternatives: 1 });
    } catch {
      if (id === run.current) {
        stop();
        tell('Cannot start the microphone. You can type instead.');
      }
    }
  }
  return { state, notice, speak, dictate, stop };
}
