import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { GeneratingPipeline } from "@/components/generating/generating-pipeline";
import { HeaderLink } from "@/components/header-link";
import { SiteHeader } from "@/components/site-header";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Generating your course",
};
export const instant = false;

export default async function GeneratingPage({ searchParams }: PageProps<"/generating">) {
  await connection();
  const user = await requireUser("/generating");
  const params = await searchParams;
  const courseId = typeof params.course === "string" ? params.course : "";

  if (!courseId) {
    redirect("/#paste");
  }

  return (
    <>
      <SiteHeader
        user={user}
        nav={<HeaderLink href="/dashboard">My courses</HeaderLink>}
      />

      <main className="mx-auto w-full max-w-[1080px] flex-1 px-4 py-8 sm:px-8 lg:py-12">
        <GeneratingPipeline courseId={courseId} />
      </main>
    </>
  );
}
