'use client';

import React from 'react';

export default function ReferenceComparison() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5">
        <h3 className="text-base font-semibold text-slate-900">
          Reference Reel: Flow-MCP
        </h3>
        <p className="mt-1 text-xs text-slate-500">
          1080×1920 · 30 fps · 49.07s · 7 Chapters
        </p>

        <div className="mt-4 rounded-xl overflow-hidden border border-slate-200 bg-slate-950 aspect-[9/16] max-w-[300px] mx-auto">
          <video
            src="/assets/aistudio/Original_Video_-_Flow_MCP_Reel__2__d1d98a4c.mp4"
            controls
            playsInline
            className="w-full h-full object-contain"
          />
        </div>
      </div>

      <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Chaptered Headline Reel Architecture
          </h3>
          <p className="mt-1 text-sm text-slate-600 leading-relaxed">
            Every generated repository reel mirrors the exact 7-chapter slide-deck template from the attached skill specification without invented stars, fake limits, or off-palette clutter.
          </p>
        </div>

        <div className="divide-y divide-slate-100 border-t border-b border-slate-100 text-sm">
          <div className="py-3 flex items-baseline justify-between gap-4">
            <span className="font-medium text-slate-900">01. Hook</span>
            <span className="text-slate-600 text-right">
              Outcome headline with 1 red italic serif word + 6-tile gallery + angled stamp
            </span>
          </div>
          <div className="py-3 flex items-baseline justify-between gap-4">
            <span className="font-medium text-slate-900">02. Reveal</span>
            <span className="text-slate-600 text-right">
              Real GitHub repo card, animated star counter, forks, tool-to-outcome pill
            </span>
          </div>
          <div className="py-3 flex items-baseline justify-between gap-4">
            <span className="font-medium text-slate-900">03. Step 1</span>
            <span className="text-slate-600 text-right">
              Black step pill + chat/setup mock with link bubble & animated checkmarks
            </span>
          </div>
          <div className="py-3 flex items-baseline justify-between gap-4">
            <span className="font-medium text-slate-900">04. Step 2</span>
            <span className="text-slate-600 text-right">
              Typewriter input prompt + 6-tile grid sharpening to reused motif look
            </span>
          </div>
          <div className="py-3 flex items-baseline justify-between gap-4">
            <span className="font-medium text-slate-900">05. Step 3</span>
            <span className="text-slate-600 text-right">
              Studio window with red LIVE badge, row progress bars & joined timeline
            </span>
          </div>
          <div className="py-3 flex items-baseline justify-between gap-4">
            <span className="font-medium text-slate-900">06. Honesty Beat</span>
            <span className="text-slate-600 text-right">
              Real limit/API requirement from README rendered as countdown meter
            </span>
          </div>
          <div className="py-3 flex items-baseline justify-between gap-4">
            <span className="font-medium text-slate-900">07. Two-Beat CTA</span>
            <span className="text-slate-600 text-right">
              Mock social post with caption link, followed by red-border Follow card
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
