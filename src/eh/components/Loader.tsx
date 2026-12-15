import React from 'react';

interface LoaderProps {
  /** Short message shown under the animation, e.g. "Loading events…" */
  text?: string;
  /** Compact inline version for small areas */
  compact?: boolean;
}

/** Animated loading indicator with a short, relevant message. */
export const Loader: React.FC<LoaderProps> = ({ text = 'Loading…', compact = false }) => (
  <div
    role="status"
    aria-live="polite"
    className={`flex flex-col items-center justify-center gap-3 text-center ${compact ? 'py-6' : 'py-16'}`}
  >
    <div className="eh-loader" aria-hidden>
      <span /><span /><span />
    </div>
    <p className="text-sm font-medium text-[#62626e]">{text}</p>
  </div>
);
