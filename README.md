# Audio Oscilloscope Visualizer

A reusable React + `@react-three/fiber` audio visualizer built around a reactive wireframe blob and screen-space oscilloscope rings.

This project is a standalone demo app located in `tests/` and can be published as a reference implementation or extracted into a package.

## Highlights

- Reusable visualizer component: `AudioOscilloscopeVisualizer`.
- External-audio design: the component consumes an `AnalyserNode` and does **not** capture microphone by itself.
- Tunable visuals via props: distortion, rotation speed, mesh resolution, line behavior, halo strength, opacity, and more.
- Idle mode support: static rings + subtle blob motion when audio input is inactive.
- Layered wireframe rendering: distant dark lines are rendered behind near bright lines.

## Attribution and thanks

The core visual idea and parts of the implementation approach in this project are inspired by work from **Filip Zrnzevic**.

- Author page: [https://tympanus.net/codrops/author/filip/](https://tympanus.net/codrops/author/filip/).
- Original article: [Coding a 3D Audio Visualizer with Three.js, GSAP & Web Audio API](https://tympanus.net/codrops/2025/06/18/coding-a-3d-audio-visualizer-with-three-js-gsap-web-audio-api/).

Thank you to Filip Zrnzevic for the original concept and educational material.

## AI-assisted development

This project code was produced with the help of an AI coding agent.

## Why this architecture

The visualizer is intentionally decoupled from microphone ownership:

- `useMicAnalyser` manages microphone permissions and creates the shared `AnalyserNode`.
- `AudioOscilloscopeVisualizer` only reads analyser data.

This allows multiple parts of your app to consume the same audio stream (visualization, VAD, recording, analytics) without each module trying to acquire the microphone independently.

## Tech stack

- React 18
- Three.js + `@react-three/fiber`
- Web Audio API (`AnalyserNode`)
- TypeScript
- Vite

## Quick start

```bash
yarn install
yarn dev
```

Build for production:

```bash
yarn build
yarn preview
```

## Project structure

```text
tests/
  src/
    components/
      AudioOscilloscopeVisualizer.tsx
    hooks/
      useMicAnalyser.ts
    App.tsx
    styles.css
```

## Usage

### 1) Obtain a shared analyser

```tsx
import { useMicAnalyser } from './hooks/useMicAnalyser';

const { start, stop, status, analyser, level } = useMicAnalyser();
const running = status === 'running';
```

### 2) Render the visualizer

```tsx
import AudioOscilloscopeVisualizer from './components/AudioOscilloscopeVisualizer';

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
  backWireOpacity={0.3}
  haloStrength={1}
  lineAmplitude={67}
  lineCount={3}
  linePoints={220}
  lineTemporalSmoothing={0.18}
  lineSpatialSmoothingPasses={2}
  showIdleRings
/>
```

## Component API

`AudioOscilloscopeVisualizerProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `analyser` | `AnalyserNode \| null` | required | External audio analyser source. |
| `isActive` | `boolean` | required | Enables reactive mode. When `false`, visualizer switches to idle behavior. |
| `className` | `string` | `undefined` | Optional wrapper class. |
| `style` | `CSSProperties` | `undefined` | Optional wrapper inline styles. |
| `distortion` | `number` | `1` | Noise-based mesh and halo deformation strength. |
| `rotationSpeed` | `number` | `0.13` | Blob Y-rotation speed while active. |
| `idleRotationSpeed` | `number` | `0.015` | Blob Y-rotation speed while idle. |
| `audioReactivity` | `number` | `1` | Global audio sensitivity multiplier. |
| `meshResolution` | `number` | `3` | Blob icosahedron detail level (0-6 recommended). |
| `haloResolution` | `number` | `72` | Halo sphere segment count. |
| `wireframeOpacity` | `number` | `0.5` | Opacity of near/front mesh lines. |
| `backWireOpacity` | `number` | `0.3` | Opacity of far/back mesh lines. |
| `haloStrength` | `number` | `1` | Halo visibility and audio response intensity. |
| `lineAmplitude` | `number` | `67` | Base radial amplitude of oscilloscope lines. |
| `lineCount` | `number` | `3` | Number of circular line layers. |
| `linePoints` | `number` | `220` | Points per line contour (higher = smoother/more expensive). |
| `lineTemporalSmoothing` | `number` | `0.18` | Frame-to-frame smoothing for line radius updates. |
| `lineSpatialSmoothingPasses` | `number` | `2` | Circular smoothing passes on line geometry. |
| `showIdleRings` | `boolean` | `true` | Draw static rings when inactive. |
| `dpr` | `[number, number]` | `[1, 2]` | Canvas device pixel ratio range. |
| `cameraZ` | `number` | `7.1` | Camera distance on Z axis. |

## Microphone hook API

`useMicAnalyser()` returns:

- `start(): Promise<void>`: request mic access and create `AnalyserNode`.
- `stop(): void`: stop tracks and release resources.
- `status: 'idle' | 'running' | 'error'`.
- `error: string | null`.
- `level: number`: smoothed 0..1 level for UI meters.
- `analyser: AnalyserNode | null`: shared analyser for any consumer.
- `stream: MediaStream | null`: original mic stream if needed by other modules.

## Sharing audio across features

A typical integration pattern:

1. Create one mic session in a parent container.
2. Pass `analyser` to `AudioOscilloscopeVisualizer`.
3. Pass the same `analyser`/`stream` to other subsystems (recording, VAD, speech pipeline, telemetry).

This avoids duplicate permission prompts and race conditions around microphone ownership.

## Performance notes

- Increase performance by lowering `meshResolution`, `haloResolution`, and `linePoints`.
- For mobile devices, use `dpr={[1, 1.5]}`.
- Heavy visual tuning should be validated on low-power GPUs.

## Browser requirements

- Modern browser with Web Audio API and WebGL support.
- Secure context (`https://` or `localhost`) for microphone access.
- User gesture required before starting microphone in most browsers.

## Publishing notes

If you plan to publish this project publicly:

- Review and adjust repository governance files for your organization.
- Consider extracting `AudioOscilloscopeVisualizer` into a dedicated package directory.

## Community and governance

- License: [LICENSE](./LICENSE).
- Contributing guide: [CONTRIBUTING.md](./CONTRIBUTING.md).
- Code of Conduct: [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md).
- Security policy: [SECURITY.md](./SECURITY.md).
- CI workflow: [`.github/workflows/ci.yml`](./.github/workflows/ci.yml).
