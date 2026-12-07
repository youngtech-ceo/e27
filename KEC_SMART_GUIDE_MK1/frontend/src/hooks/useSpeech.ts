import { useCallback, useEffect, useRef, useState } from 'react';
import { SupportedLanguage } from '../utils/types';

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

function pickNaturalBrowserVoice(
  voices: SpeechSynthesisVoice[],
  lang: SupportedLanguage
): SpeechSynthesisVoice | undefined {
  const prefix = lang === 'ta' ? 'ta' : 'en';
  const candidates = voices.filter((v) => v.lang.toLowerCase().startsWith(prefix));
  const pool = candidates.length > 0 ? candidates : voices;

  const preferredPatterns = [
    /natural/i,
    /online/i,
    /neural/i,
    /aria/i,
    /jenny/i,
    /google/i,
    /samantha/i,
  ];

  for (const pattern of preferredPatterns) {
    const match = pool.find((v) => pattern.test(v.name));
    if (match) return match;
  }
  return pool[0];
}

export function useSpeech(language: SupportedLanguage) {
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechError, setSpeechError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const speakRequestIdRef = useRef(0);

  const speechRecognitionSupported =
    typeof window !== 'undefined' &&
    Boolean(
      (window as unknown as { SpeechRecognition?: SpeechRecognitionCtor }).SpeechRecognition ||
        (window as unknown as { webkitSpeechRecognition?: SpeechRecognitionCtor })
          .webkitSpeechRecognition
    );

  const speechSynthesisSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  const cleanupAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = '';
      audioRef.current = null;
    }
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      cleanupAudio();
      if (speechSynthesisSupported) {
        window.speechSynthesis.cancel();
      }
    };
  }, [cleanupAudio, speechSynthesisSupported]);

  const stopSpeaking = useCallback(() => {
    speakRequestIdRef.current += 1;
    cleanupAudio();
    if (speechSynthesisSupported) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, [cleanupAudio, speechSynthesisSupported]);

  const speakBrowserFallback = useCallback(
    (cleanText: string, targetLang: SupportedLanguage) => {
      if (!speechSynthesisSupported) return;
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.lang = targetLang === 'ta' ? 'ta-IN' : 'en-US';
      const voices = window.speechSynthesis.getVoices();
      const chosen = pickNaturalBrowserVoice(voices, targetLang);
      if (chosen) utterance.voice = chosen;
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utterance);
    },
    [speechSynthesisSupported]
  );

  const speak = useCallback(
    (text: string, langOverride?: SupportedLanguage) => {
      const cleanText = text.replace(/[*_`#]/g, '').trim();
      if (!cleanText) return;

      const targetLang = langOverride ?? language;
      const reqId = ++speakRequestIdRef.current;

      cleanupAudio();
      if (speechSynthesisSupported) {
        window.speechSynthesis.cancel();
      }

      void (async () => {
        try {
          const resp = await fetch('/api/tts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: cleanText, language: targetLang }),
          });

          if (reqId !== speakRequestIdRef.current) return;

          if (resp.ok) {
            const blob = await resp.blob();
            if (reqId !== speakRequestIdRef.current) return;
            const url = URL.createObjectURL(blob);
            audioUrlRef.current = url;
            const audio = new Audio(url);
            audioRef.current = audio;
            audio.onplay = () => setIsSpeaking(true);
            audio.onended = () => {
              setIsSpeaking(false);
              cleanupAudio();
            };
            audio.onerror = () => {
              setIsSpeaking(false);
              cleanupAudio();
              speakBrowserFallback(cleanText, targetLang);
            };
            setIsSpeaking(true);
            await audio.play();
            return;
          }
        } catch {
          // Fall back cleanly to selected natural browser voice
        }

        if (reqId === speakRequestIdRef.current) {
          speakBrowserFallback(cleanText, targetLang);
        }
      })();
    },
    [cleanupAudio, language, speakBrowserFallback, speechSynthesisSupported]
  );

  const startListening = useCallback(
    (onTranscript: (transcript: string) => void) => {
      setSpeechError(null);
      if (!speechRecognitionSupported) {
        setSpeechError(
          'Browser SpeechRecognition is unavailable here. Use the text question input below.'
        );
        return;
      }

      const Ctor =
        (window as unknown as { SpeechRecognition?: SpeechRecognitionCtor }).SpeechRecognition ||
        (window as unknown as { webkitSpeechRecognition?: SpeechRecognitionCtor })
          .webkitSpeechRecognition;

      if (!Ctor) return;

      try {
        recognitionRef.current?.stop();
        const recognition = new Ctor();
        recognition.lang = language === 'ta' ? 'ta-IN' : 'en-IN';
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;
        recognition.continuous = false;

        recognition.onresult = (event) => {
          const transcript = event.results?.[0]?.[0]?.transcript ?? '';
          setIsListening(false);
          if (transcript.trim()) {
            onTranscript(transcript.trim());
          }
        };

        recognition.onerror = (event) => {
          setIsListening(false);
          setSpeechError(`Microphone/speech error: ${event.error}`);
        };

        recognition.onend = () => {
          setIsListening(false);
        };

        recognitionRef.current = recognition;
        setIsListening(true);
        recognition.start();
      } catch (err) {
        setIsListening(false);
        setSpeechError(err instanceof Error ? err.message : 'Unable to start speech recognition.');
      }
    },
    [language, speechRecognitionSupported]
  );

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    setIsListening(false);
  }, []);

  return {
    speechRecognitionSupported,
    speechSynthesisSupported,
    isListening,
    isSpeaking,
    speechError,
    speak,
    stopSpeaking,
    startListening,
    stopListening,
  };
}
