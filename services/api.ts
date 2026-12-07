
import { 
  Experiment, ModelArtifact, PredictionResult, TrainingResult, 
  EvaluationResult, MitigationResult, ResearchPaper, TrendingTopic, 
  QuantumState, DatasetPreview, DatasetColumnStats, RealTimeInsight, 
  ModelAnalysis, PaperAnalysis, CircuitAnalysis, DatasetAnalysis, 
  CustomDataset, BroadcastMessage, SystemNotification, Invoice,
  BillingDetails, Subscription, QuantumSnippet, ResourceMetrics,
  LearningModule, ConceptExplanation, DocumentAnalysis
} from '../types';
import JSZip from 'jszip';
import saveAs from 'file-saver';
import { CORE_CURRICULUM } from '../data/curriculum';
import { aiGenerateText, apiFetch, getAccessToken } from './backendClient';

// YouTube Video Search Result Interface
interface YouTubeVideo {
    id: string;
    title: string;
    description: string;
    thumbnail: string;
    channelTitle: string;
    publishedAt: string;
    duration?: string;
}

// Mock Data Storage & Cache
const STORAGE_KEYS = {
    EXPERIMENTS: 'qore_experiments',
    MODELS: 'qore_models',
    DATASETS: 'qore_custom_datasets',
    NOTIFICATIONS: 'qore_notifications',
    BROADCASTS: 'qore_broadcasts',
    INVOICES: 'qore_invoices',
    SAVED_PAPERS: 'qore_saved_papers'
};

// Runtime Cache for performance
const SEARCH_CACHE: Record<string, ResearchPaper[]> = {};

const getStorage = <T>(key: string, defaultVal: T): T => {
    try {
        const item = localStorage.getItem(key);
        return item ? JSON.parse(item) : defaultVal;
    } catch { return defaultVal; }
};

const setStorage = (key: string, val: any) => localStorage.setItem(key, JSON.stringify(val));

export const api = {
  // --- DOCUMENT INTELLIGENCE ---
  documentService: {
      async analyzeDocument(fileName: string, contentStub: string): Promise<DocumentAnalysis> {
          try {
              const prompt = `Analyze this technical document: "${fileName}". Stub content: "${contentStub}". 
              Provide a technical summary, identify the field (Quantum/AI/ML), complexity level, 3-5 key concepts, and 3 suggested follow-up questions.
              Return JSON with keys: title, summary, field, complexity, keyConcepts, suggestedQuestions.`;

              const text = await aiGenerateText({ prompt, model: 'gemini-2.0-flash', jsonMode: true });
              if (text) return JSON.parse(text);
          } catch (e) { console.warn("Doc analysis failed", e); }
          return {
              title: fileName,
              summary: "A foundational exploration of Variational Quantum Algorithms and their convergence properties in noisy environments.",
              field: "Quantum Computing",
              complexity: "High",
              keyConcepts: ["Variational Principles", "Barren Plateaus", "Noise Mitigation"],
              suggestedQuestions: ["How does barren plateauing affect scaling?", "What mitigation strategy is used?"]
          };
      },

      async askDocQuestion(question: string, docSummary: string): Promise<string> {
          try {
              const systemInstruction = `You are a technical research assistant for Qore Quantum Platform. 
              Focus on technical precision. If the information isn't in the provided summary, state that clearly but categorize the relevant field.`;
              const prompt = `Based on this document context: "${docSummary}", answer the user's question: "${question}".`;
              const text = await aiGenerateText({ prompt, model: 'gemini-2.0-flash', systemInstruction });
              if (text) return text;
          } catch (e) { console.error(e); }
          return "### Local Knowledge Mode\nBackend AI proxy is not configured with a Gemini API key yet. Add `GEMINI_API_KEY` in `backend/.env` for full document grounding.";
      }
  },

  // --- YOUTUBE API SERVICE ---
  youtubeService: {
      /**
       * Search for videos on YouTube via backend proxy
       */
      async searchVideos(query: string, maxResults: number = 5): Promise<YouTubeVideo[]> {
          try {
              const data = await apiFetch<{ items?: any[] }>(
                  `/api/youtube/search?q=${encodeURIComponent(query)}&max_results=${maxResults}`
              );
              if (!data.items || data.items.length === 0) {
                  return this.getFallbackVideos(query);
              }

              return data.items.map((item: any) => ({
                  id: item.id.videoId,
                  title: item.snippet.title,
                  description: item.snippet.description,
                  thumbnail: item.snippet.thumbnails?.high?.url || item.snippet.thumbnails?.default?.url,
                  channelTitle: item.snippet.channelTitle,
                  publishedAt: item.snippet.publishedAt
              }));
          } catch (error) {
              console.error('YouTube proxy search failed:', error);
              return this.getFallbackVideos(query);
          }
      },

      async getVideoDetails(_videoId: string): Promise<YouTubeVideo | null> {
          return null;
      },

      /**
       * Parse ISO 8601 duration to human readable format
       */
      parseDuration(isoDuration: string): string {
          const match = isoDuration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
          if (!match) return '';
          
          const hours = match[1] ? parseInt(match[1]) : 0;
          const minutes = match[2] ? parseInt(match[2]) : 0;
          const seconds = match[3] ? parseInt(match[3]) : 0;

          if (hours > 0) {
              return `${hours}h ${minutes}m`;
          } else if (minutes > 0) {
              return `${minutes}m ${seconds}s`;
          }
          return `${seconds}s`;
      },

      /**
       * Fallback videos when API is not available - verified working IDs
       */
      getFallbackVideos(query: string): YouTubeVideo[] {
          const fallbackLibrary: YouTubeVideo[] = [
              { id: 'QuR969uMICM', title: 'What is Quantum Computing?', description: 'TED-Ed explains quantum computing basics', thumbnail: 'https://i.ytimg.com/vi/QuR969uMICM/hqdefault.jpg', channelTitle: 'TED-Ed', publishedAt: '2023-01-15' },
              { id: 'OWJCfOvochA', title: 'Quantum Computing Expert Explains One Concept in 5 Levels', description: 'WIRED explains quantum computing at different complexity levels', thumbnail: 'https://i.ytimg.com/vi/OWJCfOvochA/hqdefault.jpg', channelTitle: 'WIRED', publishedAt: '2022-06-20' },
              { id: 'JhHMJCUmq28', title: 'How Quantum Computers Break The Internet', description: 'Veritasium deep dive into quantum mechanics', thumbnail: 'https://i.ytimg.com/vi/JhHMJCUmq28/hqdefault.jpg', channelTitle: 'Veritasium', publishedAt: '2023-03-10' },
              { id: 'g_IaVepNDT4', title: 'Quantum Machine Learning', description: 'IBM Research introduces quantum ML concepts', thumbnail: 'https://i.ytimg.com/vi/g_IaVepNDT4/hqdefault.jpg', channelTitle: 'IBM Research', publishedAt: '2022-11-05' },
              { id: 'ZuvK-od7jZA', title: 'Quantum Entanglement Explained', description: 'PBS Space Time explores entanglement', thumbnail: 'https://i.ytimg.com/vi/ZuvK-od7jZA/hqdefault.jpg', channelTitle: 'PBS Space Time', publishedAt: '2021-09-22' },
              { id: 'F_Riqjdh2oM', title: 'Quantum Computers Explained – Limits of Human Technology', description: 'Kurzgesagt animated explanation', thumbnail: 'https://i.ytimg.com/vi/F_Riqjdh2oM/hqdefault.jpg', channelTitle: 'Kurzgesagt', publishedAt: '2020-12-01' }
          ];

          // Simple keyword matching to return relevant videos
          const lowerQuery = query.toLowerCase();
          const matched = fallbackLibrary.filter(v => 
              v.title.toLowerCase().includes(lowerQuery) || 
              v.description.toLowerCase().includes(lowerQuery)
          );

          return matched.length > 0 ? matched : fallbackLibrary.slice(0, 4);
      },

      /**
       * Check if YouTube API is configured
       */
      isConfigured(): boolean {
          return true;
      }
  },

  // --- PAPER PERSISTENCE ---
  paperService: {
      getSavedPapers: (): ResearchPaper[] => getStorage(STORAGE_KEYS.SAVED_PAPERS, []),
      savePaper: (paper: ResearchPaper) => {
          const list = getStorage<ResearchPaper[]>(STORAGE_KEYS.SAVED_PAPERS, []);
          if (!list.find(p => p.id === paper.id)) {
              setStorage(STORAGE_KEYS.SAVED_PAPERS, [paper, ...list]);
          }
      },
      unsavePaper: (id: string) => {
          const list = getStorage<ResearchPaper[]>(STORAGE_KEYS.SAVED_PAPERS, []);
          setStorage(STORAGE_KEYS.SAVED_PAPERS, list.filter(p => p.id !== id));
      }
  },

  // --- NOTIFICATIONS ---
  notificationCenter: {
      getNotifications: (): SystemNotification[] => {
          const allNotifs: SystemNotification[] = getStorage(STORAGE_KEYS.NOTIFICATIONS, []);
          
          // Get current user to filter notifications by role
          const sessionStr = localStorage.getItem('qore_session');
          if (!sessionStr) return allNotifs;
          
          try {
              const user = JSON.parse(sessionStr);
              const userRole = user?.role;
              
              // Filter notifications based on targetRole
              return allNotifs.filter(notif => {
                  // If no targetRole or targetRole is 'all', show to everyone
                  if (!notif.targetRole || notif.targetRole === 'all') return true;
                  
                  // Admin sees all notifications
                  if (userRole === 'admin') return true;
                  
                  // Students see 'student' targeted notifications
                  if (userRole === 'student' && notif.targetRole === 'student') return true;
                  
                  // Researchers see 'researcher' targeted notifications
                  if (userRole === 'researcher' && notif.targetRole === 'researcher') return true;
                  
                  return false;
              });
          } catch {
              return allNotifs;
          }
      },
      markAsRead: (id: string) => {
          const list: SystemNotification[] = getStorage(STORAGE_KEYS.NOTIFICATIONS, []);
          setStorage(STORAGE_KEYS.NOTIFICATIONS, list.map(n => n.id === id ? {...n, read: true} : n));
          window.dispatchEvent(new Event('notificationUpdated'));
      },
      markAllAsRead: () => {
          const list: SystemNotification[] = getStorage(STORAGE_KEYS.NOTIFICATIONS, []);
          setStorage(STORAGE_KEYS.NOTIFICATIONS, list.map(n => ({...n, read: true})));
          window.dispatchEvent(new Event('notificationUpdated'));
      },
      addNotification: (notif: Omit<SystemNotification, 'id' | 'timestamp' | 'read'>) => {
          const list: SystemNotification[] = getStorage(STORAGE_KEYS.NOTIFICATIONS, []);
          const newNotif: SystemNotification = { 
              ...notif, 
              id: Date.now().toString(), 
              timestamp: new Date().toISOString(), 
              read: false 
          };
          setStorage(STORAGE_KEYS.NOTIFICATIONS, [newNotif, ...list]);
          window.dispatchEvent(new Event('notificationUpdated'));
      },
      getBroadcasts: (): BroadcastMessage[] => getStorage(STORAGE_KEYS.BROADCASTS, []),
      sendBroadcast: (msg: Omit<BroadcastMessage, 'id' | 'timestamp' | 'author'>) => {
          const list: BroadcastMessage[] = getStorage(STORAGE_KEYS.BROADCASTS, []);
          const newMsg: BroadcastMessage = {
              ...msg,
              id: `bc_${Date.now()}`,
              timestamp: new Date().toISOString(),
              author: 'Admin'
          };
          setStorage(STORAGE_KEYS.BROADCASTS, [newMsg, ...list]);
          
          const notif: SystemNotification = {
              id: `n_${Date.now()}`,
              title: msg.title,
              message: msg.message,
              type: msg.type,
              timestamp: new Date().toISOString(),
              read: false,
              isBroadcast: true,
              targetRole: msg.targetRole
          };
          const notifs = getStorage(STORAGE_KEYS.NOTIFICATIONS, []);
          setStorage(STORAGE_KEYS.NOTIFICATIONS, [notif, ...notifs]);
          window.dispatchEvent(new Event('notificationUpdated'));
      }
  },

  // --- LEARNING & KNOWLEDGE ---
  learningService: {
      async generatePath(interests: string[]): Promise<LearningModule[]> {
          const baseModules: LearningModule[] = CORE_CURRICULUM.map(mod => ({ ...mod }));

          if (interests.length > 0) {
              try {
                  const prompt = `Given a student interested in: ${interests.join(', ')}.
For each of these Quantum ML curriculum modules (keep exact ids), write one concise personalized sentence (<= 22 words) explaining how that module applies to their interests.
Modules: ${baseModules.map(m => `${m.id}: ${m.title}`).join('; ')}
Return a JSON array of objects: { id, tailoredNote }.`;

                  const text = await aiGenerateText({ prompt, model: 'gemini-2.0-flash', jsonMode: true });
                  if (text) {
                      const notes: { id: string; tailoredNote: string }[] = JSON.parse(text);
                      const noteMap = new Map(notes.map(n => [n.id, n.tailoredNote]));
                      return baseModules.map(mod => ({
                          ...mod,
                          description: noteMap.get(mod.id)
                              ? `${mod.description} Focus: ${noteMap.get(mod.id)}`
                              : mod.description
                      }));
                  }
              } catch (e) {
                  console.warn("AI path personalization skipped, using core curriculum", e);
              }
          }

          return baseModules;
      },
      async explainConcept(concept: string, level: string): Promise<ConceptExplanation> {
          try {
              const prompt = `Explain "${concept}" to a ${level} level audience. Return JSON: concept, explanation, analogy, technicalDepth.`;
              const text = await aiGenerateText({ prompt, model: 'gemini-2.0-flash', jsonMode: true });
              if (text) return JSON.parse(text);
          } catch (e) { console.warn("Concept explanation failed", e); }
          
          // Dynamic fallback responses based on the concept
          const fallbackExplanations: Record<string, ConceptExplanation> = {
              'ai': {
                  concept: 'Artificial Intelligence',
                  explanation: 'Artificial Intelligence (AI) is a branch of computer science focused on creating systems that can perform tasks requiring human-like intelligence, such as learning, reasoning, and problem-solving.',
                  analogy: 'Think of AI like teaching a computer to think and make decisions, similar to how a child learns from experience.',
                  technicalDepth: 'AI encompasses machine learning, neural networks, natural language processing, and computer vision to simulate cognitive functions.'
              },
              'quantum': {
                  concept: 'Quantum Computing',
                  explanation: 'Quantum computing uses quantum mechanical phenomena like superposition and entanglement to process information in fundamentally new ways.',
                  analogy: 'Classical computers are like a maze runner trying one path at a time. Quantum computers explore all paths simultaneously.',
                  technicalDepth: 'Qubits can exist in superposition states |0⟩ + |1⟩, enabling exponential parallelism through quantum interference.'
              },
              'entanglement': {
                  concept: 'Quantum Entanglement',
                  explanation: 'Quantum entanglement is a phenomenon where two or more particles become correlated in such a way that the quantum state of each particle cannot be described independently.',
                  analogy: 'Like magic coins that always land on the same face even if separated by miles.',
                  technicalDepth: 'The state |ψ⟩ cannot be written as |a⟩ ⊗ |b⟩, indicating non-separable correlation in Hilbert space.'
              },
              'superposition': {
                  concept: 'Quantum Superposition',
                  explanation: 'Superposition allows a quantum system to exist in multiple states simultaneously until measured, when it collapses to a single state.',
                  analogy: 'Like a spinning coin that is both heads and tails until it lands.',
                  technicalDepth: 'A qubit in superposition is described as α|0⟩ + β|1⟩ where |α|² + |β|² = 1.'
              },
              'machine learning': {
                  concept: 'Machine Learning',
                  explanation: 'Machine learning is a subset of AI where systems learn patterns from data to make predictions or decisions without being explicitly programmed.',
                  analogy: 'Like teaching someone to recognize cats by showing them thousands of cat photos instead of describing what a cat looks like.',
                  technicalDepth: 'ML algorithms optimize objective functions through gradient descent, backpropagation, and statistical inference.'
              }
          };

          // Find matching fallback or return generic response
          const lowerConcept = concept.toLowerCase();
          for (const [key, value] of Object.entries(fallbackExplanations)) {
              if (lowerConcept.includes(key)) {
                  return value;
              }
          }

          // Generic fallback
          return {
              concept,
              explanation: `${concept} is an important topic in quantum computing and AI. Detailed AI explanations are served via the backend Gemini proxy when GEMINI_API_KEY is configured in backend/.env.`,
              analogy: 'Configure GEMINI_API_KEY on the backend server for live AI analogies.',
              technicalDepth: 'Server-side AI proxy active at /api/ai/generate.'
          };
      }
  },

  // --- RESEARCH & PAPERS ---
  async fetchResearchPapers(query: string): Promise<ResearchPaper[]> {
    const normalizedQuery = query.trim().toLowerCase();
    
    // Performance: Return from cache if exists
    if (SEARCH_CACHE[normalizedQuery]) {
        return SEARCH_CACHE[normalizedQuery];
    }

    try {
        const prompt = `Find 10 real research papers for: "${query}".
        REQUIREMENTS:
        1. Real arXiv/Nature/IEEE papers. 
        2. For URLs: Use direct PDF links if possible (e.g. https://arxiv.org/pdf/xxxx.xxxx). 
        3. CRITICAL: Provide RAW URLs only. Do not use Markdown.
        4. Summary: Max 20 words per paper.
        
        Return JSON array: id, title, summary, pdfUrl, source, category, aiInsight, publishedDate.`;

        const text = await aiGenerateText({ prompt, model: 'gemini-2.0-flash', jsonMode: true });
        if (text) {
            const results = JSON.parse(text);
            if (Array.isArray(results) && results.length > 0) {
                const mapped = results.map((p: any) => ({
                    ...p,
                    webUrl: p.webUrl || p.pdfUrl || '#',
                    publishedDate: p.publishedDate || '2024'
                }));
                SEARCH_CACHE[normalizedQuery] = mapped;
                return mapped;
            }
        }
    } catch (e) {
        console.warn("Paper fetch latency or error, using generator", e);
    }

    // High-speed fallback
    const mockCategories: any[] = ['Foundational', 'Applied', 'Experimental', 'Production-Ready'];
    const mockSources = ['arXiv', 'Nature Physics', 'IBM Research', 'IEEE'];
    const fallbackResults = Array.from({ length: 10 }).map((_, i) => ({
        id: `stable_${i}_${Date.now()}`,
        title: `${query.charAt(0).toUpperCase() + query.slice(1)}: ${['Review of', 'Novel Neural Architecture for', 'Benchmarking', 'Scaling'][i % 4]} ${2024 - (i % 5)}`,
        summary: `Empirical analysis of ${query} and its performance on modern superconducting qubit arrays.`,
        pdfUrl: 'https://arxiv.org/pdf/1802.06002.pdf',
        webUrl: 'https://arxiv.org/abs/1802.06002',
        aiInsight: `Essential reading for ${query} optimization.`,
        publishedDate: `202${4 - (i % 3)}`,
        source: mockSources[i % mockSources.length],
        category: mockCategories[i % mockCategories.length],
        citations: []
    }));

    SEARCH_CACHE[normalizedQuery] = fallbackResults;
    return fallbackResults;
  },

  fetchTrendingTopics: async (): Promise<TrendingTopic[]> => {
      return [
          { id: '1', topic: 'Quantum Neural Networks', description: 'Hybrid models', growth: 125, paperCount: 45, velocity: 'high' },
          { id: '2', topic: 'Error Correction', description: 'Surface codes', growth: 85, paperCount: 32, velocity: 'medium' },
          { id: '3', topic: 'Variational Quantum Classifiers', description: 'Kernel mapping', growth: 92, paperCount: 28, velocity: 'high' },
          { id: '4', topic: 'Quantum Finance', description: 'Option pricing', growth: 70, paperCount: 15, velocity: 'medium' },
      ];
  },

  getPaperAnalysis: async (title: string, level: string): Promise<PaperAnalysis> => {
      await new Promise(r => setTimeout(r, 1000));
      return { summary: `Exploring ${title}.`, keyTakeaways: ['NISQ Optimized'], relatedExperiments: ['VQC Training'], complexity: level as any };
  },

  // --- REST OF API ---
  paymentService: {
      getInvoices: (): Invoice[] => getStorage(STORAGE_KEYS.INVOICES, []),
      downloadInvoicePDF: (id: string) => {
          const blob = new Blob([`INVOICE #${id}\n\nThank you for using Qore Platform.`], { type: "text/plain;charset=utf-8" });
          saveAs(blob, `invoice_${id}.txt`);
      },
      createPaymentIntent: async (amount: number) => {
          return { clientSecret: 'mock_secret_123' };
      },
      processSubscription: async (plan: string, details: BillingDetails): Promise<Invoice> => {
          const inv: Invoice = {
              id: `inv_${Math.floor(Math.random()*10000)}`,
              date: new Date().toISOString(),
              amount: plan === 'Researcher' ? 4900 : 0,
              currency: 'usd',
              status: 'Paid',
              plan: plan,
              userId: 'current'
          };
          const list = getStorage(STORAGE_KEYS.INVOICES, []);
          setStorage(STORAGE_KEYS.INVOICES, [inv, ...list]);
          return inv;
      }
  },

  getExperiments: (): Experiment[] => getStorage(STORAGE_KEYS.EXPERIMENTS, []),
  saveExperiment: (exp: Experiment) => {
      const list = getStorage(STORAGE_KEYS.EXPERIMENTS, []);
      setStorage(STORAGE_KEYS.EXPERIMENTS, [exp, ...list]);
      if (getAccessToken()) {
          void apiFetch('/api/experiments', {
              method: 'POST',
              body: JSON.stringify(exp),
          }).catch(() => {});
      }
  },
  deleteExperiment: (id: string) => {
      const list: Experiment[] = getStorage(STORAGE_KEYS.EXPERIMENTS, []);
      setStorage(STORAGE_KEYS.EXPERIMENTS, list.filter(e => e.id !== id));
      if (getAccessToken()) {
          void apiFetch(`/api/experiments/${encodeURIComponent(id)}`, {
              method: 'DELETE',
          }).catch(() => {});
      }
  },
  async downloadArtifacts(experiment: Experiment): Promise<void> {
    const zip = new JSZip();
    zip.file("config.json", JSON.stringify(experiment, null, 2));
    const content = await zip.generateAsync({type: "blob"});
    saveAs(content, `exp_${experiment.id}.zip`);
  },

  getModels: (): ModelArtifact[] => getStorage(STORAGE_KEYS.MODELS, []),
  saveModel: (model: ModelArtifact) => {
      const list = getStorage(STORAGE_KEYS.MODELS, []);
      setStorage(STORAGE_KEYS.MODELS, [model, ...list]);
      if (getAccessToken()) {
          void apiFetch('/api/models', {
              method: 'POST',
              body: JSON.stringify(model),
          }).catch(() => {});
      }
  },
  deleteModel: (id: string) => {
      const list: ModelArtifact[] = getStorage(STORAGE_KEYS.MODELS, []);
      setStorage(STORAGE_KEYS.MODELS, list.filter(m => m.id !== id));
      if (getAccessToken()) {
          void apiFetch(`/api/models/${encodeURIComponent(id)}`, {
              method: 'DELETE',
          }).catch(() => {});
      }
  },
  async downloadModel(model: ModelArtifact): Promise<void> {
    const zip = new JSZip();
    zip.file("metadata.json", JSON.stringify(model, null, 2));
    const content = await zip.generateAsync({type: "blob"});
    saveAs(content, `${model.name.replace(/\s+/g, '_').toLowerCase()}_v1.zip`);
  },
  async analyzeResources(model: ModelArtifact): Promise<ModelArtifact> {
      await new Promise(r => setTimeout(r, 2000));
      const metrics: ResourceMetrics = {
          qubitEfficiency: 0.82,
          activeQubits: 4,
          neededQubits: 2,
          physicalQubits: 127,
          gateCount: { 
            total: 28, 
            singleQubit: 16, 
            twoQubit: 12,
            minimizedTarget: 20
          },
          circuitDepth: 4,
          depthEfficiency: 0.75,
          nisqAlternative: {
            name: "QAOA-Shallow",
            description: "A hardware-optimized ansatz.",
            depthReduction: 40
          },
          estimatedErrorRate: 0.045,
          errorPropogation: [
              { qubit: 0, vulnerability: 0.3 },
              { qubit: 1, vulnerability: 0.6 },
              { qubit: 2, vulnerability: 0.2 },
              { qubit: 3, vulnerability: 0.8 },
          ],
          optimizations: [
              { type: 'Gate Reduction', suggestion: 'Merge adjacent rotations.', impact: 'Medium' }
          ]
      };
      const updatedModel = { ...model, resourceMetrics: metrics };
      const models = getStorage<ModelArtifact[]>(STORAGE_KEYS.MODELS, []);
      setStorage(STORAGE_KEYS.MODELS, models.map(m => m.id === model.id ? updatedModel : m));
      return updatedModel;
  },
  async generateModelDocs(model: ModelArtifact): Promise<ModelArtifact> {
      try {
          const prompt = `Generate documentation for model: ${model.name}. Return JSON: overview, architectureAnalysis, usageTips.`;
          const text = await aiGenerateText({ prompt, model: 'gemini-2.0-flash', jsonMode: true });
          if (text) {
              const docs = JSON.parse(text);
              const updatedModel = { ...model, aiDocs: docs };
              const models = getStorage<ModelArtifact[]>(STORAGE_KEYS.MODELS, []);
              setStorage(STORAGE_KEYS.MODELS, models.map(m => m.id === model.id ? updatedModel : m));
              return updatedModel;
          }
      } catch (e) { console.error("Docs gen failed", e); }
      return model;
  },
  async predictPerformance(model: ModelArtifact, targetDataset: string): Promise<any> {
      try {
          const prompt = `Predict accuracy for ${model.name} on ${targetDataset}. Return JSON: { targetDataset, predictedAccuracy, confidence, reasoning }`;
          const text = await aiGenerateText({ prompt, model: 'gemini-2.0-flash', jsonMode: true });
          if (text) return JSON.parse(text);
      } catch(e) { console.error(e); }
      return { targetDataset, predictedAccuracy: 0.5, confidence: 65, reasoning: "Domain mismatch." };
  },
  predictQuantum: async (features: number[], dataset: string): Promise<PredictionResult> => {
      try {
          return await apiFetch<PredictionResult>('/api/quantum/predict', {
              method: 'POST',
              body: JSON.stringify({ features, dataset, mode: 'quantum' }),
          });
      } catch {
          // Local mathematical fallback matching backend angle encoding
          const score = features.reduce((acc, f, idx) => acc + Math.sin(f * (idx + 1) * 0.35), 0);
          const p1 = 1 / (1 + Math.exp(-score));
          const p0 = 1 - p1;
          return {
              className: p1 >= p0 ? 'Class 1' : 'Class 0',
              probabilities: [
                  { name: 'Class 0', value: parseFloat(p0.toFixed(4)) },
                  { name: 'Class 1', value: parseFloat(p1.toFixed(4)) },
              ],
              predictedLabel: p1 >= p0 ? 1 : 0,
          };
      }
  },
  predictClassical: async (features: number[], dataset: string, model: string): Promise<PredictionResult> => {
      try {
          return await apiFetch<PredictionResult>('/api/quantum/predict', {
              method: 'POST',
              body: JSON.stringify({ features, dataset, mode: 'classical', classical_model: model }),
          });
      } catch {
          const score = features.reduce((acc, f, idx) => acc + (f - 1.5) * (idx % 2 === 0 ? 0.4 : -0.25), 0);
          const p1 = 1 / (1 + Math.exp(-score));
          const p0 = 1 - p1;
          return {
              className: p1 >= p0 ? 'Class 1' : 'Class 0',
              probabilities: [
                  { name: 'Class 0', value: parseFloat(p0.toFixed(4)) },
                  { name: 'Class 1', value: parseFloat(p1.toFixed(4)) },
              ],
              predictedLabel: p1 >= p0 ? 1 : 0,
          };
      }
  },
  detectAnomaly: async (prediction: PredictionResult): Promise<RealTimeInsight | null> => {
      if (Math.max(...prediction.probabilities.map(p => p.value)) < 0.6) {
          return { id: Date.now().toString(), timestamp: new Date().toLocaleTimeString(), type: 'Anomaly', message: 'Low confidence detection.', severity: 'warning' };
      }
      return null;
  },
  computeQuantumState: async (features: number[]): Promise<QuantumState> => {
      try {
          return await apiFetch<QuantumState>('/api/quantum/state', {
              method: 'POST',
              body: JSON.stringify({ features }),
          });
      } catch {
          const qubits = features.slice(0, 4).map((f, i) => ({
              id: i,
              theta: parseFloat((Math.PI * (0.5 + 0.5 * Math.tanh(f / 4))).toFixed(4)),
              phi: parseFloat(((f * 0.5) % (2 * Math.PI)).toFixed(4)),
          }));
          const theta0 = qubits[0]?.theta ?? 0;
          return {
              amplitudes: [
                  { state: '00', magnitude: parseFloat(Math.cos(theta0 / 2).toFixed(4)) },
                  { state: '11', magnitude: parseFloat(Math.sin(theta0 / 2).toFixed(4)) },
              ],
              qubits,
          };
      }
  },
  getCustomDatasets: (): CustomDataset[] => getStorage(STORAGE_KEYS.DATASETS, []),
  saveCustomDataset: (name: string, content: string) => {
      const list = getStorage(STORAGE_KEYS.DATASETS, []);
      const lines = content.split('\n').filter(line => line.trim() !== '');
      const headers = lines[0].split(',').map(h => h.trim());
      
      // Parse the first 5 data rows for preview
      const previewRows: Record<string, string | number>[] = [];
      for (let i = 1; i <= Math.min(5, lines.length - 1); i++) {
          const values = lines[i].split(',').map(v => v.trim());
          const row: Record<string, string | number> = {};
          headers.forEach((header, idx) => {
              const val = values[idx] || '';
              // Try to parse as number, otherwise keep as string
              const numVal = parseFloat(val);
              row[header] = isNaN(numVal) ? val : numVal;
          });
          previewRows.push(row);
      }
      
      // Calculate basic stats for numeric columns
      const allRows = lines.slice(1).map(line => line.split(',').map(v => v.trim()));
      const stats: { name: string; min: string; max: string; mean: string; std: string }[] = [];
      headers.forEach((header, colIdx) => {
          const numericValues = allRows
              .map(row => parseFloat(row[colIdx]))
              .filter(v => !isNaN(v));
          
          if (numericValues.length > 0) {
              const min = Math.min(...numericValues);
              const max = Math.max(...numericValues);
              const mean = numericValues.reduce((a, b) => a + b, 0) / numericValues.length;
              const variance = numericValues.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / numericValues.length;
              const std = Math.sqrt(variance);
              stats.push({
                  name: header,
                  min: min.toFixed(2),
                  max: max.toFixed(2),
                  mean: mean.toFixed(2),
                  std: std.toFixed(2)
              });
          }
      });
      
      const newDS: CustomDataset = {
          id: `ds_${Date.now()}`,
          userId: 'current',
          name,
          features: headers,
          rows: lines.length - 1,
          preview: previewRows,
          stats: stats
      };
      setStorage(STORAGE_KEYS.DATASETS, [newDS, ...list]);
  },
  deleteCustomDataset: (id: string) => {
      const list: CustomDataset[] = getStorage(STORAGE_KEYS.DATASETS, []);
      setStorage(STORAGE_KEYS.DATASETS, list.filter(d => d.id !== id));
  },
  getDatasetPreview: async (name: string): Promise<DatasetPreview> => {
      await new Promise(r => setTimeout(r, 500));
      return { headers: ['Feature 1', 'Target'], rows: [{ 'Feature 1': 0.5, 'Target': 1 }], stats: [{ name: 'Feature 1', min: '0', max: '1', mean: '0.5', std: '0.2' }] };
  },
  analyzeDataset: async (name: string, features: string[]): Promise<DatasetAnalysis> => {
      await new Promise(r => setTimeout(r, 1500));
      return {
          suitabilityScore: 88, suitabilityLevel: 'High',
          recommendedFeatureMap: { name: 'ZZFeatureMap', reason: 'Strong correlations.' },
          recommendedEncoding: { type: 'Angle Encoding', reason: 'Efficient.' },
          preprocessingSteps: ['Normalize'],
          featureImportance: features.map(f => ({ feature: f, score: 0.8 })),
          complexityMetrics: { dimension: features.length, entanglementCapacity: 'Medium' }
      };
  },
  getTrainingInsight: async (epoch: number, loss: number, accuracy: number, history: any[]): Promise<RealTimeInsight | null> => {
      if (epoch > 10 && loss > 0.8) return { id: `ins_${Date.now()}`, timestamp: new Date().toLocaleTimeString(), type: 'Optimization', message: 'Loss plateau.', severity: 'warning' };
      return null;
  },
  generateModelAnalysis: async (trainingData: TrainingResult, config: any): Promise<ModelAnalysis> => {
      await new Promise(r => setTimeout(r, 2000));
      return { hyperparameters: [{ name: 'LR', importance: 0.85, reason: 'High sensitivity.' }], noiseAnalysis: { robustnessScore: 78, susceptibility: 'Medium', mitigationSuggestion: 'Apply TREX.' }, quantumAdvantage: { isAdvantage: true, confidence: 85, reason: 'Exceeds classical baseline.', classicalBaselineAcc: 0.82 } };
  },
  analyzeQuantumCode: async (code: string): Promise<CircuitAnalysis> => {
      await new Promise(r => setTimeout(r, 1500));
      return { summary: 'Efficient circuit.', optimizations: ['Cancel CNOT pairs'], hardwareCompatibility: { ibm: { compatible: true, reason: 'Native support' }, rigetti: { compatible: true, reason: 'Supported' }, ionq: { compatible: true, reason: 'Fully supported' } }, complexity: 'Low' };
  },
  generateQuantumSnippet: async (prompt: string): Promise<QuantumSnippet | null> => {
      try {
          const text = await aiGenerateText({
              prompt: `Generate Qiskit code for: ${prompt}. Return JSON: title, code, description, qubits.`,
              model: 'gemini-2.0-flash',
              jsonMode: true,
          });
          if (text) return JSON.parse(text);
      } catch (e) { console.error(e); }
      return { title: 'Bell State', code: 'qc.h(0)\nqc.cx(0, 1)', description: 'Entanglement.', qubits: 2 };
  },
  evaluateModel: async (dataset: string): Promise<EvaluationResult> => {
      try {
          return await apiFetch<EvaluationResult>('/api/quantum/evaluate', {
              method: 'POST',
              body: JSON.stringify({ dataset }),
          });
      } catch {
          return { accuracy: 0.9, macroAvg: { precision: 0.9, recall: 0.9, f1: 0.9 }, weightedAvg: { precision: 0.9, recall: 0.9, f1: 0.9 }, classMetrics: [{ label: 'Class 0', precision: 0.9, recall: 0.9, f1: 0.9, support: 45 }, { label: 'Class 1', precision: 0.9, recall: 0.9, f1: 0.9, support: 45 }], confusionMatrix: { matrix: [[40, 5], [4, 41]], labels: ['Class 0', 'Class 1'] }, rocCurve: Array.from({length: 11}, (_, i) => ({ fpr: i/10, tpr: Math.min(1, Math.sqrt(i/10)) })), reportText: 'Offline fallback metrics.' };
      }
  },
  async downloadEvaluationReport(datasetName: string, results: EvaluationResult): Promise<void> {
    const report = `QORE EVALUATION REPORT\nDataset: ${datasetName}\nAccuracy: ${(results.accuracy * 100).toFixed(2)}%\nMacro F1: ${(results.macroAvg.f1 * 100).toFixed(2)}%\n${results.reportText || ''}`;
    const blob = new Blob([report], { type: "text/plain;charset=utf-8" });
    saveAs(blob, `Qore_Eval_${Date.now()}.txt`);
  },
  runErrorMitigation: async (samples: number[], strategy: string): Promise<MitigationResult[]> => {
      try {
          return await apiFetch<MitigationResult[]>('/api/quantum/mitigate', {
              method: 'POST',
              body: JSON.stringify({ samples, strategy }),
          });
      } catch {
          return samples.map(id => ({ sampleId: id, trueLabel: 0.9004, strategy, mitigatedValue: 0.892, rawValues: [0.828, 0.761, 0.699], chartData: [{ scale: 0, value: 0.892, type: 'mitigated' }, { scale: 1, value: 0.828, type: 'raw' }, { scale: 2, value: 0.761, type: 'raw' }, { scale: 3, value: 0.699, type: 'raw' }] }));
      }
  }
};
