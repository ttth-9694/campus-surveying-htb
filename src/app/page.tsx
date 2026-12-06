"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { BilingualText } from "@/components/BilingualText";
import { FirebaseConfigNotice } from "@/components/FirebaseConfigNotice";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import {
  AlertTriangleIcon,
  BuildingIcon,
  EyeIcon,
  EyeOffIcon,
  FlagpoleIcon,
  LockIcon,
} from "@/components/ProjectIcons";
import { useLanguage } from "@/contexts/LanguageContext";
import {
  GROUPS,
  GROUPS_BY_ID,
  PROJECTS,
  getTeacherPin,
} from "@/lib/constants";
import { UI_TEXT, type BilingualString } from "@/lib/i18n";
import { clearSession, saveSession, useAuthSession } from "@/lib/session";

export default function HomePage() {
  const router = useRouter();
  const { session, isReady } = useAuthSession();
  const { lang, t } = useLanguage();

  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<BilingualString | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = password.trim();

    if (trimmed.length === 0) {
      setErrorMsg(UI_TEXT.errors.emptyPassword);
      return;
    }

    if (trimmed === getTeacherPin()) {
      setErrorMsg(null);
      saveSession({
        role: "teacher",
        loggedInAt: new Date().toISOString(),
      });
      router.push("/teacher");
      return;
    }

    const matchedGroup = GROUPS.find((group) => group.defaultPin === trimmed);
    if (matchedGroup) {
      setErrorMsg(null);
      saveSession({
        role: "student",
        groupId: matchedGroup.id,
        loggedInAt: new Date().toISOString(),
      });
      router.push(`/student/${matchedGroup.id}`);
      return;
    }

    setErrorMsg(UI_TEXT.errors.wrongPassword);
  }

  const resumeHref =
    session?.role === "teacher"
      ? "/teacher"
      : session?.role === "student"
        ? `/student/${session.groupId}`
        : null;

  return (
    <div
      className="relative flex min-h-screen w-full flex-col items-center justify-center bg-cover bg-center bg-no-repeat p-4 sm:p-6 lg:p-8"
      style={{ backgroundImage: "url('/anh-bia.jpg')" }}
    >
      {/* Daylight-friendly dark scrim over background photo */}
      <div aria-hidden="true" className="absolute inset-0 bg-slate-950/60" />

      {/* Firebase Configuration Notice (shown only when .env.local keys are missing) */}
      <div className="relative z-10 mb-4 w-full max-w-5xl empty:hidden">
        <FirebaseConfigNotice />
      </div>

      {/* Compact Active Session Resume Strip (only when already signed in) */}
      {isReady && session && resumeHref ? (
        <div className="relative z-10 mb-4 flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 rounded-xl border border-white/20 bg-slate-900/70 px-4 py-2.5 text-white shadow-lg backdrop-blur-md">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <BilingualText
              mode="inline"
              en={UI_TEXT.login.resumeBanner.en}
              vi={UI_TEXT.login.resumeBanner.vi}
              tone="onDark"
            />
            {session.role === "student" ? (
              <span
                className={`rounded-md border px-2 py-0.5 text-xs font-bold ${
                  PROJECTS[GROUPS_BY_ID[session.groupId].project].theme.badgeBg
                }`}
              >
                <BilingualText
                  mode="inline"
                  en={GROUPS_BY_ID[session.groupId].name.en}
                  vi={GROUPS_BY_ID[session.groupId].name.vi}
                  tone={
                    PROJECTS[GROUPS_BY_ID[session.groupId].project].theme
                      .subtitleTone
                  }
                />
              </span>
            ) : (
              <span className="rounded-md border border-white/30 bg-[#B91C1C] px-2.5 py-0.5 text-xs font-bold text-white">
                <BilingualText
                  mode="inline"
                  en={UI_TEXT.teacherPage.roleBadge.en}
                  vi={UI_TEXT.teacherPage.roleBadge.vi}
                  tone="onDark"
                />
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={clearSession}
              className="rounded-lg border border-white/25 bg-white/10 px-3 py-1.5 text-xs text-white transition hover:bg-white/20"
            >
              <BilingualText
                mode="inline"
                en={UI_TEXT.common.signOut.en}
                vi={UI_TEXT.common.signOut.vi}
                tone="onDark"
              />
            </button>
            <Link
              href={resumeHref}
              className="rounded-lg bg-gradient-to-r from-[#991B1B] to-[#C2410C] px-3.5 py-1.5 text-xs font-bold text-white shadow-sm transition hover:from-[#7F1D1D] hover:to-[#B91C1C]"
            >
              <BilingualText
                mode="inline"
                en={UI_TEXT.login.resumeAction.en}
                vi={UI_TEXT.login.resumeAction.vi}
                tone="onDark"
              />
            </Link>
          </div>
        </div>
      ) : null}

      {/* Centered 2-Column Glassmorphic Card */}
      <main className="relative z-10 grid w-full max-w-5xl grid-cols-1 overflow-hidden rounded-2xl border border-white/20 shadow-2xl md:grid-cols-12">
        {/* Left Column (~58%): Dark Frosted Glass Overview */}
        <section
          aria-label={t("Activity Overview", "Tổng quan tiết học")}
          className="flex flex-col justify-between gap-8 border-b border-white/15 bg-slate-900/55 p-6 text-white backdrop-blur-md sm:p-8 md:col-span-7 md:border-r md:border-b-0 lg:p-10"
        >
          {/* Top Row: School Logo + Name + Activity Badge */}
          <div className="flex items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.jpg"
              alt={t("School Logo", "Logo trường")}
              className="h-14 w-14 shrink-0 rounded-full object-cover shadow-md ring-2 ring-white/80"
            />
            <div className="min-w-0 space-y-1.5">
              <BilingualText
                as="p"
                en={UI_TEXT.school.en}
                vi={UI_TEXT.school.vi}
                tone="onDark"
                className="text-xs tracking-wider uppercase sm:text-sm"
                enClassName="font-extrabold text-white"
                viClassName="text-[11px] font-semibold not-italic text-white/80"
              />
              <span className="inline-flex items-center rounded-full border border-white/25 bg-white/15 px-3 py-1 text-xs text-white backdrop-blur-xs">
                <BilingualText
                  mode="inline"
                  en={UI_TEXT.activityBadge.en}
                  vi={UI_TEXT.activityBadge.vi}
                  tone="onDark"
                  viClassName="text-white/85"
                />
              </span>
            </div>
          </div>

          {/* Center Hero Title & Subtitle */}
          <div className="space-y-4">
            <BilingualText
              as="h1"
              en={UI_TEXT.lessonTitle.en}
              vi={UI_TEXT.lessonTitle.vi}
              tone="onDark"
              enClassName="text-2xl font-extrabold leading-tight tracking-tight text-white sm:text-3xl lg:text-[2.05rem]"
              viClassName="mt-2 text-sm font-medium italic leading-snug text-white/85 sm:text-base"
            />

            <div
              aria-hidden="true"
              className="h-1 w-16 rounded-full bg-gradient-to-r from-[#B91C1C] to-[#F59E0B]"
            />

            <BilingualText
              as="p"
              en={UI_TEXT.login.systemSubtitle.en}
              vi={UI_TEXT.login.systemSubtitle.vi}
              enClassName="text-sm font-bold tracking-widest text-amber-300 uppercase sm:text-base"
              viClassName="mt-0.5 text-xs font-semibold italic tracking-wide text-amber-200/90"
            />
          </div>

          {/* Bottom: Compact 2-Project Glass Cards */}
          <div className="space-y-2.5">
            <BilingualText
              as="p"
              mode="inline"
              en={UI_TEXT.login.projectLegendTitle.en}
              vi={UI_TEXT.login.projectLegendTitle.vi}
              tone="onDark"
              className="text-[11px] tracking-wider text-white/75 uppercase"
              enClassName="font-bold text-white/80"
              viClassName="text-white/70"
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {/* Project 1: School Flagpole (Terracotta Red) */}
              <div className="flex items-start gap-3 rounded-xl border border-red-400/50 bg-red-950/35 p-3.5 backdrop-blur-xs">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#B91C1C] text-white shadow-xs">
                  <FlagpoleIcon className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <BilingualText
                    en={`${PROJECTS.flagpole.label.en} – ${PROJECTS.flagpole.name.en}`}
                    vi={`${PROJECTS.flagpole.label.vi} – ${PROJECTS.flagpole.name.vi}`}
                    tone="onDark"
                    className="text-sm"
                    enClassName="font-bold text-white"
                    viClassName="text-[11px] text-red-100/90"
                  />
                  <BilingualText
                    mode="inline"
                    en={PROJECTS.flagpole.groupRange.en}
                    vi={PROJECTS.flagpole.groupRange.vi}
                    tone="onDark"
                    className="mt-1 text-xs"
                    enClassName="font-semibold text-red-200"
                    viClassName="text-red-100/80"
                  />
                </div>
              </div>

              {/* Project 2: Classroom Building (Honey Gold) */}
              <div className="flex items-start gap-3 rounded-xl border border-amber-400/50 bg-amber-950/35 p-3.5 backdrop-blur-xs">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#B45309] text-white shadow-xs">
                  <BuildingIcon className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <BilingualText
                    en={`${PROJECTS.building.label.en} – ${PROJECTS.building.name.en}`}
                    vi={`${PROJECTS.building.label.vi} – ${PROJECTS.building.name.vi}`}
                    tone="onDark"
                    className="text-sm"
                    enClassName="font-bold text-white"
                    viClassName="text-[11px] text-amber-100/90"
                  />
                  <BilingualText
                    mode="inline"
                    en={PROJECTS.building.groupRange.en}
                    vi={PROJECTS.building.groupRange.vi}
                    tone="onDark"
                    className="mt-1 text-xs"
                    enClassName="font-semibold text-amber-200"
                    viClassName="text-amber-100/80"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Right Column (~42%): Minimal Crisp Light Sign-In Form */}
        <section
          aria-labelledby="login-heading"
          className="flex flex-col justify-between bg-white/95 p-6 text-[#1C1917] backdrop-blur-md sm:p-8 md:col-span-5 lg:p-10"
        >
          {/* Top-right Language Switcher */}
          <div className="flex justify-end">
            <LanguageSwitcher />
          </div>

          {/* Vertically Centered Minimal Form */}
          <div className="my-auto py-8 sm:py-10">
            <div className="text-center">
              <h2
                id="login-heading"
                className="text-2xl font-extrabold tracking-tight sm:text-3xl"
              >
                {lang === "vi" ? (
                  <>
                    <span className="text-[#B91C1C]">Đăng</span>{" "}
                    <span className="text-[#1C1917]">nhập</span>
                  </>
                ) : (
                  <>
                    <span className="text-[#B91C1C]">Sign</span>{" "}
                    <span className="text-[#1C1917]">In</span>
                    {lang === "bi" ? (
                      <span className="mt-1 block text-sm font-semibold italic text-[#57534E]">
                        {UI_TEXT.login.signInTitle.vi}
                      </span>
                    ) : null}
                  </>
                )}
              </h2>
              <div
                aria-hidden="true"
                className="mx-auto mt-3 h-1 w-12 rounded-full bg-gradient-to-r from-[#B91C1C] to-[#B45309]"
              />
            </div>

            <form
              onSubmit={handleSubmit}
              noValidate
              className="mt-8 space-y-5"
            >
              {errorMsg ? (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] px-3.5 py-2.5 text-[#7F1D1D]"
                >
                  <AlertTriangleIcon className="mt-0.5 h-4 w-4 shrink-0 text-[#B91C1C]" />
                  <BilingualText
                    en={errorMsg.en}
                    vi={errorMsg.vi}
                    tone="danger"
                    className="text-xs sm:text-sm"
                  />
                </div>
              ) : null}

              <div className="space-y-2">
                <BilingualText
                  as="label"
                  htmlFor="access-password"
                  mode="inline"
                  en={UI_TEXT.login.passwordLabel.en}
                  vi={UI_TEXT.login.passwordLabel.vi}
                  className="text-sm text-[#1C1917]"
                />

                <div className="relative">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-[#57534E]"
                  >
                    <LockIcon className="h-5 w-5" />
                  </span>

                  <input
                    id="access-password"
                    type={showPassword ? "text" : "password"}
                    autoFocus
                    autoComplete="off"
                    maxLength={32}
                    placeholder={t(
                      UI_TEXT.login.passwordPlaceholder.en,
                      UI_TEXT.login.passwordPlaceholder.vi
                    )}
                    value={password}
                    onChange={(event) => {
                      setPassword(event.target.value);
                      if (errorMsg) {
                        setErrorMsg(null);
                      }
                    }}
                    className={`w-full rounded-xl border-2 border-[#E5E0D5] bg-[#F7F5F0]/70 py-3.5 pr-12 pl-11 text-base font-semibold text-[#1C1917] transition placeholder:font-normal placeholder:tracking-normal placeholder:text-[#78716C] focus:border-[#B91C1C] focus:bg-white focus:ring-2 focus:ring-[#B91C1C]/20 focus:outline-none ${
                      !showPassword && password.length > 0
                        ? "tracking-[0.2em]"
                        : ""
                    }`}
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword
                        ? t(
                            UI_TEXT.login.hidePassword.en,
                            UI_TEXT.login.hidePassword.vi
                          )
                        : t(
                            UI_TEXT.login.showPassword.en,
                            UI_TEXT.login.showPassword.vi
                          )
                    }
                    className="absolute inset-y-0 right-2 my-auto inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[#57534E] transition hover:bg-[#EFECE4] hover:text-[#1C1917]"
                  >
                    {showPassword ? (
                      <EyeOffIcon className="h-5 w-5" />
                    ) : (
                      <EyeIcon className="h-5 w-5" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full cursor-pointer rounded-xl bg-gradient-to-r from-[#991B1B] to-[#C2410C] px-5 py-3.5 text-center font-bold text-white shadow-md transition hover:from-[#7F1D1D] hover:to-[#B91C1C] focus-visible:ring-2 focus-visible:ring-[#B91C1C] focus-visible:ring-offset-2 focus-visible:outline-none active:scale-[0.99]"
              >
                <BilingualText
                  en={UI_TEXT.login.signInSubmit.en}
                  vi={UI_TEXT.login.signInSubmit.vi}
                  tone="onDark"
                  className="items-center text-base"
                  enClassName="font-bold text-white"
                />
              </button>

              <BilingualText
                as="p"
                en={UI_TEXT.login.passwordHint.en}
                vi={UI_TEXT.login.passwordHint.vi}
                className="items-center text-center text-xs"
                enClassName="font-medium text-[#57534E]"
                viClassName="text-[11px] italic text-[#78716C]"
              />
            </form>
          </div>

          <div className="hidden h-7 md:block" aria-hidden="true" />
        </section>
      </main>
    </div>
  );
}
