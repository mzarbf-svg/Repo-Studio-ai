'use client';

import React, { useState } from 'react';
import { Loader2, Mic, Play, Volume2 } from 'lucide-react';
import type { ChapterAudioState, ReelChapter, ReelPlan } from '@/lib/types';

interface ChapterEditorProps {
  plan: ReelPlan;
  chapterIndex: number;
  audioState?: ChapterAudioState;
  onUpdateChapter: (index: number, updated: ReelChapter) => void;
  onGenerateChapterAudio: (index: number) => void;
}

export default function ChapterEditor({
  plan,
  chapterIndex,
  audioState,
  onUpdateChapter,
  onGenerateChapterAudio,
}: ChapterEditorProps) {
  const chapter = plan.chapters[chapterIndex];
  const [previewPlaying, setPreviewPlaying] = useState(false);

  if (!chapter) return null;

  const handlePlaySingle = () => {
    if (!audioState?.audioBase64 || previewPlaying) return;
    const audio = new Audio(`data:audio/wav;base64,${audioState.audioBase64}`);
    setPreviewPlaying(true);
    audio.onended = () => setPreviewPlaying(false);
    audio.onerror = () => setPreviewPlaying(false);
    audio.play().catch(() => setPreviewPlaying(false));
  };

  const durationDisplay =
    audioState?.status === 'ready' && audioState.durationSec
      ? `${audioState.durationSec.toFixed(1)}s (TTS)`
      : `${chapter.estimatedDurationSec.toFixed(1)}s (est.)`;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
      {/* Chapter header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Chapter {chapter.id}. {chapter.slug}
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
            {chapter.chromeLabel} · {durationDisplay}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {audioState?.status === 'ready' && audioState.audioBase64 && (
            <button
              type="button"
              onClick={handlePlaySingle}
              disabled={previewPlaying}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              {previewPlaying ? (
                <Volume2 className="w-3.5 h-3.5 text-red-600" />
              ) : (
                <Play className="w-3.5 h-3.5" />
              )}
              <span>{previewPlaying ? 'Playing' : 'Listen'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onGenerateChapterAudio(chapterIndex)}
            disabled={audioState?.status === 'generating'}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 disabled:opacity-50 transition-colors whitespace-nowrap"
          >
            {audioState?.status === 'generating' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Mic className="w-3.5 h-3.5" />
            )}
            <span>
              {audioState?.status === 'generating'
                ? 'Generating...'
                : audioState?.status === 'ready'
                ? 'Regenerate Voice'
                : 'Generate Voice'}
            </span>
          </button>
        </div>
      </div>

      {audioState?.status === 'error' && audioState.error && (
        <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
          {audioState.error}
        </p>
      )}

      {/* Voiceover Script */}
      <div>
        <label className="block text-xs font-medium text-slate-700 mb-1.5">
          Voiceover Narration & Karaoke Caption Text
        </label>
        <textarea
          rows={3}
          value={chapter.voiceoverText}
          onChange={(e) =>
            onUpdateChapter(chapterIndex, { ...chapter, voiceoverText: e.target.value })
          }
          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-600/20 focus:border-red-600"
        />
        <p className="mt-1 text-xs text-slate-500">
          Karaoke chunks automatically sync to this chapter&apos;s generated TTS duration.
        </p>
      </div>

      {/* Chapter-specific scene controls */}
      {(chapter.id === '01' || chapter.id === '02' || chapter.id === '06') && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Headline Before
            </label>
            <input
              type="text"
              value={chapter.headline.before}
              onChange={(e) =>
                onUpdateChapter(chapterIndex, {
                  ...chapter,
                  headline: { ...chapter.headline, before: e.target.value },
                })
              }
              className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-red-600 mb-1">
              Red Emphasis Word
            </label>
            <input
              type="text"
              value={chapter.headline.emphasis}
              onChange={(e) =>
                onUpdateChapter(chapterIndex, {
                  ...chapter,
                  headline: { ...chapter.headline, emphasis: e.target.value },
                })
              }
              className="w-full rounded-lg border border-red-200 px-3 py-1.5 text-sm font-medium text-red-700"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Headline After
            </label>
            <input
              type="text"
              value={chapter.headline.after}
              onChange={(e) =>
                onUpdateChapter(chapterIndex, {
                  ...chapter,
                  headline: { ...chapter.headline, after: e.target.value },
                })
              }
              className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm"
            />
          </div>
        </div>
      )}

      {chapter.id === '01' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Browser Window Label
            </label>
            <input
              type="text"
              value={chapter.browserHost}
              onChange={(e) =>
                onUpdateChapter(chapterIndex, { ...chapter, browserHost: e.target.value })
              }
              className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Red Stamp Text
            </label>
            <input
              type="text"
              value={chapter.stampText}
              onChange={(e) =>
                onUpdateChapter(chapterIndex, { ...chapter, stampText: e.target.value })
              }
              className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm"
            />
          </div>
        </div>
      )}

      {chapter.id === '02' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Card Summary
            </label>
            <input
              type="text"
              value={chapter.cardSummary}
              onChange={(e) =>
                onUpdateChapter(chapterIndex, { ...chapter, cardSummary: e.target.value })
              }
              className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Tool → Outcome Pill
            </label>
            <input
              type="text"
              value={chapter.toolOutcomePill}
              onChange={(e) =>
                onUpdateChapter(chapterIndex, { ...chapter, toolOutcomePill: e.target.value })
              }
              className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-mono"
            />
          </div>
        </div>
      )}

      {(chapter.id === '03' || chapter.id === '04' || chapter.id === '05') && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Step Pill Title
            </label>
            <input
              type="text"
              value={chapter.stepTitle}
              onChange={(e) =>
                onUpdateChapter(chapterIndex, { ...chapter, stepTitle: e.target.value })
              }
              className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm"
            />
          </div>

          {chapter.id === '03' && (
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Link Bubble Text
              </label>
              <input
                type="text"
                value={chapter.linkBubble}
                onChange={(e) =>
                  onUpdateChapter(chapterIndex, { ...chapter, linkBubble: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-mono"
              />
            </div>
          )}

          {chapter.id === '04' && (
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Typed Example Prompt
              </label>
              <input
                type="text"
                value={chapter.typedExample}
                onChange={(e) =>
                  onUpdateChapter(chapterIndex, { ...chapter, typedExample: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm"
              />
            </div>
          )}

          {chapter.id === '05' && (
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Studio Window Title
              </label>
              <input
                type="text"
                value={chapter.studioTitle}
                onChange={(e) =>
                  onUpdateChapter(chapterIndex, { ...chapter, studioTitle: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm"
              />
            </div>
          )}
        </div>
      )}

      {chapter.id === '06' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Real Limit / Requirement Note
            </label>
            <input
              type="text"
              value={chapter.allowanceLine}
              onChange={(e) =>
                onUpdateChapter(chapterIndex, { ...chapter, allowanceLine: e.target.value })
              }
              className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Bottom Action Pill
            </label>
            <input
              type="text"
              value={chapter.bottomActionPill}
              onChange={(e) =>
                onUpdateChapter(chapterIndex, { ...chapter, bottomActionPill: e.target.value })
              }
              className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm"
            />
          </div>
        </div>
      )}

      {chapter.id === '07' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Guide URL Displayed
            </label>
            <input
              type="text"
              value={chapter.guideUrlDisplay}
              onChange={(e) =>
                onUpdateChapter(chapterIndex, { ...chapter, guideUrlDisplay: e.target.value })
              }
              className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Follow CTA Text
            </label>
            <input
              type="text"
              value={chapter.followCtaText}
              onChange={(e) =>
                onUpdateChapter(chapterIndex, { ...chapter, followCtaText: e.target.value })
              }
              className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm"
            />
          </div>
        </div>
      )}
    </div>
  );
}
