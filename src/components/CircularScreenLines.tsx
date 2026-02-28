import { useEffect, useRef } from 'react';

type Props = {
  freqDataRef: React.MutableRefObject<Uint8Array>;
  isActive: boolean;
};

const RING_COUNT = 3;
const POINTS_PER_RING = 220;
const SAMPLE_WINDOW = 2;
const RADIUS_SMOOTHING_PASSES = 2;
const TEMPORAL_LERP = 0.18;
const RING_AMPLITUDES = [67, 58, 51];

function sampleSmoothedFrequency(data: Uint8Array, center: number): number {
  const length = data.length;
  if (length === 0) {
    return 0;
  }

  let sum = 0;
  let count = 0;

  for (let offset = -SAMPLE_WINDOW; offset <= SAMPLE_WINDOW; offset += 1) {
    const index = (center + offset + length) % length;
    sum += data[index];
    count += 1;
  }

  return sum / count / 255;
}

function sampleBandEnergy(data: Uint8Array, start: number, length: number): number {
  if (data.length === 0 || length <= 0) {
    return 0;
  }

  let sum = 0;
  for (let i = 0; i < length; i += 1) {
    const index = (start + i) % data.length;
    sum += data[index];
  }

  return sum / length / 255;
}

function smoothCircular(values: number[], passes: number): number[] {
  let source = values.slice();
  let target = new Array<number>(values.length);

  for (let pass = 0; pass < passes; pass += 1) {
    for (let i = 0; i < source.length; i += 1) {
      const prev = source[(i - 1 + source.length) % source.length];
      const curr = source[i];
      const next = source[(i + 1) % source.length];
      target[i] = prev * 0.25 + curr * 0.5 + next * 0.25;
    }
    [source, target] = [target, source];
  }

  return source;
}

export default function CircularScreenLines({ freqDataRef, isActive }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const radiiHistoryRef = useRef<number[][]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    const context = canvas.getContext('2d');
    if (!context) {
      return;
    }

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) {
        return;
      }
      canvas.width = parent.clientWidth;
      canvas.height = parent.clientHeight;
    };

    const drawStaticRings = () => {
      const width = canvas.width;
      const height = canvas.height;
      const centerX = width * 0.5;
      const centerY = height * 0.5;
      const baseRadius = Math.min(width, height) * 0.255;

      context.clearRect(0, 0, width, height);

      for (let ring = 0; ring < RING_COUNT; ring += 1) {
        const ringScale = 1 + ring * 0.24;
        const ringRadius = baseRadius * ringScale;

        context.beginPath();
        context.arc(centerX, centerY, ringRadius, 0, Math.PI * 2);
        context.closePath();

        context.strokeStyle = `rgba(134, 255, 205, ${Math.max(0.1, 0.36 - ring * 0.08)})`;
        context.lineWidth = Math.max(1.15, 2.8 - ring * 0.6);
        context.shadowColor = 'rgba(100, 255, 190, 0.35)';
        context.shadowBlur = 8 + ring * 2;
        context.stroke();
      }
    };

    resize();

    if (!isActive) {
      drawStaticRings();
      const onResize = () => {
        resize();
        drawStaticRings();
      };

      window.addEventListener('resize', onResize);

      return () => {
        window.removeEventListener('resize', onResize);
      };
    }

    const onResize = () => {
      resize();
      context.clearRect(0, 0, canvas.width, canvas.height);
    };

    window.addEventListener('resize', onResize);

    let animationFrame = 0;

    const render = () => {
      const width = canvas.width;
      const height = canvas.height;
      const centerX = width * 0.5;
      const centerY = height * 0.5;
      const baseRadius = Math.min(width, height) * 0.255;
      const frequencyData = freqDataRef.current;
      const dataLength = frequencyData.length;

      context.clearRect(0, 0, width, height);

      if (dataLength > 0) {
        const globalEnergy = sampleBandEnergy(frequencyData, 0, dataLength);

        for (let ring = 0; ring < RING_COUNT; ring += 1) {
          const elapsed = performance.now() * 0.001;
          const ringScale = 1 + ring * 0.24;
          const ringRadius = baseRadius * ringScale;
          const amplitude = RING_AMPLITUDES[ring] / ringScale;
          const strokeAlpha = 0.36 - ring * 0.08;
          const offset = elapsed * (1.15 + ring * 0.32) * dataLength * 0.08;
          const radii = new Array<number>(POINTS_PER_RING);
          const history = radiiHistoryRef.current[ring] ?? new Array<number>(POINTS_PER_RING).fill(ringRadius);
          radiiHistoryRef.current[ring] = history;

          for (let i = 0; i < POINTS_PER_RING; i += 1) {
            const raw = Math.floor((i / POINTS_PER_RING) * dataLength + offset + ring * 17);
            const bin = ((raw % dataLength) + dataLength) % dataLength;
            const local = sampleSmoothedFrequency(frequencyData, bin);
            const blended = Math.min(1, local * 0.58 + globalEnergy * 0.42);
            const target = ringRadius + blended * amplitude;
            history[i] = history[i] + (target - history[i]) * TEMPORAL_LERP;
            radii[i] = history[i];
          }

          const smoothedRadii = smoothCircular(radii, RADIUS_SMOOTHING_PASSES);
          const points = new Array<{ x: number; y: number }>(POINTS_PER_RING);

          for (let i = 0; i < POINTS_PER_RING; i += 1) {
            const angle = (i / POINTS_PER_RING) * Math.PI * 2;
            const dynamicRadius = smoothedRadii[i];
            const x = centerX + Math.cos(angle) * dynamicRadius;
            const y = centerY + Math.sin(angle) * dynamicRadius;
            points[i] = { x, y };
          }

          context.beginPath();
          context.lineJoin = 'round';
          context.lineCap = 'round';
          const startMidX = (points[0].x + points[1].x) * 0.5;
          const startMidY = (points[0].y + points[1].y) * 0.5;
          context.moveTo(startMidX, startMidY);

          for (let i = 1; i <= POINTS_PER_RING; i += 1) {
            const current = points[i % POINTS_PER_RING];
            const next = points[(i + 1) % POINTS_PER_RING];
            const midX = (current.x + next.x) * 0.5;
            const midY = (current.y + next.y) * 0.5;
            context.quadraticCurveTo(current.x, current.y, midX, midY);
          }

          context.closePath();
          context.strokeStyle = `rgba(134, 255, 205, ${Math.max(0.08, strokeAlpha)})`;
          context.lineWidth = Math.max(1.15, 2.8 - ring * 0.6);
          context.shadowColor = 'rgba(100, 255, 190, 0.45)';
          context.shadowBlur = 9 + ring * 3;
          context.stroke();
        }
      }

      animationFrame = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrame);
      context.clearRect(0, 0, canvas.width, canvas.height);
      window.removeEventListener('resize', onResize);
    };
  }, [freqDataRef, isActive]);

  return <canvas ref={canvasRef} className="circular-lines-canvas" aria-hidden="true" />;
}
