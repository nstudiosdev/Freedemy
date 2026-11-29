import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";

import { HeaderLink } from "@/components/header-link";
import { ProjectWorkspace } from "@/components/project/project-workspace";
import { SiteHeader } from "@/components/site-header";
import { requireUser } from "@/lib/auth";
import { courseLessons } from "@/lib/course";
import { getCourseBundle } from "@/lib/db/courses";
import { getProjectState } from "@/lib/db/projects";
import { userDb } from "@/lib/storage/server";

export const metadata: Metadata = { title: "Final project" };
export const instant = false;

export default async function ProjectPage({ params }: PageProps<"/course/[slug]/project">) {
  await connection();
  const { slug } = await params;
  const user = await requireUser(`/course/${slug}/project`);
  const db = await userDb();

  const bundle = await getCourseBundle(db, user.id, slug);
  if (!bundle || !bundle.course.id) notFound();

  // A capstone is only meaningful once there is material to build it from.
  if (bundle.course.status !== "ready" && courseLessons(bundle.course).length === 0) {
    redirect(`/generating?course=${bundle.course.id}`);
  }

  const lookup = await getProjectState(db, user.id, bundle.course.id);

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader
        user={user}
        nav={<HeaderLink href="/dashboard">My courses</HeaderLink>}
      />

      <main className="mx-auto w-full max-w-[1100px] flex-1 px-4 py-6 sm:px-8">
        <ProjectWorkspace
          courseId={bundle.course.id}
          courseSlug={slug}
          courseTitle={bundle.course.title}
          lookup={lookup}
        />
      </main>
    </div>
  );
}
