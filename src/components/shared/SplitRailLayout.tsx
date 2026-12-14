import React from "react";

interface SplitRailLayoutProps {
  /** Vertical title rendered in the left sticky rail (e.g., "Menu", "Facilities", "Coffee") */
  railTitle: string;
  /** Optional HTML id for anchor scrolling (e.g., "cat-coffee") */
  id?: string;
  /** Optional subtitle/count badge under or beside vertical title on desktop */
  railMeta?: string;
  /** Main content rendered in the right 66.67% (mobile) / 73% (desktop) rail */
  children: React.ReactNode;
  /** Extra classes for the section wrapper */
  className?: string;
  /** Extra classes for the right content column */
  contentClassName?: string;
  /** Top sticky offset class for the vertical title (adjusts when below sticky menu bar) */
  stickyTopClassName?: string;
  /** Optional data-category-id attribute for ScrollSpy */
  "data-category-id"?: string;
}

/**
 * Asymmetric 1:2 Editorial Split Rail Layout
 * - Mobile (< lg): Left Rail 33.33% (360/1080 ref) | Right Content 66.67% (720/1080 ref)
 * - Desktop (lg+): Responsive Editorial 16:9 Container (`max-w-7xl mx-auto`)
 *   preserving Left Rail (25%) sticky vertical rotated typography & Right Content (75%) flush editorial alignment.
 */
export function SplitRailLayout({
  railTitle,
  id,
  railMeta,
  children,
  className = "",
  contentClassName = "",
  stickyTopClassName = "top-8 lg:top-24",
  "data-category-id": dataCategoryId,
}: SplitRailLayoutProps) {
  return (
    <section
      id={id}
      data-category-id={dataCategoryId}
      className={`w-full scroll-mt-20 bg-brand-primary ${className}`}
    >
      <div className="mx-auto flex w-full max-w-7xl flex-row items-stretch px-0 sm:px-4 lg:px-10">
        {/* Left Sticky Vertical Rail: 33.33% on mobile (exact 1:2 ratio), 25% on editorial desktop */}
        <div className="relative w-1/3 shrink-0 select-none pr-2 sm:w-[30%] lg:w-1/4 lg:pr-8">
          <div
            className={`sticky ${stickyTopClassName} flex flex-col items-center pt-1`}
          >
            <h2
              className="writing-vertical-editorial font-sans text-[2.5rem] font-medium leading-none tracking-[-0.03em] text-brand-accent sm:text-[3.25rem] lg:text-[4.25rem] xl:text-[4.75rem]"
              aria-label={railTitle}
            >
              {railTitle}
            </h2>
            {railMeta && (
              <span className="mt-4 hidden pl-2 font-sans text-xs uppercase tracking-[0.18em] text-content-muted lg:inline-block">
                {railMeta}
              </span>
            )}
          </div>
        </div>

        {/* Right Content Area: 66.67% on mobile (exact 1:2 ratio), 75% on editorial desktop */}
        <div
          className={`flex w-2/3 min-w-0 flex-col items-stretch pr-3.5 sm:w-[70%] sm:pr-5 lg:w-3/4 lg:pr-0 ${contentClassName}`}
        >
          {children}
        </div>
      </div>
    </section>
  );
}
