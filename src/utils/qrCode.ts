/**
 * Standards-compliant ISO/IEC 18004 QR Code Model 2 (Versions 1-6, ECC Level M, Byte Mode)
 * Pure TypeScript SVG matrix encoder with zero external runtime dependencies.
 */

interface QrVersionSpec {
  version: number;
  size: number;
  dataCodewords: number;
  ecCodewordsPerBlock: number;
  numBlocks: number;
  alignmentCenters: number[];
}

// Version specs for Error Correction Level M (15% recovery), supporting up to ~106 UTF-8 bytes.
const VERSION_SPECS: QrVersionSpec[] = [
  { version: 1, size: 21, dataCodewords: 16, ecCodewordsPerBlock: 10, numBlocks: 1, alignmentCenters: [] },
  { version: 2, size: 25, dataCodewords: 28, ecCodewordsPerBlock: 16, numBlocks: 1, alignmentCenters: [6, 18] },
  { version: 3, size: 29, dataCodewords: 44, ecCodewordsPerBlock: 26, numBlocks: 1, alignmentCenters: [6, 22] },
  { version: 4, size: 33, dataCodewords: 64, ecCodewordsPerBlock: 18, numBlocks: 2, alignmentCenters: [6, 26] },
  { version: 5, size: 37, dataCodewords: 86, ecCodewordsPerBlock: 24, numBlocks: 2, alignmentCenters: [6, 30] },
  { version: 6, size: 41, dataCodewords: 108, ecCodewordsPerBlock: 16, numBlocks: 4, alignmentCenters: [6, 34] },
];

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);

(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255]!;
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[(GF_LOG[a]! + GF_LOG[b]!) % 255]!;
}

function buildGeneratorPoly(degree: number): number[] {
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array<number>(poly.length + 1).fill(0);
    const factor = GF_EXP[i]!;
    for (let j = 0; j < poly.length; j++) {
      next[j]! ^= poly[j]!;
      next[j + 1]! ^= gfMul(poly[j]!, factor);
    }
    poly = next;
  }
  return poly;
}

function computeEcc(data: number[], ecLen: number): number[] {
  const gen = buildGeneratorPoly(ecLen);
  const res = new Array<number>(ecLen).fill(0);
  for (const byte of data) {
    const factor = byte ^ res[0]!;
    res.shift();
    res.push(0);
    for (let j = 0; j < ecLen; j++) {
      res[j]! ^= gfMul(gen[j + 1]!, factor);
    }
  }
  return res;
}

function encodeByteData(bytes: Uint8Array, spec: QrVersionSpec): number[] {
  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) {
      bits.push((val >> i) & 1);
    }
  };

  // Mode indicator 0100 (Byte), character count 8 bits (for versions 1-9)
  pushBits(0b0100, 4);
  pushBits(bytes.length, 8);
  for (const b of bytes) pushBits(b, 8);

  const maxBits = spec.dataCodewords * 8;
  const termLen = Math.min(4, maxBits - bits.length);
  pushBits(0, termLen);
  while (bits.length % 8 !== 0) bits.push(0);

  const codewords: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let val = 0;
    for (let j = 0; j < 8; j++) val = (val << 1) | bits[i + j]!;
    codewords.push(val);
  }

  let padIdx = 0;
  while (codewords.length < spec.dataCodewords) {
    codewords.push(padIdx % 2 === 0 ? 0xec : 0x11);
    padIdx += 1;
  }

  // Split into blocks & append ECC
  const blockSize = Math.floor(spec.dataCodewords / spec.numBlocks);
  const dataBlocks: number[][] = [];
  const ecBlocks: number[][] = [];
  let offset = 0;
  for (let b = 0; b < spec.numBlocks; b++) {
    const len = blockSize + (b >= spec.numBlocks - (spec.dataCodewords % spec.numBlocks) ? 1 : 0);
    const slice = codewords.slice(offset, offset + len);
    offset += len;
    dataBlocks.push(slice);
    ecBlocks.push(computeEcc(slice, spec.ecCodewordsPerBlock));
  }

  const interleaved: number[] = [];
  const maxDataLen = Math.max(...dataBlocks.map((bl) => bl.length));
  for (let i = 0; i < maxDataLen; i++) {
    for (const block of dataBlocks) {
      if (i < block.length) interleaved.push(block[i]!);
    }
  }
  for (let i = 0; i < spec.ecCodewordsPerBlock; i++) {
    for (const block of ecBlocks) {
      if (i < block.length) interleaved.push(block[i]!);
    }
  }
  return interleaved;
}

function createMatrix(spec: QrVersionSpec): {
  modules: boolean[][];
  isFunction: boolean[][];
} {
  const n = spec.size;
  const modules = Array.from({ length: n }, () => Array<boolean>(n).fill(false));
  const isFunction = Array.from({ length: n }, () => Array<boolean>(n).fill(false));

  const setFn = (r: number, c: number, val: boolean) => {
    if (r < 0 || c < 0 || r >= n || c >= n) return;
    modules[r]![c] = val;
    isFunction[r]![c] = true;
  };

  const drawFinder = (top: number, left: number) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        if (top + r < 0 || top + r >= n || left + c < 0 || left + c >= n) continue;
        const inOuter = r >= 0 && r <= 6 && c >= 0 && c <= 6;
        const onBorder = r === 0 || r === 6 || c === 0 || c === 6;
        const inInner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        setFn(top + r, left + c, inOuter && (onBorder || inInner));
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, n - 7);
  drawFinder(n - 7, 0);

  // Timing patterns
  for (let i = 8; i < n - 8; i++) {
    const dark = i % 2 === 0;
    setFn(6, i, dark);
    setFn(i, 6, dark);
  }

  // Alignment patterns
  const centers = spec.alignmentCenters;
  for (const rCenter of centers) {
    for (const cCenter of centers) {
      if (isFunction[rCenter]![cCenter]) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
          setFn(rCenter + dr, cCenter + dc, dark);
        }
      }
    }
  }

  // Dark module & reserve format info areas
  setFn(n - 8, 8, true);
  for (let i = 0; i < 9; i++) {
    if (i !== 6) {
      isFunction[8]![i] = true;
      isFunction[i]![8] = true;
    }
  }
  for (let i = 0; i < 8; i++) {
    isFunction[8]![n - 1 - i] = true;
    isFunction[n - 1 - i]![8] = true;
  }

  return { modules, isFunction };
}

function drawFormatBits(modules: boolean[][], n: number, mask: number) {
  // ECC level M = 00 -> 5-bit header = (00 << 3) | mask
  const data = (0b00 << 3) | mask;
  let rem = data << 10;
  for (let i = 4; i >= 0; i--) {
    if ((rem >> (i + 10)) & 1) rem ^= 0x537 << i;
  }
  const bits = ((data << 10) | rem) ^ 0x5412;

  for (let i = 0; i < 15; i++) {
    const bit = ((bits >> i) & 1) === 1;
    if (i < 6) modules[8]![i] = bit;
    else if (i === 6) modules[8]![7] = bit;
    else if (i === 7) modules[8]![8] = bit;
    else if (i === 8) modules[7]![8] = bit;
    else modules[14 - i]![8] = bit;

    if (i < 8) modules[n - 1 - i]![8] = bit;
    else modules[8]![n - 15 + i] = bit;
  }
}

function placeDataAndSelectMask(
  spec: QrVersionSpec,
  codewords: number[],
): boolean[][] {
  const n = spec.size;
  const allBits: number[] = [];
  for (const cw of codewords) {
    for (let i = 7; i >= 0; i--) allBits.push((cw >> i) & 1);
  }

  let bestModules: boolean[][] | null = null;
  let bestPenalty = Number.POSITIVE_INFINITY;

  const maskFn = (mask: number, r: number, c: number): boolean => {
    switch (mask) {
      case 0: return (r + c) % 2 === 0;
      case 1: return r % 2 === 0;
      case 2: return c % 3 === 0;
      case 3: return (r + c) % 3 === 0;
      case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
      case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
      default: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
    }
  };

  for (let mask = 0; mask < 8; mask++) {
    const { modules, isFunction } = createMatrix(spec);
    let bitIdx = 0;
    let upward = true;

    for (let col = n - 1; col >= 1; col -= 2) {
      if (col === 6) col -= 1;
      for (let i = 0; i < n; i++) {
        const row = upward ? n - 1 - i : i;
        for (let dc = 0; dc < 2; dc++) {
          const c = col - dc;
          if (!isFunction[row]![c]) {
            const bit = bitIdx < allBits.length ? allBits[bitIdx++]! === 1 : false;
            modules[row]![c] = maskFn(mask, row, c) ? !bit : bit;
          }
        }
      }
      upward = !upward;
    }

    drawFormatBits(modules, n, mask);

    // Simplified penalty score: balance dark ratio + run-lengths
    let darkCount = 0;
    let runPenalty = 0;
    for (let r = 0; r < n; r++) {
      let runLen = 1;
      for (let c = 0; c < n; c++) {
        if (modules[r]![c]) darkCount += 1;
        if (c > 0 && modules[r]![c] === modules[r]![c - 1]) {
          runLen += 1;
          if (runLen === 5) runPenalty += 3;
          else if (runLen > 5) runPenalty += 1;
        } else {
          runLen = 1;
        }
      }
    }
    const ratioPenalty = Math.abs(Math.round((darkCount * 100) / (n * n)) - 50);
    const score = runPenalty + ratioPenalty * 2;
    if (score < bestPenalty) {
      bestPenalty = score;
      bestModules = modules;
    }
  }

  return bestModules!;
}

export function encodeQrMatrix(payload: string): boolean[][] {
  const bytes = new TextEncoder().encode(payload);
  const spec =
    VERSION_SPECS.find((s) => bytes.length + 2 <= s.dataCodewords) ??
    VERSION_SPECS[VERSION_SPECS.length - 1]!;
  const truncated =
    bytes.length + 2 > spec.dataCodewords ? bytes.slice(0, spec.dataCodewords - 2) : bytes;
  const codewords = encodeByteData(truncated, spec);
  return placeDataAndSelectMask(spec, codewords);
}

export function encodeBookingQrPayload(bookingId: string, token: string): string {
  return `raahi://verify/${bookingId}/${token}`;
}

export function parseBookingQrPayload(raw: string): { bookingId: string; token: string } | null {
  const trimmed = raw.trim();
  const uriMatch = /^raahi:\/\/verify\/([^/]+)\/([^/?#]+)$/i.exec(trimmed);
  if (uriMatch) {
    return { bookingId: uriMatch[1]!, token: uriMatch[2]! };
  }
  try {
    const parsed = JSON.parse(trimmed) as { bookingId?: string; token?: string };
    if (parsed.bookingId && parsed.token) {
      return { bookingId: parsed.bookingId, token: parsed.token };
    }
  } catch {
    // Ignore non-JSON input
  }
  return null;
}
