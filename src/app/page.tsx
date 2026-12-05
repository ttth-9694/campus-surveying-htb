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
    : "bg-[#B91C1C] hover:bg-[#991B1B]";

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
        <div className="bg-gradient-to-r from-[#991B1B] to-[#B91C1C]" />
        <div className="bg-gradient-to-r from-[#B45309] to-[#92400E]" />
      </div>

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-5 px-4 py-6 sm:px-6 sm:py-10">
        {/* School & Activity Header */}
        <header className="rounded-2xl border-2 border-[#E5E0D5] bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E0D5] pb-3">
            <LanguageSwitcher />
            <span className="inline-flex rounded-lg border border-[#E5E0D5] bg-[#F7F5F0] px-2.5 py-1 text-[11px] text-[#57534E]">
              <BilingualText
                mode="inline"
                en={UI_TEXT.login.stageBadge.en}
                vi={UI_TEXT.login.stageBadge.vi}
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
                enClassName="font-extrabold text-[#1C1917]"
                viClassName="not-italic font-semibold text-[#57534E]"
              />
              <span className="inline-flex items-center rounded-full border border-[#FECACA] bg-[#FEF2F2] px-3 py-1 text-xs text-[#7F1D1D]">
                <BilingualText
                  mode="inline"
                  en={UI_TEXT.activityBadge.en}
                  vi={UI_TEXT.activityBadge.vi}
                  tone="red"
                />
              </span>
            </div>
          </div>

          <div className="mt-4 border-t border-[#E5E0D5] pt-4">
            <BilingualText
              as="h1"
              en={UI_TEXT.lessonTitle.en}
              vi={UI_TEXT.lessonTitle.vi}
              className="text-xl sm:text-2xl"
              enClassName="font-extrabold tracking-tight text-[#1C1917]"
              viClassName="mt-0.5 text-base sm:text-lg"
            />
          </div>
        </header>

        {/* Firebase Configuration Notice (shown only when .env.local keys are missing) */}
        <FirebaseConfigNotice />

        {/* Active Session Resume Strip */}
        {isReady && session && resumeHref ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-[#E5E0D5] bg-white px-4 py-3 shadow-xs">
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
                <span className="rounded-md border border-[#1C1917] bg-[#1C1917] px-2 py-0.5 text-xs text-white">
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
                className="rounded-lg border-2 border-[#E5E0D5] bg-white px-3 py-1.5 text-xs text-[#1C1917] transition hover:bg-[#F7F5F0]"
              >
                <BilingualText
                  mode="inline"
                  en={UI_TEXT.common.signOut.en}
                  vi={UI_TEXT.common.signOut.vi}
                />
              </button>
              <Link
                href={resumeHref}
                className="rounded-lg bg-[#1C1917] px-3.5 py-1.5 text-xs text-white transition hover:bg-[#292524]"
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
          className="overflow-hidden rounded-2xl border-2 border-[#E5E0D5] bg-white shadow-md"
        >
          <div className="border-b-2 border-[#E5E0D5] bg-[#F7F5F0] px-5 py-3.5 sm:px-6">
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
            className="grid grid-cols-2 border-b-2 border-[#E5E0D5] bg-[#EFECE4]"
          >
            <button
              id="tab-student"
              type="button"
              role="tab"
              aria-selected={activeTab === "student"}
              aria-controls="panel-student"
              onClick={() => handleTabChange("student")}
              className={`flex items-center justify-center gap-2.5 border-b-4 px-4 py-3.5 text-left transition focus-visible:ring-2 focus-visible:ring-[#B91C1C] focus-visible:outline-none focus-visible:ring-inset ${
                activeTab === "student"
                  ? "border-b-[#B91C1C] bg-white text-[#7F1D1D]"
                  : "border-b-transparent bg-[#EFECE4] text-[#57534E] hover:bg-[#F7F5F0] hover:text-[#1C1917]"
              }`}
            >
              <UsersIcon
                className={`h-5 w-5 shrink-0 ${
                  activeTab === "student" ? "text-[#B91C1C]" : ""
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
              className={`flex items-center justify-center gap-2.5 border-b-4 border-l border-[#E5E0D5] px-4 py-3.5 text-left transition focus-visible:ring-2 focus-visible:ring-[#B91C1C] focus-visible:outline-none focus-visible:ring-inset ${
                activeTab === "teacher"
                  ? "border-b-[#B91C1C] bg-white text-[#7F1D1D]"
                  : "border-b-transparent bg-[#EFECE4] text-[#57534E] hover:bg-[#F7F5F0] hover:text-[#1C1917]"
              }`}
            >
              <GraduationCapIcon
                className={`h-5 w-5 shrink-0 ${
                  activeTab === "teacher" ? "text-[#B91C1C]" : ""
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
                className="mb-5 flex items-start gap-3 rounded-xl border-2 border-[#FCA5A5] bg-[#FEF2F2] p-3.5 text-[#7F1D1D]"
              >
                <AlertTriangleIcon className="mt-0.5 h-5 w-5 shrink-0 text-[#B91C1C]" />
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
                                  : "border-[#E5E0D5] bg-white text-transparent"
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
                      className="w-full rounded-xl border-2 border-[#E5E0D5] bg-white px-4 py-3 pr-12 font-mono text-xl font-extrabold tracking-[0.35em] text-[#1C1917] placeholder:tracking-[0.35em] placeholder:text-[#78716C] focus:border-[#1C1917] focus:ring-2 focus:ring-[#1C1917]/20 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowStudentPin((prev) => !prev)}
                      aria-label={
                        showStudentPin
                          ? t(UI_TEXT.login.hidePin.en, UI_TEXT.login.hidePin.vi)
                          : t(UI_TEXT.login.showPin.en, UI_TEXT.login.showPin.vi)
                      }
                      className="absolute inset-y-0 right-2 my-auto inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#57534E] transition hover:bg-[#EFECE4] hover:text-[#1C1917]"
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
                    enClassName="font-medium text-[#57534E]"
                  />
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  className={`w-full rounded-xl px-5 py-3.5 text-center text-white shadow-sm transition focus-visible:ring-2 focus-visible:ring-[#1C1917] focus-visible:ring-offset-2 focus-visible:outline-none ${studentSubmitColor}`}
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
                      className="w-full rounded-xl border-2 border-[#E5E0D5] bg-white px-4 py-3 pr-12 font-mono text-xl font-extrabold tracking-[0.25em] text-[#1C1917] placeholder:tracking-[0.25em] placeholder:text-[#78716C] focus:border-[#B91C1C] focus:ring-2 focus:ring-[#B91C1C]/20 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowTeacherPin((prev) => !prev)}
                      aria-label={
                        showTeacherPin
                          ? t(UI_TEXT.login.hidePin.en, UI_TEXT.login.hidePin.vi)
                          : t(UI_TEXT.login.showPin.en, UI_TEXT.login.showPin.vi)
                      }
                      className="absolute inset-y-0 right-2 my-auto inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#57534E] transition hover:bg-[#EFECE4] hover:text-[#1C1917]"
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
                    enClassName="font-medium text-[#57534E]"
                  />
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  className="w-full rounded-xl bg-[#B91C1C] px-5 py-3.5 text-center text-white shadow-sm transition hover:bg-[#991B1B] focus-visible:ring-2 focus-visible:ring-[#B91C1C] focus-visible:ring-offset-2 focus-visible:outline-none"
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
        <footer className="rounded-2xl border-2 border-[#E5E0D5] bg-white p-4 shadow-xs">
          <BilingualText
            as="p"
            mode="inline"
            en={UI_TEXT.login.projectLegendTitle.en}
            vi={UI_TEXT.login.projectLegendTitle.vi}
            className="mb-3 text-xs uppercase tracking-wide text-[#1C1917]"
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex items-center gap-3 rounded-xl border-2 border-[#FCA5A5] bg-[#FEF2F2] p-3">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FEE2E2] text-[#7F1D1D]">
                <FlagpoleIcon className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <BilingualText
                  en={`${PROJECTS.flagpole.label.en}: ${PROJECTS.flagpole.name.en}`}
                  vi={`${PROJECTS.flagpole.label.vi}: ${PROJECTS.flagpole.name.vi}`}
                  tone="red"
                  className="text-sm"
                  enClassName="font-bold text-[#7F1D1D]"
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

            <div className="flex items-center gap-3 rounded-xl border-2 border-[#FCD34D] bg-[#FFFBEB] p-3">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FEF3C7] text-[#78350F]">
                <BuildingIcon className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <BilingualText
                  en={`${PROJECTS.building.label.en}: ${PROJECTS.building.name.en}`}
                  vi={`${PROJECTS.building.label.vi}: ${PROJECTS.building.name.vi}`}
                  tone="amber"
                  className="text-sm"
                  enClassName="font-bold text-[#78350F]"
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
