import { BilingualText, type BilingualTone } from "@/components/BilingualText";
import { UI_TEXT } from "@/lib/i18n";
import type { ConnectionStatus } from "@/types/surveying";

interface ConnectionStyle {
  readonly container: string;
  readonly dot: string;
  readonly tone: BilingualTone;
  readonly label: { readonly en: string; readonly vi: string };
}

const CONNECTION_STYLES: Record<ConnectionStatus, ConnectionStyle> = {
  connected: {
    container: "border-[var(--sync-border)] bg-[var(--sync-soft)] text-[var(--sync-text)]",
    dot: "bg-[var(--sync)]",
    tone: "emerald",
    label: UI_TEXT.connection.connected,
  },
  reconnecting: {
    container: "border-[#FCD34D] bg-[#FFFBEB] text-[#78350F]",
    dot: "bg-[#B45309] animate-pulse",
    tone: "amber",
    label: UI_TEXT.connection.reconnecting,
  },
  connecting: {
    container: "border-[var(--border)] bg-[var(--page-bg)] text-[var(--text)]",
    dot: "bg-[var(--muted)] animate-pulse",
    tone: "default",
    label: UI_TEXT.connection.connecting,
  },
  unconfigured: {
    container: "border-[#FCD34D] bg-[#FFFBEB] text-[#78350F]",
    dot: "bg-[#B45309]",
    tone: "amber",
    label: UI_TEXT.connection.unconfigured,
  },
  error: {
    container: "border-[#FCA5A5] bg-[#FEF2F2] text-[#7F1D1D]",
    dot: "bg-[#B91C1C]",
    tone: "danger",
    label: UI_TEXT.connection.error,
  },
};

export function ConnectionBadge({
  status,
}: {
  readonly status: ConnectionStatus;
}) {
  const style = CONNECTION_STYLES[status];

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-lg border-2 px-3 py-1.5 text-xs ${style.container}`}
    >
      <span
        aria-hidden="true"
        className={`h-2.5 w-2.5 shrink-0 rounded-full ${style.dot}`}
      />
      <BilingualText
        mode="inline"
        en={style.label.en}
        vi={style.label.vi}
        tone={style.tone}
      />
    </span>
  );
}
