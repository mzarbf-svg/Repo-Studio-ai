export type ReelLanguage = 'hinglish' | 'english';

export type IllustrationMotif =
  | 'quran-manuscript'
  | 'code-pipeline'
  | 'robot-peak'
  | 'audio-studio'
  | 'data-grid';

export interface RepoData {
  owner: string;
  name: string;
  fullName: string;
  htmlUrl: string;
  homepage: string | null;
  description: string;
  stars: number;
  forks: number;
  openIssues: number;
  language: string | null;
  licenseName: string | null;
  isOpenSource: boolean;
  topics: string[];
  defaultBranch: string;
  topFiles: string[];
  readmeExcerpt: string;
  fetchedAt: string;
}

export interface HeadlineParts {
  before: string;
  emphasis: string;
  after: string;
}

export interface ChapterBase {
  id: '01' | '02' | '03' | '04' | '05' | '06' | '07';
  slug: string;
  chromeLabel: string;
  voiceoverText: string;
  estimatedDurationSec: number;
}

export interface Chapter01Hook extends ChapterBase {
  id: '01';
  headline: HeadlineParts;
  browserHost: string;
  autoModeLabel: string;
  tileLabel: string;
  stampText: string;
}

export interface Chapter02Reveal extends ChapterBase {
  id: '02';
  headline: HeadlineParts;
  showFreeRepoPill: boolean;
  freePillLabel: string;
  featurePill: string;
  cardSummary: string;
  toolOutcomePill: string;
  negativeStamps: string[];
}

export interface Chapter03Step1 extends ChapterBase {
  id: '03';
  stepNumberLabel: string;
  stepTitle: string;
  chatAppName: string;
  chatSessionTag: string;
  linkBubble: string;
  setupHeader: string;
  checklistItems: string[];
  stampText: string;
}

export interface Chapter04Step2 extends ChapterBase {
  id: '04';
  stepNumberLabel: string;
  stepTitle: string;
  inputLabel: string;
  typedExample: string;
  submitLabel: string;
  gridTitle: string;
  gridSubtitle: string;
  tilePrefix: string;
  palettePill: string;
  stampText: string;
}

export interface Chapter05Step3 extends ChapterBase {
  id: '05';
  stepNumberLabel: string;
  stepTitle: string;
  studioTitle: string;
  rows: {
    label: string;
    doneText: string;
    activeText: string;
    waitText: string;
    targetPct: number;
  }[];
  timelineLabel: string;
  readyBadgeText: string;
}

export interface Chapter06Sach extends ChapterBase {
  id: '06';
  headline: HeadlineParts;
  meterTitle: string;
  meterTag: string;
  startValue: number;
  endValue: number;
  valueUnitLabel: string;
  allowanceLine: string;
  costPills: string[];
  stampText: string;
  bottomActionPill: string;
}

export interface Chapter07Cta extends ChapterBase {
  id: '07';
  postTitle: string;
  postCaption: string;
  postGuideBoxHeader: string;
  guideUrlDisplay: string;
  captionRedirectLine: string;
  finalCardKicker: string;
  finalCardHeadline: HeadlineParts;
  followCtaText: string;
  taglineText: string;
}

export type ReelChapter =
  | Chapter01Hook
  | Chapter02Reveal
  | Chapter03Step1
  | Chapter04Step2
  | Chapter05Step3
  | Chapter06Sach
  | Chapter07Cta;

export interface ReelPlan {
  repoFullName: string;
  owner: string;
  repoName: string;
  stars: number;
  forks: number;
  motif: IllustrationMotif;
  creatorHandle: string;
  creatorSubtitle: string;
  language: ReelLanguage;
  chapters: [
    Chapter01Hook,
    Chapter02Reveal,
    Chapter03Step1,
    Chapter04Step2,
    Chapter05Step3,
    Chapter06Sach,
    Chapter07Cta
  ];
}

export interface ChapterAudioState {
  chapterId: ReelChapter['id'];
  status: 'idle' | 'generating' | 'ready' | 'error';
  audioBase64?: string;
  durationSec?: number;
  error?: string;
}

export type VoiceOption = 'Puck' | 'Fenrir' | 'Charon' | 'Kore' | 'Zephyr';
