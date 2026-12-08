import { useCallback, useEffect, useRef, useState } from 'react';
import type { SupportedLanguage } from '../types/emergency';
import { TRANSLATIONS } from '../i18n/translations';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike extends Event {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
}

interface SpeechRecognitionLike extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

declare global {
  interface Window {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  }
}

export function useSpeechVoice(language: SupportedLanguage) {
  const SpeechRecConstructor =
    typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : undefined;

  const speechSupported = Boolean(SpeechRecConstructor);
  const ttsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  const [isRecording, setIsRecording] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [micError, setMicError] = useState<'denied' | 'unavailable' | 'error' | null>(
    speechSupported ? null : 'unavailable'
  );
  const [isSpeaking, setIsSpeaking] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const finalCallbackRef = useRef<((chunk: string) => void) | null>(null);

  const stopRecording = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors if already stopped
      }
    }
    setIsRecording(false);
    setInterimTranscript('');
  }, []);

  const startRecording = useCallback(
    (onFinalChunk: (text: string) => void) => {
      if (!SpeechRecConstructor) {
        setMicError('unavailable');
        return false;
      }

      stopRecording();
      setMicError(null);
      finalCallbackRef.current = onFinalChunk;

      try {
        const recognition = new SpeechRecConstructor();
        recognition.lang = TRANSLATIONS[language].speechLocale;
        recognition.continuous = true;
        recognition.interimResults = true;

        recognition.onresult = (event) => {
          let interim = '';
          let finalChunk = '';
          for (let i = event.resultIndex; i < event.results.length; i += 1) {
            const res = event.results[i];
            const text = res[0]?.transcript || '';
            if (res.isFinal) {
              finalChunk += `${text} `;
            } else {
              interim += text;
            }
          }
          setInterimTranscript(interim.trim());
          if (finalChunk.trim() && finalCallbackRef.current) {
            finalCallbackRef.current(finalChunk.trim());
          }
        };

        recognition.onerror = (event) => {
          if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
            setMicError('denied');
          } else if (event.error === 'audio-capture') {
            setMicError('unavailable');
          } else if (event.error !== 'no-speech' && event.error !== 'aborted') {
            setMicError('error');
          }
          setIsRecording(false);
          setInterimTranscript('');
        };

        recognition.onend = () => {
          setIsRecording(false);
          setInterimTranscript('');
        };

        recognitionRef.current = recognition;
        recognition.start();
        setIsRecording(true);
        return true;
      } catch {
        setMicError('unavailable');
        setIsRecording(false);
        return false;
      }
    },
    [SpeechRecConstructor, language, stopRecording]
  );

  const stopSpeaking = useCallback(() => {
    if (!ttsSupported) return;
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
  }, [ttsSupported]);

  const speakText = useCallback(
    (text: string) => {
      if (!ttsSupported || !text.trim()) return;
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      const locale = TRANSLATIONS[language].speechLocale;
      utterance.lang = locale;
      utterance.rate = 0.96;

      const voices = window.speechSynthesis.getVoices();
      const matchedVoice =
        voices.find((v) => v.lang.toLowerCase() === locale.toLowerCase()) ||
        voices.find((v) => v.lang.toLowerCase().startsWith(language));
      if (matchedVoice) {
        utterance.voice = matchedVoice;
      }

      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      setIsSpeaking(true);
      window.speechSynthesis.speak(utterance);
    },
    [language, ttsSupported]
  );

  useEffect(() => {
    return () => {
      stopRecording();
      stopSpeaking();
    };
  }, [stopRecording, stopSpeaking]);

  return {
    speechSupported,
    ttsSupported,
    isRecording,
    interimTranscript,
    micError,
    isSpeaking,
    startRecording,
    stopRecording,
    speakText,
    stopSpeaking,
  };
}
