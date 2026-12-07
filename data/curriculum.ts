import { LearningModule, LearningTrackKey, PageView } from '../types';

export const LEARNING_TRACKS: {
  key: LearningTrackKey;
  label: string;
  subtitle: string;
  order: number;
}[] = [
  {
    key: 'basics',
    label: '1. Quantum Foundations',
    subtitle: 'Qubits, superposition, and measurement',
    order: 1,
  },
  {
    key: 'gates',
    label: '2. Gate Logic & Entanglement',
    subtitle: 'Unitary transformations and multi-qubit states',
    order: 2,
  },
  {
    key: 'vqc',
    label: '3. Variational Quantum ML',
    subtitle: 'Feature maps, ansatzes, and hybrid optimization',
    order: 3,
  },
  {
    key: 'mitigation',
    label: '4. NISQ Noise & Mitigation',
    subtitle: 'Decoherence and Zero Noise Extrapolation',
    order: 4,
  },
];

export const CORE_CURRICULUM: LearningModule[] = [
  {
    id: 'basics-1',
    trackKey: 'basics',
    order: 1,
    title: 'From Classical Bits to Qubits',
    description:
      'Understand why quantum states differ from classical 0/1 bits and how probability amplitudes encode information.',
    difficulty: 'Beginner',
    estimatedTime: '12m',
    xpReward: 100,
    topics: ['Qubits', 'Hilbert Space', 'Probability Amplitudes'],
    iconType: 'atom',
    videoUrl: 'https://www.youtube.com/watch?v=QuR969uMICM',
    sections: [
      {
        heading: 'The Classical Bit vs. The Qubit',
        body: 'A classical bit lives strictly in one of two definite states: 0 or 1. A qubit lives in a two-dimensional complex vector space, meaning its state is a normalized linear combination of the computational basis states |0⟩ and |1⟩.',
        formula: '|ψ⟩ = α|0⟩ + β|1⟩,   where |α|² + |β|² = 1',
        keyTakeaway:
          'α and β are complex probability amplitudes—not probabilities themselves. You square their magnitudes to get measurement probabilities.',
      },
      {
        heading: 'Creating Your First Qubit in Qiskit',
        body: 'By default, quantum simulators initialize every qubit in |0⟩. Measuring immediately gives 0 with 100% certainty.',
        codeSnippet: `from qiskit import QuantumCircuit

qc = QuantumCircuit(1, 1)
qc.measure(0, 0)
print(qc.draw())`,
      },
    ],
    quiz: [
      {
        id: 'basics-1-q1',
        question: 'If a qubit is in state |ψ⟩ = (1/√2)|0⟩ + (1/√2)|1⟩, what is the probability of measuring |1⟩?',
        options: ['25%', '50%', '70.7%', '100%'],
        correctIndex: 1,
        explanation: 'The probability is |β|² = (1/√2)² = 1/2 = 50%.',
      },
      {
        id: 'basics-1-q2',
        question: 'What constraint must the complex amplitudes α and β always satisfy?',
        options: ['α + β = 1', '|α|² + |β|² = 1', 'α × β = 0', '|α| - |β| = 1'],
        correctIndex: 1,
        explanation: 'Total measurement probability across all basis outcomes must sum to 1.',
      },
    ],
    labPrompt: 'Open the Simulation Lab and observe the default |00⟩ probability distribution before adding any gates.',
    relatedResources: [
      { title: 'IBM Quantum Learning: Basics of Quantum Information', url: 'https://learning.quantum.ibm.com/' },
      { title: 'Qiskit Textbook: Representing Qubit States', url: 'https://github.com/Qiskit/textbook' },
    ],
  },
  {
    id: 'basics-2',
    trackKey: 'basics',
    order: 2,
    title: 'Superposition & Measurement Collapse',
    description:
      'Explore how the Hadamard gate places qubits on the equator of the Bloch sphere and why measurement is irreversible.',
    difficulty: 'Beginner',
    estimatedTime: '15m',
    xpReward: 120,
    topics: ['Superposition', 'Hadamard Gate', 'Bloch Sphere'],
    iconType: 'atom',
    videoUrl: 'https://www.youtube.com/watch?v=OWJCfOvochA',
    sections: [
      {
        heading: 'Putting a Qubit into Superposition',
        body: 'The Hadamard (H) gate rotates |0⟩ to the equal superposition state |+⟩ = (|0⟩ + |1⟩)/√2. Applying H a second time interferes the amplitudes back into |0⟩—demonstrating that quantum gates are reversible until measurement.',
        formula: 'H|0⟩ = (|0⟩ + |1⟩)/√2 = |+⟩,   H|+⟩ = |0⟩',
        keyTakeaway:
          'Superposition is not "the qubit secretly being 0 or 1"—interference only works because both amplitudes coexist with relative phase.',
      },
      {
        heading: 'Hadamard Interference in Code',
        body: 'Applying H twice cancels the |1⟩ amplitude via destructive interference.',
        codeSnippet: `from qiskit import QuantumCircuit

qc = QuantumCircuit(1, 1)
qc.h(0)  # Enter superposition |+⟩
qc.h(0)  # Interfere back to |0⟩
qc.measure(0, 0)`,
      },
    ],
    quiz: [
      {
        id: 'basics-2-q1',
        question: 'What happens if you apply two Hadamard (H) gates back-to-back to a qubit starting in |0⟩?',
        options: [
          'It stays in a 50/50 superposition',
          'It flips to |1⟩',
          'It returns deterministically to |0⟩',
          'It becomes entangled',
        ],
        correctIndex: 2,
        explanation: 'Hadamard is its own inverse (H² = I), so interference returns the state to |0⟩.',
      },
      {
        id: 'basics-2-q2',
        question: 'What happens to a superposition state immediately after a Z-basis measurement?',
        options: [
          'It stays in superposition',
          'It collapses to either |0⟩ or |1⟩',
          'Its phase doubles',
          'It resets to |+⟩',
        ],
        correctIndex: 1,
        explanation: 'Measurement projects the state onto one classical basis outcome.',
      },
    ],
    labPrompt: 'Try applying H once in the Simulation Lab (50/50 split), then apply H a second time to verify interference.',
    relatedResources: [
      { title: 'IBM Quantum Composer Interactive Tool', url: 'https://quantum.ibm.com/composer' },
    ],
  },
  {
    id: 'gates-1',
    trackKey: 'gates',
    order: 3,
    title: 'Single-Qubit Pauli & Phase Gates',
    description:
      'Master bit flips (X), phase flips (Z), and parameterized rotations (Ry) that form the building blocks of QML circuits.',
    difficulty: 'Beginner',
    estimatedTime: '18m',
    xpReward: 150,
    topics: ['Pauli-X', 'Pauli-Z', 'Rotation Gates'],
    iconType: 'binary',
    videoUrl: 'https://www.youtube.com/watch?v=F_Riqjdh2oM',
    sections: [
      {
        heading: 'Bit Flip (X) vs. Phase Flip (Z)',
        body: 'The Pauli-X gate acts like a classical NOT gate, swapping |0⟩ and |1⟩. The Pauli-Z gate leaves |0⟩ unchanged and negates the phase of |1⟩. While Z alone does not change Z-basis measurement probabilities on |0⟩ or |1⟩, it flips |+⟩ into |-⟩.',
        formula: 'X|0⟩ = |1⟩,   Z|1⟩ = -|1⟩,   Z|+⟩ = |-⟩',
        keyTakeaway:
          'Phase differences invisible in the standard basis become observable once you apply another Hadamard gate (H → Z → H equals X!).',
      },
      {
        heading: 'Parameterized Rotations for ML',
        body: 'In Quantum Machine Learning, continuous rotation gates like Ry(θ) act like trainable neural network weights.',
        codeSnippet: `import numpy as np
from qiskit import QuantumCircuit

qc = QuantumCircuit(1)
qc.ry(np.pi / 3, 0)  # Trainable angle θ`,
      },
    ],
    quiz: [
      {
        id: 'gates-1-q1',
        question: 'Which gate sequence transforms |0⟩ into |1⟩ using interference?',
        options: ['H → H', 'H → Z → H', 'Z → Z', 'X → X'],
        correctIndex: 1,
        explanation: 'H Z H = X, flipping |0⟩ to |1⟩ via a phase flip in the Hadamard basis.',
      },
      {
        id: 'gates-1-q2',
        question: 'Why are rotation gates (Rx, Ry, Rz) critical for Quantum ML?',
        options: [
          'They have continuous angle parameters θ that optimizers can tune',
          'They eliminate all hardware noise',
          'They replace the need for measurements',
          'They only work on 100+ qubits',
        ],
        correctIndex: 0,
        explanation: 'Variational circuits optimize rotation angles θ using gradient or gradient-free optimizers.',
      },
    ],
    labPrompt: 'In the Simulation Lab, test H → Z → H on q₀ and verify that |00⟩ flips cleanly to |10⟩.',
    targetPage: PageView.PLAYGROUND,
    relatedResources: [
      { title: 'Qiskit Circuit Library Documentation', url: 'https://docs.quantum.ibm.com/api/qiskit/circuit_library' },
    ],
  },
  {
    id: 'gates-2',
    trackKey: 'gates',
    order: 4,
    title: 'CNOT & Quantum Entanglement',
    description:
      'Combine Hadamard and Controlled-NOT (CNOT) gates to create non-separable Bell states.',
    difficulty: 'Intermediate',
    estimatedTime: '20m',
    xpReward: 180,
    topics: ['CNOT', 'Bell States', 'Entanglement'],
    iconType: 'binary',
    videoUrl: 'https://www.youtube.com/watch?v=ZuvK-od7jZA',
    sections: [
      {
        heading: 'How CNOT Works',
        body: 'CNOT takes two qubits: a control and a target. If the control qubit is |1⟩, it flips the target qubit (applies X). If the control is |0⟩, the target stays unchanged.',
        formula: 'CNOT|00⟩ = |00⟩,   CNOT|10⟩ = |11⟩',
        keyTakeaway:
          'When the control qubit is in superposition |+⟩, CNOT correlates both qubits into an entangled Bell pair.',
      },
      {
        heading: 'Creating a Bell State',
        body: 'Applying H on q₀ followed by CNOT(q₀, q₁) creates (|00⟩ + |11⟩)/√2—measuring one qubit instantly tells you the state of the other.',
        codeSnippet: `from qiskit import QuantumCircuit

qc = QuantumCircuit(2)
qc.h(0)
qc.cx(0, 1)  # Entangles q0 and q1`,
      },
    ],
    quiz: [
      {
        id: 'gates-2-q1',
        question: 'In the Bell state (|00⟩ + |11⟩)/√2, what is the probability of measuring |01⟩?',
        options: ['0%', '25%', '50%', '100%'],
        correctIndex: 0,
        explanation: 'Only |00⟩ and |11⟩ have non-zero amplitudes (50% each).',
      },
      {
        id: 'gates-2-q2',
        question: 'What happens if you apply CNOT to |00⟩ without a Hadamard first?',
        options: [
          'It creates a Bell state',
          'It stays |00⟩ because the control qubit is 0',
          'It flips both qubits to |11⟩',
          'It creates equal superposition across 4 states',
        ],
        correctIndex: 1,
        explanation: 'Since control q₀ is |0⟩, CNOT acts as the identity on the target.',
      },
    ],
    labPrompt: 'Use the Simulation Lab to build H(q₀) followed by CNOT and verify 50% |00⟩ and 50% |11⟩.',
    relatedResources: [
      { title: 'Bell States & Entanglement Tutorial', url: 'https://learning.quantum.ibm.com/' },
    ],
  },
  {
    id: 'vqc-1',
    trackKey: 'vqc',
    order: 5,
    title: 'Data Encoding & Quantum Feature Maps',
    description:
      'Learn how classical tabular features (like Iris measurements) are embedded into quantum Hilbert space.',
    difficulty: 'Intermediate',
    estimatedTime: '22m',
    xpReward: 200,
    topics: ['Angle Encoding', 'ZZFeatureMap', 'Feature Scaling'],
    iconType: 'code',
    videoUrl: 'https://www.youtube.com/watch?v=JhHMJCUmq28',
    sections: [
      {
        heading: 'Why Encoding Matters in QML',
        body: 'Quantum computers operate on quantum states, not raw CSV numbers. A feature map U(x) converts a classical vector x into a quantum state |φ(x)⟩ = U(x)|0⟩ⁿ. In Angle Encoding, each feature xᵢ becomes a rotation angle on qubit i.',
        formula: '|φ(x)⟩ = ⊗ᵢ Ry(xᵢ)|0⟩',
        keyTakeaway:
          'Always normalize features to [0, π] or [-π, π] before angle encoding so large numbers do not wrap ambiguously around 2π.',
      },
      {
        heading: 'Entangling Feature Maps (ZZFeatureMap)',
        body: 'Adding entangling Z-Z interactions lets the circuit capture pairwise correlations between features—similar to a polynomial kernel in classical SVMs.',
        codeSnippet: `from qiskit.circuit.library import ZZFeatureMap

fmap = ZZFeatureMap(feature_dimension=4, reps=2)
print(fmap.decompose().draw())`,
      },
    ],
    quiz: [
      {
        id: 'vqc-1-q1',
        question: 'Why should classical features be scaled to [0, π] before Angle Encoding?',
        options: [
          'Quantum gates are periodic in 2π, so unscaled values wrap around',
          'Qubits cannot store negative floating-point numbers in Python',
          'Scaling reduces the number of qubits to 1',
          'It removes the need for a feature map',
        ],
        correctIndex: 0,
        explanation: 'Because Ry(θ + 2π) produces the same physical state (up to global phase) as Ry(θ), normalizing prevents feature aliasing.',
      },
    ],
    labPrompt: 'Visit the Playground to adjust Iris feature sliders and inspect how feature values change qubit state angles.',
    targetPage: PageView.PLAYGROUND,
    relatedResources: [
      { title: 'PennyLane: Quantum Embeddings', url: 'https://pennylane.ai/qml/glossary/quantum_embedding' },
    ],
  },
  {
    id: 'vqc-2',
    trackKey: 'vqc',
    order: 6,
    title: 'Variational Quantum Classifiers (VQC)',
    description:
      'Combine parameterized ansatz circuits with classical gradient-based or COBYLA optimizers to train classifiers.',
    difficulty: 'Advanced',
    estimatedTime: '25m',
    xpReward: 250,
    topics: ['VQC', 'Ansatz', 'Parameter-Shift Rule'],
    iconType: 'code',
    videoUrl: 'https://www.youtube.com/watch?v=g_IaVepNDT4',
    sections: [
      {
        heading: 'The Hybrid Quantum-Classical Loop',
        body: 'A Variational Quantum Classifier pairs a fixed data-encoding circuit U(x) with a trainable parameterized ansatz W(θ). The quantum processor evaluates expectation values ⟨Z⟩, and a classical optimizer updates θ to minimize cross-entropy loss.',
        formula: 'f(x; θ) = ⟨0| U†(x) W†(θ) M W(θ) U(x) |0⟩',
        keyTakeaway:
          'Only the expectation evaluation runs on the QPU/simulator; loss calculation and parameter updates happen on classical CPU/GPU.',
      },
      {
        heading: 'Trade-off: Expressibility vs. Barren Plateaus',
        body: 'Adding too many ansatz layers can cause gradients to vanish exponentially ("barren plateaus"), making deep random circuits untrainable on current hardware.',
        codeSnippet: `from qiskit.circuit.library import RealAmplitudes

ansatz = RealAmplitudes(num_qubits=4, reps=2)
print("Trainable parameters:", ansatz.num_parameters)`,
      },
    ],
    quiz: [
      {
        id: 'vqc-2-q1',
        question: 'In a hybrid VQC training loop, what runs on the classical computer?',
        options: [
          'Quantum state interference',
          'Physical qubit entanglement',
          'Loss calculation and updating trainable angles θ',
          'Wavefunction collapse',
        ],
        correctIndex: 2,
        explanation: 'Classical optimizers (Adam, COBYLA, SPSA) compute loss and propose updated θ parameters.',
      },
      {
        id: 'vqc-2-q2',
        question: 'What is a "barren plateau" in variational quantum training?',
        options: [
          'A hardware cooling failure',
          'Exponentially vanishing gradients in deep/over-entangled circuits',
          '100% classification accuracy on epoch 1',
          'Running out of classical RAM',
        ],
        correctIndex: 1,
        explanation: 'As circuit depth and qubit count grow, random ansatz gradients flatten near zero, stalling training.',
      },
    ],
    labPrompt: 'Launch Training or Playground to compare VQC predictions against classical baselines.',
    targetPage: PageView.TRAINING,
    relatedResources: [
      { title: 'Qiskit Machine Learning: VQC Guide', url: 'https://qiskit-community.github.io/qiskit-machine-learning/' },
    ],
  },
  {
    id: 'mitigation-1',
    trackKey: 'mitigation',
    order: 7,
    title: 'Understanding NISQ Noise & Gate Errors',
    description:
      'Analyze why two-qubit CNOT errors, readout noise, and decoherence (T1/T2) degrade circuit fidelity.',
    difficulty: 'Intermediate',
    estimatedTime: '18m',
    xpReward: 180,
    topics: ['NISQ', 'Decoherence', 'Readout Error'],
    iconType: 'shield',
    videoUrl: 'https://www.youtube.com/watch?v=JhHMJCUmq28',
    sections: [
      {
        heading: 'Sources of Quantum Hardware Noise',
        body: 'Today’s Noisy Intermediate-Scale Quantum (NISQ) devices lack full fault-tolerant error correction. Three dominant error sources limit circuit depth: thermal relaxation (T₁), dephasing (T₂), and two-qubit gate infidelity (CNOT/ECR gates are typically 5–10× noisier than single-qubit rotations).',
        keyTakeaway:
          'Minimizing two-qubit gate count and circuit depth is the single highest-leverage optimization on NISQ hardware.',
      },
    ],
    quiz: [
      {
        id: 'mitigation-1-q1',
        question: 'Which circuit component usually contributes the highest gate error on superconducting QPUs?',
        options: [
          'Single-qubit Rz virtual gates',
          'Two-qubit entangling gates (e.g., CNOT)',
          'Classical variable assignment',
          'Circuit comments',
        ],
        correctIndex: 1,
        explanation: 'Two-qubit gates require physical coupling between qubits and typically have ~10× higher error rates.',
      },
    ],
    labPrompt: 'Explore the Error Mitigation tab to inspect raw vs. mitigated expectation curves.',
    targetPage: PageView.MITIGATION,
    relatedResources: [
      { title: 'IBM Quantum: Noise & Error Mitigation', url: 'https://docs.quantum.ibm.com/guides/error-mitigation-and-suppression-techniques' },
    ],
  },
  {
    id: 'mitigation-2',
    trackKey: 'mitigation',
    order: 8,
    title: 'Zero Noise Extrapolation (ZNE)',
    description:
      'Learn how intentionally amplifying circuit noise lets you extrapolate backward to an ideal zero-noise estimate.',
    difficulty: 'Advanced',
    estimatedTime: '22m',
    xpReward: 250,
    topics: ['ZNE', 'Unitary Folding', 'Extrapolation'],
    iconType: 'shield',
    videoUrl: 'https://www.youtube.com/watch?v=g_IaVepNDT4',
    sections: [
      {
        heading: 'How Zero Noise Extrapolation Works',
        body: 'If you cannot eliminate hardware noise directly, you can deliberately scale it up! By replacing a circuit U with U·U†·U (unitary folding), the logical operation stays identical while noise triples (scale λ = 3). Measuring at λ = 1, 2, 3 lets you fit a curve and extrapolate back to λ = 0.',
        formula: '⟨O⟩(λ = 0) ≈ Extrapolate(⟨O⟩(λ₁), ⟨O⟩(λ₂), ⟨O⟩(λ₃))',
        keyTakeaway:
          'ZNE requires zero extra ancilla qubits, making it practical for near-term VQC inference and chemistry experiments.',
      },
    ],
    quiz: [
      {
        id: 'mitigation-2-q1',
        question: 'Why does unitary folding (replacing U with U·U†·U) preserve the ideal logical computation?',
        options: [
          'Because U·U† = I, so U·I = U ideally while physical noise accumulates 3×',
          'Because it deletes all CNOT gates',
          'Because it runs the circuit at higher clock speed',
          'Because it converts qubits into classical bits',
        ],
        correctIndex: 0,
        explanation: 'Ideally U† undoes U, leaving the net unitary unchanged while tripling gate count and noise exposure.',
      },
    ],
    labPrompt: 'Run a ZNE simulation in Error Mitigation to see λ = 1..3 points extrapolated back to λ = 0.',
    targetPage: PageView.MITIGATION,
    relatedResources: [
      { title: 'Mitiq Documentation: Zero Noise Extrapolation', url: 'https://mitiq.readthedocs.io/' },
    ],
  },
];

export const getRankForXp = (xp: number): string => {
  if (xp >= 1000) return 'Quantum Architect';
  if (xp >= 550) return 'Practitioner';
  if (xp >= 220) return 'Explorer';
  return 'Novice';
};
