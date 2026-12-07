import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Atom,
  BookOpen,
  CheckCircle2,
  Cpu,
  Eraser,
  FlaskConical,
  GraduationCap,
  Microscope,
  Moon,
  Network,
  ShieldCheck,
  Sparkles,
  Sun,
  Zap,
} from 'lucide-react';
import { QoreLogo } from '../components/QoreLogo';
import { BlochSphere } from '../components/BlochSphere';
import { CircuitGate, simulate2Qubits } from '../utils/quantumSim';

interface LandingProps {
  onEnter: () => void;
  isDarkMode?: boolean;
  toggleTheme?: () => void;
}

export const Landing: React.FC<LandingProps> = ({ onEnter, isDarkMode, toggleTheme }) => {
  const [heroCircuit, setHeroCircuit] = useState<CircuitGate[]>([
    { type: 'H', target: 0 },
  ]);

  const snapshot = useMemo(() => simulate2Qubits(heroCircuit), [heroCircuit]);

  const addHeroGate = (gate: CircuitGate) => {
    setHeroCircuit((prev) => (prev.length >= 6 ? [...prev.slice(1), gate] : [...prev, gate]));
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 relative overflow-hidden font-sans selection:bg-violet-200 selection:text-violet-950 transition-colors duration-300">
      {/* Precision Quantum Coordinate Grid + Subtle Radial Glow */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.35] dark:opacity-[0.18]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(148,163,184,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.22) 1px, transparent 1px)',
          backgroundSize: '44px 44px',
        }}
      />
      <div className="absolute -top-40 right-[-10%] w-[680px] h-[680px] bg-violet-500/15 dark:bg-violet-600/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 left-[-10%] w-[620px] h-[620px] bg-cyan-500/15 dark:bg-indigo-600/20 rounded-full blur-3xl pointer-events-none" />

      {/* Top Navigation */}
      <header className="relative z-20 border-b border-slate-200/70 dark:border-slate-800/80 bg-white/75 dark:bg-slate-950/75 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <QoreLogo size="md" />

          <div className="flex items-center gap-2 sm:gap-3">
            {toggleTheme && (
              <button
                onClick={toggleTheme}
                aria-label="Toggle theme"
                className="p-2 rounded-full text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </button>
            )}
            <button
              onClick={onEnter}
              className="hidden sm:inline-flex px-4 py-2 text-sm font-bold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              Sign In
            </button>
            <button
              onClick={onEnter}
              className="inline-flex items-center gap-2 px-4 sm:px-5 py-2 text-sm font-bold text-white rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 shadow-lg shadow-violet-500/20 transition-all hover:scale-[1.02]"
            >
              Launch Workspace <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-20">
        {/* Asymmetric Hero: Value Prop + Live Interactive Quantum Sandbox */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-7 space-y-7 animate-fade-in">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm text-xs font-bold text-violet-600 dark:text-violet-400">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              NumPy Statevector Engine • Interactive Curriculum
            </div>

            <h1 className="text-4xl sm:text-5xl xl:text-6xl font-black tracking-tight leading-[1.08] text-slate-900 dark:text-white">
              Quantum Precision. <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-600 via-indigo-500 to-emerald-500 dark:from-violet-400 dark:via-indigo-400 dark:to-emerald-400">
                Hybrid Intelligence.
              </span>
            </h1>

            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed font-medium">
              Master quantum computing on an interactive 3D Bloch sphere, bridge gates into Variational Quantum Classifiers (VQC), and stabilize NISQ outputs with Zero Noise Extrapolation.
            </p>

            {/* Dual Entry Track Buttons */}
            <div className="flex flex-col sm:flex-row gap-3.5 pt-1">
              <button
                onClick={onEnter}
                className="group inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-2xl text-sm sm:text-base font-bold text-white bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 shadow-xl shadow-violet-500/25 transition-all hover:-translate-y-0.5"
              >
                <GraduationCap className="w-5 h-5" />
                Start Learning Track
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>

              <button
                onClick={onEnter}
                className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-2xl text-sm sm:text-base font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-violet-400 dark:hover:border-violet-500 shadow-sm transition-all hover:-translate-y-0.5"
              >
                <Microscope className="w-5 h-5 text-indigo-500" />
                Open Researcher Studio
              </button>
            </div>

            {/* Technical Highlight Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-slate-200/70 dark:border-slate-800/80">
              {[
                { label: 'Structured Lessons', value: '4 Tracks' },
                { label: 'Live Circuit Lab', value: '3D Bloch' },
                { label: 'Inference Engine', value: 'NumPy VQC' },
                { label: 'Noise Correction', value: 'ZNE + CDR' },
              ].map((stat) => (
                <div key={stat.label}>
                  <p className="font-mono text-sm font-black text-slate-900 dark:text-white">{stat.value}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Right Column: Live Interactive Quantum Sandbox */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-800 shadow-2xl shadow-slate-200/60 dark:shadow-black/40 overflow-hidden backdrop-blur-xl">
              <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/80 dark:bg-slate-800/40">
                <div className="flex items-center gap-2">
                  <FlaskConical className="w-4 h-4 text-violet-500" />
                  <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                    Live 2-Qubit Sandbox
                  </span>
                </div>
                <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/50">
                  Interactive
                </span>
              </div>

              <div className="p-5 space-y-5">
                {/* Gate Controls */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Click gates to mutate state
                    </span>
                    <button
                      onClick={() => setHeroCircuit([])}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500 hover:text-violet-600 dark:hover:text-violet-400"
                    >
                      <Eraser className="w-3 h-3" /> Reset
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      onClick={() => addHeroGate({ type: 'H', target: 0 })}
                      className="px-3 py-1.5 rounded-lg bg-blue-500 hover:bg-blue-600 text-white font-mono text-xs font-bold transition-colors"
                    >
                      + H(q₀)
                    </button>
                    <button
                      onClick={() => addHeroGate({ type: 'X', target: 0 })}
                      className="px-3 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-600 text-white font-mono text-xs font-bold transition-colors"
                    >
                      + X(q₀)
                    </button>
                    <button
                      onClick={() => addHeroGate({ type: 'S', target: 0 })}
                      className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white font-mono text-xs font-bold transition-colors"
                    >
                      + S(q₀)
                    </button>
                    <button
                      onClick={() => addHeroGate({ type: 'CNOT', control: 0, target: 1 })}
                      className="px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-700 text-white font-mono text-xs font-bold transition-colors"
                    >
                      + CNOT
                    </button>
                    <button
                      onClick={() =>
                        setHeroCircuit([
                          { type: 'H', target: 0 },
                          { type: 'CNOT', control: 0, target: 1 },
                        ])
                      }
                      className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-violet-100 dark:hover:bg-violet-900/40 text-slate-700 dark:text-slate-200 font-mono text-xs font-bold transition-colors"
                    >
                      Bell Pair
                    </button>
                  </div>
                </div>

                {/* Live 3D Bloch Sphere + Statevector */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center bg-slate-50 dark:bg-slate-950/60 rounded-2xl p-4 border border-slate-200/70 dark:border-slate-800">
                  <BlochSphere
                    theta={snapshot.blochVectors[0].theta}
                    phi={snapshot.blochVectors[0].phi}
                    vector={snapshot.blochVectors[0]}
                    size={168}
                    label="Qubit |q₀⟩"
                  />

                  <div className="space-y-2.5">
                    {snapshot.probabilities.map((p) => (
                      <div key={p.label} className="space-y-1">
                        <div className="flex justify-between font-mono text-[11px]">
                          <span className="font-bold text-slate-700 dark:text-slate-200">{p.label}</span>
                          <span className="text-slate-500 dark:text-slate-400">
                            {(p.prob * 100).toFixed(0)}%
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-violet-500 to-cyan-400 rounded-full transition-all duration-300"
                            style={{ width: `${p.prob * 100}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Statevector Dirac Readout */}
                <div className="p-3 rounded-xl bg-slate-900 text-slate-100 flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-emerald-300 truncate">
                    |ψ⟩ = {snapshot.diracString}
                  </span>
                  {snapshot.isEntangled ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-pink-500/20 text-pink-300 border border-pink-500/30 flex-shrink-0">
                      <Network className="w-3 h-3" /> Entangled
                    </span>
                  ) : snapshot.isSuperposition ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-violet-500/20 text-violet-300 border border-violet-500/30 flex-shrink-0">
                      <Zap className="w-3 h-3" /> Superposition
                    </span>
                  ) : (
                    <span className="text-[10px] font-mono text-slate-400 flex-shrink-0">Basis State</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Feature Pillar Grid */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              icon: <Cpu className="w-6 h-6 text-blue-600 dark:text-blue-400" />,
              tint: 'bg-blue-50 dark:bg-blue-900/20 border-blue-100 dark:border-blue-900',
              title: 'Hybrid VQC Modelling',
              desc: 'Compare parameterized Variational Quantum Classifiers against Logistic Regression, SVM, and Random Forest baselines.',
            },
            {
              icon: <ShieldCheck className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />,
              tint: 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-100 dark:border-emerald-900',
              title: 'Zero Noise Extrapolation',
              desc: 'Simulate depolarizing hardware noise across folded circuit scales and extrapolate back to the ideal expectation value.',
            },
            {
              icon: <Sparkles className="w-6 h-6 text-violet-600 dark:text-violet-400" />,
              tint: 'bg-violet-50 dark:bg-violet-900/20 border-violet-100 dark:border-violet-900',
              title: 'Guided Quantum Curriculum',
              desc: 'Progress from qubits and interference to VQCs with quizzes, Qiskit snippets, phase wheels, and step-by-step circuit debugging.',
            },
          ].map((card) => (
            <div
              key={card.title}
              className="p-6 rounded-2xl bg-white/90 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-md transition-all"
            >
              <div className={`w-12 h-12 rounded-xl border flex items-center justify-center mb-4 ${card.tint}`}>
                {card.icon}
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">{card.title}</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{card.desc}</p>
            </div>
          ))}
        </section>

        {/* Dual Workspace Breakdown */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-violet-600 dark:text-violet-400">
              <GraduationCap className="w-4 h-4" /> Student Experience
            </div>
            <h3 className="text-2xl font-extrabold text-slate-900 dark:text-white">
              From First Qubit to VQC Mastery
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
              {[
                '4 structured learning tracks with persistent XP & track unlocks',
                'Interactive 2-qubit lab with phase wheels & gate step debugger',
                'Concept Explorer & Study Aid for technical PDFs',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 mt-0.5 flex-shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="p-8 rounded-3xl bg-slate-900 dark:bg-slate-900/95 text-white border border-slate-800 space-y-4 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-48 h-48 bg-violet-500/15 rounded-full blur-2xl -mr-10 -mt-10 pointer-events-none" />
            <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-emerald-400">
              <BookOpen className="w-4 h-4" /> Researcher Studio
            </div>
            <h3 className="text-2xl font-extrabold">Full-Stack Quantum ML Pipeline</h3>
            <ul className="space-y-2.5 text-sm text-slate-300">
              {[
                'Interactive feature sliders & Bloch statevector inspector',
                'Confusion matrices, macro/weighted F1 & ROC curves',
                'Experiment tracking, Model Registry & AI research synthesis',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <Atom className="w-4 h-4 text-violet-400 mt-0.5 flex-shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-slate-200/70 dark:border-slate-800/80 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <span className="font-semibold">&copy; 2026 Qore Quantum ML Platform</span>
          <button
            onClick={onEnter}
            className="font-bold text-violet-600 dark:text-violet-400 hover:underline inline-flex items-center gap-1"
          >
            Enter Platform <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </footer>
    </div>
  );
};
