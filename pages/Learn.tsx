
import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Card, SectionTitle, Button, Badge, Input, Select, SkeletonCard } from '../components/UI';
import { LessonWorkspace } from '../components/LessonWorkspace';
import { QuantumSimLab } from '../components/QuantumSimLab';
import { api } from '../services/api';
import { authService } from '../services/auth';
import { CORE_CURRICULUM, LEARNING_TRACKS, getRankForXp } from '../data/curriculum';
import { 
  GraduationCap, Atom, Lightbulb, FlaskConical, Trophy,
  Wand2, Check, Lock, PlayCircle, X
} from 'lucide-react';
import { PageView, LearningModule, ConceptExplanation, LearningTrackKey, User } from '../types';

interface LearnProps {
  onNavigate?: (page: PageView) => void;
}

export const Learn: React.FC<LearnProps> = ({ onNavigate }) => {
  const { moduleId } = useParams<{ moduleId?: string }>();
  const navigate = useNavigate();

  const [user, setUser] = useState<User | null>(() => authService.getCurrentUser());
  const [activeTab, setActiveTab] = useState<'path' | 'concepts' | 'labs'>('path');
  const [interests, setInterests] = useState<string[]>(() => authService.getCurrentUser()?.learningInterests || []);
  const [generatedPath, setGeneratedPath] = useState<LearningModule[]>(CORE_CURRICULUM);
  const [pathLoading, setPathLoading] = useState(false);
  const [interestInput, setInterestInput] = useState('');

  const isTrackUnlocked = (trackKey: LearningTrackKey): boolean => {
      if (user?.role === 'admin') return true;
      const status = user?.progress?.[trackKey];
      if (status === 'completed' || status === 'in-progress') return true;
      return trackKey === 'basics';
  };

  const activeModule = moduleId
      ? generatedPath.find((m) => m.id === moduleId && isTrackUnlocked(m.trackKey)) || null
      : null;

  const openModule = (mod: LearningModule) => {
      setActiveTab('path');
      navigate(`/learn/${mod.id}`);
  };

  const closeModule = () => {
      navigate('/learn');
  };

  const completedModules = user?.completedModuleIds || [];
  const quizScores = user?.quizScores || {};
  const userXp = user?.xp || 0;

  // Concept Explorer state
  const [conceptQuery, setConceptQuery] = useState('');
  const [conceptResult, setConceptResult] = useState<ConceptExplanation | null>(null);
  const [conceptLoading, setConceptLoading] = useState(false);
  const [conceptLevel, setConceptLevel] = useState('Beginner');

  useEffect(() => {
      generateCustomPath(interests);
  }, []);

  const syncUserState = () => {
      setUser(authService.getCurrentUser());
  };

  useEffect(() => {
      window.addEventListener('qoreProgressUpdated', syncUserState);
      return () => window.removeEventListener('qoreProgressUpdated', syncUserState);
  }, []);

  const generateCustomPath = async (activeInterests: string[] = interests) => {
      setPathLoading(true);
      try {
          const modules = await api.learningService.generatePath(activeInterests);
          setGeneratedPath(modules);
      } catch (e) { console.error(e); }
      finally { setPathLoading(false); }
  };

  const addInterest = () => {
      const trimmed = interestInput.trim();
      if (!trimmed || interests.includes(trimmed)) {
          setInterestInput('');
          return;
      }
      const next = [...interests, trimmed];
      setInterests(next);
      authService.saveLearningInterests(next);
      setInterestInput('');
  };

  const removeInterest = (tag: string) => {
      const next = interests.filter(i => i !== tag);
      setInterests(next);
      authService.saveLearningInterests(next);
  };

  const handleCompleteModule = (moduleId: string, quizScore?: number) => {
      const targetMod = generatedPath.find(m => m.id === moduleId);
      const updated = authService.completeLearningModule(moduleId, quizScore);
      if (updated) {
          setUser(updated);
      }
      if ((window as any).notify && targetMod) {
          const bonusText = quizScore === 100 ? ' (+25 quiz bonus)' : '';
          (window as any).notify('success', `Completed: ${targetMod.title} (+${targetMod.xpReward} XP${bonusText})`);
      }
  };

  const explainConcept = async () => {
      if (!conceptQuery.trim()) return;
      setConceptLoading(true);
      try {
          const res = await api.learningService.explainConcept(conceptQuery.trim(), conceptLevel);
          setConceptResult(res);
      } catch (e) { console.error(e); }
      finally { setConceptLoading(false); }
  };

  const progressPercentage = Math.round((completedModules.length / Math.max(generatedPath.length, 1)) * 100);
  const nextRecommendedModule = generatedPath.find(
      m => isTrackUnlocked(m.trackKey) && !completedModules.includes(m.id)
  ) || generatedPath[0];

  return (
    <div className="space-y-8 animate-fade-in pb-10">
      <SectionTitle
        title="Learning Center"
        subtitle="Master Quantum ML with structured lessons, knowledge checks, and sandbox labs"
        rightElement={
          !activeModule && nextRecommendedModule ? (
            <Button
              onClick={() => openModule(nextRecommendedModule)}
              icon={<PlayCircle className="w-4 h-4" />}
            >
              {completedModules.length > 0 ? 'Resume Next Lesson' : 'Start Course'}
            </Button>
          ) : undefined
        }
      />

      <div className="flex border-b border-slate-200 dark:border-slate-800 mb-8 bg-white dark:bg-slate-900 rounded-t-xl px-4 pt-2 overflow-x-auto">
          <button onClick={() => setActiveTab('path')} className={`px-6 py-4 text-sm font-bold border-b-2 transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === 'path' ? 'border-violet-600 text-violet-700 dark:text-violet-400 bg-slate-50 dark:bg-slate-800 rounded-t-lg' : 'border-transparent text-slate-500'}`}><GraduationCap className="w-4 h-4"/> Path Planner</button>
          <button onClick={() => setActiveTab('concepts')} className={`px-6 py-4 text-sm font-bold border-b-2 transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === 'concepts' ? 'border-violet-600 text-violet-700 dark:text-violet-400 bg-slate-50 dark:bg-slate-800 rounded-t-lg' : 'border-transparent text-slate-500'}`}><Lightbulb className="w-4 h-4"/> Concept Explorer</button>
          <button onClick={() => setActiveTab('labs')} className={`px-6 py-4 text-sm font-bold border-b-2 transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === 'labs' ? 'border-violet-600 text-violet-700 dark:text-violet-400 bg-slate-50 dark:bg-slate-800 rounded-t-lg' : 'border-transparent text-slate-500'}`}><FlaskConical className="w-4 h-4"/> Simulation Lab</button>
      </div>

      {activeTab === 'path' && activeModule && (
          <LessonWorkspace
            modules={generatedPath}
            activeModule={activeModule}
            completedIds={completedModules}
            quizScores={quizScores}
            isTrackUnlocked={isTrackUnlocked}
            onSelectModule={openModule}
            onCompleteModule={handleCompleteModule}
            onOpenLab={() => { closeModule(); setActiveTab('labs'); }}
            onNavigate={onNavigate}
            onClose={closeModule}
          />
      )}

      {activeTab === 'path' && !activeModule && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-4 space-y-6">
                  <Card title="Tailor Your Path" subtitle="Personalize focus areas">
                      <div className="space-y-4">
                          <p className="text-xs text-slate-500 font-bold uppercase tracking-wider">Interest Tags</p>
                          <div className="flex gap-2">
                              <Input 
                                value={interestInput} 
                                onChange={e => setInterestInput(e.target.value)} 
                                placeholder="e.g. Finance, Biology" 
                                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addInterest(); } }}
                              />
                              <Button onClick={addInterest} variant="soft">+</Button>
                          </div>
                          <div className="flex flex-wrap gap-2">
                              {interests.map(int => (
                                <button
                                  key={int}
                                  onClick={() => removeInterest(int)}
                                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border uppercase tracking-wider bg-violet-50 dark:bg-violet-900/20 text-violet-700 dark:text-violet-300 border-violet-100 dark:border-violet-800 hover:bg-violet-100"
                                  title="Remove tag"
                                >
                                  {int} <X className="w-3 h-3" />
                                </button>
                              ))}
                          </div>
                          <Button onClick={() => generateCustomPath(interests)} isLoading={pathLoading} className="w-full shadow-lg shadow-violet-200 dark:shadow-none" icon={<Wand2 className="w-4 h-4"/>}>Personalize Path</Button>
                      </div>
                  </Card>
                  
                  <Card
                    title="Progress & XP"
                    subtitle={`Rank: ${getRankForXp(userXp)}`}
                    action={
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/50">
                        <Trophy className="w-3.5 h-3.5 text-amber-500" />
                        {userXp} XP
                      </span>
                    }
                  >
                      <div className="space-y-3">
                          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
                              <span>{completedModules.length} of {generatedPath.length} lessons completed</span>
                              <span className="font-bold text-slate-800 dark:text-slate-200">{progressPercentage}%</span>
                          </div>
                          <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2.5 overflow-hidden">
                              <div className="bg-gradient-to-r from-violet-600 to-emerald-500 h-2.5 rounded-full transition-all duration-700 ease-out" style={{ width: `${progressPercentage}%` }}></div>
                          </div>
                      </div>
                  </Card>
              </div>

              <div className="lg:col-span-8 space-y-8">
                  {pathLoading ? (
                      <div className="space-y-4">
                          <SkeletonCard lines={2} />
                          <SkeletonCard lines={2} />
                          <SkeletonCard lines={2} />
                      </div>
                  ) : LEARNING_TRACKS.map((track) => {
                      const trackModules = generatedPath.filter(m => m.trackKey === track.key);
                      const unlocked = isTrackUnlocked(track.key);
                      const trackDoneCount = trackModules.filter(m => completedModules.includes(m.id)).length;

                      return (
                          <div key={track.key} className="space-y-3">
                              <div className="flex items-center justify-between px-1">
                                  <div>
                                      <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                                          {track.label}
                                          {!unlocked && <Lock className="w-4 h-4 text-slate-400" />}
                                      </h3>
                                      <p className="text-xs text-slate-500 dark:text-slate-400">{track.subtitle}</p>
                                  </div>
                                  <Badge color={trackDoneCount === trackModules.length && trackModules.length > 0 ? 'green' : unlocked ? 'violet' : 'gray'}>
                                      {trackDoneCount}/{trackModules.length} Complete
                                  </Badge>
                              </div>

                              <div className="space-y-3">
                                  {trackModules.map((module) => {
                                      const isDone = completedModules.includes(module.id);
                                      return (
                                          <div 
                                            key={module.id} 
                                            className={`group p-5 bg-white dark:bg-slate-900 rounded-2xl border transition-all duration-300 ${
                                                !unlocked
                                                  ? 'border-slate-200/70 dark:border-slate-800 opacity-60 cursor-not-allowed'
                                                  : isDone
                                                  ? 'border-emerald-200 dark:border-emerald-800 cursor-pointer hover:shadow-md'
                                                  : 'border-slate-200 dark:border-slate-700 hover:border-violet-300 hover:shadow-md cursor-pointer'
                                            }`}
                                            onClick={() => unlocked && openModule(module)}
                                          >
                                              <div className="flex justify-between items-start gap-4">
                                                  <div className="flex items-start gap-4">
                                                      <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-white shadow-md flex-shrink-0 transition-colors ${
                                                          !unlocked ? 'bg-slate-300 dark:bg-slate-700' :
                                                          isDone ? 'bg-emerald-500' :
                                                          module.iconType === 'atom' ? 'bg-blue-500' : 
                                                          module.iconType === 'binary' ? 'bg-pink-500' : 
                                                          module.iconType === 'shield' ? 'bg-indigo-500' : 'bg-amber-500'
                                                      }`}>
                                                          {!unlocked ? <Lock className="w-5 h-5" /> : isDone ? <Check className="w-6 h-6"/> : <Atom size={24}/>}
                                                      </div>
                                                      <div>
                                                          <h4 className="text-lg font-bold text-slate-900 dark:text-slate-100 group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors flex items-center gap-2 flex-wrap">
                                                              {module.title}
                                                              {isDone && <span className="text-[10px] text-emerald-600 bg-emerald-100 dark:bg-emerald-900/40 dark:text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800 uppercase font-bold">Completed</span>}
                                                          </h4>
                                                          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mt-0.5">
                                                              {module.difficulty} • {module.estimatedTime} • +{module.xpReward} XP
                                                          </p>
                                                          <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                                                              {module.description}
                                                          </p>
                                                      </div>
                                                  </div>
                                                  <Button
                                                    disabled={!unlocked}
                                                    variant={isDone ? 'soft' : unlocked ? 'primary' : 'outline'}
                                                    className="h-9 flex-shrink-0"
                                                  >
                                                      {!unlocked ? 'Locked' : isDone ? 'Review' : 'Start'}
                                                  </Button>
                                              </div>
                                          </div>
                                      );
                                  })}
                              </div>
                          </div>
                      );
                  })}
              </div>
          </div>
      )}

      {activeTab === 'concepts' && (
          <div className="max-w-3xl mx-auto space-y-8 animate-fade-in">
                <div className="text-center space-y-2">
                  <h2 className="text-3xl font-black text-slate-900 dark:text-white">Quantum Oracle</h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Ask about any quantum concept and tailor the explanation depth to your background.
                  </p>
                </div>
                <div className="flex flex-col md:flex-row gap-3">
                  <Input
                    className="h-12 text-base shadow-sm"
                    placeholder="Ask about 'Entanglement', 'Superposition', 'VQC'..."
                    value={conceptQuery}
                    onChange={e => setConceptQuery(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') explainConcept(); }}
                  />
                  <div className="md:w-44">
                    <Select value={conceptLevel} onChange={e => setConceptLevel(e.target.value)} className="h-12">
                      <option value="Beginner">Beginner</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Advanced">Advanced</option>
                    </Select>
                  </div>
                  <Button onClick={explainConcept} isLoading={conceptLoading} className="h-12 px-8 whitespace-nowrap">Ask AI</Button>
                </div>
                {conceptResult && (
                  <Card className="mt-6 text-left p-2 space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-2xl font-bold text-slate-900 dark:text-white">{conceptResult.concept}</h3>
                        <Badge color="violet">{conceptLevel}</Badge>
                      </div>
                      <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{conceptResult.explanation}</p>
                      {conceptResult.analogy && (
                        <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200/70 dark:border-amber-800/50">
                          <p className="text-xs font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-300 mb-1">Intuition & Analogy</p>
                          <p className="text-sm text-amber-900 dark:text-amber-100">{conceptResult.analogy}</p>
                        </div>
                      )}
                      {conceptResult.technicalDepth && (
                        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
                          <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">Technical Depth</p>
                          <p className="text-sm font-mono text-slate-700 dark:text-slate-200">{conceptResult.technicalDepth}</p>
                        </div>
                      )}
                  </Card>
                )}
          </div>
      )}

      {activeTab === 'labs' && <QuantumSimLab />}
    </div>
  );
};
