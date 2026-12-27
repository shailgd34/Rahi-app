import { useEffect, useRef } from 'react';

interface DottedGlobeBackdropProps {
  disableMotion?: boolean;
}

type Polygon = ReadonlyArray<readonly [number, number]>;

// Simplified continent outlines [longitude, latitude] in degrees for crisp halftone dot projection
const CONTINENT_POLYGONS: ReadonlyArray<Polygon> = [
  // North America
  [
    [-168, 65], [-162, 58], [-152, 60], [-140, 60], [-130, 54], [-125, 49],
    [-124, 41], [-117, 32], [-110, 24], [-105, 20], [-95, 16], [-88, 15],
    [-84, 10], [-78, 9], [-83, 21], [-80, 26], [-81, 31], [-75, 36],
    [-70, 42], [-66, 45], [-60, 47], [-54, 47], [-60, 54], [-64, 60],
    [-76, 63], [-85, 68], [-98, 70], [-118, 72], [-140, 70], [-158, 71],
  ],
  // Greenland
  [
    [-52, 60], [-42, 60], [-32, 68], [-20, 74], [-22, 81], [-42, 83],
    [-62, 80], [-70, 76], [-56, 70],
  ],
  // South America
  [
    [-78, 9], [-72, 11], [-62, 10], [-52, 5], [-46, 0], [-36, -5],
    [-35, -10], [-39, -16], [-41, -22], [-48, -28], [-54, -34], [-62, -40],
    [-66, -47], [-69, -54], [-74, -52], [-74, -42], [-71, -32], [-71, -20],
    [-77, -12], [-81, -4],
  ],
  // Africa
  [
    [-17, 15], [-16, 23], [-10, 32], [-5, 36], [10, 37], [15, 33],
    [25, 32], [33, 31], [38, 22], [43, 12], [51, 12], [48, 2],
    [41, -3], [40, -14], [35, -24], [28, -33], [19, -35], [15, -28],
    [13, -16], [11, -5], [9, 4], [2, 6], [-8, 5], [-14, 9],
  ],
  // Europe
  [
    [-9, 37], [-9, 43], [-2, 44], [-5, 48], [2, 51], [8, 54],
    [5, 60], [12, 66], [22, 71], [32, 70], [44, 67], [58, 69],
    [58, 54], [44, 47], [38, 45], [29, 41], [24, 38], [16, 38],
    [12, 43], [5, 43], [-4, 37],
  ],
  // Asia + India
  [
    [28, 41], [38, 44], [52, 46], [59, 55], [60, 69], [75, 73],
    [104, 77], [135, 72], [168, 66], [176, 65], [162, 58], [152, 52],
    [142, 50], [136, 43], [128, 36], [122, 31], [118, 24], [109, 20],
    [108, 12], [104, 2], [98, 8], [96, 16], [90, 22], [84, 17],
    [80, 9], [77, 8], [73, 19], [68, 23], [60, 25], [56, 26],
    [50, 29], [43, 13], [36, 28], [35, 34], [28, 37],
  ],
  // Australia
  [
    [114, -22], [122, -17], [131, -12], [138, -15], [142, -11], [146, -18],
    [153, -27], [150, -37], [141, -38], [132, -33], [122, -34], [115, -34],
  ],
];

function pointInPolygon(lon: number, lat: number, poly: Polygon): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]!;
    const [xj, yj] = poly[j]!;
    const intersects =
      yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-9) + xi;
    if (intersects) inside = !inside;
  }
  return inside;
}

interface GlobeDot {
  lonRad: number;
  latRad: number;
  phase: number;
}

interface WaveDot {
  nx: number; // normalized 0..1
  ny: number; // normalized 0..1
  phase: number;
  band: 'blue' | 'purple' | 'pink';
}

// Evenly spaced 3D globe dots for halftone continents
const GLOBE_DOTS: GlobeDot[] = (() => {
  const dots: GlobeDot[] = [];
  const degToRad = Math.PI / 180;
  for (let lat = -64; lat <= 74; lat += 4.5) {
    const cosLat = Math.max(0.28, Math.cos(lat * degToRad));
    const lonStep = 4.5 / cosLat;
    for (let lon = -180; lon < 180; lon += lonStep) {
      if (CONTINENT_POLYGONS.some((poly) => pointInPolygon(lon, lat, poly))) {
        dots.push({
          lonRad: lon * degToRad,
          latRad: lat * degToRad,
          phase: ((lon + 180) * 0.05 + (lat + 90) * 0.08) % (Math.PI * 2),
        });
      }
    }
  }
  return dots;
})();

// Ambient evenly spaced particle-wave polka dots across the light canvas (fades smoothly to edges)
const WAVE_GRID_DOTS: WaveDot[] = (() => {
  const grid: WaveDot[] = [];
  const cols = 19;
  const rows = 20;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const nx = (c + 0.5) / cols;
      const ny = (r + 0.5) / rows;
      const diag = nx * 0.65 + (1 - ny) * 0.35;
      const band: WaveDot['band'] =
        diag > 0.66 ? 'pink' : diag < 0.38 ? 'purple' : 'blue';
      grid.push({
        nx,
        ny,
        phase: c * 0.38 + r * 0.32,
        band,
      });
    }
  }
  return grid;
})();

const BAND_RGB = {
  blue: '37, 99, 235',
  purple: '124, 58, 237',
  pink: '225, 29, 72',
} as const;

const TILT_RAD = (19 * Math.PI) / 180;
const COS_TILT = Math.cos(TILT_RAD);
const SIN_TILT = Math.sin(TILT_RAD);

export function DottedGlobeBackdrop({ disableMotion = false }: DottedGlobeBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = 390;
    const height = 430;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cx = width / 2;
    const cy = 206;
    const radius = 158;
    // Start centered near India / Asia-Africa view
    let rotRad = -1.16;
    let rafId = 0;

    const drawFrame = (timeSec: number) => {
      ctx.clearRect(0, 0, width, height);

      // 1. Subtle Flowing Ambient Polka-Dot Particle Wave (Fades naturally towards edges)
      for (const wd of WAVE_GRID_DOTS) {
        const px = wd.nx * width;
        const py = wd.ny * height;
        const dx = (px - cx) / (width * 0.5);
        const dy = (py - cy) / (height * 0.5);
        const edgeDist = Math.sqrt(dx * dx + dy * dy);
        if (edgeDist > 0.96) continue;
        const edgeFade = Math.max(0, 1 - Math.pow(edgeDist / 0.96, 1.8));

        const waveVal = disableMotion
          ? Math.sin(wd.phase)
          : Math.sin(timeSec * 1.45 - wd.nx * 5.2 + wd.ny * 3.8);
        const yDrift = disableMotion ? 0 : waveVal * 2.4;
        const sizeFactor = 0.8 + 0.35 * ((waveVal + 1) * 0.5);
        const dotR = 1.45 * sizeFactor;
        const alpha = edgeFade * (0.045 + 0.065 * ((waveVal + 1) * 0.5));

        ctx.fillStyle = `rgba(${BAND_RGB[wd.band]}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(px, py + yDrift, dotR, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Crisp 3D Rotating Transparent Halftone Dotted Globe with Blue/Purple/Pink Accents
      for (const dot of GLOBE_DOTS) {
        const theta = dot.lonRad + rotRad;
        const cosLat = Math.cos(dot.latRad);
        const sinLat = Math.sin(dot.latRad);

        const x = cosLat * Math.sin(theta);
        const y0 = sinLat;
        const z0 = cosLat * Math.cos(theta);

        const y = y0 * COS_TILT - z0 * SIN_TILT;
        const z = y0 * SIN_TILT + z0 * COS_TILT;

        if (z <= -0.02) continue;

        const screenX = cx + x * radius;
        const screenY = cy - y * radius;

        const pulse = disableMotion ? 1 : 0.82 + 0.18 * Math.sin(timeSec * 2.0 + dot.phase);
        const limbFactor = Math.max(0.16, Math.min(1, z * 1.08));
        const baseRadius = 2.45 * (0.48 + 0.52 * limbFactor) * (0.88 + 0.12 * pulse);

        const angle = Math.atan2(screenY - cy, screenX - cx);
        const squashX = Math.max(0.28, z);

        // Subtle regional gradient accent across globe sphere (top-right rose, mid-left violet, bottom-right blue)
        let rgb = '30, 58, 138'; // Raahi primary blue default
        if (y > 0.22 && x > 0.05) {
          rgb = '225, 29, 72'; // Subtle Stay raspberry accent
        } else if (x < -0.18) {
          rgb = '124, 58, 237'; // Subtle Ride violet accent
        } else {
          rgb = '37, 99, 235'; // Subtle Food / Global blue accent
        }

        const alpha = (0.06 + 0.14 * limbFactor) * (0.82 + 0.18 * pulse);
        ctx.fillStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;

        ctx.save();
        ctx.translate(screenX, screenY);
        ctx.rotate(angle);
        ctx.beginPath();
        ctx.ellipse(0, 0, baseRadius * squashX, baseRadius, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    };

    if (disableMotion) {
      drawFrame(0);
      return;
    }

    let lastTs = performance.now();
    const renderLoop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      rotRad += dt * 0.16;
      drawFrame(now / 1000);
      rafId = window.requestAnimationFrame(renderLoop);
    };
    rafId = window.requestAnimationFrame(renderLoop);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [disableMotion]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-2 z-0 flex items-center justify-center overflow-hidden bg-transparent"
    >
      <canvas
        ref={canvasRef}
        className="h-[430px] w-[390px] bg-transparent"
      />
    </div>
  );
}
