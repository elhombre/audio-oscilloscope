import { Canvas } from '@react-three/fiber';

import AudioOscilloscopeBlob from './components/AudioOscilloscopeBlob';
import { useMicAnalyser } from './hooks/useMicAnalyser';

export default function App() {
  const { start, stop, status, error, level, audioLevelRef, timeDataRef } = useMicAnalyser();
  const running = status === 'running';

  return (
    <main className="page">
      <section className="visual-shell" aria-label="audio visualizer">
        <Canvas camera={{ position: [0, 0, 6.6], fov: 52 }} dpr={[1, 2]}>
          <ambientLight intensity={0.35} />
          <pointLight position={[4, 4, 5]} intensity={2.8} color="#78e8ff" />
          <pointLight position={[-4, -2, 4]} intensity={1.8} color="#ff82bc" />
          <AudioOscilloscopeBlob audioLevelRef={audioLevelRef} timeDataRef={timeDataRef} />
        </Canvas>

        {!running ? (
          <div className="overlay">Enable microphone to drive the oscilloscope.</div>
        ) : null}
      </section>

      <section className="controls" aria-label="microphone controls">
        <button
          type="button"
          className="mic-button"
          onClick={running ? stop : () => void start()}
        >
          {running ? 'Stop microphone' : 'Start microphone'}
        </button>

        <div className="meter" aria-hidden="true">
          <span style={{ transform: `scaleX(${Math.max(level, 0.03)})` }} />
        </div>

        {error ? <p className="error">{error}</p> : null}
      </section>
    </main>
  );
}
