import { useCallback, useEffect, useRef, useState } from 'react';

type MicStatus = 'idle' | 'running' | 'error';

type AudioContextLike = typeof AudioContext;

type UseMicAnalyserResult = {
  start: () => Promise<void>;
  stop: () => void;
  status: MicStatus;
  error: string | null;
  level: number;
  audioLevelRef: React.MutableRefObject<number>;
  timeDataRef: React.MutableRefObject<Uint8Array>;
  freqDataRef: React.MutableRefObject<Uint8Array>;
};

const UI_UPDATE_MS = 50;

export function useMicAnalyser(): UseMicAnalyserResult {
  const [status, setStatus] = useState<MicStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [level, setLevel] = useState(0);

  const streamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastUiUpdateRef = useRef(0);
  const smoothedLevelRef = useRef(0);

  const audioLevelRef = useRef(0);
  const timeDataRef = useRef(new Uint8Array(512));
  const freqDataRef = useRef(new Uint8Array(512));

  const stop = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    sourceRef.current?.disconnect();
    sourceRef.current = null;

    analyserRef.current?.disconnect();
    analyserRef.current = null;

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    if (audioContextRef.current) {
      void audioContextRef.current.close();
      audioContextRef.current = null;
    }

    timeDataRef.current.fill(128);
    freqDataRef.current.fill(0);
    smoothedLevelRef.current = 0;
    audioLevelRef.current = 0;
    setLevel(0);
    setStatus('idle');
  }, []);

  const start = useCallback(async () => {
    if (status === 'running') {
      return;
    }

    setError(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      });

      const AudioContextClass: AudioContextLike | undefined =
        window.AudioContext ||
        (window as Window & { webkitAudioContext?: AudioContextLike }).webkitAudioContext;

      if (!AudioContextClass) {
        throw new Error('AudioContext is not supported in this browser.');
      }

      const audioContext = new AudioContextClass();
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 1024;
      analyser.smoothingTimeConstant = 0.85;

      const source = audioContext.createMediaStreamSource(stream);
      source.connect(analyser);

      streamRef.current = stream;
      audioContextRef.current = audioContext;
      analyserRef.current = analyser;
      sourceRef.current = source;

      timeDataRef.current = new Uint8Array(analyser.frequencyBinCount);
      freqDataRef.current = new Uint8Array(analyser.frequencyBinCount);

      const tick = () => {
        const activeAnalyser = analyserRef.current;
        if (!activeAnalyser) {
          return;
        }

        activeAnalyser.getByteTimeDomainData(timeDataRef.current);
        activeAnalyser.getByteFrequencyData(freqDataRef.current);

        let sum = 0;
        const signal = timeDataRef.current;

        for (let i = 0; i < signal.length; i += 1) {
          const centered = (signal[i] - 128) / 128;
          sum += centered * centered;
        }

        const rms = Math.sqrt(sum / signal.length);
        const rawLevel = Math.min(1, rms * 3.5);
        smoothedLevelRef.current = smoothedLevelRef.current * 0.88 + rawLevel * 0.12;
        audioLevelRef.current = smoothedLevelRef.current;

        const now = performance.now();
        if (now - lastUiUpdateRef.current > UI_UPDATE_MS) {
          lastUiUpdateRef.current = now;
          setLevel(audioLevelRef.current);
        }

        rafRef.current = requestAnimationFrame(tick);
      };

      tick();
      setStatus('running');
    } catch (unknownError) {
      stop();
      setStatus('error');
      setError(unknownError instanceof Error ? unknownError.message : 'Unable to start microphone.');
    }
  }, [status, stop]);

  useEffect(() => () => {
    stop();
  }, [stop]);

  return {
    start,
    stop,
    status,
    error,
    level,
    audioLevelRef,
    timeDataRef,
    freqDataRef
  };
}
