import { NextRequest, NextResponse } from 'next/server';
import { Type } from '@google/genai';
import { ai } from '@/lib/gemini';
import type { ReelLanguage, ReelPlan, RepoData } from '@/lib/types';

const headlineSchema = {
  type: Type.OBJECT,
  properties: {
    before: { type: Type.STRING, description: 'Text before the red italic word' },
    emphasis: {
      type: Type.STRING,
      description: 'Single word (1 word only) rendered in red italic serif',
    },
    after: { type: Type.STRING, description: 'Text after the red italic word' },
  },
  required: ['before', 'emphasis', 'after'],
};

const reelPlanSchema = {
  type: Type.OBJECT,
  properties: {
    motif: {
      type: Type.STRING,
      enum: ['quran-manuscript', 'code-pipeline', 'robot-peak', 'audio-studio', 'data-grid'],
      description: 'Best matching clean vector motif reused across tiles in the reel',
    },
    chapters: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING, enum: ['01', '02', '03', '04', '05', '06', '07'] },
          slug: { type: Type.STRING },
          chromeLabel: {
            type: Type.STRING,
            description: 'Exact format: // NN · chapter · short slug',
          },
          voiceoverText: {
            type: Type.STRING,
            description: 'Spoken narration for this chapter (concise, brisk, punchy)',
          },
          estimatedDurationSec: { type: Type.NUMBER },
          // Ch 01, 02, 06, 07
          headline: headlineSchema,
          browserHost: { type: Type.STRING },
          autoModeLabel: { type: Type.STRING },
          tileLabel: { type: Type.STRING },
          stampText: { type: Type.STRING },
          // Ch 02
          showFreeRepoPill: { type: Type.BOOLEAN },
          freePillLabel: { type: Type.STRING },
          featurePill: { type: Type.STRING },
          cardSummary: { type: Type.STRING },
          toolOutcomePill: { type: Type.STRING },
          negativeStamps: { type: Type.ARRAY, items: { type: Type.STRING } },
          // Ch 03, 04, 05
          stepNumberLabel: { type: Type.STRING },
          stepTitle: { type: Type.STRING },
          chatAppName: { type: Type.STRING },
          chatSessionTag: { type: Type.STRING },
          linkBubble: { type: Type.STRING },
          setupHeader: { type: Type.STRING },
          checklistItems: { type: Type.ARRAY, items: { type: Type.STRING } },
          // Ch 04
          inputLabel: { type: Type.STRING },
          typedExample: { type: Type.STRING },
          submitLabel: { type: Type.STRING },
          gridTitle: { type: Type.STRING },
          gridSubtitle: { type: Type.STRING },
          tilePrefix: { type: Type.STRING },
          palettePill: { type: Type.STRING },
          // Ch 05
          studioTitle: { type: Type.STRING },
          rows: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                label: { type: Type.STRING },
                doneText: { type: Type.STRING },
                activeText: { type: Type.STRING },
                waitText: { type: Type.STRING },
                targetPct: { type: Type.NUMBER },
              },
              required: ['label', 'doneText', 'activeText', 'waitText', 'targetPct'],
            },
          },
          timelineLabel: { type: Type.STRING },
          readyBadgeText: { type: Type.STRING },
          // Ch 06
          meterTitle: { type: Type.STRING },
          meterTag: { type: Type.STRING },
          startValue: { type: Type.NUMBER },
          endValue: { type: Type.NUMBER },
          valueUnitLabel: { type: Type.STRING },
          allowanceLine: { type: Type.STRING },
          costPills: { type: Type.ARRAY, items: { type: Type.STRING } },
          bottomActionPill: { type: Type.STRING },
          // Ch 07
          postTitle: { type: Type.STRING },
          postCaption: { type: Type.STRING },
          postGuideBoxHeader: { type: Type.STRING },
          guideUrlDisplay: { type: Type.STRING },
          captionRedirectLine: { type: Type.STRING },
          finalCardKicker: { type: Type.STRING },
          finalCardHeadline: headlineSchema,
          followCtaText: { type: Type.STRING },
          taglineText: { type: Type.STRING },
        },
        required: ['id', 'slug', 'chromeLabel', 'voiceoverText', 'estimatedDurationSec'],
      },
    },
  },
  required: ['motif', 'chapters'],
};

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const repoData: RepoData | undefined = body?.repoData;
    const language: ReelLanguage = body?.language === 'english' ? 'english' : 'hinglish';
    const creatorHandle =
      typeof body?.creatorHandle === 'string' && body.creatorHandle.trim()
        ? body.creatorHandle.trim()
        : 'skillseekho.ai';
    const creatorSubtitle =
      typeof body?.creatorSubtitle === 'string' && body.creatorSubtitle.trim()
        ? body.creatorSubtitle.trim()
        : 'Skill Seekho | AI & Tech';
    const customGuideUrl =
      typeof body?.guideUrl === 'string' && body.guideUrl.trim()
        ? body.guideUrl.trim()
        : '';

    if (!repoData || !repoData.fullName) {
      return NextResponse.json({ error: 'Missing repository data.' }, { status: 400 });
    }

    const realGuideUrl = customGuideUrl || repoData.homepage || repoData.htmlUrl;

    const systemInstruction = `You are a master producer of vertical 9:16 tech promo reels following the "chaptered-headline-reel" format.

RULES YOU MUST FOLLOW:
1. Ground EVERY fact strictly in the provided GitHub repository data and README. NEVER invent star counts, forks, download numbers, fake features, or fake URLs.
2. Output EXACTLY 7 chapters with IDs "01", "02", "03", "04", "05", "06", "07" in order.
3. Language mode: ${
      language === 'hinglish'
        ? 'Fast, punchy Roman Urdu / Hinglish (Urdu-Hindi in Roman script with English tech terms kept in English like "repo", "API", "studio", "setup", "download", "export", "credits"). Do NOT use Devanagari or Arabic script in voiceoverText or card labels — Roman script only so TTS and Latin fonts render crisply!'
        : 'Fast, crisp, punchy conversational English.'
    }
4. Each headline ("01", "02", "06") MUST have "before", "emphasis" (EXACTLY ONE impactful word), and "after".
   - Chapter 01 headline pattern (hinglish): e.g. "Kisi ne [core outcome] kar diya hai!" with emphasis on the key verb/noun.
   - Chapter 02 headline pattern (hinglish): "GitHub par ek free repo hai" (or "open-source repo hai") with emphasis "repo".
   - Chapter 06 headline pattern (hinglish): "Lekin ek sach —" with emphasis "sach".
5. Chapter 02 (reveal):
   - "showFreeRepoPill": ${repoData.isOpenSource ? 'true' : 'false'}
   - "freePillLabel": "FREE REPO" (if open source) else "GITHUB REPO"
   - "cardSummary": concise 1-2 line summary of what this specific repo actually does based on README.
   - "toolOutcomePill": "[REPO/TOOL] → [MAIN OUTCOME]" (short, uppercase).
   - "negativeStamps": 3 very short pain-points this repo eliminates, ending with "✗" (e.g., "NO MANUAL SYNC ✗").
   - IMPORTANT: Do NOT speak the star count in Chapter 02 voiceoverText! Stars count up visually on the card only.
6. Chapters 03, 04, 05 (3 concrete user steps in order):
   - Use "stepNumberLabel": "STEP 1", "STEP 2", "STEP 3".
   - Use "stepTitle": 3-5 uppercase words describing the step (e.g., "REPO CLONE KARO", "SURAH YA AYAT CHUNO", "VIDEO EXPORT READY").
   - Ground step details (commands, inputs, workflow stages) in the real README.
   - Ch 03 has 3-4 short checklistItems (each <= 42 chars).
   - Ch 04 has "typedExample" (realistic input for this repo), "submitLabel" ("BHEJO" or "START"), "tilePrefix" ("SHOT" or "SCENE" or "AYAH"), "palettePill" ("EK HI THEME · EK JAISA LOOK" or English equivalent).
   - Ch 05 has 4 "rows" showing processing stages for this repo, each with short "label", "doneText" ("READY" or "DOWNLOADED"), "activeText" ("BAN RAHA HAI"), "waitText" ("WAIT..."), and "targetPct" (e.g. 100, 100, 100, 100).
7. Chapter 06 (Honesty beat - NEVER skip, NEVER invent):
   - Find the REAL constraint, requirement, or free-tier limit from the README or stack (for example: requires your own Gemini/API key, requires local Node/FFmpeg/API tokens, daily API quota, browser/hardware requirement, or manual data setup).
   - Express it honestly on the meter card: e.g., if it requires your own API key or has free daily quota limits, show a realistic meter (e.g., "startValue": 50, "endValue": 0, or "startValue": 100, "endValue": 0) with a clear "allowanceLine" explaining the exact real requirement/limit from the repo, "costPills" (4 short pills like "TTS · API", "SCENE · API"), "stampText" (e.g., "KEY CHAHIYE!" or "LIMIT KHATAM!"), and "bottomActionPill" (e.g., "⏳ APNI API KEY LAGAO" or "⏳ LOCAL SETUP CHAHIYE").
8. Chapter 07 (CTA - two beats):
   - "guideUrlDisplay": MUST be "${realGuideUrl.replace(/^https?:\/\//, '')}" (never invent a fake URL).
   - "captionRedirectLine": "LINK BIO ME NAHI — CAPTION ME HAI ↓" (or English equivalent).
   - "finalCardKicker": "POORA REPO 👇"
   - "finalCardHeadline": before "REPO KA LINK ", emphasis "caption", after " ME HAI 👇"
   - "followCtaText": "Follow kar lo!" (or English "Follow for more!")
   - "taglineText": "roz aisi hi kaam ki cheezein laata hun." (or English equivalent).
   - Voiceover MUST mention following and checking the caption/description link (never say "link in bio").
9. Keep every chapter's "voiceoverText" tight and natural (roughly 8 to 26 words per chapter; total video ~45-55 seconds).
10. Pick "motif": use "quran-manuscript" for Quran/Islamic/Arabic reading or studio projects, "audio-studio" for audio/podcast/TTS tools, "robot-peak" for AI agents/automation, "code-pipeline" for developer CLI/build tools, "data-grid" for analytics/dashboards.`;

    const prompt = `Generate a complete 7-chapter chaptered-headline-reel plan for this GitHub repository:

Full Name: ${repoData.fullName}
URL: ${repoData.htmlUrl}
Homepage: ${repoData.homepage || 'None'}
Description: ${repoData.description}
Stars: ${repoData.stars}
Forks: ${repoData.forks}
Primary Language: ${repoData.language || 'Unknown'}
License: ${repoData.licenseName || 'Not specified'}
Open Source: ${repoData.isOpenSource}
Topics: ${repoData.topics.join(', ') || 'None'}
Top-Level Files: ${repoData.topFiles.join(', ') || 'Unknown'}

README Excerpt:
${repoData.readmeExcerpt || '(No README text found; rely strictly on repository metadata and top-level files.)'}`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: reelPlanSchema,
      },
    });

    const rawText = (response.text || '{}').trim();
    const parsed = JSON.parse(rawText);

    if (!Array.isArray(parsed.chapters) || parsed.chapters.length !== 7) {
      throw new Error('Model returned an incomplete chapter list. Please try generating again.');
    }

    const byId = new Map<string, Record<string, unknown>>();
    for (const ch of parsed.chapters) {
      byId.set(String(ch.id), ch);
    }

    const ch1 = byId.get('01') || parsed.chapters[0];
    const ch2 = byId.get('02') || parsed.chapters[1];
    const ch3 = byId.get('03') || parsed.chapters[2];
    const ch4 = byId.get('04') || parsed.chapters[3];
    const ch5 = byId.get('05') || parsed.chapters[4];
    const ch6 = byId.get('06') || parsed.chapters[5];
    const ch7 = byId.get('07') || parsed.chapters[6];

    const safeHeadline = (h: unknown, fallback: { before: string; emphasis: string; after: string }) => {
      const obj = h as { before?: string; emphasis?: string; after?: string } | undefined;
      return {
        before: typeof obj?.before === 'string' ? obj.before : fallback.before,
        emphasis: typeof obj?.emphasis === 'string' && obj.emphasis.trim() ? obj.emphasis.trim() : fallback.emphasis,
        after: typeof obj?.after === 'string' ? obj.after : fallback.after,
      };
    };

    const plan: ReelPlan = {
      repoFullName: repoData.fullName,
      owner: repoData.owner,
      repoName: repoData.name,
      stars: repoData.stars,
      forks: repoData.forks,
      motif: parsed.motif || 'code-pipeline',
      creatorHandle,
      creatorSubtitle,
      language,
      chapters: [
        {
          id: '01',
          slug: String(ch1.slug || 'hook'),
          chromeLabel: String(ch1.chromeLabel || `// 01 · hook · ${repoData.name}`),
          voiceoverText: String(ch1.voiceoverText || ''),
          estimatedDurationSec: Number(ch1.estimatedDurationSec) || 3.5,
          headline: safeHeadline(ch1.headline, {
            before: 'Kisi ne ',
            emphasis: repoData.name,
            after: ' ko super-easy kar diya hai!',
          }),
          browserHost: String(ch1.browserHost || `${repoData.name}.app`),
          autoModeLabel: String(ch1.autoModeLabel || 'AUTO MODE · ON'),
          tileLabel: String(ch1.tileLabel || 'scene ready hai..'),
          stampText: String(ch1.stampText || 'KAAM KHUD HO GAYA!'),
        },
        {
          id: '02',
          slug: String(ch2.slug || 'reveal'),
          chromeLabel: String(ch2.chromeLabel || `// 02 · reveal · ${repoData.name}`),
          voiceoverText: String(ch2.voiceoverText || ''),
          estimatedDurationSec: Number(ch2.estimatedDurationSec) || 9.5,
          headline: safeHeadline(ch2.headline, {
            before: 'GitHub par ek free ',
            emphasis: 'repo',
            after: ' hai',
          }),
          showFreeRepoPill: repoData.isOpenSource,
          freePillLabel: repoData.isOpenSource ? 'FREE REPO' : 'GITHUB REPO',
          featurePill: String(ch2.featurePill || repoData.language || 'Open Source'),
          cardSummary: String(ch2.cardSummary || repoData.description).slice(0, 140),
          toolOutcomePill: String(ch2.toolOutcomePill || `${repoData.name.toUpperCase()} → READY`),
          negativeStamps: Array.isArray(ch2.negativeStamps) && ch2.negativeStamps.length
            ? ch2.negativeStamps.slice(0, 3).map(String)
            : ['NO MANUAL WORK ✗', 'NO COMPLEX SETUP ✗'],
        },
        {
          id: '03',
          slug: String(ch3.slug || 'step-1'),
          chromeLabel: String(ch3.chromeLabel || '// 03 · step 1 · setup'),
          voiceoverText: String(ch3.voiceoverText || ''),
          estimatedDurationSec: Number(ch3.estimatedDurationSec) || 5.0,
          stepNumberLabel: 'STEP 1',
          stepTitle: String(ch3.stepTitle || 'REPO SETUP KARO'),
          chatAppName: String(ch3.chatAppName || 'Terminal / AI'),
          chatSessionTag: String(ch3.chatSessionTag || 'setup · naya session'),
          linkBubble: String(ch3.linkBubble || `github.com/${repoData.fullName}`),
          setupHeader: String(ch3.setupHeader || 'AUTO SETUP · CHAL RAHA HAI'),
          checklistItems: Array.isArray(ch3.checklistItems) && ch3.checklistItems.length
            ? ch3.checklistItems.slice(0, 4).map(String)
            : ['Repo clone ho gaya', 'Dependencies install complete', 'App ready hai'],
          stampText: String(ch3.stampText || 'SETUP COMPLETE ✓'),
        },
        {
          id: '04',
          slug: String(ch4.slug || 'step-2'),
          chromeLabel: String(ch4.chromeLabel || '// 04 · step 2 · configure'),
          voiceoverText: String(ch4.voiceoverText || ''),
          estimatedDurationSec: Number(ch4.estimatedDurationSec) || 8.5,
          stepNumberLabel: 'STEP 2',
          stepTitle: String(ch4.stepTitle || 'TOPIC YA INPUT DO'),
          inputLabel: String(ch4.inputLabel || 'INPUT PROMPT'),
          typedExample: String(ch4.typedExample || `${repoData.name} demo project`),
          submitLabel: String(ch4.submitLabel || 'BHEJO →'),
          gridTitle: String(ch4.gridTitle || 'ITEMS READY HO RAHE HAIN'),
          gridSubtitle: String(ch4.gridSubtitle || 'ek hi style · auto sync'),
          tilePrefix: String(ch4.tilePrefix || 'SCENE'),
          palettePill: String(ch4.palettePill || 'EK HI THEME · EK JAISA LOOK'),
          stampText: String(ch4.stampText || 'HAR SCENE KA CONSISTENT LOOK'),
        },
        {
          id: '05',
          slug: String(ch5.slug || 'step-3'),
          chromeLabel: String(ch5.chromeLabel || '// 05 · step 3 · studio'),
          voiceoverText: String(ch5.voiceoverText || ''),
          estimatedDurationSec: Number(ch5.estimatedDurationSec) || 7.5,
          stepNumberLabel: 'STEP 3',
          stepTitle: String(ch5.stepTitle || 'OUTPUT KHUD BANEGA'),
          studioTitle: String(ch5.studioTitle || `${repoData.name} Studio`),
          rows: Array.isArray(ch5.rows) && ch5.rows.length >= 3
            ? ch5.rows.slice(0, 4).map((r: Record<string, unknown>, idx: number) => ({
                label: String(r.label || `TRACK ${idx + 1}`),
                doneText: String(r.doneText || '✓ READY'),
                activeText: String(r.activeText || 'BAN RAHA HAI'),
                waitText: String(r.waitText || 'WAIT...'),
                targetPct: Number(r.targetPct) || 100,
              }))
            : [
                { label: 'SCENE 1', doneText: '✓ READY', activeText: 'BAN RAHA HAI', waitText: 'WAIT...', targetPct: 100 },
                { label: 'SCENE 2', doneText: '✓ READY', activeText: 'BAN RAHA HAI', waitText: 'WAIT...', targetPct: 100 },
                { label: 'SCENE 3', doneText: '✓ READY', activeText: 'BAN RAHA HAI', waitText: 'WAIT...', targetPct: 100 },
                { label: 'SCENE 4', doneText: '✓ READY', activeText: 'BAN RAHA HAI', waitText: 'WAIT...', targetPct: 100 },
              ],
          timelineLabel: String(ch5.timelineLabel || 'TIMELINE · FINAL JOIN'),
          readyBadgeText: String(ch5.readyBadgeText || 'OUTPUT READY ✓'),
        },
        {
          id: '06',
          slug: String(ch6.slug || 'sach'),
          chromeLabel: String(ch6.chromeLabel || '// 06 · sach · real limit'),
          voiceoverText: String(ch6.voiceoverText || ''),
          estimatedDurationSec: Number(ch6.estimatedDurationSec) || 7.5,
          headline: safeHeadline(ch6.headline, {
            before: 'Lekin ek ',
            emphasis: 'sach',
            after: ' —',
          }),
          meterTitle: String(ch6.meterTitle || `${repoData.name} · real limit`),
          meterTag: String(ch6.meterTag || 'REAL CHECK'),
          startValue: typeof ch6.startValue === 'number' ? ch6.startValue : 50,
          endValue: typeof ch6.endValue === 'number' ? ch6.endValue : 0,
          valueUnitLabel: String(ch6.valueUnitLabel || 'FREE CREDITS BAAKI'),
          allowanceLine: String(ch6.allowanceLine || 'apni API key ya local setup chahiye'),
          costPills: Array.isArray(ch6.costPills) && ch6.costPills.length
            ? ch6.costPills.slice(0, 5).map(String)
            : ['STEP 1 · -10', 'STEP 2 · -10', 'STEP 3 · -10', 'STEP 4 · -10'],
          stampText: String(ch6.stampText || 'KHATAM!'),
          bottomActionPill: String(ch6.bottomActionPill || '⏳ APNI KEY YA QUOTA CHECK KARO'),
        },
        {
          id: '07',
          slug: String(ch7.slug || 'cta'),
          chromeLabel: String(ch7.chromeLabel || '// 07 · cta · link caption me'),
          voiceoverText: String(ch7.voiceoverText || ''),
          estimatedDurationSec: Number(ch7.estimatedDurationSec) || 6.0,
          postTitle: String(ch7.postTitle || `${repoData.name.toUpperCase()} GUIDE`),
          postCaption: String(ch7.postCaption || `${repoData.name} — poora setup aur repo link yahan hai`),
          postGuideBoxHeader: String(ch7.postGuideBoxHeader || 'POORA REPO & GUIDE 👇'),
          guideUrlDisplay: String(ch7.guideUrlDisplay || realGuideUrl.replace(/^https?:\/\//, '')),
          captionRedirectLine: String(ch7.captionRedirectLine || 'LINK BIO ME NAHI — CAPTION ME HAI ↓'),
          finalCardKicker: String(ch7.finalCardKicker || 'POORA GUIDE 👇'),
          finalCardHeadline: safeHeadline(ch7.finalCardHeadline, {
            before: 'REPO KA LINK ',
            emphasis: 'caption',
            after: ' ME HAI 👇',
          }),
          followCtaText: String(ch7.followCtaText || 'Follow kar lo!'),
          taglineText: String(ch7.taglineText || 'roz aisi hi kaam ki cheezein laata hun.'),
        },
      ],
    };

    return NextResponse.json({ reelPlan: plan });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to generate reel script.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
