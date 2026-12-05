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
    container: "border-emerald-400 bg-emerald-50 text-emerald-950",
    dot: "bg-emerald-600",
    tone: "emerald",
    label: UI_TEXT.connection.connected,
  },
  reconnecting: {
    container: "border-amber-400 bg-amber-50 text-amber-950",
    dot: "bg-amber-500 animate-pulse",
    tone: "amber",
    label: UI_TEXT.connection.reconnecting,
  },
  connecting: {
    container: "border-slate-300 bg-slate-100 text-slate-900",
    dot: "bg-slate-500 animate-pulse",
    tone: "default",
    label: UI_TEXT.connection.connecting,
  },
  unconfigured: {
    container: "border-amber-400 bg-amber-50 text-amber-950",
    dot: "bg-amber-600",
    tone: "amber",
    label: UI_TEXT.connection.unconfigured,
  },
  error: {
    container: "border-red-400 bg-red-50 text-red-950",
    dot: "bg-red-600",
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
