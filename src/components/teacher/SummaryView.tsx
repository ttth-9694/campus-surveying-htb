"use client";

import { BilingualText } from "@/components/BilingualText";
import { LatexDisplay } from "@/components/LatexDisplay";
import { useLanguage } from "@/contexts/LanguageContext";
import {
  ArrowRightIcon,
  BookOpenIcon,
  CalculatorIcon,
  CheckCircleIcon,
  ClipboardListIcon,
  CompassIcon,
  SparklesIcon,
  TargetIcon,
} from "@/components/ProjectIcons";
import { UI_TEXT } from "@/lib/i18n";

export function SummaryView() {
  const { lang, t } = useLanguage();
  const [step1, step2, step3, step4] = UI_TEXT.summary.steps;

  return (
    <div className="space-y-6">
      {/* Presenter Title Banner */}
      <section className="rounded-3xl border border-[#FECACA] bg-gradient-to-br from-white via-[#FEF2F2]/60 to-[#FFFBEB]/80 p-6 shadow-sm sm:p-8">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#FECACA] bg-white px-3.5 py-1.5 text-xs font-bold text-[#991B1B] shadow-xs">
          <SparklesIcon className="h-4 w-4 text-[#B45309]" />
          <BilingualText
            mode="inline"
            en={UI_TEXT.summary.speakerBadge.en}
            vi={UI_TEXT.summary.speakerBadge.vi}
            tone="red"
          />
        </div>

        <BilingualText
          as="h2"
          className="mt-4"
          en={UI_TEXT.summary.slideTitle.en}
          vi={UI_TEXT.summary.slideTitle.vi}
          enClassName="text-2xl font-black tracking-tight text-[#1C1917] sm:text-3xl lg:text-4xl"
          viClassName="mt-1.5 text-base font-medium italic text-[#57534E] sm:text-lg"
        />
        <BilingualText
          className="mt-3"
          enClassName="text-xs font-semibold uppercase tracking-wide text-[#57534E]"
          viClassName="text-xs italic text-[#78716C]"
          en={UI_TEXT.summary.slideSubtitle.en}
          vi={UI_TEXT.summary.slideSubtitle.vi}
        />
      </section>

      {/* 4-Step Workflow Flowchart */}
      <section className="rounded-3xl border border-[#E5E0D5] bg-white p-6 shadow-sm">
        <div className="mb-5 flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FEF2F2] text-[#B91C1C]">
            <BookOpenIcon className="h-5 w-5" />
          </span>
          <BilingualText
            enClassName="text-base font-bold text-[#1C1917] sm:text-lg"
            viClassName="text-xs italic text-[#57534E]"
            en={UI_TEXT.summary.flowHeading.en}
            vi={UI_TEXT.summary.flowHeading.vi}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-4">
          {/* Step 1: Data Collection */}
          <div className="relative flex flex-col justify-between rounded-2xl border border-[#FECACA] bg-[#FEF2F2]/50 p-5">
            <div>
              <div className="flex items-center justify-between">
                <span className="rounded-lg bg-[#B91C1C] px-2.5 py-1 font-mono text-xs font-bold text-white">
                  {step1.badge}
                </span>
                <ClipboardListIcon className="h-5 w-5 text-[#B91C1C]" />
              </div>
              <BilingualText
                className="mt-3"
                enClassName="text-base font-bold text-[#1C1917]"
                viClassName="text-xs italic text-[#991B1B]"
                en={step1.title.en}
                vi={step1.title.vi}
              />
              <BilingualText
                className="mt-2"
                enClassName="text-xs leading-relaxed text-[#57534E]"
                viClassName="mt-1 text-[11px] italic leading-relaxed text-[#57534E]"
                en={step1.desc.en}
                vi={step1.desc.vi}
              />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl border border-[#FECACA]/80 bg-white p-3 font-mono text-xs font-bold text-[#1C1917]">
              <span>h₀ (m)</span>
              <span>BC (m)</span>
              <span>α (°)</span>
              <span>β (°)</span>
            </div>

            <span className="pointer-events-none absolute -right-3 top-1/2 z-10 hidden h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full border border-[#E5E0D5] bg-white text-[#57534E] shadow-xs lg:flex">
              <ArrowRightIcon className="h-3.5 w-3.5" />
            </span>
          </div>

          {/* Step 2: Geometric Modeling */}
          <div className="relative flex flex-col justify-between rounded-2xl border border-[#FCD34D] bg-[#FFFBEB]/60 p-5">
            <div>
              <div className="flex items-center justify-between">
                <span className="rounded-lg bg-[#B45309] px-2.5 py-1 font-mono text-xs font-bold text-white">
                  {step2.badge}
                </span>
                <CompassIcon className="h-5 w-5 text-[#B45309]" />
              </div>
              <BilingualText
                className="mt-3"
                enClassName="text-base font-bold text-[#1C1917]"
                viClassName="text-xs italic text-[#78350F]"
                en={step2.title.en}
                vi={step2.title.vi}
              />
              <BilingualText
                className="mt-2"
                enClassName="text-xs leading-relaxed text-[#57534E]"
                viClassName="mt-1 text-[11px] italic leading-relaxed text-[#57534E]"
                en={step2.desc.en}
                vi={step2.desc.vi}
              />
            </div>

            {/* Clean Geometric Reference Diagram */}
            <div className="mt-4 rounded-xl border border-[#FCD34D]/80 bg-white p-2.5">
              <svg
                viewBox="0 0 220 120"
                className="h-24 w-full"
                aria-label={t(
                  "Geometric model triangle ABC and right triangle ADB",
                  "Mô hình hình học tam giác ABC và tam giác vuông ADB"
                )}
              >
                {/* Horizontal eye-level dashed line C-B-D */}
                <line
                  x1="20"
                  y1="96"
                  x2="185"
                  y2="96"
                  stroke="#78716C"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                />
                {/* Vertical height AD */}
                <line
                  x1="185"
                  y1="20"
                  x2="185"
                  y2="96"
                  stroke="#b91c1c"
                  strokeWidth="2.5"
                />
                {/* Sight lines AC and AB */}
                <line
                  x1="28"
                  y1="96"
                  x2="185"
                  y2="20"
                  stroke="#1C1917"
                  strokeWidth="2"
                />
                <line
                  x1="104"
                  y1="96"
                  x2="185"
                  y2="20"
                  stroke="#1C1917"
                  strokeWidth="2"
                />
                {/* Right angle square at D */}
                <polyline
                  points="175,96 175,86 185,86"
                  fill="none"
                  stroke="#b91c1c"
                  strokeWidth="1.5"
                />
                {/* Vertices */}
                <circle cx="185" cy="20" r="3" fill="#b91c1c" />
                <circle cx="185" cy="96" r="3" fill="#b91c1c" />
                <circle cx="104" cy="96" r="3" fill="#1C1917" />
                <circle cx="28" cy="96" r="3" fill="#1C1917" />
                {/* Labels */}
                <text x="191" y="23" fontSize="11" fontWeight="700" fill="#1C1917">
                  A
                </text>
                <text x="191" y="101" fontSize="11" fontWeight="700" fill="#1C1917">
                  D
                </text>
                <text x="100" y="111" fontSize="11" fontWeight="700" fill="#1C1917">
                  B
                </text>
                <text x="23" y="111" fontSize="11" fontWeight="700" fill="#1C1917">
                  C
                </text>
                <text x="53" y="92" fontSize="10" fontWeight="600" fill="#b45309">
                  β
                </text>
                <text x="121" y="91" fontSize="10" fontWeight="600" fill="#b45309">
                  α
                </text>
              </svg>
            </div>

            <span className="pointer-events-none absolute -right-3 top-1/2 z-10 hidden h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full border border-[#E5E0D5] bg-white text-[#57534E] shadow-xs lg:flex">
              <ArrowRightIcon className="h-3.5 w-3.5" />
            </span>
          </div>

          {/* Step 3: Solving the Triangle */}
          <div className="relative flex flex-col justify-between rounded-2xl border border-[#FECACA] bg-[#FEF2F2]/50 p-5">
            <div>
              <div className="flex items-center justify-between">
                <span className="rounded-lg bg-[#B91C1C] px-2.5 py-1 font-mono text-xs font-bold text-white">
                  {step3.badge}
                </span>
                <CalculatorIcon className="h-5 w-5 text-[#B91C1C]" />
              </div>
              <BilingualText
                className="mt-3"
                enClassName="text-base font-bold text-[#1C1917]"
                viClassName="text-xs italic text-[#991B1B]"
                en={step3.title.en}
                vi={step3.title.vi}
              />
              <BilingualText
                className="mt-2"
                enClassName="text-xs leading-relaxed text-[#57534E]"
                viClassName="mt-1 text-[11px] italic leading-relaxed text-[#57534E]"
                en={step3.desc.en}
                vi={step3.desc.vi}
              />
            </div>

            <div className="mt-4 space-y-2 rounded-xl border border-[#FECACA]/80 bg-white p-3">
              <LatexDisplay
                latex={String.raw`\frac{AB}{\sin \beta} = \frac{BC}{\sin(\alpha - \beta)}`}
                className="text-sm sm:text-base"
              />
              <LatexDisplay
                latex={String.raw`AD = AB \cdot \sin\alpha`}
                className="text-sm sm:text-base"
              />
            </div>

            <span className="pointer-events-none absolute -right-3 top-1/2 z-10 hidden h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full border border-[#E5E0D5] bg-white text-[#57534E] shadow-xs lg:flex">
              <ArrowRightIcon className="h-3.5 w-3.5" />
            </span>
          </div>

          {/* Step 4: Conclusion & Error Analysis */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#FCD34D] bg-[#FFFBEB]/60 p-5">
            <div>
              <div className="flex items-center justify-between">
                <span className="rounded-lg bg-[#B45309] px-2.5 py-1 font-mono text-xs font-bold text-white">
                  {step4.badge}
                </span>
                <CheckCircleIcon className="h-5 w-5 text-[#15803D]" />
              </div>
              <BilingualText
                className="mt-3"
                enClassName="text-base font-bold text-[#1C1917]"
                viClassName="text-xs italic text-[#78350F]"
                en={step4.title.en}
                vi={step4.title.vi}
              />
              <BilingualText
                className="mt-2"
                enClassName="text-xs leading-relaxed text-[#57534E]"
                viClassName="mt-1 text-[11px] italic leading-relaxed text-[#57534E]"
                en={step4.desc.en}
                vi={step4.desc.vi}
              />
            </div>

            <div className="mt-4 space-y-2 rounded-xl border border-[#FCD34D]/80 bg-white p-3">
              <LatexDisplay
                latex={String.raw`H = AD + h_0`}
                className="text-sm sm:text-base"
              />
              <LatexDisplay
                latex={
                  lang === "vi"
                    ? String.raw`\delta = \frac{|h_{\text{đo}} - h_{\text{chuẩn}}|}{h_{\text{chuẩn}}} \times 100\%`
                    : String.raw`\delta = \frac{|h_{\text{meas}} - h_{\text{ref}}|}{h_{\text{ref}}} \times 100\%`
                }
                className="text-xs sm:text-sm"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Bottom Row: Core Message Quote + Homework Mission */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Core Message Quote Card */}
        <div className="flex flex-col justify-center rounded-3xl border border-[#FECACA] bg-[#FEF2F2]/70 p-6 shadow-sm lg:col-span-6">
          <BilingualText
            enClassName="text-xs font-bold uppercase tracking-wider text-[#991B1B]"
            viClassName="text-[11px] italic text-[#B91C1C]"
            en={UI_TEXT.summary.coreQuoteLabel.en}
            vi={UI_TEXT.summary.coreQuoteLabel.vi}
          />
          <blockquote className="mt-3 border-l-4 border-[#B91C1C] pl-4">
            <BilingualText
              en={`\u201C${UI_TEXT.summary.coreQuoteEn}\u201D`}
              vi={`\u201C${UI_TEXT.summary.coreQuoteVi}\u201D`}
              enClassName="text-lg font-extrabold leading-snug text-[#1C1917] sm:text-xl"
              viClassName="mt-2 text-sm font-medium italic leading-relaxed text-[#7F1D1D] sm:text-base"
            />
          </blockquote>
        </div>

        {/* Homework Mission Card: Law of Cosines Infographic */}
        <div className="rounded-3xl border border-[#FCD34D] bg-[#FFFBEB]/70 p-6 shadow-sm lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#B45309] px-3 py-1 text-xs font-bold text-white">
              <TargetIcon className="h-3.5 w-3.5" />
              <BilingualText
                mode="inline"
                en={UI_TEXT.summary.homeworkBadge.en}
                vi={UI_TEXT.summary.homeworkBadge.vi}
                tone="onDark"
              />
            </div>
          </div>

          <BilingualText
            as="h3"
            className="mt-3"
            en={UI_TEXT.summary.homeworkTitle.en}
            vi={UI_TEXT.summary.homeworkTitle.vi}
            enClassName="text-lg font-bold text-[#1C1917] sm:text-xl"
            viClassName="text-xs font-medium italic text-[#78350F]"
          />

          <BilingualText
            className="mt-3"
            enClassName="text-xs leading-relaxed text-[#57534E] sm:text-sm"
            viClassName="mt-1 text-xs italic leading-relaxed text-[#57534E]"
            en={UI_TEXT.summary.homeworkDesc.en}
            vi={UI_TEXT.summary.homeworkDesc.vi}
          />

          <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#FCD34D] bg-white px-4 py-3">
            <LatexDisplay
              latex={String.raw`AB^2 = AC^2 + BC^2 - 2\cdot AC\cdot BC \cdot \cos\widehat{ACB}`}
              className="text-sm sm:text-base"
            />
          </div>

          <BilingualText
            className="mt-3"
            enClassName="text-xs font-semibold text-[#78350F]"
            viClassName="text-[11px] italic text-[#92400E]"
            en={UI_TEXT.summary.homeworkDeliverable.en}
            vi={UI_TEXT.summary.homeworkDeliverable.vi}
          />
        </div>
      </section>
    </div>
  );
}
