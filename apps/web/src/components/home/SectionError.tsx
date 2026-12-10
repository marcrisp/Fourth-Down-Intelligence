"use client";

import { catchError, type ErrorInfo } from "next/error";

/**
 * Error boundary for one homepage section: a failed query blanks only that section, says so
 * and offers a retry, instead of replacing the whole page (the hero and search stay usable).
 */
function SectionFallback({ what }: { what: string }, { retry }: ErrorInfo) {
  return (
    <div className="notice notice--warn" role="note">
      <div>
        <strong>{what} could not be loaded.</strong>
        <div>Nothing is shown rather than partial figures. <button type="button" className="btn" onClick={() => retry()}>Try again</button></div>
      </div>
    </div>
  );
}

export const SectionError = catchError(SectionFallback);
