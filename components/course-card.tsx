import { ArrowRight, Clock3, Trophy, TriangleAlert } from "lucide-react";
import Link from "next/link";

import { CourseCover } from "@/components/course-cover";
import { CourseDeleteButton } from "@/components/course-delete-button";
import { Button } from "@/components/ui/button";
import { courseLessons } from "@/lib/course";
import { formatLength } from "@/lib/format";
import type { Course, GradeMap } from "@/lib/types";

export function CourseCard({
  course,
  grades,
  progress,
  projectPassed = false,
  priority = false,
}: {
  course: Course;
  grades: GradeMap;
  progress: number;
  projectPassed?: boolean;
  /** The first row's covers are the dashboard's LCP; load them eagerly. */
  priority?: boolean;
}) {
  const lessons = courseLessons(course);
  const done = lessons.filter((lesson) => grades[lesson.id]).length;
  const nextLesson = lessons.find((lesson) => !grades[lesson.id]) ?? lessons[0];
  const minutes = lessons.reduce((sum, lesson) => sum + (lesson.end - lesson.start), 0);
  const started = done > 0;

  const processing = Boolean(course.status && course.status !== "ready");
  const failed = course.status === "failed";

  // Where the tile goes, and where the CTA goes — the same place, except a
  // course with nothing written yet still opens its progress screen.
  const cardHref = !processing
    ? `/course/${course.slug}#lesson-${nextLesson?.id ?? ""}`
    : !failed && lessons.length > 0
      ? `/course/${course.slug}`
      : `/generating?course=${course.id ?? ""}`;

  return (
    <article className="gradient-border-card group relative flex flex-col overflow-hidden transition-colors hover:border-primary">
      {/* A real overlay rather than a stretched pseudo-element: the whole tile —
          cover, title, facts, progress — opens the course, and Delete sits above
          it on its own layer. It is hidden from assistive tech and out of the
          tab order because the CTA below is the announced, focusable link to
          the same place; this only widens the target for a pointer. */}
      <Link
        href={cardHref}
        aria-hidden="true"
        tabIndex={-1}
        className="absolute inset-0 z-10"
      />

      <div className="relative aspect-video overflow-hidden border-b border-border">
        <CourseCover course={course} className="absolute inset-0" priority={priority} />
        {projectPassed && (
          <span className="absolute top-2.5 left-2.5 flex items-center gap-1 border border-border bg-success px-2 py-0.5 text-[0.65rem] font-bold tracking-wide text-primary-foreground uppercase">
            <Trophy className="size-3" />
            Project complete
          </span>
        )}
        {processing ? (
          <span className="absolute top-2.5 right-2.5 flex items-center gap-1 border border-border bg-warning px-2 py-0.5 text-[0.65rem] font-bold tracking-wide text-primary-foreground uppercase">
            {failed ? <TriangleAlert className="size-3" /> : <Clock3 className="size-3" />}
            {failed ? "Failed" : "Building"}
          </span>
        ) : progress > 0 ? (
          <span className="absolute top-2.5 right-2.5 border border-border bg-card px-2 py-0.5 text-[0.65rem] font-bold tracking-wide tabular-nums text-strong uppercase">
            {progress}%
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-4 p-5">
        <div>
          <h2 className="line-clamp-2 text-[0.95rem] leading-snug font-bold text-strong">
            {course.title}
          </h2>
          <p className="mt-1.5 text-[0.72rem]">
            {processing
              ? (course.stage ?? "Queued")
              : `${course.channel} · ${formatLength(minutes)}`}
          </p>
        </div>

        <div className="mt-auto flex flex-col gap-3">
          <span className="text-[0.72rem] tabular-nums">
            {processing ? `${course.stage ?? "Starting…"}` : `${done} of ${lessons.length} sections`}
          </span>

          <span className="block h-1.5 w-full overflow-hidden bg-muted">
            <span
              className="block h-full bg-primary transition-all duration-500"
              style={{ width: `${processing ? 8 : progress}%` }}
            />
          </span>

          {/* The CTA keeps its own link so keyboard and screen-reader users get
              a named action; z-20 lifts it above the tile overlay. */}
          <div className="relative z-20">
            {processing && !failed && lessons.length > 0 ? (
              // Some sections are already saved, so the course is readable even
              // though the build is still running.
              <Button
                className="h-10 w-full justify-between px-3 text-[0.8rem] group-hover:bg-primary-deep"
                render={<Link href={`/course/${course.slug}`} />}
                nativeButton={false}
              >
                Read {lessons.length} sections
                <ArrowRight className="size-3.5" />
              </Button>
            ) : processing ? (
              <Button
                variant="outlinePrimary"
                className="h-10 w-full justify-between px-3 text-[0.8rem] group-hover:bg-primary group-hover:text-primary-foreground"
                render={<Link href={`/generating?course=${course.id ?? ""}`} />}
                nativeButton={false}
              >
                {failed ? "Open and retry" : "View progress"}
                <ArrowRight className="size-3.5" />
              </Button>
            ) : (
              <Button
                variant={started ? "default" : "outlinePrimary"}
                className={`h-10 w-full justify-between px-3 text-[0.8rem] ${
                  started
                    ? "group-hover:bg-primary-deep"
                    : "group-hover:bg-primary group-hover:text-primary-foreground"
                }`}
                render={<Link href={cardHref} />}
                nativeButton={false}
              >
                {started ? "Continue" : "Start course"}
                <ArrowRight className="size-3.5 transition-transform group-hover/button:translate-x-0.5" />
              </Button>
            )}
          </div>

          <div className="relative z-30">
            <CourseDeleteButton courseId={course.id} title={course.title} />
          </div>
        </div>
      </div>
    </article>
  );
}
