export type GateType = 'H' | 'X' | 'Z' | 'S' | 'CNOT';

export interface CircuitGate {
  type: GateType;
  target: number; // 0 or 1
  control?: number; // for CNOT: 0 or 1
}

export interface Complex {
  re: number;
  im: number;
}

export interface BlochVector {
  x: number;
  y: number;
  z: number;
  r: number;
  theta: number;
  phi: number;
}

export interface StateProbability {
  label: string;
  prob: number;
  re: number;
  im: number;
  amplitudeLabel: string;
  phaseDeg: number;
}

export interface SimulationSnapshot {
  state: Complex[];
  probabilities: StateProbability[];
  blochVectors: [BlochVector, BlochVector];
  concurrence: number;
  isEntangled: boolean;
  isSuperposition: boolean;
  diracString: string;
}

const add = (a: Complex, b: Complex): Complex => ({ re: a.re + b.re, im: a.im + b.im });
const sub = (a: Complex, b: Complex): Complex => ({ re: a.re - b.re, im: a.im - b.im });
const scale = (a: Complex, s: number): Complex => ({ re: a.re * s, im: a.im * s });
const normSq = (a: Complex): number => a.re * a.re + a.im * a.im;
const mulComplex = (a: Complex, b: Complex): Complex => ({
  re: a.re * b.re - a.im * b.im,
  im: a.re * b.im + a.im * b.re,
});
const conj = (a: Complex): Complex => ({ re: a.re, im: -a.im });

const formatComplex = (c: Complex): string => {
  const re = Math.abs(c.re) < 0.005 ? 0 : c.re;
  const im = Math.abs(c.im) < 0.005 ? 0 : c.im;
  if (re === 0 && im === 0) return '0';
  if (im === 0) return re.toFixed(2);
  if (re === 0) return `${im >= 0 ? '' : '-'}${Math.abs(im).toFixed(2)}i`;
  return `${re.toFixed(2)}${im >= 0 ? '+' : '-'}${Math.abs(im).toFixed(2)}i`;
};

const computeBlochFromDensity = (rho01: Complex, z: number): BlochVector => {
  const x = 2 * rho01.re;
  const y = -2 * rho01.im;
  const clampedZ = Math.max(-1, Math.min(1, z));
  const r = Math.min(1, Math.sqrt(x * x + y * y + clampedZ * clampedZ));
  const theta = r > 1e-6 ? Math.acos(Math.max(-1, Math.min(1, clampedZ / r))) : 0;
  const phi = Math.atan2(y, x);
  return { x, y, z: clampedZ, r, theta, phi };
};

export const simulate2Qubits = (gates: CircuitGate[]): SimulationSnapshot => {
  // Basis order: |00⟩ (0), |01⟩ (1), |10⟩ (2), |11⟩ (3)
  let state: Complex[] = [
    { re: 1, im: 0 },
    { re: 0, im: 0 },
    { re: 0, im: 0 },
    { re: 0, im: 0 },
  ];
  const invSqrt2 = 1 / Math.sqrt(2);

  for (const g of gates) {
    const next = [...state];
    if (g.type === 'H') {
      if (g.target === 0) {
        next[0] = scale(add(state[0], state[2]), invSqrt2);
        next[2] = scale(sub(state[0], state[2]), invSqrt2);
        next[1] = scale(add(state[1], state[3]), invSqrt2);
        next[3] = scale(sub(state[1], state[3]), invSqrt2);
      } else {
        next[0] = scale(add(state[0], state[1]), invSqrt2);
        next[1] = scale(sub(state[0], state[1]), invSqrt2);
        next[2] = scale(add(state[2], state[3]), invSqrt2);
        next[3] = scale(sub(state[2], state[3]), invSqrt2);
      }
    } else if (g.type === 'X') {
      if (g.target === 0) {
        [next[0], next[2]] = [state[2], state[0]];
        [next[1], next[3]] = [state[3], state[1]];
      } else {
        [next[0], next[1]] = [state[1], state[0]];
        [next[2], next[3]] = [state[3], state[2]];
      }
    } else if (g.type === 'Z') {
      if (g.target === 0) {
        next[2] = scale(state[2], -1);
        next[3] = scale(state[3], -1);
      } else {
        next[1] = scale(state[1], -1);
        next[3] = scale(state[3], -1);
      }
    } else if (g.type === 'S') {
      const mulI = (c: Complex): Complex => ({ re: -c.im, im: c.re });
      if (g.target === 0) {
        next[2] = mulI(state[2]);
        next[3] = mulI(state[3]);
      } else {
        next[1] = mulI(state[1]);
        next[3] = mulI(state[3]);
      }
    } else if (g.type === 'CNOT') {
      const control = g.control ?? (g.target === 1 ? 0 : 1);
      if (control === 0 && g.target === 1) {
        [next[2], next[3]] = [state[3], state[2]];
      } else if (control === 1 && g.target === 0) {
        [next[1], next[3]] = [state[3], state[1]];
      }
    }
    state = next;
  }

  const probabilities: StateProbability[] = state.map((c, i) => {
    const p = normSq(c);
    const phaseRad = Math.atan2(c.im, c.re);
    const phaseDeg = p > 1e-6 ? Math.round((phaseRad * 180) / Math.PI) : 0;
    return {
      label: `|${i >> 1}${i % 2}⟩`,
      prob: parseFloat(p.toFixed(4)),
      re: parseFloat(c.re.toFixed(3)),
      im: parseFloat(c.im.toFixed(3)),
      amplitudeLabel: formatComplex(c),
      phaseDeg,
    };
  });

  // Reduced density matrices for q0 and q1
  const rho0_01 = add(mulComplex(state[0], conj(state[2])), mulComplex(state[1], conj(state[3])));
  const z0 = normSq(state[0]) + normSq(state[1]) - normSq(state[2]) - normSq(state[3]);

  const rho1_01 = add(mulComplex(state[0], conj(state[1])), mulComplex(state[2], conj(state[3])));
  const z1 = normSq(state[0]) + normSq(state[2]) - normSq(state[1]) - normSq(state[3]);

  const bloch0 = computeBlochFromDensity(rho0_01, z0);
  const bloch1 = computeBlochFromDensity(rho1_01, z1);

  // 2-qubit concurrence: C = 2 * |c00*c11 - c01*c10|
  const det = sub(mulComplex(state[0], state[3]), mulComplex(state[1], state[2]));
  const concurrence = Math.min(1, 2 * Math.sqrt(normSq(det)));
  const isEntangled = concurrence > 0.05;
  const isSuperposition = probabilities.filter((p) => p.prob > 0.005).length > 1;

  const nonZeroTerms = probabilities
    .filter((p) => p.prob > 0.0005)
    .map((p) => `(${p.amplitudeLabel})${p.label}`);
  const diracString = nonZeroTerms.length > 0 ? nonZeroTerms.join(' + ') : '|00⟩';

  return {
    state,
    probabilities,
    blochVectors: [bloch0, bloch1],
    concurrence: parseFloat(concurrence.toFixed(3)),
    isEntangled,
    isSuperposition,
    diracString,
  };
};
