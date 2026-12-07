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
      <section className="rounded-3xl border border-[var(--flagpole-border)] bg-gradient-to-br from-[var(--card-bg)] via-[var(--flagpole-soft)] to-[var(--building-soft)] p-6 shadow-sm sm:p-8">
        <div className="inline-flex items-center gap-2 rounded-full border border-[var(--flagpole-border)] bg-[var(--card-bg)] px-3.5 py-1.5 text-xs font-bold text-[var(--flagpole-hover)] shadow-xs">
          <SparklesIcon className="h-4 w-4 text-[var(--building)]" />
          <BilingualText
            mode="inline"
            en={UI_TEXT.summary.speakerBadge.en}
            vi={UI_TEXT.summary.speakerBadge.vi}
            tone="flagpole"
          />
        </div>

        <BilingualText
          as="h2"
          className="mt-4"
          en={UI_TEXT.summary.slideTitle.en}
          vi={UI_TEXT.summary.slideTitle.vi}
          enClassName="text-2xl font-black tracking-tight text-[var(--text)] sm:text-3xl lg:text-4xl"
          viClassName="mt-1.5 text-base font-medium italic text-[var(--muted)] sm:text-lg"
        />
        <BilingualText
          className="mt-3"
          enClassName="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]"
          viClassName="text-xs italic text-[var(--muted-light)]"
          en={UI_TEXT.summary.slideSubtitle.en}
          vi={UI_TEXT.summary.slideSubtitle.vi}
        />
      </section>

      {/* 4-Step Workflow Flowchart */}
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--card-bg)] p-6 shadow-sm">
        <div className="mb-5 flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--flagpole-soft)] text-[var(--flagpole)]">
            <BookOpenIcon className="h-5 w-5" />
          </span>
          <BilingualText
            enClassName="text-base font-bold text-[var(--text)] sm:text-lg"
            viClassName="text-xs italic text-[var(--muted)]"
            en={UI_TEXT.summary.flowHeading.en}
            vi={UI_TEXT.summary.flowHeading.vi}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-4">
          {/* Step 1: Data Collection */}
          <div className="relative flex flex-col justify-between rounded-2xl border border-[var(--flagpole-border)] bg-[var(--flagpole-soft)] p-5">
            <div>
              <div className="flex items-center justify-between">
                <span className="rounded-lg bg-[var(--flagpole)] px-2.5 py-1 font-mono text-xs font-bold text-white">
                  {step1.badge}
                </span>
                <ClipboardListIcon className="h-5 w-5 text-[var(--flagpole)]" />
              </div>
              <BilingualText
                className="mt-3"
                enClassName="text-base font-bold text-[var(--text)]"
                viClassName="text-xs italic text-[var(--flagpole-hover)]"
                en={step1.title.en}
                vi={step1.title.vi}
              />
              <BilingualText
                className="mt-2"
                enClassName="text-xs leading-relaxed text-[var(--muted)]"
                viClassName="mt-1 text-[11px] italic leading-relaxed text-[var(--muted)]"
                en={step1.desc.en}
                vi={step1.desc.vi}
              />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl border border-[var(--flagpole-border)] bg-[var(--card-bg)] p-3 font-mono text-xs font-bold text-[var(--text)]">
              <span>h₀ (m)</span>
              <span>BC (m)</span>
              <span>α (°)</span>
              <span>β (°)</span>
            </div>

            <span className="pointer-events-none absolute -right-3 top-1/2 z-10 hidden h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--card-bg)] text-[var(--muted)] shadow-xs lg:flex">
              <ArrowRightIcon className="h-3.5 w-3.5" />
            </span>
          </div>

          {/* Step 2: Geometric Modeling */}
          <div className="relative flex flex-col justify-between rounded-2xl border border-[var(--building-border)] bg-[var(--building-soft)] p-5">
            <div>
              <div className="flex items-center justify-between">
                <span className="rounded-lg bg-[var(--building)] px-2.5 py-1 font-mono text-xs font-bold text-white">
                  {step2.badge}
                </span>
                <CompassIcon className="h-5 w-5 text-[var(--building)]" />
              </div>
              <BilingualText
                className="mt-3"
                enClassName="text-base font-bold text-[var(--text)]"
                viClassName="text-xs italic text-[var(--building-text)]"
                en={step2.title.en}
                vi={step2.title.vi}
              />
              <BilingualText
                className="mt-2"
                enClassName="text-xs leading-relaxed text-[var(--muted)]"
                viClassName="mt-1 text-[11px] italic leading-relaxed text-[var(--muted)]"
                en={step2.desc.en}
                vi={step2.desc.vi}
              />
            </div>

            {/* Clean Geometric Reference Diagram */}
            <div className="mt-4 rounded-xl border border-[var(--building-border)] bg-[var(--card-bg)] p-2.5">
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
                  stroke="var(--muted-light)"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                />
                {/* Vertical height AD */}
                <line
                  x1="185"
                  y1="20"
                  x2="185"
                  y2="96"
                  stroke="var(--flagpole)"
                  strokeWidth="2.5"
                />
                {/* Sight lines AC and AB */}
                <line
                  x1="28"
                  y1="96"
                  x2="185"
                  y2="20"
                  stroke="var(--text)"
                  strokeWidth="2"
                />
                <line
                  x1="104"
                  y1="96"
                  x2="185"
                  y2="20"
                  stroke="var(--text)"
                  strokeWidth="2"
                />
                {/* Right angle square at D */}
                <polyline
                  points="175,96 175,86 185,86"
                  fill="none"
                  stroke="var(--flagpole)"
                  strokeWidth="1.5"
                />
                {/* Vertices */}
                <circle cx="185" cy="20" r="3" fill="var(--flagpole)" />
                <circle cx="185" cy="96" r="3" fill="var(--flagpole)" />
                <circle cx="104" cy="96" r="3" fill="var(--text)" />
                <circle cx="28" cy="96" r="3" fill="var(--text)" />
                {/* Labels */}
                <text x="191" y="23" fontSize="11" fontWeight="700" fill="var(--text)">
                  A
                </text>
                <text x="191" y="101" fontSize="11" fontWeight="700" fill="var(--text)">
                  D
                </text>
                <text x="100" y="111" fontSize="11" fontWeight="700" fill="var(--text)">
                  B
                </text>
                <text x="23" y="111" fontSize="11" fontWeight="700" fill="var(--text)">
                  C
                </text>
                <text x="53" y="92" fontSize="10" fontWeight="600" fill="var(--building)">
                  β
                </text>
                <text x="121" y="91" fontSize="10" fontWeight="600" fill="var(--building)">
                  α
                </text>
              </svg>
            </div>

            <span className="pointer-events-none absolute -right-3 top-1/2 z-10 hidden h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--card-bg)] text-[var(--muted)] shadow-xs lg:flex">
              <ArrowRightIcon className="h-3.5 w-3.5" />
            </span>
          </div>

          {/* Step 3: Solving the Triangle */}
          <div className="relative flex flex-col justify-between rounded-2xl border border-[var(--flagpole-border)] bg-[var(--flagpole-soft)] p-5">
            <div>
              <div className="flex items-center justify-between">
                <span className="rounded-lg bg-[var(--flagpole)] px-2.5 py-1 font-mono text-xs font-bold text-white">
                  {step3.badge}
                </span>
                <CalculatorIcon className="h-5 w-5 text-[var(--flagpole)]" />
              </div>
              <BilingualText
                className="mt-3"
                enClassName="text-base font-bold text-[var(--text)]"
                viClassName="text-xs italic text-[var(--flagpole-hover)]"
                en={step3.title.en}
                vi={step3.title.vi}
              />
              <BilingualText
                className="mt-2"
                enClassName="text-xs leading-relaxed text-[var(--muted)]"
                viClassName="mt-1 text-[11px] italic leading-relaxed text-[var(--muted)]"
                en={step3.desc.en}
                vi={step3.desc.vi}
              />
            </div>

            <div className="mt-4 space-y-2 rounded-xl border border-[var(--flagpole-border)] bg-[var(--card-bg)] p-3">
              <LatexDisplay
                latex={String.raw`\frac{AB}{\sin \beta} = \frac{BC}{\sin(\alpha - \beta)}`}
                className="text-sm sm:text-base"
              />
              <LatexDisplay
                latex={String.raw`AD = AB \cdot \sin\alpha`}
                className="text-sm sm:text-base"
              />
            </div>

            <span className="pointer-events-none absolute -right-3 top-1/2 z-10 hidden h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--card-bg)] text-[var(--muted)] shadow-xs lg:flex">
              <ArrowRightIcon className="h-3.5 w-3.5" />
            </span>
          </div>

          {/* Step 4: Conclusion & Error Analysis */}
          <div className="flex flex-col justify-between rounded-2xl border border-[var(--building-border)] bg-[var(--building-soft)] p-5">
            <div>
              <div className="flex items-center justify-between">
                <span className="rounded-lg bg-[var(--building)] px-2.5 py-1 font-mono text-xs font-bold text-white">
                  {step4.badge}
                </span>
                <CheckCircleIcon className="h-5 w-5 text-[var(--sync)]" />
              </div>
              <BilingualText
                className="mt-3"
                enClassName="text-base font-bold text-[var(--text)]"
                viClassName="text-xs italic text-[var(--building-text)]"
                en={step4.title.en}
                vi={step4.title.vi}
              />
              <BilingualText
                className="mt-2"
                enClassName="text-xs leading-relaxed text-[var(--muted)]"
                viClassName="mt-1 text-[11px] italic leading-relaxed text-[var(--muted)]"
                en={step4.desc.en}
                vi={step4.desc.vi}
              />
            </div>

            <div className="mt-4 space-y-2 rounded-xl border border-[var(--building-border)] bg-[var(--card-bg)] p-3">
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
        <div className="flex flex-col justify-center rounded-3xl border border-[var(--flagpole-border)] bg-[var(--flagpole-soft)] p-6 shadow-sm lg:col-span-6">
          <BilingualText
            enClassName="text-xs font-bold uppercase tracking-wider text-[var(--flagpole-hover)]"
            viClassName="text-[11px] italic text-[var(--flagpole)]"
            en={UI_TEXT.summary.coreQuoteLabel.en}
            vi={UI_TEXT.summary.coreQuoteLabel.vi}
          />
          <blockquote className="mt-3 border-l-4 border-[var(--flagpole)] pl-4">
            <BilingualText
              en={`\u201C${UI_TEXT.summary.coreQuoteEn}\u201D`}
              vi={`\u201C${UI_TEXT.summary.coreQuoteVi}\u201D`}
              enClassName="text-lg font-extrabold leading-snug text-[var(--text)] sm:text-xl"
              viClassName="mt-2 text-sm font-medium italic leading-relaxed text-[var(--flagpole-text)] sm:text-base"
            />
          </blockquote>
        </div>

        {/* Homework Mission Card: Law of Cosines Infographic */}
        <div className="rounded-3xl border border-[var(--building-border)] bg-[var(--building-soft)] p-6 shadow-sm lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-[var(--building)] px-3 py-1 text-xs font-bold text-white">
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
            enClassName="text-lg font-bold text-[var(--text)] sm:text-xl"
            viClassName="text-xs font-medium italic text-[var(--building-text)]"
          />

          <BilingualText
            className="mt-3"
            enClassName="text-xs leading-relaxed text-[var(--muted)] sm:text-sm"
            viClassName="mt-1 text-xs italic leading-relaxed text-[var(--muted)]"
            en={UI_TEXT.summary.homeworkDesc.en}
            vi={UI_TEXT.summary.homeworkDesc.vi}
          />

          <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--building-border)] bg-[var(--card-bg)] px-4 py-3">
            <LatexDisplay
              latex={String.raw`AB^2 = AC^2 + BC^2 - 2\cdot AC\cdot BC \cdot \cos\widehat{ACB}`}
              className="text-sm sm:text-base"
            />
          </div>

          <BilingualText
            className="mt-3"
            enClassName="text-xs font-semibold text-[var(--building-text)]"
            viClassName="text-[11px] italic text-[var(--building-hover)]"
            en={UI_TEXT.summary.homeworkDeliverable.en}
            vi={UI_TEXT.summary.homeworkDeliverable.vi}
          />
        </div>
      </section>
    </div>
  );
}
