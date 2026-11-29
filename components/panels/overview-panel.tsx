"use client";

import { Clock3, ExternalLink, Play } from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatClock, formatLength } from "@/lib/format";
import type { Lesson } from "@/lib/types";

type OverviewPanelProps = {
  lesson: Lesson;
  onRewatch: (at: number) => void;
  videoSource?: {
    videoId: string;
    channel: string;
  };
};

/**
 * One pane, three bands cut by hairlines: what the section claims, the
 * vocabulary it leans on, and where to go next. The clip range sits with the
 * claim it came from instead of a second column, so the reading measure stays
 * whole on a laptop and nothing is left floating in a rail.
 */
export function OverviewPanel({ lesson, onRewatch, videoSource }: OverviewPanelProps) {
  const clipStart = formatClock(lesson.start);
  const clip = `${clipStart} – ${formatClock(lesson.end)}`;
  const clipLength = formatLength(lesson.end - lesson.start);
  const terms = lesson.keyTerms;

  return (
    <div className="@container overflow-hidden rounded-[10px] border border-border bg-card text-card-foreground">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 pt-4 pb-3 sm:px-5">
        <h2 className="m-0 text-base leading-snug font-semibold text-strong">
          What this section covers
        </h2>
        <p className="m-0 flex items-center gap-1.5 text-[0.75rem] tabular-nums text-muted-foreground">
          <Clock3 className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
          <span>
            {clip} · {clipLength}
          </span>
        </p>
      </div>

      {lesson.summary ? (
        <p className="m-0 max-w-[72ch] px-4 pb-4 text-[0.92rem] leading-relaxed text-foreground sm:px-5">
          {lesson.summary}
        </p>
      ) : null}

      {terms.length > 0 && (
        <div className="border-t border-border px-4 py-4 sm:px-5">
          <h3 className="m-0 text-[0.7rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">
            Key terms
          </h3>
          <dl className="m-0 mt-3 grid gap-x-8 gap-y-4 @2xl:grid-cols-2">
            {terms.map((term) => (
              <div key={term.term} className="min-w-0">
                <dt className="text-[0.9rem] leading-snug font-bold text-strong">{term.term}</dt>
                <dd className="m-0 mt-1 text-[0.875rem] leading-relaxed text-foreground">
                  {term.definition}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      <div className="flex flex-col gap-2.5 border-t border-border px-4 py-3.5 sm:px-5">
        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            className="h-11 gap-2 px-4 text-[0.82rem]"
            onClick={() => onRewatch(lesson.start)}
          >
            <Play className="size-3.5 fill-current" aria-hidden="true" />
            {lesson.start > 0 ? `Rewatch from ${clipStart}` : "Rewatch from the start"}
          </Button>

          {videoSource && (
            <a
              href={`https://www.youtube.com/watch?v=${videoSource.videoId}`}
              target="_blank"
              rel="noreferrer"
              className="group inline-flex min-h-11 max-w-full items-center gap-2 border border-border bg-card px-3 text-[0.78rem] text-muted-foreground transition-colors hover:border-primary hover:text-primary"
            >
              <span className="truncate">
                Source lecture ·{" "}
                <strong className="font-semibold text-foreground group-hover:text-primary">
                  {videoSource.channel}
                </strong>
              </span>
              <ExternalLink
                className="size-3.5 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </a>
          )}
        </div>

        <p className="m-0 text-[0.75rem] leading-relaxed text-muted-foreground">
          Everything on this page comes from this section only — not the full video.
        </p>
      </div>
    </div>
  );
}
