import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";

import { BackLink } from "@/components/back-button";
import { HeaderLink } from "@/components/header-link";
import { SiteHeader } from "@/components/site-header";
import { TutorChat } from "@/components/tutor/tutor-chat";
import { requireUser } from "@/lib/auth";
import { getCourseBundle } from "@/lib/db/courses";
import { courseLessons } from "@/lib/course";
import { userDb } from "@/lib/storage/server";
import type { TutorMessage } from "@/lib/actions/types";

export const metadata: Metadata = { title: "Assignment tutor" };
export const instant = false;

export default async function TutorPage({
  params,
  searchParams,
}: PageProps<"/course/[slug]/tutor">) {
  await connection();
  const { slug } = await params;
  const query = await searchParams;
  const user = await requireUser(`/course/${slug}/tutor`);
  const db = await userDb();

  const bundle = await getCourseBundle(db, user.id, slug);
  if (!bundle) notFound();

  const lessons = courseLessons(bundle.course);
  if (bundle.course.status !== "ready" && lessons.length === 0) {
    redirect(`/generating?course=${bundle.course.id ?? ""}`);
  }

  const requested = typeof query.lesson === "string" ? query.lesson : "";
  const lesson = lessons.find((item) => item.id === requested) ?? lessons[0];

  if (!lesson) notFound();

  // Newest 60, reversed below: a long session must show its latest turns,
  // not the first 60 it ever had.
  const { data } = await db
    .from("tutor_messages")
    .select("id,role,content,at_seconds,created_at")
    .eq("user_id", user.id)
    .eq("lesson_id", lesson.id)
    .order("created_at", { ascending: false })
    .limit(60);

  const messages: TutorMessage[] = ((data ?? []) as {
    id: string;
    role: "user" | "assistant";
    content: string;
    at_seconds: number | null;
    created_at: string;
  }[])
    .slice()
    .reverse()
    .map((message) => ({
      id: message.id,
      role: message.role,
      content: message.content,
      at: message.at_seconds,
      createdAt: message.created_at,
    }));

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader
        user={user}
        nav={<HeaderLink href="/dashboard">My courses</HeaderLink>}
      />

      <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-6 sm:px-8">
        {/* The section's identity belongs to the page, not to a sidebar that
            disappears below 1024px — the title and the way back were both
            invisible on a phone. */}
        <div className="mb-6 flex flex-col gap-4">
          <BackLink href={`/course/${slug}#lesson-${lesson.id}`}>
            Back to the section
          </BackLink>

          <div>
            <h1 className="text-[1.35rem] font-semibold tracking-tight">{lesson.title}</h1>
            <p className="mt-1 text-[0.8rem] text-muted-foreground">{bundle.course.title}</p>
          </div>
        </div>

        <TutorChat
          courseSlug={slug}
          lessonId={lesson.id}
          lessonSummary={lesson.summary}
          keyTerms={lesson.keyTerms}
          initialMessages={messages}
        />
      </main>
    </div>
  );
}
