"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { BilingualText } from "@/components/BilingualText";
import { FirebaseConfigNotice } from "@/components/FirebaseConfigNotice";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useLanguage } from "@/contexts/LanguageContext";
import {
  AlertTriangleIcon,
  BuildingIcon,
  CheckCircleIcon,
  EyeIcon,
  EyeOffIcon,
  FlagpoleIcon,
  GraduationCapIcon,
  UsersIcon,
} from "@/components/ProjectIcons";
import {
  GROUPS,
  GROUPS_BY_ID,
  PROJECTS,
  getTeacherPin,
  sanitizeGroupPin,
  type GroupId,
  type UserRole,
} from "@/lib/constants";
import { UI_TEXT, type BilingualString } from "@/lib/i18n";
import { clearSession, saveSession, useAuthSession } from "@/lib/session";

export default function HomePage() {
  const router = useRouter();
  const { session, isReady } = useAuthSession();
  const { t } = useLanguage();

  const [activeTab, setActiveTab] = useState<UserRole>("student");

  // Student form state
  const [selectedGroupId, setSelectedGroupId] = useState<GroupId | null>(null);
  const [studentPin, setStudentPin] = useState("");
  const [showStudentPin, setShowStudentPin] = useState(false);

  // Teacher form state
  const [teacherPin, setTeacherPin] = useState("");
  const [showTeacherPin, setShowTeacherPin] = useState(false);

  const [errorMsg, setErrorMsg] = useState<BilingualString | null>(null);

  function handleTabChange(nextTab: UserRole) {
    setActiveTab(nextTab);
    setErrorMsg(null);
  }

  function handleStudentSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedGroupId) {
      setErrorMsg(UI_TEXT.errors.missingGroup);
      return;
    }

    const pin = sanitizeGroupPin(studentPin);
    setStudentPin(pin);
    if (pin.length !== 4) {
      setErrorMsg(UI_TEXT.errors.invalidGroupPinFormat);
      return;
    }

    const group = GROUPS_BY_ID[selectedGroupId];
    if (pin !== group.defaultPin) {
      setErrorMsg(UI_TEXT.errors.wrongGroupPin);
      return;
    }

    setErrorMsg(null);
    saveSession({
      role: "student",
      groupId: selectedGroupId,
      loggedInAt: new Date().toISOString(),
    });
    router.push(`/student/${selectedGroupId}`);
  }

  function handleTeacherSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedPin = teacherPin.trim();
    if (trimmedPin.length === 0) {
      setErrorMsg(UI_TEXT.errors.emptyTeacherPin);
      return;
    }
    if (trimmedPin !== getTeacherPin()) {
      setErrorMsg(UI_TEXT.errors.wrongTeacherPin);
      return;
    }

    setErrorMsg(null);
    saveSession({
      role: "teacher",
      loggedInAt: new Date().toISOString(),
    });
    router.push("/teacher");
  }

  const selectedGroup = selectedGroupId ? GROUPS_BY_ID[selectedGroupId] : null;
  const studentSubmitColor = selectedGroup
    ? PROJECTS[selectedGroup.project].theme.buttonBg
    : "bg-red-700 hover:bg-red-800";

  const resumeHref =
    session?.role === "teacher"
      ? "/teacher"
      : session?.role === "student"
        ? `/student/${session.groupId}`
        : null;

  return (
    <div className="bg-survey-grid flex min-h-screen flex-col">
      {/* Split Daylight Accent Bar (Red = Flagpole, Amber = Classroom Building) */}
      <div className="grid h-2 w-full grid-cols-2">
        <div className="bg-gradient-to-r from-red-700 to-red-500" />
        <div className="bg-gradient-to-r from-amber-500 to-amber-600" />
      </div>

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-5 px-4 py-6 sm:px-6 sm:py-10">
        {/* School & Activity Header */}
        <header className="rounded-2xl border-2 border-slate-300 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
            <LanguageSwitcher />
            <span className="inline-flex rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] text-amber-950">
              <BilingualText
                mode="inline"
                en={UI_TEXT.login.stageBadge.en}
                vi={UI_TEXT.login.stageBadge.vi}
                tone="amber"
              />
            </span>
          </div>

          <div className="flex items-start gap-3.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.jpg"
              alt={t("School Logo", "Logo trường")}
              className="h-12 w-12 shrink-0 rounded-xl object-contain"
            />
            <div className="space-y-1">
              <BilingualText
                as="p"
                en={UI_TEXT.school.en}
                vi={UI_TEXT.school.vi}
                className="text-xs tracking-wide uppercase sm:text-sm"
                enClassName="font-extrabold text-slate-900"
                viClassName="not-italic font-semibold text-slate-600"
              />
              <span className="inline-flex items-center rounded-full border border-red-200 bg-red-50/70 px-3 py-1 text-xs text-red-900">
                <BilingualText
                  mode="inline"
                  en={UI_TEXT.activityBadge.en}
                  vi={UI_TEXT.activityBadge.vi}
                  tone="red"
                />
              </span>
            </div>
          </div>

          <div className="mt-4 border-t border-slate-200 pt-4">
            <BilingualText
              as="h1"
              en={UI_TEXT.lessonTitle.en}
              vi={UI_TEXT.lessonTitle.vi}
              className="text-xl sm:text-2xl"
              enClassName="font-extrabold tracking-tight text-slate-950"
              viClassName="mt-0.5 text-base sm:text-lg"
            />
          </div>
        </header>

        {/* Firebase Configuration Notice (shown only when .env.local keys are missing) */}
        <FirebaseConfigNotice />

        {/* Active Session Resume Strip */}
        {isReady && session && resumeHref ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-slate-300 bg-white px-4 py-3 shadow-xs">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <BilingualText
                mode="inline"
                en={UI_TEXT.login.resumeBanner.en}
                vi={UI_TEXT.login.resumeBanner.vi}
              />
              {session.role === "student" ? (
                <span
                  className={`rounded-md border px-2 py-0.5 text-xs font-bold ${
                    PROJECTS[GROUPS_BY_ID[session.groupId].project].theme
                      .badgeBg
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
                <span className="rounded-md border border-red-800 bg-red-700 px-2 py-0.5 text-xs text-white">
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
                className="rounded-lg border-2 border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-800 transition hover:bg-slate-100"
              >
                <BilingualText
                  mode="inline"
                  en={UI_TEXT.common.signOut.en}
                  vi={UI_TEXT.common.signOut.vi}
                />
              </button>
              <Link
                href={resumeHref}
                className="rounded-lg bg-red-700 px-3.5 py-1.5 text-xs text-white transition hover:bg-red-800"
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

        {/* Quick Login Card */}
        <section
          aria-labelledby="login-card-title"
          className="overflow-hidden rounded-2xl border-2 border-slate-300 bg-white shadow-md"
        >
          <div className="border-b-2 border-slate-200 bg-slate-50 px-5 py-3.5 sm:px-6">
            <h2 id="login-card-title" className="text-base sm:text-lg">
              <BilingualText
                mode="inline"
                en={UI_TEXT.login.cardTitle.en}
                vi={UI_TEXT.login.cardTitle.vi}
              />
            </h2>
          </div>

          {/* Role Tabs */}
          <div
            role="tablist"
            aria-label={t("Login role", "Vai trò đăng nhập")}
            className="grid grid-cols-2 border-b-2 border-slate-200 bg-slate-100"
          >
            <button
              id="tab-student"
              type="button"
              role="tab"
              aria-selected={activeTab === "student"}
              aria-controls="panel-student"
              onClick={() => handleTabChange("student")}
              className={`flex items-center justify-center gap-2.5 border-b-4 px-4 py-3.5 text-left transition focus-visible:ring-2 focus-visible:ring-red-700 focus-visible:outline-none focus-visible:ring-inset ${
                activeTab === "student"
                  ? "border-b-red-700 bg-white text-red-950"
                  : "border-b-transparent bg-slate-100 text-slate-700 hover:bg-amber-50/70"
              }`}
            >
              <UsersIcon
                className={`h-5 w-5 shrink-0 ${
                  activeTab === "student" ? "text-red-700" : ""
                }`}
              />
              <BilingualText
                en={UI_TEXT.login.studentTab.en}
                vi={UI_TEXT.login.studentTab.vi}
                className="text-sm sm:text-base"
              />
            </button>

            <button
              id="tab-teacher"
              type="button"
              role="tab"
              aria-selected={activeTab === "teacher"}
              aria-controls="panel-teacher"
              onClick={() => handleTabChange("teacher")}
              className={`flex items-center justify-center gap-2.5 border-b-4 border-l border-slate-200 px-4 py-3.5 text-left transition focus-visible:ring-2 focus-visible:ring-red-700 focus-visible:outline-none focus-visible:ring-inset ${
                activeTab === "teacher"
                  ? "border-b-red-700 bg-white text-red-950"
                  : "border-b-transparent bg-slate-100 text-slate-700 hover:bg-amber-50/70"
              }`}
            >
              <GraduationCapIcon
                className={`h-5 w-5 shrink-0 ${
                  activeTab === "teacher" ? "text-red-700" : ""
                }`}
              />
              <BilingualText
                en={UI_TEXT.login.teacherTab.en}
                vi={UI_TEXT.login.teacherTab.vi}
                className="text-sm sm:text-base"
              />
            </button>
          </div>

          <div className="p-5 sm:p-6">
            {/* Error Alert */}
            {errorMsg ? (
              <div
                role="alert"
                className="mb-5 flex items-start gap-3 rounded-xl border-2 border-red-400 bg-red-50 p-3.5 text-red-950"
              >
                <AlertTriangleIcon className="mt-0.5 h-5 w-5 shrink-0 text-red-700" />
                <BilingualText
                  en={errorMsg.en}
                  vi={errorMsg.vi}
                  tone="danger"
                  className="text-sm"
                />
              </div>
            ) : null}

            {/* Tab 1: Student Group */}
            {activeTab === "student" ? (
              <form
                id="panel-student"
                role="tabpanel"
                aria-labelledby="tab-student"
                onSubmit={handleStudentSubmit}
                noValidate
                className="space-y-5"
              >
                {/* 4 Student Group Cards */}
                <div className="space-y-2">
                  <BilingualText
                    as="div"
                    mode="inline"
                    en={UI_TEXT.login.selectGroup.en}
                    vi={UI_TEXT.login.selectGroup.vi}
                    className="text-sm sm:text-base"
                  />
                  <div
                    role="radiogroup"
                    aria-label={t(
                      UI_TEXT.login.selectGroup.en,
                      UI_TEXT.login.selectGroup.vi
                    )}
                    className="grid grid-cols-1 gap-3 sm:grid-cols-2"
                  >
                    {GROUPS.map((group) => {
                      const project = PROJECTS[group.project];
                      const isSelected = selectedGroupId === group.id;
                      const ProjectIcon =
                        group.project === "flagpole"
                          ? FlagpoleIcon
                          : BuildingIcon;

                      return (
                        <button
                          key={group.id}
                          type="button"
                          role="radio"
                          aria-checked={isSelected}
                          onClick={() => {
                            setSelectedGroupId(group.id);
                            if (errorMsg) setErrorMsg(null);
                          }}
                          className={`flex flex-col gap-2.5 rounded-xl border-2 p-3.5 text-left transition focus-visible:ring-2 focus-visible:outline-none ${
                            project.theme.focusRing
                          } ${
                            isSelected
                              ? `${project.theme.cardBorderSelected} ${project.theme.cardBgSelected} shadow-sm`
                              : `${project.theme.cardBorder} bg-white ${project.theme.cardHover}`
                          }`}
                        >
                          <div className="flex w-full items-start justify-between gap-2">
                            <div className="flex items-center gap-2.5">
                              <span
                                className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${project.theme.iconBg} ${project.theme.iconText}`}
                              >
                                <ProjectIcon className="h-5 w-5" />
                              </span>
                              <BilingualText
                                en={group.name.en}
                                vi={group.name.vi}
                                tone={project.theme.subtitleTone}
                                className="text-base"
                                enClassName={`font-extrabold ${project.theme.headingText}`}
                              />
                            </div>

                            <span
                              className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${
                                isSelected
                                  ? `${project.theme.cardBorderSelected} ${project.theme.iconText} bg-white`
                                  : "border-slate-300 bg-white text-transparent"
                              }`}
                            >
                              <CheckCircleIcon className="h-4 w-4" />
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 pt-0.5">
                            <span
                              className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${project.theme.badgeBg}`}
                            >
                              <BilingualText
                                mode="inline"
                                en={project.label.en}
                                vi={project.label.vi}
                                tone={project.theme.subtitleTone}
                              />
                            </span>
                            <BilingualText
                              en={project.name.en}
                              vi={project.name.vi}
                              tone={project.theme.subtitleTone}
                              className="text-xs"
                              enClassName={`font-bold ${project.theme.headingText}`}
                            />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Group PIN Input */}
                <div className="space-y-1.5">
                  <BilingualText
                    as="label"
                    htmlFor="student-group-pin"
                    mode="inline"
                    en={UI_TEXT.login.groupPin.en}
                    vi={UI_TEXT.login.groupPin.vi}
                    className="text-sm sm:text-base"
                  />
                  <div className="relative">
                    <input
                      id="student-group-pin"
                      type={showStudentPin ? "text" : "password"}
                      inputMode="numeric"
                      autoComplete="off"
                      maxLength={4}
                      placeholder="••••"
                      value={studentPin}
                      onChange={(event) => {
                        setStudentPin(sanitizeGroupPin(event.target.value));
                        if (errorMsg) setErrorMsg(null);
                      }}
                      className="w-full rounded-xl border-2 border-slate-300 bg-white px-4 py-3 pr-12 font-mono text-xl font-extrabold tracking-[0.35em] text-slate-950 placeholder:tracking-[0.35em] placeholder:text-slate-400 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/20 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowStudentPin((prev) => !prev)}
                      aria-label={
                        showStudentPin
                          ? t(UI_TEXT.login.hidePin.en, UI_TEXT.login.hidePin.vi)
                          : t(UI_TEXT.login.showPin.en, UI_TEXT.login.showPin.vi)
                      }
                      className="absolute inset-y-0 right-2 my-auto inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 transition hover:bg-slate-100 hover:text-slate-950"
                    >
                      {showStudentPin ? (
                        <EyeOffIcon className="h-5 w-5" />
                      ) : (
                        <EyeIcon className="h-5 w-5" />
                      )}
                    </button>
                  </div>
                  <BilingualText
                    as="p"
                    mode="inline"
                    en={UI_TEXT.login.groupPinHint.en}
                    vi={UI_TEXT.login.groupPinHint.vi}
                    className="text-xs"
                    enClassName="font-medium text-slate-700"
                  />
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  className={`w-full rounded-xl px-5 py-3.5 text-center text-white shadow-sm transition focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2 focus-visible:outline-none ${studentSubmitColor}`}
                >
                  <BilingualText
                    en={UI_TEXT.login.studentSubmit.en}
                    vi={UI_TEXT.login.studentSubmit.vi}
                    tone="onDark"
                    className="items-center text-base"
                    enClassName="font-bold text-white"
                  />
                </button>
              </form>
            ) : (
              /* Tab 2: Teacher */
              <form
                id="panel-teacher"
                role="tabpanel"
                aria-labelledby="tab-teacher"
                onSubmit={handleTeacherSubmit}
                noValidate
                className="space-y-5"
              >
                {/* Teacher PIN Input */}
                <div className="space-y-1.5">
                  <BilingualText
                    as="label"
                    htmlFor="teacher-pin"
                    mode="inline"
                    en={UI_TEXT.login.teacherPin.en}
                    vi={UI_TEXT.login.teacherPin.vi}
                    className="text-sm sm:text-base"
                  />
                  <div className="relative">
                    <input
                      id="teacher-pin"
                      type={showTeacherPin ? "text" : "password"}
                      inputMode="numeric"
                      autoComplete="off"
                      maxLength={16}
                      placeholder="••••"
                      value={teacherPin}
                      onChange={(event) => {
                        setTeacherPin(event.target.value);
                        if (errorMsg) setErrorMsg(null);
                      }}
                      className="w-full rounded-xl border-2 border-slate-300 bg-white px-4 py-3 pr-12 font-mono text-xl font-extrabold tracking-[0.25em] text-slate-950 placeholder:tracking-[0.25em] placeholder:text-slate-400 focus:border-red-700 focus:ring-2 focus:ring-red-700/20 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowTeacherPin((prev) => !prev)}
                      aria-label={
                        showTeacherPin
                          ? t(UI_TEXT.login.hidePin.en, UI_TEXT.login.hidePin.vi)
                          : t(UI_TEXT.login.showPin.en, UI_TEXT.login.showPin.vi)
                      }
                      className="absolute inset-y-0 right-2 my-auto inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 transition hover:bg-slate-100 hover:text-slate-950"
                    >
                      {showTeacherPin ? (
                        <EyeOffIcon className="h-5 w-5" />
                      ) : (
                        <EyeIcon className="h-5 w-5" />
                      )}
                    </button>
                  </div>
                  <BilingualText
                    as="p"
                    mode="inline"
                    en={UI_TEXT.login.teacherPinHint.en}
                    vi={UI_TEXT.login.teacherPinHint.vi}
                    className="text-xs"
                    enClassName="font-medium text-slate-700"
                  />
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  className="w-full rounded-xl bg-red-700 px-5 py-3.5 text-center text-white shadow-sm transition hover:bg-red-800 focus-visible:ring-2 focus-visible:ring-red-700 focus-visible:ring-offset-2 focus-visible:outline-none"
                >
                  <BilingualText
                    en={UI_TEXT.login.teacherSubmit.en}
                    vi={UI_TEXT.login.teacherSubmit.vi}
                    tone="onDark"
                    className="items-center text-base"
                    enClassName="font-bold text-white"
                  />
                </button>
              </form>
            )}
          </div>
        </section>

        {/* Project Color Convention Footer Legend */}
        <footer className="rounded-2xl border-2 border-slate-300 bg-white p-4 shadow-xs">
          <BilingualText
            as="p"
            mode="inline"
            en={UI_TEXT.login.projectLegendTitle.en}
            vi={UI_TEXT.login.projectLegendTitle.vi}
            className="mb-3 text-xs uppercase tracking-wide text-slate-800"
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex items-center gap-3 rounded-xl border-2 border-red-300 bg-red-50/70 p-3">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-200 text-red-900">
                <FlagpoleIcon className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <BilingualText
                  en={`${PROJECTS.flagpole.label.en}: ${PROJECTS.flagpole.name.en}`}
                  vi={`${PROJECTS.flagpole.label.vi}: ${PROJECTS.flagpole.name.vi}`}
                  tone="red"
                  className="text-sm"
                  enClassName="font-bold text-red-900"
                />
                <BilingualText
                  mode="inline"
                  en={PROJECTS.flagpole.groupRange.en}
                  vi={PROJECTS.flagpole.groupRange.vi}
                  tone="red"
                  className="mt-0.5 text-xs"
                />
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl border-2 border-amber-400 bg-amber-50/80 p-3">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-200 text-amber-950">
                <BuildingIcon className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <BilingualText
                  en={`${PROJECTS.building.label.en}: ${PROJECTS.building.name.en}`}
                  vi={`${PROJECTS.building.label.vi}: ${PROJECTS.building.name.vi}`}
                  tone="amber"
                  className="text-sm"
                  enClassName="font-bold text-amber-950"
                />
                <BilingualText
                  mode="inline"
                  en={PROJECTS.building.groupRange.en}
                  vi={PROJECTS.building.groupRange.vi}
                  tone="amber"
                  className="mt-0.5 text-xs"
                />
              </div>
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
}
