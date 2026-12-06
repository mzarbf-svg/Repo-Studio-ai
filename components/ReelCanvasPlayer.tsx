'use client';

import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Download,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { ChapterAudioState, ReelPlan } from '@/lib/types';
import { REEL_HEIGHT, REEL_WIDTH, renderReelFrame } from '@/lib/reelRenderer';

export interface ReelCanvasPlayerHandle {
  seekToChapter: (idx: number) => void;
  triggerExport: () => void;
}

interface ReelCanvasPlayerProps {
  plan: ReelPlan | null;
  audioMap: Record<string, ChapterAudioState>;
  selectedChapterIndex: number;
  onSelectChapterIndex: (idx: number) => void;
  onExportStateChange?: (exporting: boolean) => void;
}

interface TimelineSegment {
  index: number;
  startSec: number;
  endSec: number;
  durationSec: number;
}

const ReelCanvasPlayer = forwardRef<ReelCanvasPlayerHandle, ReelCanvasPlayerProps>(
  function ReelCanvasPlayer(
    {
      plan,
      audioMap,
      selectedChapterIndex,
      onSelectChapterIndex,
      onExportStateChange,
    },
    ref
  ) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [isMuted, setIsMuted] = useState(false);
    const [currentTimeSec, setCurrentTimeSec] = useState(0);
    const [fontsLoaded, setFontsLoaded] = useState(
      () => typeof document === 'undefined' || !document.fonts
    );

    const [isExporting, setIsExporting] = useState(false);
    const [exportProgress, setExportProgress] = useState(0);
    const [exportStatus, setExportStatus] = useState<string>('');
    const [exportError, setExportError] = useState<string | null>(null);

    const audioElRef = useRef<HTMLAudioElement | null>(null);
    const activeAudioChapterRef = useRef<number>(-1);
    const rafRef = useRef<number | null>(null);
    const lastFrameTsRef = useRef<number>(0);
    const currentTimeRef = useRef<number>(0);

    // Build chapter timeline using actual TTS durations when ready, else estimatedDurationSec
    const timeline = useMemo<{ segments: TimelineSegment[]; totalDuration: number }>(() => {
      if (!plan) return { segments: [], totalDuration: 0 };
      const segments: TimelineSegment[] = [];
      let cursor = 0;
      plan.chapters.forEach((ch, idx) => {
        const audioState = audioMap[ch.id];
        const dur =
          audioState?.status === 'ready' && audioState.durationSec
            ? audioState.durationSec
            : ch.estimatedDurationSec;
        const safeDur = Math.max(1.5, dur);
        segments.push({
          index: idx,
          startSec: cursor,
          endSec: cursor + safeDur,
          durationSec: safeDur,
        });
        cursor += safeDur;
      });
      return { segments, totalDuration: cursor };
    }, [plan, audioMap]);

    useEffect(() => {
      if (typeof document !== 'undefined' && document.fonts) {
        let active = true;
        document.fonts.ready.then(() => {
          if (active) setFontsLoaded(true);
        });
        return () => {
          active = false;
        };
      }
    }, []);

    const getPositionAtTime = useCallback(
      (timeSec: number) => {
        if (timeline.segments.length === 0) {
          return { chapterIndex: 0, chapterProgress: 0, globalProgress: 0 };
        }
        const clamped = Math.max(0, Math.min(timeline.totalDuration, timeSec));
        let seg = timeline.segments[timeline.segments.length - 1];
        for (const s of timeline.segments) {
          if (clamped >= s.startSec && clamped <= s.endSec) {
            seg = s;
            break;
          }
        }
        const chapterProgress =
          seg.durationSec > 0
            ? Math.max(0, Math.min(1, (clamped - seg.startSec) / seg.durationSec))
            : 0;
        const globalProgress =
          timeline.totalDuration > 0 ? clamped / timeline.totalDuration : 0;
        return { chapterIndex: seg.index, chapterProgress, globalProgress };
      },
      [timeline]
    );

    // Draw current frame whenever time, plan, or fonts update
    const drawAtTime = useCallback(
      (timeSec: number) => {
        const canvas = canvasRef.current;
        if (!canvas || !plan) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const { chapterIndex, chapterProgress, globalProgress } =
          getPositionAtTime(timeSec);
        renderReelFrame(ctx, plan, chapterIndex, chapterProgress, globalProgress);
      },
      [plan, getPositionAtTime]
    );

    useEffect(() => {
      drawAtTime(currentTimeSec);
    }, [drawAtTime, currentTimeSec, fontsLoaded]);

    const stopAudio = useCallback(() => {
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current.src = '';
      audioElRef.current = null;
    }
    activeAudioChapterRef.current = -1;
  }, []);

  const syncChapterAudio = useCallback(
    (chapterIndex: number, offsetInsideChapterSec: number) => {
      if (!plan) return;
      const ch = plan.chapters[chapterIndex];
      const audioState = ch ? audioMap[ch.id] : undefined;

      if (activeAudioChapterRef.current !== chapterIndex) {
        stopAudio();
        activeAudioChapterRef.current = chapterIndex;

        if (audioState?.status === 'ready' && audioState.audioBase64) {
          const audio = new Audio(`data:audio/wav;base64,${audioState.audioBase64}`);
          audio.muted = isMuted;
          if (offsetInsideChapterSec > 0.05 && offsetInsideChapterSec < (audioState.durationSec || 10)) {
            audio.currentTime = offsetInsideChapterSec;
          }
          audioElRef.current = audio;
          audio.play().catch(() => {});
        }
      }
    },
    [plan, audioMap, isMuted, stopAudio]
  );

  useEffect(() => {
    if (audioElRef.current) {
      audioElRef.current.muted = isMuted;
    }
  }, [isMuted]);

  // Main playback loop
  useEffect(() => {
    if (!isPlaying || !plan || timeline.totalDuration <= 0) {
      stopAudio();
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      return;
    }

    lastFrameTsRef.current = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastFrameTsRef.current) / 1000);
      lastFrameTsRef.current = now;

      const nextTime = currentTimeRef.current + dt;
      if (nextTime >= timeline.totalDuration) {
        currentTimeRef.current = 0;
        setCurrentTimeSec(0);
        setIsPlaying(false);
        stopAudio();
        onSelectChapterIndex(0);
        return;
      }

      currentTimeRef.current = nextTime;
      setCurrentTimeSec(nextTime);

      const { chapterIndex } = getPositionAtTime(nextTime);
      const seg = timeline.segments[chapterIndex];
      if (seg) {
        syncChapterAudio(chapterIndex, nextTime - seg.startSec);
        if (chapterIndex !== selectedChapterIndex) {
          onSelectChapterIndex(chapterIndex);
        }
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    const { chapterIndex } = getPositionAtTime(currentTimeRef.current);
    const seg = timeline.segments[chapterIndex];
    if (seg) {
      syncChapterAudio(chapterIndex, currentTimeRef.current - seg.startSec);
    }

    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      stopAudio();
    };
  }, [
    isPlaying,
    plan,
    timeline,
    getPositionAtTime,
    syncChapterAudio,
    stopAudio,
    selectedChapterIndex,
    onSelectChapterIndex,
  ]);

  const handleTogglePlay = () => {
    if (!plan) return;
    if (!isPlaying && currentTimeRef.current >= timeline.totalDuration - 0.1) {
      currentTimeRef.current = 0;
      setCurrentTimeSec(0);
    }
    setIsPlaying((prev) => !prev);
  };

  const handleRestart = () => {
    setIsPlaying(false);
    stopAudio();
    currentTimeRef.current = 0;
    setCurrentTimeSec(0);
    onSelectChapterIndex(0);
  };

  const handleScrub = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    setIsPlaying(false);
    stopAudio();
    currentTimeRef.current = val;
    setCurrentTimeSec(val);
    const { chapterIndex } = getPositionAtTime(val);
    onSelectChapterIndex(chapterIndex);
  };

  const handleExportMp4 = useCallback(async () => {
    if (!plan || isExporting || timeline.totalDuration <= 0) return;

    setIsPlaying(false);
    stopAudio();
    setExportError(null);
    setIsExporting(true);
    onExportStateChange?.(true);
    setExportProgress(0);
    setExportStatus('Preparing 1080×1920 video & audio mix...');

    try {
      await document.fonts.ready;

      const offscreen = document.createElement('canvas');
      offscreen.width = REEL_WIDTH;
      offscreen.height = REEL_HEIGHT;
      const offCtx = offscreen.getContext('2d');
      if (!offCtx) throw new Error('Canvas 2D context unavailable.');

      const audioCtx = new AudioContext({ sampleRate: 24000 });
      const dest = audioCtx.createMediaStreamDestination();

      // Decode and schedule all ready chapter WAVs at exact segment timestamps
      for (const seg of timeline.segments) {
        const ch = plan.chapters[seg.index];
        const aState = audioMap[ch.id];
        if (aState?.status === 'ready' && aState.audioBase64) {
          const binary = atob(aState.audioBase64);
          const bytes = new Uint8Array(binary.length);
          for (let i = 0; i < binary.length; i++) {
            bytes[i] = binary.charCodeAt(i);
          }
          const decoded = await audioCtx.decodeAudioData(bytes.buffer.slice(0));
          const source = audioCtx.createBufferSource();
          source.buffer = decoded;
          source.connect(dest);
          source.start(audioCtx.currentTime + 0.1 + seg.startSec);
        }
      }

      const canvasStream = offscreen.captureStream(30);
      const combinedStream = new MediaStream([
        ...canvasStream.getVideoTracks(),
        ...dest.stream.getAudioTracks(),
      ]);

      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
        ? 'video/webm;codecs=vp9,opus'
        : MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus')
        ? 'video/webm;codecs=vp8,opus'
        : 'video/webm';

      const recorder = new MediaRecorder(combinedStream, {
        mimeType,
        videoBitsPerSecond: 6_000_000,
      });

      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };

      const recordingDone = new Promise<Blob>((resolve) => {
        recorder.onstop = () => {
          resolve(new Blob(chunks, { type: mimeType }));
        };
      });

      // Draw initial frame before starting
      renderReelFrame(offCtx, plan, 0, 0, 0);
      recorder.start(250);

      const totalMs = timeline.totalDuration * 1000;
      const startTimeMs = performance.now() + 100;

      await new Promise<void>((resolve) => {
        const renderStep = () => {
          const elapsedMs = Math.max(0, performance.now() - startTimeMs);
          const elapsedSec = elapsedMs / 1000;
          const pct = Math.min(99, Math.round((elapsedMs / totalMs) * 100));
          setExportProgress(pct);
          setExportStatus(
            `Recording 1080×1920 @ 30fps (${elapsedSec.toFixed(1)}s / ${timeline.totalDuration.toFixed(1)}s)`
          );

          const { chapterIndex, chapterProgress, globalProgress } =
            getPositionAtTime(elapsedSec);
          renderReelFrame(offCtx, plan, chapterIndex, chapterProgress, globalProgress);

          if (elapsedMs >= totalMs + 150) {
            resolve();
            return;
          }
          requestAnimationFrame(renderStep);
        };
        requestAnimationFrame(renderStep);
      });

      recorder.stop();
      const recordedBlob = await recordingDone;
      await audioCtx.close();

      setExportStatus('Transcoding H.264 + AAC MP4 on server...');
      setExportProgress(99);

      const formData = new FormData();
      formData.append('video', recordedBlob, 'reel.webm');

      const res = await fetch('/api/export-mp4', {
        method: 'POST',
        body: formData,
      });

      let downloadBlob: Blob;
      let filename = `${plan.repoName}-reel-1080x1920.mp4`;

      if (res.ok) {
        downloadBlob = await res.blob();
      } else {
        // Fallback to direct WebM download if ffmpeg server route fails
        downloadBlob = recordedBlob;
        filename = `${plan.repoName}-reel-1080x1920.webm`;
      }

      const url = URL.createObjectURL(downloadBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);

      setExportProgress(100);
      setExportStatus('MP4 exported');
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'Export failed.');
    } finally {
      setIsExporting(false);
      onExportStateChange?.(false);
    }
  }, [
    plan,
    isExporting,
    timeline,
    audioMap,
    stopAudio,
    getPositionAtTime,
    onExportStateChange,
  ]);

    useImperativeHandle(
      ref,
      () => ({
        seekToChapter(idx: number) {
          const seg = timeline.segments[idx];
          if (!seg) return;
          setIsPlaying(false);
          stopAudio();
          const previewTime = seg.startSec + seg.durationSec * 0.62;
          currentTimeRef.current = previewTime;
          setCurrentTimeSec(previewTime);
        },
        triggerExport() {
          handleExportMp4();
        },
      }),
      [timeline, stopAudio, handleExportMp4]
    );

    const formatTime = (sec: number) => {
      const mins = Math.floor(sec / 60);
      const secs = Math.floor(sec % 60);
      return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    return (
      <div className="flex flex-col items-center">
        {/* 9:16 Preview Stage */}
        <div className="relative w-full max-w-[340px] aspect-[9/16] rounded-2xl border border-slate-200 bg-[#DDDAD6] overflow-hidden shadow-sm">
          {plan ? (
            <canvas
              ref={canvasRef}
              width={REEL_WIDTH}
              height={REEL_HEIGHT}
              className="w-full h-full block"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-slate-100">
              <p className="text-sm font-semibold text-slate-900">9:16 Reel Canvas Ready</p>
              <p className="mt-2 text-xs text-slate-500 leading-relaxed">
                Enter a GitHub repository URL and generate the 7-chapter script to preview the vertical 1080×1920 reel.
              </p>
            </div>
          )}

          {isExporting && (
            <div className="absolute inset-0 bg-slate-950/80 flex flex-col items-center justify-center p-6 text-center text-white">
              <Loader2 className="w-8 h-8 animate-spin text-red-500 mb-4" />
              <p className="text-sm font-semibold">Exporting 1080×1920 MP4</p>
              <p className="mt-1 text-xs text-slate-300 font-mono tabular-nums">
                {exportProgress}% · {exportStatus}
              </p>
              <div className="w-full max-w-[220px] h-1.5 bg-slate-800 rounded-full overflow-hidden mt-4">
                <div
                  className="h-full bg-red-500 transition-all duration-150"
                  style={{ width: `${exportProgress}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Transport & Scrubber Controls */}
        <div className="w-full max-w-[340px] mt-4 bg-white border border-slate-200 rounded-xl p-3.5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleTogglePlay}
              disabled={!plan || isExporting}
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-40 transition-colors shrink-0"
              aria-label={isPlaying ? 'Pause preview' : 'Play preview'}
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
            </button>

            <button
              type="button"
              onClick={handleRestart}
              disabled={!plan || isExporting}
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition-colors shrink-0"
              aria-label="Restart reel"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <div className="flex-1 min-w-0">
              <input
                type="range"
                min={0}
                max={Math.max(1, timeline.totalDuration)}
                step={0.05}
                value={currentTimeSec}
                onChange={handleScrub}
                disabled={!plan || isExporting}
                className="w-full accent-red-600 cursor-pointer"
                aria-label="Reel timeline scrubber"
              />
            </div>

            <button
              type="button"
              onClick={() => setIsMuted((m) => !m)}
              disabled={!plan}
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition-colors shrink-0"
              aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>

          <div className="mt-2.5 flex items-center justify-between text-xs text-slate-500 font-mono tabular-nums">
            <span>
              {formatTime(currentTimeSec)} / {formatTime(timeline.totalDuration)}
            </span>
            <span>1080×1920 · 30fps</span>
          </div>

          {plan && (
            <button
              type="button"
              onClick={handleExportMp4}
              disabled={isExporting}
              className="mt-3 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              {isExporting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span>{isExporting ? `Exporting (${exportProgress}%)` : 'Download 1080×1920 MP4'}</span>
            </button>
          )}

          {exportError && (
            <p className="mt-2 text-xs text-red-600">{exportError}</p>
          )}
        </div>
      </div>
    );
  }
);

export default ReelCanvasPlayer;
