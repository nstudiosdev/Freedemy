"use client";

import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Circle,
  Loader2,
  RotateCcw,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { retryCourseAction } from "@/lib/actions/courses";
import { cn } from "@/lib/utils";

type CourseStatus = {
  id: string;
  slug: string;
  title: string;
  status: "queued" | "fetching" | "outlining" | "writing" | "ready" | "failed";
  stage: string;
  error: string | null;
  lessons: number;
  modules: number;
};

const STEPS = [
  {
    id: "transcript",
    label: "Fetching the transcript",
    detail: "Captions, description and video details",
    statuses: ["queued", "fetching"],
  },
  {
    id: "sections",
    label: "Finding the structure",
    detail: "Timestamped topics, then modules and lessons",
    statuses: ["outlining"],
  },
  {
    id: "writing",
    label: "Writing notes and exercises",
    detail: "Notes, quizzes and coding tasks per section",
    statuses: ["writing"],
  },
];

function stepIndex(status: CourseStatus["status"]): number {
  if (status === "queued" || status === "fetching") return 0;
  if (status === "outlining") return 1;
  if (status === "writing") return 2;
  return 3;
}

function progressFor(course: CourseStatus | null): number {
  if (!course) return 4;
  if (course.status === "ready") return 100;

  const written = /Writing\s+(\d+)\s+of\s+(\d+)/i.exec(course.stage);
  if (written) {
    const done = Number(written[1]);
    const total = Math.max(1, Number(written[2]));
    return Math.min(96, 45 + Math.round((done / total) * 50));
  }

  if (course.status === "writing") return 45;
  if (course.status === "outlining") return 32;
  if (course.status === "fetching") return 18;
  return 6;
}

export function GeneratingPipeline({ courseId }: { courseId: string }) {
  const router = useRouter();
  const [course, setCourse] = useState<CourseStatus | null>(null);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);
  // Bumped after a retry so the poller restarts: a "failed" status is treated
  // as terminal by the effect below, and the action redirects to this very
  // URL, so nothing else would ever refresh the view.
  const [retryNonce, setRetryNonce] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let timer: number | undefined;

    async function poll() {
      try {
        const response = await fetch(`/api/courses/${courseId}/status`, {
          cache: "no-store",
        });

        if (!response.ok) {
          if (!cancelled) {
            setFetchError(
              response.status === 404
                ? "That course no longer exists."
                : response.status === 401
                  ? "Your session expired. Sign in again to continue."
                  : "Lost contact with the server — retrying.",
            );
          }
          return;
        }

        const data = (await response.json()) as CourseStatus;
        if (cancelled) return;

        setCourse(data);
        setFetchError(null);

        if (data.status === "ready") {
          window.setTimeout(() => {
            if (!cancelled) router.replace(`/course/${data.slug}`);
          }, 700);
          return;
        }

        if (data.status !== "failed") {
          timer = window.setTimeout(poll, 1_600);
        }
      } catch {
        if (!cancelled) {
          setFetchError("Lost contact with the server — retrying.");
          timer = window.setTimeout(poll, 2_500);
        }
      }
    }

    void poll();

    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
    };
  }, [courseId, router, retryNonce]);

  const failed = course?.status === "failed";
  const active = course ? stepIndex(course.status) : 0;
  const value = progressFor(course);
  const ready = course?.status === "ready";
  const written = course?.lessons ?? 0;
  const modules = course?.modules ?? 0;
  const headline = course?.title?.trim() ? course.title : "Building your course";
  const openable = Boolean(course && course.lessons > 0);

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_330px]">
      <div className="self-start overflow-hidden rounded-[10px] border border-border bg-card text-card-foreground">
        {/* Identity and the number, then the same progress rule the course
            header uses — the bar is the divider, not a widget. */}
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 pt-4 pb-3 sm:px-5">
          <h1 className="m-0 text-base leading-snug font-semibold text-strong">{headline}</h1>
          <span className="text-[0.8rem] font-bold tabular-nums text-strong">{value}%</span>
        </div>

        <div
          role="progressbar"
          aria-label="Course build progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={value}
          aria-valuetext={`${value}%`}
          className="h-0.5 w-full bg-border"
        >
          <div
            className="h-full bg-primary transition-[width] duration-700 ease-out"
            style={{ width: `${value}%` }}
          />
        </div>

        <div className="px-4 py-4 sm:px-5">
          <p className="m-0 text-[0.75rem] text-muted-foreground tabular-nums">
            {course
              ? `${modules} module${modules === 1 ? "" : "s"} · ${written} section${
                  written === 1 ? "" : "s"
                } written`
              : "Waiting for the first update…"}
          </p>

          <ol className="m-0 mt-4 flex list-none flex-col p-0">
            {STEPS.map((item, index) => {
              const complete = !failed && (ready || index < active);
              const running = !failed && index === active;
              const stopped = Boolean(failed) && index === active;

              return (
                <li key={item.id} className="flex items-start gap-3 py-2">
                  <span className="mt-0.5 shrink-0">
                    {complete ? (
                      <CheckCircle2 className="size-4 animate-pop text-primary" />
                    ) : stopped ? (
                      <AlertCircle className="size-4 text-destructive" />
                    ) : running ? (
                      <Loader2 className="size-4 animate-spin text-primary" />
                    ) : (
                      <Circle className="size-4 text-muted-foreground/40" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p
                      className={cn(
                        "m-0 text-[0.85rem] leading-tight font-medium",
                        complete || running ? "text-foreground" : "text-muted-foreground",
                      )}
                    >
                      {item.label}
                    </p>
                    {/* The live stage belongs here, on the step that is doing
                        the work — it used to be printed twice, once under the
                        title and once in this row. The caret marks it as alive. */}
                    <p className="m-0 mt-0.5 text-[0.72rem] text-muted-foreground">
                      {complete ? (
                        "Done"
                      ) : running ? (
                        <>
                          {course?.stage ?? item.detail}
                          <span className="term-caret" />
                        </>
                      ) : (
                        item.detail
                      )}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>

        {(openable || failed) && (
          <div className="border-t border-border px-4 py-3.5 sm:px-5">
            {failed ? (
              <div className="flex flex-col gap-3">
                <p className="m-0 flex items-start gap-2 text-[0.82rem] leading-relaxed text-foreground">
                  <AlertCircle className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden="true" />
                  <span>
                    <strong className="font-bold">The build stopped.</strong>{" "}
                    {course?.error ?? "The transcript could not be processed."}
                  </span>
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    className="h-11 gap-2 px-4 text-[0.82rem]"
                    disabled={retrying}
                    onClick={() => {
                      setRetrying(true);
                      void retryCourseAction(courseId)
                        .catch(() => {
                          // The server may have run anyway — a fresh poll
                          // shows the truth either way.
                        })
                        .finally(() => {
                          setRetrying(false);
                          setRetryNonce((nonce) => nonce + 1);
                        });
                    }}
                  >
                    {retrying ? (
                      <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <RotateCcw className="size-3.5" aria-hidden="true" />
                    )}
                    Try again
                  </Button>
                  <Button
                    variant="outline"
                    className="h-11 px-4 text-[0.82rem]"
                    onClick={() => router.push("/#paste")}
                  >
                    Use a different video
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <Button
                  className="h-11 gap-2 px-4 text-[0.82rem]"
                  onClick={() => router.replace(`/course/${course?.slug ?? ""}`)}
                >
                  {ready ? "Open the course" : "Start reading"}
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Button>
                {!ready && (
                  <p className="m-0 text-[0.75rem] text-muted-foreground">
                    Finished sections are readable now — the rest arrive as they&apos;re written.
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {fetchError && !failed && (
          <div className="border-t border-border px-4 py-3 sm:px-5">
            <p className="m-0 text-[0.78rem] text-warning-ink">{fetchError}</p>
          </div>
        )}
      </div>

      {/* A sketch of the page being written. The rows follow the real section
          count, so it fills in as the build does rather than pulsing forever. */}
      <aside className="hidden lg:block">
        <div className="sticky top-20 overflow-hidden rounded-[10px] border border-border bg-card">
          <p className="m-0 border-b border-border px-4 py-3 text-[0.7rem] font-bold tracking-[0.12em] text-muted-foreground uppercase">
            Building your course page
          </p>
          <div className="p-4" aria-hidden="true">
            <Skeleton className="aspect-video w-full rounded-[6px]" />
            <div className="mt-4 flex flex-col gap-2.5">
              <Skeleton className="h-3 w-4/5" />
              <Skeleton className="h-3 w-3/5" />
            </div>
            <div className="mt-4 flex flex-col gap-2">
              {Array.from({ length: Math.max(3, Math.min(written, 9)) }).map((_, index) => (
                <div key={index} className="flex items-center gap-2">
                  <Skeleton className="size-4 shrink-0 rounded-full" />
                  <Skeleton className="h-2.5 flex-1" />
                </div>
              ))}
            </div>
          </div>
          <p className="m-0 border-t border-border px-4 py-3 text-[0.7rem] leading-relaxed text-muted-foreground">
            The model reads the transcript in windows, then writes each module. Requests are paced
            to stay inside the account&apos;s rate limit, so a long lecture can take a couple of
            minutes.
          </p>
        </div>
      </aside>
    </div>
  );
}
