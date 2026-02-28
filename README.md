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

The app asks for microphone permission and uses `AnalyserNode` time-domain chunks
(`getByteTimeDomainData`) to drive the center blob oscillogram.
