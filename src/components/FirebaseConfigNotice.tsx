import { BilingualText } from "@/components/BilingualText";
import { AlertTriangleIcon } from "@/components/ProjectIcons";
import { isFirebaseConfigured, missingFirebaseKeys } from "@/lib/firebase";
import { UI_TEXT } from "@/lib/i18n";

export function FirebaseConfigNotice() {
  if (isFirebaseConfigured) {
    return null;
  }

  return (
    <aside
      role="status"
      aria-live="polite"
      className="rounded-xl border-2 border-amber-400 bg-amber-50 p-4 text-amber-950 shadow-xs"
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 inline-flex shrink-0 rounded-lg bg-amber-200 p-1.5 text-amber-950">
          <AlertTriangleIcon className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1 space-y-2">
          <BilingualText
            as="h2"
            en={UI_TEXT.firebaseNotice.title.en}
            vi={UI_TEXT.firebaseNotice.title.vi}
            tone="amber"
            className="text-sm sm:text-base"
          />
          <BilingualText
            as="p"
            en={UI_TEXT.firebaseNotice.body.en}
            vi={UI_TEXT.firebaseNotice.body.vi}
            tone="amber"
            className="text-xs sm:text-sm"
            enClassName="font-medium text-amber-950"
          />
          <div className="pt-1">
            <BilingualText
              mode="inline"
              en={UI_TEXT.firebaseNotice.missingLabel.en}
              vi={UI_TEXT.firebaseNotice.missingLabel.vi}
              tone="amber"
              className="text-xs"
            />
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {missingFirebaseKeys.map((keyName) => (
                <code
                  key={keyName}
                  className="rounded border border-amber-300 bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-amber-950"
                >
                  {keyName}
                </code>
              ))}
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
