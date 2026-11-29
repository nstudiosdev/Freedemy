"use client";

import { ArrowRight, MessageSquare } from "lucide-react";
import Link from "next/link";

/**
 * One panel, two bands — the same grammar as the Overview: identity and the
 * action on top, the detail under a hairline. The copy was a single four-line
 * sentence; it is now a lead that names the section and three lines that say
 * what the tutor actually does, so it can be read rather than parsed.
 *
 * The action is a block with a hard edge instead of a bare green fill: it is
 * the destination of this tab, so it carries the same weight as the other
 * chrome blocks rather than floating as a pill.
 */
export function TutorCta({ href, lessonTitle }: { href: string; lessonTitle: string }) {
  return (
    <div className="overflow-hidden rounded-[10px] border border-border bg-card text-card-foreground">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 px-4 pt-4 pb-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <h2 className="m-0 text-base leading-snug font-semibold text-strong">
            Assignment tutor
          </h2>
        </div>

        <Link
          href={href}
          className="hard-shadow inline-flex min-h-11 shrink-0 items-center gap-2 border border-strong/80 bg-primary px-4 text-[0.82rem] font-bold text-primary-foreground transition-colors hover:bg-primary-deep"
        >
          <MessageSquare className="size-4" aria-hidden="true" />
          Open the tutor
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="border-t border-border px-4 py-4 sm:px-5">
        <p className="m-0 max-w-[72ch] text-[0.92rem] leading-relaxed text-foreground">
          A full chat page for “{lessonTitle}”.
        </p>
        <ul className="m-0 mt-3 flex list-disc flex-col gap-1.5 pl-5 text-[0.875rem] leading-relaxed text-foreground marker:text-primary">
          <li>Knows this section&apos;s notes, quiz and coding tasks.</li>
          <li>Points back to the moment in the video.</li>
          <li>Keeps the conversation so you can pick it up later.</li>
        </ul>
      </div>
    </div>
  );
}
