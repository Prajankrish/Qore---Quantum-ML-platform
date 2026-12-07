import React, { useEffect, useMemo, useState } from 'react';
import { Badge, Button, Card } from './UI';
import { BlochSphere } from './BlochSphere';
import { CircuitGate, GateType, SimulationSnapshot, simulate2Qubits } from '../utils/quantumSim';
import { authService } from '../services/auth';
import {
  Activity,
  CheckCircle2,
  Clipboard,
  Check,
  ChevronLeft,
  ChevronRight,
  Code2,
  Eraser,
  Network,
  Pause,
  Play,
  RotateCw,
  SkipBack,
  SkipForward,
  Sparkles,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

const CHART_COLORS = ['#8b5cf6', '#f59e0b', '#10b981', '#ec4899'];

interface LabChallenge {
  id: string;
  title: string;
  goal: string;
  hint: string;
  verify: (snapshot: SimulationSnapshot, circuit: CircuitGate[]) => boolean;
}

const LAB_CHALLENGES: LabChallenge[] = [
  {
    id: 'chal-superposition',
    title: '1. Equal Superposition on q₀',
    goal: 'Reach 50% |00⟩ and 50% |10⟩.',
    hint: 'Select target |q₀⟩ and apply a Hadamard (H) gate.',
    verify: (snap) =>
      Math.abs(snap.probabilities[0].prob - 0.5) < 0.02 &&
      Math.abs(snap.probabilities[2].prob - 0.5) < 0.02,
  },
  {
    id: 'chal-bell',
    title: '2. Maximal Bell Entanglement',
    goal: 'Create an entangled state with 50% |00⟩ and 50% |11⟩ (Concurrence = 1.0).',
    hint: 'Apply H on |q₀⟩, then apply CNOT (q₀ → q₁).',
    verify: (snap) =>
      snap.concurrence >= 0.98 &&
      Math.abs(snap.probabilities[0].prob - 0.5) < 0.02 &&
      Math.abs(snap.probabilities[3].prob - 0.5) < 0.02,
  },
  {
    id: 'chal-interference',
    title: '3. Phase-Flip Interference',
    goal: 'Reach 100% |10⟩ without using any X gate.',
    hint: 'On |q₀⟩, apply H → Z → H (phase flip in the Hadamard basis!).',
    verify: (snap, circuit) =>
      snap.probabilities[2].prob >= 0.99 && !circuit.some((g) => g.type === 'X'),
  },
  {
    id: 'chal-reverse-cnot',
    title: '4. Reverse Controlled-NOT',
    goal: 'Reach 100% |11⟩ using CNOT (q₁ → q₀).',
    hint: 'Flip |q₁⟩ with X, then apply CNOT (q₁ → q₀).',
    verify: (snap, circuit) =>
      snap.probabilities[3].prob >= 0.99 &&
      circuit.some((g) => g.type === 'CNOT' && g.control === 1 && g.target === 0),
  },
];

const GATE_STYLES: Record<GateType, string> = {
  H: 'bg-blue-500 hover:bg-blue-600',
  X: 'bg-rose-500 hover:bg-rose-600',
  Z: 'bg-amber-500 hover:bg-amber-600',
  S: 'bg-emerald-500 hover:bg-emerald-600',
  CNOT: 'bg-violet-600 hover:bg-violet-700',
};

const PhaseWheel: React.FC<{ phaseDeg: number; prob: number }> = ({ phaseDeg, prob }) => {
  const active = prob > 0.001;
  const normalizedHue = ((phaseDeg % 360) + 360) % 360;
  const color = active ? `hsl(${normalizedHue}, 82%, 55%)` : '#94a3b8';
  const rad = (phaseDeg * Math.PI) / 180;
  const nx = 14 + 9 * Math.cos(rad);
  const ny = 14 - 9 * Math.sin(rad);

  return (
    <div className="flex items-center gap-1.5" title={active ? `Phase: ${phaseDeg}°` : 'Zero amplitude'}>
      <svg width="28" height="28" viewBox="0 0 28 28" className="flex-shrink-0">
        <circle
          cx="14"
          cy="14"
          r="11"
          fill="none"
          stroke={active ? color : '#cbd5e1'}
          strokeOpacity={active ? 0.45 : 0.5}
          strokeDasharray={active ? undefined : '2 2'}
          strokeWidth="1.75"
        />
        {active && (
          <>
            <line
              x1="14"
              y1="14"
              x2={nx}
              y2={ny}
              stroke={color}
              strokeWidth="2"
              strokeLinecap="round"
            />
            <circle cx={nx} cy={ny} r="2.2" fill={color} />
          </>
        )}
        <circle cx="14" cy="14" r="1.5" fill={active ? color : '#94a3b8'} />
      </svg>
      <span className="font-mono text-[10px] w-9 text-slate-500 dark:text-slate-400">
        {active ? `${phaseDeg}°` : '—'}
      </span>
    </div>
  );
};

export const QuantumSimLab: React.FC = () => {
  const userId = authService.getCurrentUser()?.id || 'guest';
  const storageKey = `qore_lab_challenges_${userId}`;

  const [circuit, setCircuit] = useState<CircuitGate[]>([]);
  const [activeStep, setActiveStep] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [selectedTarget, setSelectedTarget] = useState<0 | 1>(0);
  const [activeChallengeId, setActiveChallengeId] = useState<string>(LAB_CHALLENGES[0].id);
  const [solvedChallenges, setSolvedChallenges] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(storageKey) || '[]');
    } catch {
      return [];
    }
  });
  const [showQiskit, setShowQiskit] = useState(false);
  const [copiedQiskit, setCopiedQiskit] = useState(false);

  const updateCircuit = (updater: CircuitGate[] | ((prev: CircuitGate[]) => CircuitGate[])) => {
    setIsPlaying(false);
    setCircuit((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      setActiveStep(next.length);
      return next;
    });
  };

  useEffect(() => {
    if (!isPlaying) return;
    if (activeStep >= circuit.length) {
      setIsPlaying(false);
      return;
    }
    const timer = setTimeout(() => {
      setActiveStep((s) => Math.min(circuit.length, s + 1));
    }, 750);
    return () => clearTimeout(timer);
  }, [isPlaying, activeStep, circuit.length]);

  const fullSnapshot = useMemo(() => simulate2Qubits(circuit), [circuit]);
  const snapshot = useMemo(
    () => simulate2Qubits(circuit.slice(0, activeStep)),
    [circuit, activeStep]
  );

  // Check active & all challenges automatically on circuit change
  useEffect(() => {
    if (circuit.length === 0) return;
    const newlySolved = LAB_CHALLENGES.filter(
      (c) => !solvedChallenges.includes(c.id) && c.verify(fullSnapshot, circuit)
    );
    if (newlySolved.length > 0) {
      const nextSolved = Array.from(new Set([...solvedChallenges, ...newlySolved.map((c) => c.id)]));
      setSolvedChallenges(nextSolved);
      localStorage.setItem(storageKey, JSON.stringify(nextSolved));
      authService.saveLabChallenges(nextSolved);
      if ((window as any).notify) {
        (window as any).notify('success', `Lab Challenge Solved: ${newlySolved[0].title}`);
      }
    }
  }, [fullSnapshot, circuit, solvedChallenges, storageKey]);

  const addSingleGate = (type: Exclude<GateType, 'CNOT'>) => {
    updateCircuit((prev) => [...prev, { type, target: selectedTarget }]);
  };

  const addCnot = (control: 0 | 1, target: 0 | 1) => {
    updateCircuit((prev) => [...prev, { type: 'CNOT', control, target }]);
  };

  const removeGateAt = (index: number) => {
    updateCircuit((prev) => prev.filter((_, idx) => idx !== index));
  };

  const qiskitCode = useMemo(() => {
    const lines = [
      'from qiskit import QuantumCircuit',
      'from qiskit_aer import AerSimulator',
      '',
      'qc = QuantumCircuit(2, 2)',
    ];
    for (const g of circuit) {
      if (g.type === 'CNOT') {
        const ctrl = g.control ?? (g.target === 1 ? 0 : 1);
        lines.push(`qc.cx(${ctrl}, ${g.target})`);
      } else {
        lines.push(`qc.${g.type.toLowerCase()}(${g.target})`);
      }
    }
    lines.push('qc.measure([0, 1], [0, 1])', 'counts = AerSimulator().run(qc, shots=1024).result().get_counts()');
    return lines.join('\n');
  }, [circuit]);

  const handleCopyQiskit = () => {
    navigator.clipboard.writeText(qiskitCode);
    setCopiedQiskit(true);
    setTimeout(() => setCopiedQiskit(false), 1800);
  };

  const activeChallenge = LAB_CHALLENGES.find((c) => c.id === activeChallengeId) || LAB_CHALLENGES[0];
  const isActiveChallengeSolved =
    solvedChallenges.includes(activeChallenge.id) || activeChallenge.verify(fullSnapshot, circuit);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-fade-in">
      {/* Left Rail: Gate Palette, Presets & Challenges */}
      <div className="lg:col-span-4 space-y-6">
        <Card title="Quantum Gate Palette" subtitle="Choose target qubit, then add gates">
          <div className="space-y-4">
            {/* Target Qubit Selector */}
            <div className="p-1 bg-slate-100 dark:bg-slate-800 rounded-xl grid grid-cols-2 gap-1">
              <button
                onClick={() => setSelectedTarget(0)}
                className={`py-2 rounded-lg text-xs font-bold transition-all ${
                  selectedTarget === 0
                    ? 'bg-white dark:bg-slate-900 text-violet-700 dark:text-violet-300 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                Target: |q₀⟩
              </button>
              <button
                onClick={() => setSelectedTarget(1)}
                className={`py-2 rounded-lg text-xs font-bold transition-all ${
                  selectedTarget === 1
                    ? 'bg-white dark:bg-slate-900 text-violet-700 dark:text-violet-300 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                Target: |q₁⟩
              </button>
            </div>

            <p className="text-xs text-slate-500 font-bold uppercase tracking-wider">
              Single-Qubit Gates → |q{selectedTarget}⟩
            </p>
            <div className="grid grid-cols-4 gap-2">
              {([
                { type: 'H', name: 'Hadamard' },
                { type: 'X', name: 'Pauli-X' },
                { type: 'Z', name: 'Pauli-Z' },
                { type: 'S', name: 'Phase S' },
              ] as const).map((g) => (
                <button
                  key={g.type}
                  onClick={() => addSingleGate(g.type)}
                  className={`p-3 text-white rounded-xl font-bold text-base shadow-md hover:scale-105 transition-all ${GATE_STYLES[g.type]}`}
                >
                  {g.type}
                  <p className="text-[9px] opacity-85 mt-0.5 font-medium">{g.name}</p>
                </button>
              ))}
            </div>

            <p className="text-xs text-slate-500 font-bold uppercase tracking-wider pt-1">
              Multi-Qubit Entangling Gates
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => addCnot(0, 1)}
                className="p-3 bg-gradient-to-br from-violet-500 to-indigo-600 text-white rounded-xl font-bold text-xs shadow-md hover:scale-[1.02] transition-all"
              >
                CNOT (q₀ → q₁)
                <p className="text-[10px] opacity-80 mt-0.5 font-normal">Control q₀, Target q₁</p>
              </button>
              <button
                onClick={() => addCnot(1, 0)}
                className="p-3 bg-gradient-to-br from-indigo-500 to-purple-600 text-white rounded-xl font-bold text-xs shadow-md hover:scale-[1.02] transition-all"
              >
                CNOT (q₁ → q₀)
                <p className="text-[10px] opacity-80 mt-0.5 font-normal">Control q₁, Target q₀</p>
              </button>
            </div>

            <div className="flex gap-2 pt-2">
              <Button
                onClick={() => updateCircuit([])}
                variant="outline"
                className="flex-1"
                icon={<Eraser className="w-4 h-4" />}
              >
                Clear
              </Button>
              <Button
                onClick={() => updateCircuit(circuit.slice(0, -1))}
                variant="soft"
                className="flex-1"
                disabled={circuit.length === 0}
                icon={<RotateCw className="w-4 h-4" />}
              >
                Undo
              </Button>
            </div>
          </div>
        </Card>

        {/* Guided Challenges */}
        <Card
          title="Guided Lab Challenges"
          subtitle={`${solvedChallenges.length}/${LAB_CHALLENGES.length} solved`}
          action={<Trophy className="w-5 h-5 text-amber-500" />}
        >
          <div className="space-y-3">
            <div className="space-y-1.5">
              {LAB_CHALLENGES.map((ch) => {
                const done = solvedChallenges.includes(ch.id);
                const selected = ch.id === activeChallengeId;
                return (
                  <button
                    key={ch.id}
                    onClick={() => setActiveChallengeId(ch.id)}
                    className={`w-full text-left px-3 py-2.5 rounded-xl border text-xs font-bold transition-all flex items-center justify-between gap-2 ${
                      selected
                        ? 'bg-violet-50 dark:bg-violet-900/30 border-violet-300 dark:border-violet-700 text-violet-800 dark:text-violet-200'
                        : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-violet-300'
                    }`}
                  >
                    <span className="truncate">{ch.title}</span>
                    {done ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                    ) : (
                      <Target className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  Objective
                </span>
                {isActiveChallengeSolved && <Badge color="green">Solved</Badge>}
              </div>
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                {activeChallenge.goal}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Hint: {activeChallenge.hint}
              </p>
            </div>
          </div>
        </Card>

        {/* Quick Presets */}
        <Card
          title="Quick Presets"
          subtitle="Load classic 2-qubit circuits"
          action={<Sparkles className="w-5 h-5 text-emerald-500" />}
        >
          <div className="space-y-2">
            <button
              onClick={() => updateCircuit([{ type: 'H', target: 0 }, { type: 'CNOT', control: 0, target: 1 }])}
              className="w-full p-3 bg-slate-50 dark:bg-slate-800/50 hover:bg-emerald-50/70 dark:hover:bg-emerald-900/20 border border-slate-200/80 dark:border-slate-700 hover:border-emerald-300 rounded-xl text-left transition-colors text-xs"
            >
              <span className="font-bold text-slate-800 dark:text-slate-100 block">Bell State (Φ⁺)</span>
              <span className="text-slate-500 dark:text-slate-400">H(q₀) → CNOT(q₀ → q₁)</span>
            </button>
            <button
              onClick={() => updateCircuit([{ type: 'H', target: 0 }, { type: 'H', target: 1 }])}
              className="w-full p-3 bg-slate-50 dark:bg-slate-800/50 hover:bg-emerald-50/70 dark:hover:bg-emerald-900/20 border border-slate-200/80 dark:border-slate-700 hover:border-emerald-300 rounded-xl text-left transition-colors text-xs"
            >
              <span className="font-bold text-slate-800 dark:text-slate-100 block">Uniform Superposition</span>
              <span className="text-slate-500 dark:text-slate-400">H(q₀), H(q₁) (25% each basis)</span>
            </button>
            <button
              onClick={() => updateCircuit([{ type: 'H', target: 0 }, { type: 'Z', target: 0 }, { type: 'H', target: 0 }])}
              className="w-full p-3 bg-slate-50 dark:bg-slate-800/50 hover:bg-emerald-50/70 dark:hover:bg-emerald-900/20 border border-slate-200/80 dark:border-slate-700 hover:border-emerald-300 rounded-xl text-left transition-colors text-xs"
            >
              <span className="font-bold text-slate-800 dark:text-slate-100 block">H-Z-H Interference</span>
              <span className="text-slate-500 dark:text-slate-400">Phase-flip acts like Pauli-X</span>
            </button>
          </div>
        </Card>
      </div>

      {/* Right Workspace: Circuit Wire Builder, Statevector, Probabilities & Bloch Spheres */}
      <div className="lg:col-span-8 space-y-6">
        <Card
          title="Quantum Circuit Builder"
          subtitle="Click any gate on a wire to remove it"
          action={
            <Button
              variant="outline"
              className="text-xs px-3 py-1.5"
              onClick={() => setShowQiskit((prev) => !prev)}
              icon={<Code2 className="w-3.5 h-3.5" />}
            >
              {showQiskit ? 'Hide Qiskit' : 'View Qiskit'}
            </Button>
          }
        >
          <div className="space-y-5">
            {/* Gate-by-Gate Step Debugger Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => {
                    setIsPlaying(false);
                    setActiveStep(0);
                  }}
                  disabled={circuit.length === 0 || activeStep === 0}
                  title="Reset to |00⟩ (Step 0)"
                  className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-40 hover:border-violet-400"
                >
                  <SkipBack className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => {
                    setIsPlaying(false);
                    setActiveStep((s) => Math.max(0, s - 1));
                  }}
                  disabled={circuit.length === 0 || activeStep === 0}
                  title="Previous gate"
                  className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-40 hover:border-violet-400"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => {
                    if (isPlaying) {
                      setIsPlaying(false);
                    } else {
                      if (activeStep >= circuit.length) setActiveStep(0);
                      setIsPlaying(true);
                    }
                  }}
                  disabled={circuit.length === 0}
                  title={isPlaying ? 'Pause step playback' : 'Play gate-by-gate'}
                  className="px-2.5 py-1.5 rounded-lg bg-violet-600 text-white text-xs font-bold flex items-center gap-1 disabled:opacity-40 hover:bg-violet-700"
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {isPlaying ? 'Pause' : 'Step Play'}
                </button>
                <button
                  onClick={() => {
                    setIsPlaying(false);
                    setActiveStep((s) => Math.min(circuit.length, s + 1));
                  }}
                  disabled={circuit.length === 0 || activeStep >= circuit.length}
                  title="Next gate"
                  className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-40 hover:border-violet-400"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => {
                    setIsPlaying(false);
                    setActiveStep(circuit.length);
                  }}
                  disabled={circuit.length === 0 || activeStep === circuit.length}
                  title="Jump to final state"
                  className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-40 hover:border-violet-400"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex items-center gap-2 text-xs font-mono">
                <span className="font-bold text-slate-700 dark:text-slate-200">
                  Step {activeStep}/{circuit.length}
                </span>
                <span className="text-slate-400">
                  {activeStep === 0
                    ? '• Initial |00⟩'
                    : `• Applied ${
                        circuit[activeStep - 1]?.type === 'CNOT'
                          ? `CNOT(q${circuit[activeStep - 1]?.control ?? 0}→q${circuit[activeStep - 1]?.target})`
                          : `${circuit[activeStep - 1]?.type}(q${circuit[activeStep - 1]?.target})`
                      }`}
                </span>
              </div>
            </div>

            {/* 2-Qubit Circuit Grid with CNOT Connectors */}
            <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-5 border border-slate-200 dark:border-slate-700 overflow-x-auto">
              <div className="min-w-[360px] flex items-stretch gap-3">
                {/* Qubit labels */}
                <div className="flex flex-col justify-between py-3 pr-2 font-mono text-xs font-bold text-slate-500">
                  <div className="h-12 flex items-center">|q₀⟩</div>
                  <div className="h-12 flex items-center">|q₁⟩</div>
                </div>

                {/* Gate Columns */}
                <div className="flex-1 relative flex items-center gap-3 py-3 min-h-[116px]">
                  {/* Continuous horizontal wires */}
                  <div className="absolute left-0 right-0 top-[36px] h-0.5 bg-slate-300 dark:bg-slate-600 pointer-events-none" />
                  <div className="absolute left-0 right-0 bottom-[36px] h-0.5 bg-slate-300 dark:bg-slate-600 pointer-events-none" />

                  {circuit.length === 0 ? (
                    <span className="relative z-10 ml-3 px-3 py-1 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-400 text-xs italic">
                      Add gates from the palette to build a circuit
                    </span>
                  ) : (
                    circuit.map((gate, i) => {
                      const isCnot = gate.type === 'CNOT';
                      const ctrl = gate.control ?? (gate.target === 1 ? 0 : 1);
                      const colorClass = GATE_STYLES[gate.type];
                      const isFuture = i >= activeStep;
                      const isCurrent = i === activeStep - 1;

                      return (
                        <div
                          key={i}
                          className={`relative z-10 flex flex-col justify-between items-center h-24 w-11 flex-shrink-0 group transition-all duration-300 ${
                            isFuture ? 'opacity-30 grayscale-[40%]' : 'opacity-100'
                          }`}
                        >
                          {/* Vertical connector line for CNOT */}
                          {isCnot && (
                            <div className="absolute top-5 bottom-5 left-1/2 -translate-x-1/2 w-0.5 bg-violet-500 pointer-events-none" />
                          )}

                          {/* Slot on q0 */}
                          <div className="h-11 flex items-center justify-center relative z-10">
                            {isCnot ? (
                              ctrl === 0 ? (
                                <button
                                  onClick={() => removeGateAt(i)}
                                  title="Click to remove CNOT"
                                  className="w-5 h-5 rounded-full bg-violet-600 border-2 border-white dark:border-slate-900 shadow hover:scale-110 transition-transform"
                                />
                              ) : (
                                <button
                                  onClick={() => removeGateAt(i)}
                                  title="Click to remove CNOT"
                                  className="w-9 h-9 rounded-full bg-violet-600 text-white font-bold text-lg flex items-center justify-center shadow hover:bg-red-500 transition-colors"
                                >
                                  ⊕
                                </button>
                              )
                            ) : gate.target === 0 ? (
                              <button
                                onClick={() => removeGateAt(i)}
                                title={`Remove ${gate.type}(q0)`}
                                className={`w-10 h-10 rounded-lg flex items-center justify-center font-bold text-white shadow-md transition-all hover:ring-2 hover:ring-red-400 ${colorClass} ${
                                  isCurrent ? 'ring-2 ring-amber-400 scale-105' : ''
                                }`}
                              >
                                {gate.type}
                              </button>
                            ) : (
                              <div className="w-10 h-10" />
                            )}
                          </div>

                          {/* Slot on q1 */}
                          <div className="h-11 flex items-center justify-center relative z-10">
                            {isCnot ? (
                              ctrl === 1 ? (
                                <button
                                  onClick={() => removeGateAt(i)}
                                  title="Click to remove CNOT"
                                  className="w-5 h-5 rounded-full bg-violet-600 border-2 border-white dark:border-slate-900 shadow hover:scale-110 transition-transform"
                                />
                              ) : (
                                <button
                                  onClick={() => removeGateAt(i)}
                                  title="Click to remove CNOT"
                                  className="w-9 h-9 rounded-full bg-violet-600 text-white font-bold text-lg flex items-center justify-center shadow hover:bg-red-500 transition-colors"
                                >
                                  ⊕
                                </button>
                              )
                            ) : gate.target === 1 ? (
                              <button
                                onClick={() => removeGateAt(i)}
                                title={`Remove ${gate.type}(q1)`}
                                className={`w-10 h-10 rounded-lg flex items-center justify-center font-bold text-white shadow-md transition-all hover:ring-2 hover:ring-red-400 ${colorClass} ${
                                  isCurrent ? 'ring-2 ring-amber-400 scale-105' : ''
                                }`}
                              >
                                {gate.type}
                              </button>
                            ) : (
                              <div className="w-10 h-10" />
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>

            {/* Live Dirac Statevector Readout */}
            <div className="p-3.5 rounded-xl bg-slate-900 text-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Statevector |ψ⟩
              </span>
              <code className="font-mono text-sm font-bold text-emerald-300 overflow-x-auto">
                |ψ⟩ = {snapshot.diracString}
              </code>
            </div>

            {/* Gate Sequence Badges */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold text-slate-500 uppercase">Gate Sequence:</span>
              {circuit.length === 0 ? (
                <span className="text-sm text-slate-400 italic">Empty circuit (|00⟩)</span>
              ) : (
                circuit.map((gate, i) => (
                  <button key={i} onClick={() => removeGateAt(i)} title="Click to remove">
                    <Badge
                      color={
                        gate.type === 'H'
                          ? 'blue'
                          : gate.type === 'X'
                          ? 'red'
                          : gate.type === 'Z'
                          ? 'amber'
                          : gate.type === 'S'
                          ? 'green'
                          : 'violet'
                      }
                    >
                      {gate.type === 'CNOT'
                        ? `CNOT(q${gate.control ?? 0}→q${gate.target})`
                        : `${gate.type}(q${gate.target})`}{' '}
                      ×
                    </Badge>
                  </button>
                ))
              )}
            </div>

            {showQiskit && (
              <div className="rounded-xl overflow-hidden border border-slate-800 bg-slate-950">
                <div className="flex items-center justify-between px-3 py-2 bg-slate-900 border-b border-slate-800">
                  <span className="text-[11px] font-mono text-slate-400">Equivalent Qiskit Python</span>
                  <button
                    onClick={handleCopyQiskit}
                    className="text-[11px] font-semibold text-slate-300 hover:text-white flex items-center gap-1"
                  >
                    {copiedQiskit ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" /> Copied
                      </>
                    ) : (
                      <>
                        <Clipboard className="w-3.5 h-3.5" /> Copy
                      </>
                    )}
                  </button>
                </div>
                <pre className="p-4 text-xs font-mono text-emerald-300 overflow-x-auto">
                  <code>{qiskitCode}</code>
                </pre>
              </div>
            )}
          </div>
        </Card>

        {/* Measurement Probabilities & Amplitudes */}
        <Card title="Quantum State Measurement" subtitle="Output probabilities, complex amplitudes, and phase">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={snapshot.probabilities} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                  <XAxis type="number" domain={[0, 1]} tickFormatter={(v) => `${(v * 100).toFixed(0)}%`} />
                  <YAxis
                    type="category"
                    dataKey="label"
                    width={50}
                    tick={{ fontFamily: 'monospace', fontWeight: 'bold' }}
                  />
                  <Tooltip formatter={(v: number) => `${(v * 100).toFixed(1)}%`} />
                  <Bar dataKey="prob" radius={[0, 8, 8, 0]}>
                    {snapshot.probabilities.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="space-y-4">
              <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-2 text-sm">
                <Activity className="w-4 h-4 text-violet-500" />
                Basis Amplitudes, Phase Wheels & Probabilities
              </h4>
              <div className="space-y-2">
                {snapshot.probabilities.map((result, i) => (
                  <div
                    key={result.label}
                    className="flex items-center justify-between p-2.5 bg-slate-50 dark:bg-slate-800 rounded-lg text-xs gap-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono font-bold text-sm">{result.label}</span>
                      <span className="font-mono text-slate-500 dark:text-slate-400 truncate">
                        α={result.amplitudeLabel}
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5 flex-shrink-0">
                      <PhaseWheel phaseDeg={result.phaseDeg} prob={result.prob} />
                      <div className="w-16 bg-slate-200 dark:bg-slate-700 rounded-full h-2 overflow-hidden">
                        <div
                          className="h-2 rounded-full transition-all duration-500"
                          style={{
                            width: `${result.prob * 100}%`,
                            backgroundColor: CHART_COLORS[i % CHART_COLORS.length],
                          }}
                        />
                      </div>
                      <span className="font-bold font-mono w-12 text-right">{(result.prob * 100).toFixed(1)}%</span>
                    </div>
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Phase wheels show complex phase φ ∈ [-180°, 180°]. Try <code>H → S</code> or <code>H → Z</code> on |q₀⟩ to watch the phase dial rotate while probabilities stay 50/50.
              </p>

              {snapshot.isSuperposition && (
                <div className="p-3.5 bg-violet-50 dark:bg-violet-900/20 rounded-xl border border-violet-200 dark:border-violet-800 flex items-start gap-2.5">
                  <Zap className="w-4 h-4 text-violet-600 mt-0.5 flex-shrink-0" />
                  <p className="text-xs text-violet-800 dark:text-violet-200">
                    <strong>Superposition Active:</strong> Multiple computational basis states have non-zero probability amplitudes.
                  </p>
                </div>
              )}

              {snapshot.isEntangled && (
                <div className="p-3.5 bg-pink-50 dark:bg-pink-900/20 rounded-xl border border-pink-200 dark:border-pink-800 flex items-start gap-2.5">
                  <Network className="w-4 h-4 text-pink-600 mt-0.5 flex-shrink-0" />
                  <p className="text-xs text-pink-800 dark:text-pink-200">
                    <strong>Entanglement Verified (Concurrence = {snapshot.concurrence}):</strong> Single-qubit states are correlated and cannot be factored independently.
                  </p>
                </div>
              )}
            </div>
          </div>
        </Card>

        {/* Dual Reduced Bloch Spheres */}
        <Card
          title="Individual Qubit Bloch Spheres"
          subtitle="Computed from reduced density matrices ρ₀ and ρ₁"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 flex flex-col items-center">
              <BlochSphere
                theta={snapshot.blochVectors[0].theta}
                phi={snapshot.blochVectors[0].phi}
                vector={snapshot.blochVectors[0]}
                size={185}
                label="Qubit |q₀⟩"
              />
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 flex flex-col items-center">
              <BlochSphere
                theta={snapshot.blochVectors[1].theta}
                phi={snapshot.blochVectors[1].phi}
                vector={snapshot.blochVectors[1]}
                size={185}
                label="Qubit |q₁⟩"
              />
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};
