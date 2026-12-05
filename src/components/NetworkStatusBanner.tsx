"use client";

import { BilingualText } from "@/components/BilingualText";
import { WifiOffIcon } from "@/components/ProjectIcons";
import { UI_TEXT } from "@/lib/i18n";

export interface NetworkStatusBannerProps {
  readonly visible: boolean;
  readonly hasPendingDraft?: boolean;
}

export function NetworkStatusBanner({
  visible,
  hasPendingDraft = false,
}: NetworkStatusBannerProps) {
  if (!visible) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-start gap-3 rounded-xl border-2 border-amber-400 bg-amber-50 px-4 py-3 text-amber-950 shadow-xs"
    >
      <WifiOffIcon className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
      <div className="space-y-0.5">
        <BilingualText
          en={UI_TEXT.networkBanner.title.en}
          vi={UI_TEXT.networkBanner.title.vi}
          tone="amber"
          className="text-sm"
          enClassName="font-bold text-amber-950"
        />
        {hasPendingDraft ? (
          <BilingualText
            en={UI_TEXT.networkBanner.pendingHint.en}
            vi={UI_TEXT.networkBanner.pendingHint.vi}
            tone="amber"
            enClassName="text-xs font-medium text-amber-900"
            viClassName="text-[11px] italic text-amber-800"
          />
        ) : null}
      </div>
    </div>
  );
}
