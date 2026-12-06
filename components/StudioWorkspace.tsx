'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Check,
  Download,
  ExternalLink,
  Film,
  Loader2,
  Mic,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import type {
  ChapterAudioState,
  ReelChapter,
  ReelLanguage,
  ReelPlan,
  RepoData,
  VoiceOption,
} from '@/lib/types';
import ReelCanvasPlayer, { type ReelCanvasPlayerHandle } from './ReelCanvasPlayer';
import ChapterEditor from './ChapterEditor';
import ReferenceComparison from './ReferenceComparison';

type WorkspaceTab = 'studio' | 'storyboard' | 'narration' | 'reference';

const DEFAULT_REPO_URL = 'https://github.com/DashingMZA/quran-studio';

const VOICE_OPTIONS: { value: VoiceOption; label: string }[] = [
  { value: 'Puck', label: 'Puck (Young Male · Energetic)' },
  { value: 'Fenrir', label: 'Fenrir (Deep Male · Direct)' },
  { value: 'Charon', label: 'Charon (Calm Male · Clear)' },
  { value: 'Kore', label: 'Kore (Crisp Female · Studio)' },
  { value: 'Zephyr', label: 'Zephyr (Bright Female · Fast)' },
];

export default function StudioWorkspace() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('studio');
  const [repoUrl, setRepoUrl] = useState(DEFAULT_REPO_URL);
  const [language, setLanguage] = useState<ReelLanguage>('hinglish');
  const [voiceName, setVoiceName] = useState<VoiceOption>('Puck');
  const [creatorHandle, setCreatorHandle] = useState('skillseekho.ai');
  const [creatorSubtitle, setCreatorSubtitle] = useState('Skill Seekho | AI & Tech');
  const [customGuideUrl, setCustomGuideUrl] = useState('');

  const [repoData, setRepoData] = useState<RepoData | null>(null);
  const [isFetchingRepo, setIsFetchingRepo] = useState(false);
  const [isGeneratingScript, setIsGeneratingScript] = useState(false);
  const [isGeneratingAllAudio, setIsGeneratingAllAudio] = useState(false);
  const [pipelineMessage, setPipelineMessage] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [reelPlan, setReelPlan] = useState<ReelPlan | null>(null);
  const [selectedChapterIndex, setSelectedChapterIndex] = useState(0);
  const [audioMap, setAudioMap] = useState<Record<string, ChapterAudioState>>({});

  const playerRef = useRef<ReelCanvasPlayerHandle | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const fetchRepository = useCallback(async (targetUrl: string): Promise<RepoData | null> => {
    setIsFetchingRepo(true);
    setErrorMessage(null);
    setPipelineMessage('Fetching repository metadata & README from GitHub...');
    try {
      const res = await fetch('/api/repo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ repoUrl: targetUrl }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Failed to fetch GitHub repository.');
      }
      setRepoData(json.repoData);
      setPipelineMessage('');
      return json.repoData as RepoData;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'GitHub fetch failed.';
      setErrorMessage(msg);
      setPipelineMessage('');
      return null;
    } finally {
      setIsFetchingRepo(false);
    }
  }, []);

  // Pre-fetch default repository metadata once on mount
  useEffect(() => {
    let active = true;
    fetch('/api/repo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ repoUrl: DEFAULT_REPO_URL }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (active && json?.repoData) {
          setRepoData(json.repoData);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const generateSingleAudio = useCallback(
    async (chapter: ReelChapter, selectedVoice: VoiceOption, selectedLang: ReelLanguage) => {
      setAudioMap((prev) => ({
        ...prev,
        [chapter.id]: { chapterId: chapter.id, status: 'generating' },
      }));

      try {
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: chapter.voiceoverText,
            voiceName: selectedVoice,
            language: selectedLang,
          }),
        });
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.error || 'Voice generation failed.');
        }

        setAudioMap((prev) => ({
          ...prev,
          [chapter.id]: {
            chapterId: chapter.id,
            status: 'ready',
            audioBase64: json.audioBase64,
            durationSec: json.durationSec,
          },
        }));
        return true;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'TTS failed.';
        setAudioMap((prev) => ({
          ...prev,
          [chapter.id]: {
            chapterId: chapter.id,
            status: 'error',
            error: msg,
          },
        }));
        return false;
      }
    },
    []
  );

  const generateAllAudioForPlan = useCallback(
    async (plan: ReelPlan, selectedVoice: VoiceOption, selectedLang: ReelLanguage) => {
      setIsGeneratingAllAudio(true);
      try {
        for (let i = 0; i < plan.chapters.length; i += 2) {
          const batch = plan.chapters.slice(i, i + 2);
          setPipelineMessage(
            `Generating AI voiceover (${Math.min(i + batch.length, 7)}/7 chapters)...`
          );
          await Promise.all(
            batch.map((ch) => generateSingleAudio(ch, selectedVoice, selectedLang))
          );
        }
      } finally {
        setIsGeneratingAllAudio(false);
        setPipelineMessage('');
      }
    },
    [generateSingleAudio]
  );

  const handleGenerateCompleteReel = async (overrideUrl?: string) => {
    const urlToUse = (overrideUrl ?? repoUrl).trim();
    if (!urlToUse) return;
    if (overrideUrl) setRepoUrl(overrideUrl);

    setErrorMessage(null);
    let currentRepo = repoData;

    const normalizedInput = urlToUse.toLowerCase().replace(/\/+$/, '');
    const normalizedLoaded = currentRepo?.htmlUrl.toLowerCase().replace(/\/+$/, '') || '';
    const shortLoaded = currentRepo?.fullName.toLowerCase() || '';

    if (
      !currentRepo ||
      (!normalizedInput.endsWith(shortLoaded) && normalizedInput !== normalizedLoaded)
    ) {
      currentRepo = await fetchRepository(urlToUse);
    }

    if (!currentRepo) return;

    setIsGeneratingScript(true);
    setPipelineMessage('Generating 7-chapter script & mock-UI scenes with Gemini...');
    try {
      const res = await fetch('/api/generate-reel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          repoData: currentRepo,
          language,
          creatorHandle,
          creatorSubtitle,
          guideUrl: customGuideUrl,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Failed to generate reel script.');
      }

      const generatedPlan = json.reelPlan as ReelPlan;
      setReelPlan(generatedPlan);
      setAudioMap({});
      setSelectedChapterIndex(0);
      setIsGeneratingScript(false);

      await generateAllAudioForPlan(generatedPlan, voiceName, language);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Reel generation failed.';
      setErrorMessage(msg);
      setPipelineMessage('');
      setIsGeneratingScript(false);
    }
  };

  const handleUpdateChapter = (index: number, updated: ReelChapter) => {
    if (!reelPlan) return;
    const nextChapters = [...reelPlan.chapters] as ReelPlan['chapters'];
    nextChapters[index] = updated;
    setReelPlan({ ...reelPlan, chapters: nextChapters });
  };

  const handleGenerateSingleChapterAudio = (index: number) => {
    if (!reelPlan) return;
    const ch = reelPlan.chapters[index];
    if (ch) {
      generateSingleAudio(ch, voiceName, language);
    }
  };

  const totalAudioReadyCount = reelPlan
    ? reelPlan.chapters.filter((c) => audioMap[c.id]?.status === 'ready').length
    : 0;

  const totalDurationSec = reelPlan
    ? reelPlan.chapters.reduce((sum, ch) => {
        const a = audioMap[ch.id];
        return sum + (a?.status === 'ready' && a.durationSec ? a.durationSec : ch.estimatedDurationSec);
      }, 0)
    : 0;

  const isBusy = isFetchingRepo || isGeneratingScript || isGeneratingAllAudio;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
        <div className="max-w-[1380px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('studio')}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            RepoReel Studio
          </button>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
            {(
              [
                { id: 'studio', label: 'Studio' },
                { id: 'storyboard', label: 'Storyboard' },
                { id: 'narration', label: 'Narration' },
                { id: 'reference', label: 'Reference' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === item.id
                    ? 'border-red-600 text-slate-900'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => {
                setActiveTab('studio');
                setTimeout(() => playerRef.current?.triggerExport(), 0);
              }}
              disabled={!reelPlan || isExporting}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
            >
              {isExporting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>{isExporting ? 'Exporting...' : 'Export MP4'}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1380px] w-full mx-auto px-6 py-8 space-y-8">
        {/* Hero & Repository Fetch Strip */}
        <section className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
                Generate 7-chapter GitHub promo reels with AI narration
              </h1>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Paste any public GitHub repository URL to fetch real stars, forks, license, and README constraints, then synthesize animated 1080×1920 mock-UI scenes and synced voiceover.
              </p>
            </div>

            {repoData && (
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-600 font-mono tabular-nums">
                <a
                  href={repoData.htmlUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-slate-900 hover:text-red-600 transition-colors"
                >
                  <span>{repoData.fullName}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
                <span aria-hidden="true">·</span>
                <span>{repoData.stars.toLocaleString()} stars</span>
                <span aria-hidden="true">·</span>
                <span>{repoData.forks.toLocaleString()} forks</span>
                <span aria-hidden="true">·</span>
                <span>{repoData.language || 'Multi-language'}</span>
                <span aria-hidden="true">·</span>
                <span>{repoData.licenseName || 'No license tag'}</span>
              </div>
            )}
          </div>

          <div className="mt-5 flex flex-col sm:flex-row gap-3">
            <input
              type="url"
              value={repoUrl}
              onChange={(e) => setRepoUrl(e.target.value)}
              placeholder="https://github.com/owner/repository"
              className="flex-1 rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-600/20 focus:border-red-600"
            />
            <button
              type="button"
              onClick={() => handleGenerateCompleteReel()}
              disabled={isBusy || !repoUrl.trim()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-red-600 text-white text-sm font-semibold hover:bg-red-700 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              {isBusy ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              <span>
                {isBusy ? 'Generating...' : reelPlan ? 'Regenerate Reel' : 'Generate Complete Reel'}
              </span>
            </button>
          </div>

          {/* Preset links & configuration row */}
          <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Voiceover Language
              </label>
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setLanguage('hinglish')}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    language === 'hinglish'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Roman Urdu
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage('english')}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    language === 'english'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  English
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Narrator Voice
              </label>
              <select
                value={voiceName}
                onChange={(e) => setVoiceName(e.target.value as VoiceOption)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-900 bg-white"
              >
                {VOICE_OPTIONS.map((v) => (
                  <option key={v.value} value={v.value}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Creator Handle (CTA Card)
              </label>
              <input
                type="text"
                value={creatorHandle}
                onChange={(e) => setCreatorHandle(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-mono text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Quick Repo Presets
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleGenerateCompleteReel('https://github.com/DashingMZA/quran-studio')}
                  disabled={isBusy}
                  className="flex-1 px-2.5 py-2 rounded-lg border border-slate-200 text-xs font-mono text-slate-700 hover:bg-slate-50 truncate"
                >
                  quran-studio
                </button>
                <button
                  type="button"
                  onClick={() => handleGenerateCompleteReel('https://github.com/GTAI-1/flow-mcp')}
                  disabled={isBusy}
                  className="flex-1 px-2.5 py-2 rounded-lg border border-slate-200 text-xs font-mono text-slate-700 hover:bg-slate-50 truncate"
                >
                  flow-mcp
                </button>
              </div>
            </div>
          </div>

          {pipelineMessage && (
            <div className="mt-4 flex items-center gap-2.5 text-xs font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded-lg px-3.5 py-2.5">
              <Loader2 className="w-4 h-4 animate-spin text-red-600 shrink-0" />
              <span>{pipelineMessage}</span>
            </div>
          )}

          {errorMessage && (
            <div className="mt-4 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
              {errorMessage}
            </div>
          )}
        </section>

        {/* Mobile Tab Selector */}
        <div className="flex md:hidden items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto">
          {(
            [
              { id: 'studio', label: 'Studio' },
              { id: 'storyboard', label: 'Storyboard' },
              { id: 'narration', label: 'Narration' },
              { id: 'reference', label: 'Reference' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex-1 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                activeTab === item.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Workspace Views */}
        {activeTab === 'reference' ? (
          <ReferenceComparison />
        ) : (
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
          >
            {/* Left Column: 7-Chapter Sequence & Editors */}
            <div className="lg:col-span-7 space-y-6">
              {!reelPlan ? (
                <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
                  <Film className="w-8 h-8 text-slate-400 mx-auto mb-3" />
                  <h2 className="text-base font-semibold text-slate-900">
                    {repoData ? `${repoData.fullName} is loaded` : 'Ready to script your repository reel'}
                  </h2>
                  <p className="mt-1.5 text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                    {repoData
                      ? repoData.description
                      : 'Fetch any GitHub repository to populate the 7-chapter timeline, mock-UI scenes, and Gemini TTS voiceover.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => handleGenerateCompleteReel()}
                    disabled={isBusy}
                    className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-50 transition-colors"
                  >
                    {isBusy ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Sparkles className="w-4 h-4" />
                    )}
                    <span>Generate Script & AI Voiceover</span>
                  </button>
                </div>
              ) : (
                <>
                  {/* Chapter Selector Strip + Global Audio Status */}
                  <div className="bg-white border border-slate-200 rounded-xl p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                      <div className="text-xs text-slate-500 font-mono tabular-nums">
                        7 Chapters · {totalDurationSec.toFixed(1)}s total · {totalAudioReadyCount}/7 voices ready
                      </div>
                      <button
                        type="button"
                        onClick={() => generateAllAudioForPlan(reelPlan, voiceName, language)}
                        disabled={isGeneratingAllAudio}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-colors whitespace-nowrap"
                      >
                        {isGeneratingAllAudio ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <RefreshCw className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {totalAudioReadyCount === 7 ? 'Regenerate All Voices' : 'Generate All Voices'}
                        </span>
                      </button>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                      {reelPlan.chapters.map((ch, idx) => {
                        const aState = audioMap[ch.id];
                        const isSelected = selectedChapterIndex === idx;
                        return (
                          <button
                            key={ch.id}
                            type="button"
                            onClick={() => {
                              setSelectedChapterIndex(idx);
                              playerRef.current?.seekToChapter(idx);
                            }}
                            className={`text-left px-3 py-2 rounded-lg border transition-colors ${
                              isSelected
                                ? 'border-red-600 bg-red-50/60 text-slate-900'
                                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                            }`}
                          >
                            <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                              <span className="font-semibold text-slate-900">{ch.id}</span>
                              {aState?.status === 'ready' ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                              ) : aState?.status === 'generating' ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin text-red-600" />
                              ) : (
                                <Mic className="w-3 h-3 text-slate-400" />
                              )}
                            </div>
                            <div className="mt-1 text-xs font-medium truncate">{ch.slug}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {activeTab === 'storyboard' ? (
                    <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
                      {reelPlan.chapters.map((ch, idx) => {
                        const aState = audioMap[ch.id];
                        const dur =
                          aState?.status === 'ready' && aState.durationSec
                            ? aState.durationSec
                            : ch.estimatedDurationSec;
                        return (
                          <div
                            key={ch.id}
                            onClick={() => {
                              setSelectedChapterIndex(idx);
                              setActiveTab('studio');
                              playerRef.current?.seekToChapter(idx);
                            }}
                            className="p-4 hover:bg-slate-50 cursor-pointer transition-colors flex items-start justify-between gap-4"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-mono text-slate-500">
                                {ch.chromeLabel}
                              </div>
                              <p className="mt-1 text-sm font-medium text-slate-900">
                                {ch.voiceoverText}
                              </p>
                            </div>
                            <div className="text-xs font-mono tabular-nums text-slate-500 shrink-0">
                              {dur.toFixed(1)}s
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : activeTab === 'narration' ? (
                    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            Creator Subtitle (End Card)
                          </label>
                          <input
                            type="text"
                            value={creatorSubtitle}
                            onChange={(e) => {
                              setCreatorSubtitle(e.target.value);
                              setReelPlan({ ...reelPlan, creatorSubtitle: e.target.value });
                            }}
                            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            Optional Guide URL Override
                          </label>
                          <input
                            type="text"
                            value={customGuideUrl}
                            onChange={(e) => setCustomGuideUrl(e.target.value)}
                            placeholder={repoData?.homepage || repoData?.htmlUrl || ''}
                            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono"
                          />
                        </div>
                      </div>

                      <div className="divide-y divide-slate-100 border-t border-slate-100 pt-2">
                        {reelPlan.chapters.map((ch, idx) => {
                          const aState = audioMap[ch.id];
                          return (
                            <div key={ch.id} className="py-3 flex items-center justify-between gap-4">
                              <div className="min-w-0 flex-1">
                                <div className="text-xs font-mono text-slate-500">
                                  Chapter {ch.id} · {ch.slug}
                                </div>
                                <p className="text-sm text-slate-900 truncate">{ch.voiceoverText}</p>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleGenerateSingleChapterAudio(idx)}
                                disabled={aState?.status === 'generating'}
                                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                              >
                                {aState?.status === 'generating'
                                  ? 'Generating...'
                                  : aState?.status === 'ready'
                                  ? `${aState.durationSec?.toFixed(1)}s · Redo`
                                  : 'Generate TTS'}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <ChapterEditor
                      plan={reelPlan}
                      chapterIndex={selectedChapterIndex}
                      audioState={audioMap[reelPlan.chapters[selectedChapterIndex]?.id]}
                      onUpdateChapter={handleUpdateChapter}
                      onGenerateChapterAudio={handleGenerateSingleChapterAudio}
                    />
                  )}
                </>
              )}
            </div>

            {/* Right Column: Sticky 9:16 Canvas Player & Exporter */}
            <div className="lg:col-span-5 lg:sticky lg:top-24">
              <ReelCanvasPlayer
                ref={playerRef}
                plan={reelPlan}
                audioMap={audioMap}
                selectedChapterIndex={selectedChapterIndex}
                onSelectChapterIndex={setSelectedChapterIndex}
                onExportStateChange={setIsExporting}
              />
            </div>
          </motion.div>
        )}
      </main>
    </div>
  );
}
