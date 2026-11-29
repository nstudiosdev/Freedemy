import Link from "next/link";
import { connection } from "next/server";

import { BuildForm } from "@/components/home/build-form";
import { RecentCourses } from "@/components/home/recent-courses";
import { Wordmark } from "@/components/home/wordmark";
import { HeaderLink } from "@/components/header-link";
import { SiteHeader } from "@/components/site-header";
import { getCurrentUser } from "@/lib/auth";
import { listCourseSummaries, type CourseSummary } from "@/lib/db/courses";
import { userDb } from "@/lib/storage/server";

/** Reads the session cookie and the course ledger, so no prerender. */
export const instant = false;

const STAGES = [
  { step: "split", body: "Captions become short sections with timestamps." },
  { step: "learn", body: "Each section gets notes, key terms and a worked example." },
  {
    step: "test",
    body: "Two to four checks per section, with feedback on your answers.",
  },
  { step: "ask", body: "A tutor for that section points you back into the video." },
];

const TRANSCRIPT = [
  { at: "03:58", text: "Every name in a namespace points at an object." },
  {
    at: "04:12",
    text: "Assignment never copies a list. It binds a second name to the same one.",
    marked: true,
  },
  { at: "04:26", text: "So b = a gives you two doors into one room." },
  { at: "04:31", text: "a.append(4) shows up in b as well." },
];

export default async function HomePage({ searchParams }: PageProps<"/">) {
  await connection();
  const user = await getCurrentUser();
  const params = await searchParams;
  const pasted = params.url;
  const initialUrl = typeof pasted === "string" ? pasted : "";

  let userCourses: CourseSummary[] = [];
  if (user) {
    try {
      const db = await userDb();
      userCourses = await listCourseSummaries(db, user.id);
    } catch (error) {
      console.error("[home] failed to list user courses", error);
    }
  }

  return (
    <>
      <SiteHeader
        user={user}
        nav={<HeaderLink href="/dashboard">My courses</HeaderLink>}
        actions={
          <Link
            href="#paste"
            className="hard-shadow inline-flex min-h-11 items-center gap-1 border border-strong/80 bg-primary px-2.5 text-[0.8rem] font-bold text-primary-foreground transition-colors hover:bg-primary-deep sm:px-3"
          >
            <span aria-hidden>+</span> New Course
          </Link>
        }
      />

      <main className="mx-auto flex w-full max-w-[780px] flex-1 flex-col gap-6 px-5 pt-14 pb-16">
        <Wordmark className="block h-auto w-full" />

        <div className="flex flex-col gap-3">
          <h1 className="m-0 mt-3 text-[22px] leading-[1.4] font-bold text-strong">
            Turn a lecture into a course you can pass.
          </h1>
          <div className="flex flex-wrap gap-x-7 gap-y-1">
            <span>one lecture in → one course out</span>
          </div>
          <p className="m-0">
            Paste a YouTube lecture on coding or computer science. Freedemy reads the captions,
            splits it into sections, writes the notes, sets the assignment, and takes you back to
            the second you got it wrong.
          </p>
        </div>

        <BuildForm initialUrl={initialUrl} />

        <RecentCourses entries={userCourses} />

        <fieldset className="m-0 min-w-0 border border-border px-3.5 pt-2 pb-3.5">
          <legend className="px-2 text-strong">
            HOW IT WORKS · ABOUT 2 MIN FOR A 3½-HOUR LECTURE
          </legend>
          <ol className="m-0 flex list-none flex-col gap-2.5 p-0">
            {STAGES.map((stage) => (
              <li key={stage.step} className="flex flex-wrap gap-x-4 gap-y-1">
                <strong className="w-[72px] text-primary">{stage.step}</strong>
                <span className="min-w-0 flex-1 basis-[360px]">{stage.body}</span>
              </li>
            ))}
          </ol>
        </fieldset>

        <fieldset className="m-0 flex min-w-0 flex-col gap-2 border border-accent px-3.5 pt-3 pb-4">
          <legend className="px-2 text-secondary">
            EXAMPLE · LECTURE 04 · FUNCTIONS · 04:31 / 12:10
          </legend>

          {TRANSCRIPT.map((line) =>
            line.marked ? (
              <div
                key={line.at}
                className="flex gap-4 bg-primary px-2 py-0.5 font-bold text-primary-foreground"
              >
                <span className="tabular-nums">{line.at}</span>
                <span>{line.text}</span>
              </div>
            ) : (
              <div key={line.at} className="flex gap-4 px-2">
                <span className="tabular-nums">{line.at}</span>
                <span>{line.text}</span>
              </div>
            ),
          )}

          <div className="term-dashed mt-2 flex flex-wrap justify-between gap-2 px-2 pt-3">
            <span>question 2 of 5 · attempt 2</span>
            <span className="font-bold text-danger-ink">✗ NOT QUITE</span>
          </div>

          <p className="m-0 px-2">
            <strong className="text-strong">You said it copies the list.</strong> It doesn&apos;t:
            both names point at the same object, so{" "}
            <span className="text-strong">a.append(4)</span> shows up in{" "}
            <span className="text-strong">b</span> too.
          </p>
        </fieldset>

        <ul className="m-0 flex list-disc flex-col gap-2 pl-5 marker:text-primary">
          <li>Coding and CS lectures with captions.</li>
          <li>Notes, marks and tutor threads stay on this machine.</li>
        </ul>
      </main>
    </>
  );
}
