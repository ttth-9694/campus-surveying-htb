"use client";

import type { ReactNode } from "react";
import { useLanguage } from "@/contexts/LanguageContext";

export type BilingualMode = "block" | "inline";
export type BilingualElement =
  | "span"
  | "div"
  | "p"
  | "h1"
  | "h2"
  | "h3"
  | "label";
export type BilingualTone =
  | "default"
  | "onDark"
  | "emerald"
  | "flagpole"
  | "building"
  | "red"
  | "amber"
  | "danger";

export interface BilingualTextProps {
  readonly en: string;
  readonly vi: string;
  readonly mode?: BilingualMode;
  readonly as?: BilingualElement;
  readonly tone?: BilingualTone;
  readonly className?: string;
  readonly enClassName?: string;
  readonly viClassName?: string;
  readonly separator?: string;
  readonly htmlFor?: string;
}

const VI_TONE_CLASSES: Record<BilingualTone, string> = {
  default: "text-[var(--muted)]",
  onDark: "text-white/90",
  emerald: "text-[var(--sync)]",
  flagpole: "text-[var(--flagpole-text)]",
  building: "text-[var(--building-text)]",
  red: "text-[#7F1D1D]",
  amber: "text-[#78350F]",
  danger: "text-[#7F1D1D]",
};

function renderContainer(
  as: BilingualElement,
  className: string,
  children: ReactNode,
  htmlFor?: string
) {
  switch (as) {
    case "div":
      return <div className={className}>{children}</div>;
    case "p":
      return <p className={className}>{children}</p>;
    case "h1":
      return <h1 className={className}>{children}</h1>;
    case "h2":
      return <h2 className={className}>{children}</h2>;
    case "h3":
      return <h3 className={className}>{children}</h3>;
    case "label":
      return (
        <label htmlFor={htmlFor} className={className}>
          {children}
        </label>
      );
    case "span":
    default:
      return <span className={className}>{children}</span>;
  }
}

export function BilingualText({
  en,
  vi,
  mode = "block",
  as = "span",
  tone = "default",
  className = "",
  enClassName = "",
  viClassName = "",
  separator = "/",
  htmlFor,
}: BilingualTextProps) {
  const { lang } = useLanguage();
  const toneClass = VI_TONE_CLASSES[tone];

  if (mode === "inline") {
    const containerClass = [
      as === "span" ? "inline" : "block",
      className,
    ]
      .filter(Boolean)
      .join(" ");

    if (lang !== "bi") {
      return renderContainer(
        as,
        containerClass,
        <span
          className={["font-semibold", enClassName].filter(Boolean).join(" ")}
        >
          {lang === "vi" ? vi : en}
        </span>,
        htmlFor
      );
    }

    return renderContainer(
      as,
      containerClass,
      <>
        <span className={["font-semibold", enClassName].filter(Boolean).join(" ")}>
          {en}
        </span>
        <span
          aria-hidden="true"
          className="mx-1.5 font-normal not-italic opacity-55"
        >
          {separator}
        </span>
        <span
          className={[
            "text-[0.88em] italic font-normal",
            toneClass,
            viClassName,
          ]
            .filter(Boolean)
            .join(" ")}
        >
          {vi}
        </span>
      </>,
      htmlFor
    );
  }

  const blockLayoutClass = as === "span" ? "inline-flex flex-col" : "flex flex-col";
  const containerClass = [blockLayoutClass, className].filter(Boolean).join(" ");

  if (lang !== "bi") {
    return renderContainer(
      as,
      containerClass,
      <span
        className={["font-semibold leading-snug", enClassName]
          .filter(Boolean)
          .join(" ")}
      >
        {lang === "vi" ? vi : en}
      </span>,
      htmlFor
    );
  }

  return renderContainer(
    as,
    containerClass,
    <>
      <span
        className={["font-semibold leading-snug", enClassName]
          .filter(Boolean)
          .join(" ")}
      >
        {en}
      </span>
      <span
        className={[
          "text-[0.82em] italic font-normal leading-snug",
          toneClass,
          viClassName,
        ]
          .filter(Boolean)
          .join(" ")}
      >
        {vi}
      </span>
    </>,
    htmlFor
  );
}
