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
      className="flex items-start gap-3 rounded-xl border-2 border-[#FCD34D] bg-[#FFFBEB] px-4 py-3 text-[#78350F] shadow-xs"
    >
      <WifiOffIcon className="mt-0.5 h-5 w-5 shrink-0 text-[#B45309]" />
      <div className="space-y-0.5">
        <BilingualText
          en={UI_TEXT.networkBanner.title.en}
          vi={UI_TEXT.networkBanner.title.vi}
          tone="amber"
          className="text-sm"
          enClassName="font-bold text-[#78350F]"
        />
        {hasPendingDraft ? (
          <BilingualText
            en={UI_TEXT.networkBanner.pendingHint.en}
            vi={UI_TEXT.networkBanner.pendingHint.vi}
            tone="amber"
            enClassName="text-xs font-medium text-[#78350F]"
            viClassName="text-[11px] italic text-[#92400E]"
          />
        ) : null}
      </div>
    </div>
  );
}
