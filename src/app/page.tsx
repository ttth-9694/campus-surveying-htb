"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { BilingualText } from "@/components/BilingualText";
import { FirebaseConfigNotice } from "@/components/FirebaseConfigNotice";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import {
  AlertTriangleIcon,
  BuildingIcon,
  CloseIcon,
  EyeIcon,
  EyeOffIcon,
  FlagpoleIcon,
  LockIcon,
} from "@/components/ProjectIcons";
import {
  LeftCardCornerWatermark,
  SurveyingBackdropDecor,
  SurveyingForegroundOverlay,
} from "@/components/SurveyingBackdropDecor";
import { useLanguage } from "@/contexts/LanguageContext";
import {
  DEMO_GROUP_ID,
  DEMO_PIN,
  GROUPS,
  PROJECTS,
  getStudentGroupConfig,
  getTeacherPin,
} from "@/lib/constants";
import { UI_TEXT, type BilingualString } from "@/lib/i18n";
import { clearSession, saveSession, useAuthSession } from "@/lib/session";

export default function HomePage() {
  const router = useRouter();
  const { session, isReady } = useAuthSession();
  const { lang, t } = useLanguage();

  const [showLoginModal, setShowLoginModal] = useState(false);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<BilingualString | null>(null);

  const passwordInputRef = useRef<HTMLInputElement | null>(null);

  const openLoginModal = useCallback(() => {
    setErrorMsg(null);
    setShowLoginModal(true);
  }, []);

  const closeLoginModal = useCallback(() => {
    setShowLoginModal(false);
    setErrorMsg(null);
    setPassword("");
    setShowPassword(false);
  }, []);

  useEffect(() => {
    if (!showLoginModal) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeLoginModal();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    const frameId = window.requestAnimationFrame(() => {
      passwordInputRef.current?.focus();
    });

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.cancelAnimationFrame(frameId);
    };
  }, [closeLoginModal, showLoginModal]);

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

    if (trimmed === DEMO_PIN) {
      setErrorMsg(null);
      saveSession({
        role: "student",
        groupId: DEMO_GROUP_ID,
        loggedInAt: new Date().toISOString(),
      });
      router.push(`/student/${DEMO_GROUP_ID}`);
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

  const activeStudentConfig =
    session?.role === "student" ? getStudentGroupConfig(session.groupId) : null;

  const resumeHref =
    session?.role === "teacher"
      ? "/teacher"
      : session?.role === "student"
        ? `/student/${session.groupId}`
        : null;

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-hidden bg-[#091B36]">
      {/* Campus aerial photo shifted downward on welcome cover to crop bottom asphalt road & showcase red roofs */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/anh-bia-1.png"
        alt=""
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 z-0 h-full w-full object-cover object-top transition-transform duration-500 ease-out ${
          showLoginModal ? "translate-y-0" : "translate-y-[1vh]"
        }`}
      />

      {/* Smooth vertical Deep Navy -> Soft Blue -> Transparent gradient matching ~30% hero header */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 z-0 transition-opacity duration-300 ${
          showLoginModal ? "opacity-0" : "opacity-100"
        }`}
        style={{
          backgroundImage:
            "linear-gradient(to bottom, rgba(9, 27, 54, 1) 0%, rgba(12, 35, 69, 1) 18%, rgba(15, 43, 84, 0.96) 28%, rgba(23, 62, 114, 0.65) 38%, rgba(30, 80, 140, 0.22) 45%, rgba(30, 80, 140, 0) 50%, transparent 100%)",
        }}
      />

      {/* Balanced soft scrim when 2-column Sign-In modal is open */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 z-0 bg-slate-950/20 bg-gradient-to-b from-[#091B36]/55 via-slate-950/15 to-slate-950/25 transition-opacity duration-300 ${
          showLoginModal ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* Persistent 4-corner Golden Glow drafting backdrop (z-10) */}
      <SurveyingBackdropDecor />

      {/* Seamless ~30% Height Top Header (blends directly into deep navy sky; hidden when modal is open) */}
      {!showLoginModal ? (
        <header className="relative z-20 flex min-h-[30vh] w-full items-center text-white">
          <div className="flex w-full flex-col gap-5 px-5 pt-5 pb-6 md:py-8 md:pl-[265px] md:pr-[255px] lg:pl-[300px] lg:pr-[290px] xl:pl-[320px] xl:pr-[320px]">
            {/* Top-Right Corner: Optional Session Resume + Sign In Button + Stacked Language & Theme Switchers */}
            <div className="flex shrink-0 flex-wrap items-center justify-end gap-2.5 md:absolute md:top-5 md:right-6 md:z-30">
              {isReady && session && resumeHref ? (
                <div className="flex flex-wrap items-center gap-2">
                  {session.role === "student" && activeStudentConfig ? (
                    <span
                      className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${
                        session.groupId === DEMO_GROUP_ID
                          ? "border-[#FCD34D] bg-[#FFFBEB] text-[#78350F]"
                          : PROJECTS[activeStudentConfig.project].theme.badgeBg
                      }`}
                    >
                      <BilingualText
                        mode="inline"
                        en={activeStudentConfig.name.en}
                        vi={activeStudentConfig.name.vi}
                        tone={
                          session.groupId === DEMO_GROUP_ID
                            ? "amber"
                            : PROJECTS[activeStudentConfig.project].theme
                                .subtitleTone
                        }
                      />
                    </span>
                  ) : (
                    <span className="rounded-md border border-amber-300/40 bg-[var(--flagpole)] px-2 py-0.5 text-[11px] font-bold text-white">
                      <BilingualText
                        mode="inline"
                        en={UI_TEXT.teacherPage.roleBadge.en}
                        vi={UI_TEXT.teacherPage.roleBadge.vi}
                        tone="onDark"
                      />
                    </span>
                  )}
                  <Link
                    href={resumeHref}
                    className="rounded-lg bg-white/15 px-2.5 py-1.5 text-xs font-bold text-white ring-1 ring-white/25 transition hover:bg-white/25"
                  >
                    <BilingualText
                      mode="inline"
                      en={UI_TEXT.login.resumeAction.en}
                      vi={UI_TEXT.login.resumeAction.vi}
                      tone="onDark"
                    />
                  </Link>
                  <button
                    type="button"
                    onClick={clearSession}
                    className="cursor-pointer rounded-lg border border-white/20 bg-transparent px-2.5 py-1.5 text-xs text-white/85 transition hover:bg-white/15 hover:text-white"
                  >
                    <BilingualText
                      mode="inline"
                      en={UI_TEXT.common.signOut.en}
                      vi={UI_TEXT.common.signOut.vi}
                      tone="onDark"
                    />
                  </button>
                </div>
              ) : null}

              <button
                type="button"
                onClick={openLoginModal}
                className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-lg border border-amber-300/40 bg-gradient-to-r from-[var(--cta-welcome-from)] to-[var(--cta-welcome-to)] px-4 py-2 text-xs font-bold text-white shadow-md transition hover:from-[var(--cta-welcome-from-hover)] hover:to-[var(--cta-welcome-to-hover)] focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:outline-none active:scale-[0.98] sm:text-sm"
              >
                <LockIcon className="h-3.5 w-3.5 shrink-0 text-amber-200 sm:h-4 sm:w-4" />
                <BilingualText
                  mode="inline"
                  en={UI_TEXT.login.signInSubmit.en}
                  vi={UI_TEXT.login.signInSubmit.vi}
                  tone="onDark"
                  enClassName="font-bold text-white"
                  viClassName="text-amber-100/95"
                />
              </button>

              <div className="flex w-fit shrink-0 flex-col gap-1.5">
                <LanguageSwitcher className="w-full" />
                <ThemeSwitcher className="w-full" />
              </div>
            </div>

            {/* Prominent Brand Block: Circular School Logo + Unit + Lesson Title */}
            <div className="mx-auto flex w-full max-w-4xl min-w-0 items-center gap-4 md:gap-6">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo.jpg"
                alt={t("School Logo", "Logo trường")}
                className="h-16 w-16 shrink-0 rounded-full object-cover shadow-lg ring-2 ring-[#FDE047]/85 md:h-20 md:w-20"
              />
              <div className="min-w-0 space-y-1.5">
                <BilingualText
                  as="p"
                  en={UI_TEXT.school.en}
                  vi={UI_TEXT.school.vi}
                  tone="onDark"
                  className="text-sm tracking-widest uppercase md:text-base"
                  enClassName="font-bold text-amber-300 drop-shadow-sm"
                  viClassName="text-xs font-semibold not-italic text-[#FEF08A]/90 drop-shadow-sm md:text-sm"
                />
                <BilingualText
                  as="h1"
                  en={UI_TEXT.lessonTitle.en}
                  vi={UI_TEXT.lessonTitle.vi}
                  tone="onDark"
                  enClassName="max-w-4xl text-2xl font-extrabold leading-tight text-white drop-shadow-md md:text-4xl lg:text-[42px]"
                  viClassName="mt-1 text-sm font-medium italic text-white/90 drop-shadow-sm md:text-lg"
                />
              </div>
            </div>
          </div>
        </header>
      ) : null}

      {/* Open Middle Stage showcasing campus cover & animated geometry */}
      <main className="relative z-20 flex flex-1 flex-col items-center p-4 sm:p-6">
        {/* Firebase Configuration Notice (shown only when .env.local keys are missing) */}
        <div className="w-full max-w-5xl empty:hidden">
          <FirebaseConfigNotice />
        </div>
      </main>

      {/* 2-Column Glassmorphic Sign-In Modal (shown after clicking Sign In) */}
      {showLoginModal ? (
        <div
          onClick={closeLoginModal}
          className="login-modal-backdrop fixed inset-0 z-30 flex items-center justify-center bg-slate-950/20 p-4 sm:p-6 lg:p-8"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="login-heading"
            onClick={(event) => event.stopPropagation()}
            className="login-modal-card relative z-10 w-full md:w-[70vw] md:min-w-[760px] md:max-w-[980px]"
          >
            <div className="relative z-20 grid w-full grid-cols-1 overflow-hidden rounded-2xl border border-white/30 shadow-2xl md:grid-cols-12">
              {/* Left Column (~58%): Clear Translucent Dark Glass Overview */}
              <section
                aria-label={t("Activity Overview", "Tổng quan tiết học")}
                className="relative flex flex-col justify-between gap-5 overflow-hidden border-b border-white/20 bg-slate-950/35 p-6 text-white backdrop-blur-md md:col-span-7 md:border-r md:border-b-0 md:p-7"
              >
                <LeftCardCornerWatermark />

                {/* Top Row: School Logo + Name + Activity Badge */}
                <div className="relative z-10 flex items-center gap-3.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/logo.jpg"
                    alt={t("School Logo", "Logo trường")}
                    className="h-12 w-12 shrink-0 rounded-full object-cover shadow-md ring-2 ring-white/85"
                  />
                  <div className="min-w-0 space-y-1">
                    <BilingualText
                      as="p"
                      en={UI_TEXT.school.en}
                      vi={UI_TEXT.school.vi}
                      tone="onDark"
                      className="text-[11px] tracking-wider uppercase sm:text-xs"
                      enClassName="font-extrabold text-white drop-shadow-sm"
                      viClassName="text-[11px] font-semibold not-italic text-white/90 drop-shadow-sm"
                    />
                    <span className="inline-flex items-center rounded-full border border-white/30 bg-white/15 px-2.5 py-0.5 text-[11px] text-white drop-shadow-sm backdrop-blur-xs">
                      <BilingualText
                        mode="inline"
                        en={UI_TEXT.activityBadge.en}
                        vi={UI_TEXT.activityBadge.vi}
                        tone="onDark"
                        viClassName="text-white/90"
                      />
                    </span>
                  </div>
                </div>

                {/* Center Hero Title & Subtitle */}
                <div className="relative z-10 space-y-3">
                  <BilingualText
                    as="h2"
                    en={UI_TEXT.lessonTitle.en}
                    vi={UI_TEXT.lessonTitle.vi}
                    tone="onDark"
                    enClassName="text-2xl font-extrabold leading-tight tracking-tight text-white drop-shadow-sm md:text-3xl"
                    viClassName="mt-1.5 text-xs font-medium italic leading-snug text-white/90 drop-shadow-sm sm:text-sm"
                  />

                  <div
                    aria-hidden="true"
                    className="h-1 w-14 rounded-full bg-gradient-to-r from-[var(--flagpole)] to-[var(--hero-bar-to)]"
                  />

                  <BilingualText
                    as="p"
                    en={UI_TEXT.login.systemSubtitle.en}
                    vi={UI_TEXT.login.systemSubtitle.vi}
                    enClassName="text-xs font-bold tracking-widest text-amber-300 uppercase drop-shadow-sm sm:text-sm"
                    viClassName="mt-0.5 text-[11px] font-semibold italic tracking-wide text-amber-200/95 drop-shadow-sm"
                  />
                </div>

                {/* Bottom: Compact 2-Project Glass Cards */}
                <div className="relative z-10 space-y-2">
                  <BilingualText
                    as="p"
                    mode="inline"
                    en={UI_TEXT.login.projectLegendTitle.en}
                    vi={UI_TEXT.login.projectLegendTitle.vi}
                    tone="onDark"
                    className="text-[10px] tracking-wider text-white/80 uppercase drop-shadow-sm"
                    enClassName="font-bold text-white/90"
                    viClassName="text-white/80"
                  />

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {/* Project 1: School Flagpole */}
                    <div
                      className="flex items-start gap-2.5 rounded-xl border p-2.5 backdrop-blur-xs"
                      style={{
                        backgroundColor: "var(--flagpole-glass-bg)",
                        borderColor: "var(--flagpole-glass-border)",
                      }}
                    >
                      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--flagpole)] text-white shadow-xs">
                        <FlagpoleIcon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <BilingualText
                          en={`${PROJECTS.flagpole.label.en} – ${PROJECTS.flagpole.name.en}`}
                          vi={`${PROJECTS.flagpole.label.vi} – ${PROJECTS.flagpole.name.vi}`}
                          tone="onDark"
                          className="text-xs"
                          enClassName="font-bold text-white drop-shadow-sm"
                          viClassName="text-[10px] text-[var(--flagpole-glass-sub)] drop-shadow-sm"
                        />
                        <BilingualText
                          mode="inline"
                          en={PROJECTS.flagpole.groupRange.en}
                          vi={PROJECTS.flagpole.groupRange.vi}
                          tone="onDark"
                          className="mt-0.5 text-[11px]"
                          enClassName="font-semibold text-[var(--flagpole-glass-accent)] drop-shadow-sm"
                          viClassName="text-[var(--flagpole-glass-sub)]"
                        />
                      </div>
                    </div>

                    {/* Project 2: Building BC */}
                    <div
                      className="flex items-start gap-2.5 rounded-xl border p-2.5 backdrop-blur-xs"
                      style={{
                        backgroundColor: "var(--building-glass-bg)",
                        borderColor: "var(--building-glass-border)",
                      }}
                    >
                      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--building)] text-white shadow-xs">
                        <BuildingIcon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <BilingualText
                          en={`${PROJECTS.building.label.en} – ${PROJECTS.building.name.en}`}
                          vi={`${PROJECTS.building.label.vi} – ${PROJECTS.building.name.vi}`}
                          tone="onDark"
                          className="text-xs"
                          enClassName="font-bold text-white drop-shadow-sm"
                          viClassName="text-[10px] text-[var(--building-glass-sub)] drop-shadow-sm"
                        />
                        <BilingualText
                          mode="inline"
                          en={PROJECTS.building.groupRange.en}
                          vi={PROJECTS.building.groupRange.vi}
                          tone="onDark"
                          className="mt-0.5 text-[11px]"
                          enClassName="font-semibold text-[var(--building-glass-accent)] drop-shadow-sm"
                          viClassName="text-[var(--building-glass-sub)]"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* Right Column (~42%): Translucent Light Frosted Glass Sign-In Form */}
              <section
                aria-labelledby="login-heading"
                className="flex flex-col justify-between bg-white/75 p-6 text-[var(--text)] backdrop-blur-md md:col-span-5 md:p-7"
              >
                {/* Top Language + Theme Switchers + Close Button */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex w-fit shrink-0 flex-col gap-1.5">
                    <LanguageSwitcher className="w-full" />
                    <ThemeSwitcher className="w-full" />
                  </div>
                  <button
                    type="button"
                    onClick={closeLoginModal}
                    aria-label={t("Close sign-in window", "Đóng khung đăng nhập")}
                    title={t("Close (Esc)", "Đóng (Esc)")}
                    className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[var(--border)] bg-white/85 text-[var(--muted)] shadow-2xs transition hover:bg-[var(--surface-subtle)] hover:text-[var(--text)] focus-visible:ring-2 focus-visible:ring-[var(--flagpole)] focus-visible:outline-none"
                  >
                    <CloseIcon className="h-4 w-4" />
                  </button>
                </div>

                {/* Vertically Centered Minimal Form */}
                <div className="my-auto py-4 md:py-5">
                  <div className="text-center">
                    <h2
                      id="login-heading"
                      className="text-2xl font-extrabold tracking-tight"
                    >
                      {lang === "vi" ? (
                        <>
                          <span className="text-[var(--flagpole)]">Đăng</span>{" "}
                          <span className="text-[var(--text)]">nhập</span>
                        </>
                      ) : (
                        <>
                          <span className="text-[var(--flagpole)]">Sign</span>{" "}
                          <span className="text-[var(--text)]">In</span>
                          {lang === "bi" ? (
                            <span className="mt-0.5 block text-xs font-semibold italic text-[var(--muted)]">
                              {UI_TEXT.login.signInTitle.vi}
                            </span>
                          ) : null}
                        </>
                      )}
                    </h2>
                    <div
                      aria-hidden="true"
                      className="mx-auto mt-2 h-1 w-10 rounded-full bg-gradient-to-r from-[var(--flagpole)] to-[var(--building)]"
                    />
                  </div>

                  <form
                    onSubmit={handleSubmit}
                    noValidate
                    className="mt-5 space-y-3.5"
                  >
                    {errorMsg ? (
                      <div
                        role="alert"
                        className="flex items-start gap-2 rounded-xl border border-[#FCA5A5] bg-[#FEF2F2]/95 px-3 py-2 text-[#7F1D1D]"
                      >
                        <AlertTriangleIcon className="mt-0.5 h-4 w-4 shrink-0 text-[#B91C1C]" />
                        <BilingualText
                          en={errorMsg.en}
                          vi={errorMsg.vi}
                          tone="danger"
                          className="text-xs"
                        />
                      </div>
                    ) : null}

                    <div className="space-y-1.5">
                      <BilingualText
                        as="label"
                        htmlFor="access-password"
                        mode="inline"
                        en={UI_TEXT.login.passwordLabel.en}
                        vi={UI_TEXT.login.passwordLabel.vi}
                        className="text-xs sm:text-sm text-[var(--text)]"
                      />

                      <div className="relative">
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-[var(--muted)]"
                        >
                          <LockIcon className="h-4 w-4 sm:h-5 sm:w-5" />
                        </span>

                        <input
                          ref={passwordInputRef}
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
                          className={`w-full rounded-xl border-2 border-[var(--border)] bg-white/85 py-2.5 pr-11 pl-10 text-sm font-semibold text-[var(--text)] transition placeholder:font-normal placeholder:tracking-normal placeholder:text-[var(--muted-light)] focus:border-[var(--flagpole)] focus:bg-white/95 focus:ring-2 focus:ring-[var(--flagpole-border)] focus:outline-none sm:text-base ${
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
                          className="absolute inset-y-0 right-1.5 my-auto inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[var(--muted)] transition hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]"
                        >
                          {showPassword ? (
                            <EyeOffIcon className="h-4 w-4 sm:h-5 sm:w-5" />
                          ) : (
                            <EyeIcon className="h-4 w-4 sm:h-5 sm:w-5" />
                          )}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="w-full cursor-pointer rounded-xl bg-gradient-to-r from-[var(--cta-from)] to-[var(--cta-to)] px-4 py-2.5 text-center font-bold text-white shadow-md transition hover:from-[var(--cta-from-hover)] hover:to-[var(--cta-to-hover)] focus-visible:ring-2 focus-visible:ring-[var(--flagpole)] focus-visible:ring-offset-2 focus-visible:outline-none active:scale-[0.99] sm:py-3"
                    >
                      <BilingualText
                        en={UI_TEXT.login.signInSubmit.en}
                        vi={UI_TEXT.login.signInSubmit.vi}
                        tone="onDark"
                        className="items-center text-sm sm:text-base"
                        enClassName="font-bold text-white"
                      />
                    </button>

                    <BilingualText
                      as="p"
                      en={UI_TEXT.login.passwordHint.en}
                      vi={UI_TEXT.login.passwordHint.vi}
                      className="items-center text-center text-[11px]"
                      enClassName="font-medium text-[var(--text)]"
                      viClassName="text-[11px] italic text-[var(--muted)]"
                    />
                  </form>
                </div>

                <div className="hidden h-4 md:block" aria-hidden="true" />
              </section>
            </div>

            {/* Subtle luminous gold overlay drifting across card borders (z-30, click-through) */}
            <SurveyingForegroundOverlay />
          </div>
        </div>
      ) : null}
    </div>
  );
}
