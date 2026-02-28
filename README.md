# Audio Oscilloscope Demo

Standalone React + react-three-fiber demo in `tests`.

## Run

```bash
yarn install
yarn dev
```

## Build

```bash
yarn build
```

## Reusable component

Main component: `src/components/AudioOscilloscopeVisualizer.tsx`

It is microphone-agnostic and receives external audio input:

```tsx
<AudioOscilloscopeVisualizer
  analyser={analyser}
  isActive={running}
  distortion={1}
  rotationSpeed={0.13}
  audioReactivity={1}
  meshResolution={3}
  lineAmplitude={67}
/>
```

Microphone capture is handled outside the component by `useMicAnalyser`, so the same `analyser` can be shared with other features in the app.
