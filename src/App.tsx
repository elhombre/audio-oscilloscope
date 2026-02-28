import AudioOscilloscopeVisualizer from './components/AudioOscilloscopeVisualizer';
import { useMicAnalyser } from './hooks/useMicAnalyser';

export default function App() {
  const { start, stop, status, error, level, analyser } = useMicAnalyser();
  const running = status === 'running';

  return (
    <main className="page">
      <section className="visual-shell" aria-label="audio visualizer">
        <AudioOscilloscopeVisualizer
          analyser={analyser}
          isActive={running}
          distortion={1}
          rotationSpeed={0.13}
          idleRotationSpeed={0.015}
          audioReactivity={1}
          meshResolution={3}
          haloResolution={72}
          wireframeOpacity={0.5}
          haloStrength={1}
          lineAmplitude={67}
          lineCount={3}
          linePoints={220}
          lineTemporalSmoothing={0.18}
          lineSpatialSmoothingPasses={2}
          showIdleRings
        />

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
