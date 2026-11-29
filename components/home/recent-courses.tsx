import Link from "next/link";

import { courseLessons } from "@/lib/course";
import { formatLength } from "@/lib/format";
import type { CourseSummary } from "@/lib/db/courses";

/**
 * Recent courses as terminal rows: purple rule, white title, one line of
 * machine facts and the real progress. Hidden entirely when there is nothing
 * to list.
 */
export function RecentCourses({ entries }: { entries: CourseSummary[] }) {
  if (entries.length === 0) return null;

  return (
    <section aria-labelledby="recent" className="flex flex-col gap-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="recent" className="text-[0.875rem] font-bold text-strong">
          <span aria-hidden className="text-primary">
            ›{" "}
          </span>
          recent courses
        </h2>
        <Link
          href="/dashboard"
          className="hard-shadow inline-flex min-h-11 items-center border border-strong/80 bg-primary px-3 text-[0.8rem] font-bold text-primary-foreground transition-colors hover:bg-primary-deep"
        >
          all courses ↗
        </Link>
      </div>

      {entries.map(({ course, grades }) => {
        const lessons = courseLessons(course);
        const done = lessons.filter((lesson) => grades[lesson.id]).length;
        const minutes = lessons.reduce((sum, lesson) => sum + (lesson.end - lesson.start), 0);
        const building = Boolean(course.status && course.status !== "ready");
        const failed = course.status === "failed";

        return (
          <Link
            key={course.slug}
            href={`/course/${course.slug}`}
            className="group flex w-full flex-wrap items-center gap-x-5 gap-y-1 border border-accent px-3.5 py-3 text-left transition-colors hover:border-primary hover:bg-primary/5"
          >
            <span className="flex min-w-0 flex-1 basis-[360px] flex-col">
              <strong className="truncate font-bold text-strong transition-colors group-hover:text-primary">
                {course.title}
              </strong>
              <span className="text-[13px]">
                {building
                  ? (course.stage ?? "Queued")
                  : `${course.channel} · ${formatLength(minutes)}`}
              </span>
            </span>
            <span className="text-[13px] tabular-nums">
              {building && failed ? "[failed] " : ""}
              {done}/{lessons.length}
            </span>
            <span className="font-bold text-primary">
              {building ? "open" : done > 0 ? "continue" : "start"} ↵
            </span>
          </Link>
        );
      })}
    </section>
  );
}
