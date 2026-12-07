import React, { useEffect, useState } from 'react';
import { Button, Badge, Card } from './UI';
import { LEARNING_TRACKS } from '../data/curriculum';
import { LearningModule, LearningTrackKey, PageView } from '../types';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Clipboard,
  Code2,
  ExternalLink,
  FlaskConical,
  HelpCircle,
  Lightbulb,
  Link as LinkIcon,
  Lock,
  PlayCircle,
  Sparkles,
  Trophy,
  Video,
  Youtube,
} from 'lucide-react';

interface LessonWorkspaceProps {
  modules: LearningModule[];
  activeModule: LearningModule;
  completedIds: string[];
  quizScores: Record<string, number>;
  isTrackUnlocked: (track: LearningTrackKey) => boolean;
  onSelectModule: (mod: LearningModule) => void;
  onCompleteModule: (moduleId: string, quizScore?: number) => void;
  onOpenLab: () => void;
  onNavigate?: (page: PageView) => void;
  onClose: () => void;
}

const extractVideoId = (url: string): string | null => {
  if (!url) return null;
  const match = url.match(
    /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/
  );
  return match ? match[1] : null;
};

const getEmbedUrl = (url: string): string => {
  const videoId = extractVideoId(url);
  if (!videoId) return '';
  return `https://www.youtube-nocookie.com/embed/${videoId}?rel=0&modestbranding=1&enablejsapi=1&autoplay=0`;
};

const getYouTubeLink = (url: string): string => {
  const videoId = extractVideoId(url);
  return videoId ? `https://www.youtube.com/watch?v=${videoId}` : 'https://www.youtube.com';
};

export const LessonWorkspace: React.FC<LessonWorkspaceProps> = ({
  modules,
  activeModule,
  completedIds,
  quizScores,
  isTrackUnlocked,
  onSelectModule,
  onCompleteModule,
  onOpenLab,
  onNavigate,
  onClose,
}) => {
  const [lessonTab, setLessonTab] = useState<'guide' | 'video' | 'quiz'>('guide');
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  useEffect(() => {
    setLessonTab('guide');
    setSelectedAnswers({});
    setQuizSubmitted(false);
    setCopiedIdx(null);
  }, [activeModule.id]);

  const isCompleted = completedIds.includes(activeModule.id);
  const savedQuizScore = quizScores[activeModule.id];
  const quizQuestions = activeModule.quiz || [];

  const computedScore = (() => {
    if (quizQuestions.length === 0) return undefined;
    const correct = quizQuestions.filter(
      (q) => selectedAnswers[q.id] === q.correctIndex
    ).length;
    return Math.round((correct / quizQuestions.length) * 100);
  })();

  const currentIdx = modules.findIndex((m) => m.id === activeModule.id);
  const nextModule = currentIdx >= 0 && currentIdx + 1 < modules.length ? modules[currentIdx + 1] : null;
  const canOpenNext = nextModule ? isTrackUnlocked(nextModule.trackKey) || isCompleted : false;

  const handleCopyCode = (code: string, idx: number) => {
    navigator.clipboard.writeText(code);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 1800);
  };

  const handleCheckQuiz = () => {
    setQuizSubmitted(true);
    if (computedScore === 100 && !isCompleted) {
      onCompleteModule(activeModule.id, computedScore);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top Workspace Navigation Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm">
        <div className="flex items-center gap-3">
          <Button variant="outline" onClick={onClose} className="px-3 py-2 text-xs" icon={<ArrowLeft className="w-4 h-4" />}>
            Curriculum
          </Button>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <Badge color="violet">{activeModule.difficulty}</Badge>
              <span className="text-xs font-semibold text-slate-400">{activeModule.estimatedTime}</span>
              <span className="text-xs font-bold text-amber-600 dark:text-amber-400">+{activeModule.xpReward} XP</span>
              {isCompleted && <Badge color="green">Completed</Badge>}
            </div>
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white mt-1">{activeModule.title}</h2>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="soft" onClick={onOpenLab} className="text-xs" icon={<FlaskConical className="w-4 h-4" />}>
            Open Sim Lab
          </Button>
          {nextModule && canOpenNext && (
            <Button
              variant="outline"
              onClick={() => onSelectModule(nextModule)}
              className="text-xs"
            >
              Next <ArrowRight className="w-4 h-4 ml-1" />
            </Button>
          )}
        </div>
      </div>

      {/* Split-Pane Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Syllabus Rail */}
        <aside className="lg:col-span-4 space-y-4">
          <Card title="Course Syllabus" subtitle={`${completedIds.length} of ${modules.length} lessons complete`}>
            <div className="space-y-5">
              {LEARNING_TRACKS.map((track) => {
                const trackMods = modules.filter((m) => m.trackKey === track.key);
                const unlocked = isTrackUnlocked(track.key);
                const trackCompleted = trackMods.length > 0 && trackMods.every((m) => completedIds.includes(m.id));

                return (
                  <div key={track.key} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        {track.label}
                      </p>
                      {trackCompleted ? (
                        <Badge color="green">Done</Badge>
                      ) : unlocked ? (
                        <Badge color="violet">Active</Badge>
                      ) : (
                        <Badge color="gray">Locked</Badge>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      {trackMods.map((mod) => {
                        const modDone = completedIds.includes(mod.id);
                        const isActive = mod.id === activeModule.id;
                        return (
                          <button
                            key={mod.id}
                            disabled={!unlocked}
                            onClick={() => unlocked && onSelectModule(mod)}
                            className={`w-full text-left px-3 py-2.5 rounded-xl border text-xs font-semibold transition-all flex items-center justify-between gap-2 ${
                              isActive
                                ? 'bg-violet-50 dark:bg-violet-900/30 border-violet-300 dark:border-violet-700 text-violet-800 dark:text-violet-200'
                                : unlocked
                                ? 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200/70 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-violet-300'
                                : 'bg-slate-50 dark:bg-slate-900 border-slate-100 dark:border-slate-800 text-slate-400 opacity-60 cursor-not-allowed'
                            }`}
                          >
                            <span className="truncate">{mod.title}</span>
                            {modDone ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                            ) : !unlocked ? (
                              <Lock className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                            ) : (
                              <PlayCircle className="w-4 h-4 text-violet-500 flex-shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </aside>

        {/* Right Active Lesson Workspace */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            {/* Inner Lesson Sub-Tabs */}
            <div className="flex border-b border-slate-100 dark:border-slate-800 px-4 pt-2 bg-slate-50/60 dark:bg-slate-800/40 overflow-x-auto">
              <button
                onClick={() => setLessonTab('guide')}
                className={`px-4 py-3 text-xs font-bold border-b-2 transition-all flex items-center gap-2 whitespace-nowrap ${
                  lessonTab === 'guide'
                    ? 'border-violet-600 text-violet-700 dark:text-violet-400'
                    : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <BookOpen className="w-4 h-4" /> Lesson Guide
              </button>
              <button
                onClick={() => setLessonTab('video')}
                className={`px-4 py-3 text-xs font-bold border-b-2 transition-all flex items-center gap-2 whitespace-nowrap ${
                  lessonTab === 'video'
                    ? 'border-violet-600 text-violet-700 dark:text-violet-400'
                    : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <Video className="w-4 h-4" /> Video & Resources
              </button>
              <button
                onClick={() => setLessonTab('quiz')}
                className={`px-4 py-3 text-xs font-bold border-b-2 transition-all flex items-center gap-2 whitespace-nowrap ${
                  lessonTab === 'quiz'
                    ? 'border-violet-600 text-violet-700 dark:text-violet-400'
                    : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <HelpCircle className="w-4 h-4" />
                Knowledge Check
                {savedQuizScore !== undefined && (
                  <Badge color={savedQuizScore === 100 ? 'green' : 'amber'}>{savedQuizScore}%</Badge>
                )}
              </button>
            </div>

            <div className="p-6 md:p-8 space-y-6">
              {lessonTab === 'guide' && (
                <>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed font-medium text-base">
                    {activeModule.description}
                  </p>

                  <div className="flex flex-wrap gap-2">
                    {activeModule.topics.map((topic, idx) => (
                      <span
                        key={idx}
                        className="px-3 py-1 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-bold rounded-lg border border-slate-200 dark:border-slate-700"
                      >
                        # {topic}
                      </span>
                    ))}
                  </div>

                  <div className="space-y-6 pt-2">
                    {(activeModule.sections || []).map((sec, idx) => (
                      <div
                        key={idx}
                        className="p-5 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/80 space-y-3"
                      >
                        <h4 className="text-base font-extrabold text-slate-900 dark:text-white">
                          {idx + 1}. {sec.heading}
                        </h4>
                        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                          {sec.body}
                        </p>

                        {sec.formula && (
                          <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-violet-200 dark:border-violet-900/50 font-mono text-sm font-bold text-violet-700 dark:text-violet-300 overflow-x-auto">
                            {sec.formula}
                          </div>
                        )}

                        {sec.keyTakeaway && (
                          <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200/70 dark:border-amber-800/50">
                            <Lightbulb className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                            <p className="text-xs text-amber-900 dark:text-amber-200 font-medium leading-relaxed">
                              <strong className="font-bold">Key Takeaway:</strong> {sec.keyTakeaway}
                            </p>
                          </div>
                        )}

                        {sec.codeSnippet && (
                          <div className="rounded-xl overflow-hidden border border-slate-800 bg-slate-950">
                            <div className="flex items-center justify-between px-3 py-2 bg-slate-900 border-b border-slate-800">
                              <span className="text-[11px] font-mono text-slate-400 flex items-center gap-1.5">
                                <Code2 className="w-3.5 h-3.5 text-violet-400" /> Qiskit Python
                              </span>
                              <button
                                onClick={() => handleCopyCode(sec.codeSnippet!, idx)}
                                className="text-[11px] font-semibold text-slate-300 hover:text-white flex items-center gap-1"
                              >
                                {copiedIdx === idx ? (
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
                            <pre className="p-4 text-xs font-mono text-emerald-300 overflow-x-auto leading-relaxed">
                              <code>{sec.codeSnippet}</code>
                            </pre>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {activeModule.labPrompt && (
                    <div className="p-5 rounded-2xl bg-gradient-to-r from-violet-50 to-indigo-50 dark:from-violet-900/20 dark:to-indigo-900/20 border border-violet-200 dark:border-violet-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <p className="text-xs font-extrabold uppercase tracking-wider text-violet-700 dark:text-violet-300 flex items-center gap-1.5">
                          <FlaskConical className="w-4 h-4" /> Hands-On Lab Exercise
                        </p>
                        <p className="text-sm text-slate-700 dark:text-slate-200 font-medium">
                          {activeModule.labPrompt}
                        </p>
                      </div>
                      <div className="flex gap-2 flex-shrink-0">
                        <Button variant="primary" onClick={onOpenLab} className="text-xs whitespace-nowrap">
                          Try in Sim Lab
                        </Button>
                        {activeModule.targetPage && onNavigate && (
                          <Button
                            variant="outline"
                            onClick={() => onNavigate(activeModule.targetPage!)}
                            className="text-xs whitespace-nowrap"
                          >
                            Open Tool <ExternalLink className="w-3.5 h-3.5 ml-1" />
                          </Button>
                        )}
                      </div>
                    </div>
                  )}
                </>
              )}

              {lessonTab === 'video' && (
                <div className="space-y-6">
                  {activeModule.videoUrl ? (
                    <>
                      <div className="relative aspect-video bg-slate-950 rounded-2xl overflow-hidden border border-slate-800 shadow-lg">
                        <iframe
                          width="100%"
                          height="100%"
                          src={getEmbedUrl(activeModule.videoUrl)}
                          title={activeModule.title}
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                          allowFullScreen
                          referrerPolicy="no-referrer-when-downgrade"
                          className="w-full h-full border-none"
                        />
                      </div>
                      <div className="flex flex-col sm:flex-row items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700 gap-4">
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                          Video blocked on your network? Open it directly on YouTube.
                        </p>
                        <Button
                          variant="outline"
                          className="text-xs h-9 font-bold whitespace-nowrap"
                          onClick={() => window.open(getYouTubeLink(activeModule.videoUrl || ''), '_blank')}
                          icon={<Youtube size={14} className="text-red-500" />}
                        >
                          Open on YouTube
                        </Button>
                      </div>
                    </>
                  ) : (
                    <p className="text-sm text-slate-500">No video lecture attached to this lesson.</p>
                  )}

                  {activeModule.relatedResources && activeModule.relatedResources.length > 0 && (
                    <div className="space-y-3">
                      <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Further Reading
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {activeModule.relatedResources.map((res, idx) => (
                          <a
                            key={idx}
                            href={res.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-3 p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-violet-400 transition-colors"
                          >
                            <LinkIcon className="w-4 h-4 text-violet-500 flex-shrink-0" />
                            <span className="text-xs font-bold text-slate-700 dark:text-slate-200 truncate">
                              {res.title}
                            </span>
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {lessonTab === 'quiz' && (
                <div className="space-y-6">
                  {quizQuestions.length === 0 ? (
                    <p className="text-sm text-slate-500">No quiz questions for this module yet.</p>
                  ) : (
                    <>
                      <div className="flex items-center justify-between p-4 rounded-xl bg-violet-50 dark:bg-violet-900/20 border border-violet-100 dark:border-violet-800">
                        <div>
                          <p className="text-sm font-bold text-violet-900 dark:text-violet-200">
                            Quick Concept Verification
                          </p>
                          <p className="text-xs text-violet-700 dark:text-violet-300">
                            Score 100% to earn a +25 bonus XP on top of the lesson reward.
                          </p>
                        </div>
                        {quizSubmitted && computedScore !== undefined && (
                          <Badge color={computedScore === 100 ? 'green' : 'amber'}>
                            Score: {computedScore}%
                          </Badge>
                        )}
                      </div>

                      <div className="space-y-5">
                        {quizQuestions.map((q, qIdx) => {
                          const chosen = selectedAnswers[q.id];
                          const isRight = chosen === q.correctIndex;
                          return (
                            <div
                              key={q.id}
                              className="p-5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/30 space-y-3"
                            >
                              <p className="font-bold text-sm text-slate-900 dark:text-white">
                                Q{qIdx + 1}. {q.question}
                              </p>
                              <div className="space-y-2">
                                {q.options.map((opt, optIdx) => {
                                  const selected = chosen === optIdx;
                                  let style =
                                    'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-violet-300';
                                  if (quizSubmitted) {
                                    if (optIdx === q.correctIndex) {
                                      style =
                                        'border-emerald-400 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-900 dark:text-emerald-200';
                                    } else if (selected) {
                                      style =
                                        'border-red-400 bg-red-50 dark:bg-red-900/30 text-red-900 dark:text-red-200';
                                    }
                                  } else if (selected) {
                                    style =
                                      'border-violet-500 bg-violet-50 dark:bg-violet-900/30 text-violet-900 dark:text-violet-200 ring-1 ring-violet-400';
                                  }

                                  return (
                                    <button
                                      key={optIdx}
                                      disabled={quizSubmitted}
                                      onClick={() =>
                                        setSelectedAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                                      }
                                      className={`w-full text-left px-4 py-2.5 rounded-xl border text-xs font-semibold transition-all ${style}`}
                                    >
                                      {opt}
                                    </button>
                                  );
                                })}
                              </div>

                              {quizSubmitted && (
                                <p
                                  className={`text-xs font-medium pt-1 ${
                                    isRight
                                      ? 'text-emerald-700 dark:text-emerald-300'
                                      : 'text-amber-700 dark:text-amber-300'
                                  }`}
                                >
                                  {isRight ? 'Correct: ' : 'Explanation: '}
                                  {q.explanation}
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      <div className="flex gap-3">
                        {!quizSubmitted ? (
                          <Button
                            onClick={handleCheckQuiz}
                            disabled={Object.keys(selectedAnswers).length < quizQuestions.length}
                          >
                            Check Answers
                          </Button>
                        ) : (
                          <Button
                            variant="outline"
                            onClick={() => {
                              setQuizSubmitted(false);
                              setSelectedAnswers({});
                            }}
                          >
                            Retry Quiz
                          </Button>
                        )}
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Persistent Bottom Completion Bar */}
            <div className="px-6 py-4 bg-slate-50 dark:bg-slate-800/60 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-medium">
                <Trophy className="w-4 h-4 text-amber-500" />
                {isCompleted ? (
                  <span>
                    Lesson completed! Earned <strong>+{activeModule.xpReward} XP</strong>
                    {savedQuizScore === 100 ? ' (+25 quiz bonus)' : ''}.
                  </span>
                ) : (
                  <span>
                    Complete this lesson to earn <strong>+{activeModule.xpReward} XP</strong> and unlock the next stage.
                  </span>
                )}
              </div>

              <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
                {!isCompleted ? (
                  <Button
                    variant="secondary"
                    onClick={() => onCompleteModule(activeModule.id, quizSubmitted ? computedScore : undefined)}
                    icon={<CheckCircle2 className="w-4 h-4" />}
                  >
                    Mark Lesson Complete
                  </Button>
                ) : nextModule && canOpenNext ? (
                  <Button
                    variant="primary"
                    onClick={() => onSelectModule(nextModule)}
                  >
                    Continue: {nextModule.title} <ArrowRight className="w-4 h-4 ml-1.5" />
                  </Button>
                ) : (
                  <Button variant="soft" onClick={onClose}>
                    Back to Curriculum
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
