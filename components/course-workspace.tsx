"use client";

import {
  ArrowUpRight,
  ListTree,
  Loader2,
  Lock,
  Sparkles,
  TriangleAlert,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";

import { AccountControls } from "@/components/account-controls";
import { BackLink } from "@/components/back-button";
import { Brand } from "@/components/brand";
import { ChapterExam } from "@/components/chapter-exam";
import { HeaderLink } from "@/components/header-link";
import { CoursePlayer } from "@/components/course-player";
import { Curriculum } from "@/components/curriculum";
import { AssignmentPanel } from "@/components/panels/assignment-panel";
import { NotesPanel } from "@/components/panels/notes-panel";
import { OverviewPanel } from "@/components/panels/overview-panel";
import { ThemeToggle } from "@/components/theme-toggle";
import { TutorCta } from "@/components/tutor/tutor-cta";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { adjacentLesson, courseLessons } from "@/lib/course";
import { formatLength } from "@/lib/format";
import { computeLocks } from "@/lib/locks";
import type { SettingsView } from "@/lib/settings";
import type { ChapterQuizProgress, Course, GradeMap, GradedLesson, QuizProgressMap } from "@/lib/types";
import { cn } from "@/lib/utils";
import type { YouTubePlayer } from "@/lib/youtube";

const TABS = [
  { value: "overview", label: "Overview" },
  { value: "notes", label: "Notes" },
  { value: "assignment", label: "Assignment" },
  { value: "tutor", label: "Tutor" },
];

export function CourseWorkspace({
  course,
  initialGrades,
  initialQuizzes,
  project,
  userName,
  userEmail,
  settings,
}: {
  course: Course;
  initialGrades: GradeMap;
  /** Chapter-end exam progress. */
  initialQuizzes: QuizProgressMap;
  /** Whether the capstone brief exists, and whether it has been passed. */
  project?: { exists: boolean; passed: boolean };
  /** Signed-in student, so the header can carry the account controls. */
  userName: string;
  userEmail?: string | null;
  settings: SettingsView | null;
}) {
  const lessons = useMemo(() => courseLessons(course), [course]);
  const [activeLessonId, setActiveLessonId] = useState(lessons[0]?.id ?? "");
  const [grades, setGrades] = useState<GradeMap>(() => initialGrades);
  const [quizzes, setQuizzes] = useState<QuizProgressMap>(() => initialQuizzes);
  const [examChapterId, setExamChapterId] = useState<string | null>(null);
  const [tab, setTab] = useState("overview");
  const [autoPlayNext, setAutoPlayNext] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const playerRef = useRef<YouTubePlayer | null>(null);
  /** The block holding the title and the player, so a seek can bring it back. */
  const playerBlockRef = useRef<HTMLDivElement | null>(null);
  const router = useRouter();
  // "Check now" sends the student back to the generating screen — the first
  // screen they saw while the course was loading — which polls live progress
  // and lands on the finished course. The spinner covers the trip.
  const [checking, startChecking] = useTransition();

  // Rigorous study is gone: sections no longer gate one another, so a student
  // can open whatever they need. Chapter exams stay as optional checks.
  const rigorous = false;

  // One set of rules (lib/locks.ts) drives the sidebar, the player's Next
  // button and the exam actions, so they can never disagree about a lock.
  const locks = useMemo(
    () => computeLocks(course, grades, quizzes, rigorous),
    [course, grades, quizzes, rigorous],
  );

  // The course can be opened before the build finishes: sections are saved one
  // at a time. Re-render the server page periodically so newly written sections
  // show up without the student reloading by hand.
  const building = Boolean(course.status && course.status !== "ready" && course.status !== "failed");
  useEffect(() => {
    if (!building) return;
    const timer = window.setInterval(() => router.refresh(), 20_000);
    return () => window.clearInterval(timer);
  }, [building, router]);

  const activeLesson = useMemo(
    () => lessons.find((lesson) => lesson.id === activeLessonId) ?? lessons[0],
    [lessons, activeLessonId],
  );

  const completed = lessons.filter((lesson) => grades[lesson.id]).length;
  const progress = lessons.length === 0 ? 0 : Math.round((completed / lessons.length) * 100);
  const lessonIndex = lessons.findIndex((lesson) => lesson.id === activeLesson?.id);

  const activeChapterIndex = useMemo(() => {
    if (!activeLesson) return -1;
    return course.chapters.findIndex((chapter) =>
      chapter.lessons.some((lesson) => lesson.id === activeLesson.id),
    );
  }, [course, activeLesson]);

  const nextLesson = lessonIndex >= 0 ? lessons[lessonIndex + 1] : undefined;
  // At the end of a chapter whose sections all passed, Next heads for its exam.
  const examAhead =
    activeChapterIndex >= 0 && locks.examState(activeChapterIndex) === "available";
  const hasNext = Boolean(nextLesson && (locks.lessonUnlocked(nextLesson.id) || examAhead));

  const selectLesson = useCallback((lessonId: string) => {
    setExamChapterId(null);
    setActiveLessonId(lessonId);
    setDrawerOpen(false);
    window.history.replaceState(null, "", `#lesson-${lessonId}`);
  }, []);

  const openExam = useCallback((chapterId: string) => {
    setExamChapterId(chapterId);
    setDrawerOpen(false);
  }, []);

  // Deep links like /course/python-fundamentals#lesson-loops
  useEffect(() => {
    const applyHash = () => {
      const id = window.location.hash.replace(/^#lesson-/, "");
      if (id && lessons.some((lesson) => lesson.id === id)) {
        setActiveLessonId(id);
      }
    };
    applyHash();
    window.addEventListener("hashchange", applyHash);
    return () => window.removeEventListener("hashchange", applyHash);
  }, [lessons]);

  const goToLesson = useCallback(
    (direction: -1 | 1) => {
      const target = adjacentLesson(course, activeLessonId, direction);
      if (!target) return;
      if (locks.lessonUnlocked(target.id)) {
        selectLesson(target.id);
        return;
      }
      // Next ran into a sealed section: its chapter's exam is the way through.
      if (direction === 1 && examAhead && activeChapterIndex >= 0) {
        openExam(course.chapters[activeChapterIndex].id);
        return;
      }
      // Select the sealed section anyway: the page swaps the player for its
      // lock screen, so Next (or an automatic section boundary) shows why
      // playback stopped and how to open it instead of a frozen video.
      if (direction === 1) {
        selectLesson(target.id);
      }
    },
    [course, activeLessonId, selectLesson, locks, examAhead, activeChapterIndex, openExam],
  );

  const rewatch = useCallback((at: number) => {
    const player = playerRef.current;
    if (player) {
      player.seekTo(at, true);
      player.playVideo();
    }

    // The seek happens in a frame that may be scrolled away — the panel a
    // student clicks "rewatch" from sits below it. Only move when the player
    // is not already whole on screen, so an in-view click never jumps.
    const block = playerBlockRef.current;
    if (!block) return;
    const rect = block.getBoundingClientRect();
    const headerClearance = 72;
    const inView = rect.top >= headerClearance && rect.bottom <= window.innerHeight;
    if (inView) return;
    block.scrollIntoView({
      block: "center",
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
  }, []);

  const handleGraded = useCallback((lessonId: string, grade: GradedLesson) => {
    setGrades((current) => ({ ...current, [lessonId]: grade }));
  }, []);

  const handleQuiz = useCallback(
    (moduleId: string, quizProgress: ChapterQuizProgress) => {
      setQuizzes((current) => ({ ...current, [moduleId]: quizProgress }));
    },
    [],
  );

  if (!activeLesson) return null;

  const examChapterIndex = examChapterId
    ? course.chapters.findIndex((chapter) => chapter.id === examChapterId)
    : -1;
  const examChapter = examChapterIndex >= 0 ? course.chapters[examChapterIndex] : undefined;

  // A deep link (or a click on a sealed level) shows why the section is shut.
  const viewingLocked = !examChapter && !locks.lessonUnlocked(activeLesson.id);
  const activeChapter =
    activeChapterIndex >= 0 ? course.chapters[activeChapterIndex] : undefined;
  const blockerLesson =
    viewingLocked && activeChapter && locks.chapterUnlocked(activeChapterIndex)
      ? activeChapter.lessons.find((lesson) => !locks.sectionPassed(lesson.id))
      : undefined;
  const firstOpenLesson = lessons.find((lesson) => locks.lessonUnlocked(lesson.id));

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 bg-header transition-colors">
        <div className="mx-auto flex min-h-[64px] w-full max-w-[1400px] items-center justify-between gap-3 px-4 py-2.5 sm:px-8">
          <Brand className="min-w-0 shrink-0" />

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
              <HeaderLink href="/dashboard">My courses</HeaderLink>
            </nav>
            <span
              aria-hidden="true"
              className="mx-0.5 hidden h-6 w-px shrink-0 bg-strong/20 md:block"
            />
            <ThemeToggle />
            <AccountControls
              user={{ name: userName, email: userEmail }}
              settings={settings}
            />
          </div>
        </div>
        {/* The bar's rule is the progress: the green runs from the left edge to
            where the student actually is, so the chrome carries the number
            instead of a bar floating in the middle of the header. */}
        <div
          role="progressbar"
          aria-label="Course progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
          aria-valuetext={`${progress}%`}
          className="h-0.5 w-full bg-border"
        >
          <div
            className="h-full bg-primary transition-[width] duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-5 sm:px-8 lg:py-7">
        {building && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-warning/40 bg-warning-soft px-3 py-2 text-[0.78rem] text-warning-ink">
            <span className="flex items-center gap-1.5">
              <Loader2 className="size-3.5 animate-spin" />
              Still building · {course.stage ?? "Writing sections"} — {lessons.length}{" "}
              {lessons.length === 1 ? "section" : "sections"} ready, the rest arrive here as
              they&apos;re written.
            </span>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 gap-1 px-2 text-[0.75rem] text-warning-ink hover:bg-warning/15"
              disabled={checking}
              onClick={() =>
                startChecking(() => router.push(`/generating?course=${course.id ?? ""}`))
              }
            >
              {checking && <Loader2 className="size-3 animate-spin" />}
              Check now
            </Button>
          </div>
        )}

        {course.status === "failed" && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-[0.78rem] text-destructive">
            <span className="flex items-center gap-1.5">
              <TriangleAlert className="size-3.5" />
              The build stopped — these {lessons.length} sections were saved. The rest never
              finished.
            </span>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-[0.75rem] text-destructive hover:bg-destructive/10"
              render={<Link href={`/generating?course=${course.id ?? ""}`} />}
              nativeButton={false}
            >
              Retry the build
            </Button>
          </div>
        )}

        <div className="grid grid-cols-1 gap-7 lg:grid-cols-[minmax(0,1fr)_352px]">
          <div className="min-w-0">
            {examChapter ? (
              <ChapterExam
                key={examChapter.id}
                chapterIndex={examChapterIndex}
                chapterTitle={examChapter.title}
                moduleId={examChapter.id}
                progress={quizzes[examChapter.id]}
                rigorous={rigorous}
                hasNextChapter={examChapterIndex < course.chapters.length - 1}
                onProgress={handleQuiz}
                onClose={() => setExamChapterId(null)}
                onNextChapter={() => {
                  const nextChapter = course.chapters[examChapterIndex + 1];
                  setExamChapterId(null);
                  if (nextChapter?.lessons[0]) selectLesson(nextChapter.lessons[0].id);
                }}
              />
            ) : viewingLocked ? (
              <LockedLessonPanel
                lessonTitle={activeLesson.title}
                reason={
                  activeChapter && !locks.chapterUnlocked(activeChapterIndex)
                    ? `Chapter ${activeChapterIndex + 1} is sealed. Clear chapter ${activeChapterIndex}'s end exam to open it.`
                    : `Pass the assignment of “${blockerLesson?.title ?? "the previous section"}” (70%) to unlock this section.`
                }
                blockerLabel={
                  blockerLesson
                    ? `Go to “${blockerLesson.title}”`
                    : activeChapter && activeChapterIndex > 0 &&
                        locks.examState(activeChapterIndex - 1) === "available"
                      ? `Take the chapter ${activeChapterIndex} end exam`
                      : undefined
                }
                onBlocker={
                  blockerLesson
                    ? () => selectLesson(blockerLesson.id)
                    : activeChapter &&
                        activeChapterIndex > 0 &&
                        locks.examState(activeChapterIndex - 1) === "available"
                      ? () => openExam(course.chapters[activeChapterIndex - 1].id)
                      : undefined
                }
                backLabel={firstOpenLesson ? "Back to the open section" : "Back"}
                onBack={() => firstOpenLesson && selectLesson(firstOpenLesson.id)}
              />
            ) : (
              <>
            {/* Not sticky on phones: the player is ~38% of the viewport there and panels
                scrolled underneath it, which ate taps. Desktop keeps the in-flow layout. */}
            <div
              ref={playerBlockRef}
              className="relative -mx-4 bg-background px-4 pt-1 pb-3 lg:static lg:mx-0 lg:bg-transparent lg:px-0 lg:pt-0"
            >
              <BackLink href="/" className="mb-3">
                Back to home
              </BackLink>

              <div className="mb-2.5 flex items-baseline justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-primary">
                    Section {lessonIndex + 1} of {lessons.length}
                  </span>
                  <h1 className="truncate text-base font-bold tracking-tight sm:text-lg">
                    {activeLesson.title}
                  </h1>
                </div>
                <div className="hidden shrink-0 text-right sm:block">
                  <p className="truncate text-[0.8rem] font-medium text-foreground">{course.title}</p>
                  <p className="text-[0.7rem] text-muted-foreground">{course.channel}</p>
                </div>
              </div>
              <CoursePlayer
                videoId={activeLesson.videoId ?? course.videoId}
                lesson={activeLesson}
                playerRef={playerRef}
                autoPlayNext={autoPlayNext}
                onAutoPlayNextChange={setAutoPlayNext}
                onPrevious={() => goToLesson(-1)}
                onNext={() => goToLesson(1)}
                hasPrevious={lessonIndex > 0}
                hasNext={hasNext}
              />
            </div>

            <div className="mt-4 flex items-center justify-between gap-3">
              <Tabs value={tab} onValueChange={(value) => setTab(String(value))} className="w-full">
                {/* pb-1.5 gives the key's wall somewhere to land: without it
                    the offset hangs past this rule and the block reads as
                    sitting on top of the strip rather than in it. */}
                <div className="flex flex-col-reverse gap-2 border-b border-border pb-1.5 sm:flex-row sm:items-center sm:justify-between">
                  <TabsList
                    variant="line"
                    className="no-scrollbar w-full justify-start gap-1 overflow-x-auto rounded-none border-b-0 p-0 max-[359px]:grid max-[359px]:grid-cols-2 max-[359px]:gap-x-1 sm:w-auto"
                  >
                    {TABS.map((item) => (
                      <TabsTrigger
                        key={item.value}
                        value={item.value}
                        className="h-11 flex-none px-3 text-[0.82rem] font-medium data-active:font-semibold sm:px-4 sm:text-[0.84rem]"
                      >
                        {item.label}
                      </TabsTrigger>
                    ))}
                  </TabsList>

                  {/* Destinations rather than tabs: they leave this page, so they
                      sit outside the tablist where a screen reader reads them as
                      links, and right-align as the strip's actions. */}
                  <div className="flex items-center gap-2 self-end sm:self-auto">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-11 gap-1.5 px-3 text-xs lg:hidden"
                      onClick={() => setDrawerOpen(true)}
                    >
                      <ListTree className="size-3.5" />
                      Sections
                    </Button>
                    {/* A key, not a plaque: the wall runs straight down so it
                        has a depth to travel into. Hover leans it in, a press
                        sinks it flush and the wall collapses to nothing — the
                        Pop Button's push, in this palette. The wall is the
                        system's edge grey, the one colour that reads against
                        both the green face and either page ground. */}
                    <Link
                      href={`/course/${course.slug}/project`}
                      className="group inline-flex min-h-11 shrink-0 items-center gap-1.5 border border-strong/80 bg-primary px-2.5 text-[0.75rem] font-bold whitespace-nowrap text-primary-foreground shadow-[0_5px_0_0_var(--edge)] transition-all duration-150 ease-out hover:translate-y-[2px] hover:bg-primary-deep hover:shadow-[0_3px_0_0_var(--edge)] active:translate-y-[5px] active:shadow-[0_0_0_0_var(--edge)] motion-reduce:transition-none"
                    >
                      <Sparkles
                        className="size-3.5 transition-transform duration-200 group-hover:scale-110"
                        aria-hidden="true"
                      />
                      <span>Final Project</span>
                      {project?.passed ? (
                        <span className="border border-current px-1 py-px text-[0.62rem] font-bold tracking-[0.1em] uppercase">
                          Passed
                        </span>
                      ) : (
                        <ArrowUpRight
                          className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                          aria-hidden="true"
                        />
                      )}
                    </Link>
                  </div>
                </div>

                <TabsContent value="overview" className="mt-5 animate-fade">
                  <OverviewPanel
                    lesson={activeLesson}
                    onRewatch={rewatch}
                    videoSource={{
                      videoId: activeLesson.videoId ?? course.videoId,
                      channel: course.channel,
                    }}
                  />
                </TabsContent>
                <TabsContent value="notes" className="mt-5 animate-fade">
                  <NotesPanel lesson={activeLesson} />
                </TabsContent>
                <TabsContent value="assignment" className="mt-5 animate-fade">
                  <AssignmentPanel
                    key={activeLesson.id}
                    lesson={activeLesson}
                    tutorHref={`/course/${course.slug}/tutor?lesson=${activeLesson.id}`}
                    onRewatch={rewatch}
                    onGraded={handleGraded}
                    lastGrade={grades[activeLesson.id]}
                  />
                </TabsContent>
                <TabsContent value="tutor" className="mt-5 animate-fade">
                  <TutorCta
                    key={activeLesson.id}
                    href={`/course/${course.slug}/tutor?lesson=${activeLesson.id}`}
                    lessonTitle={activeLesson.title}
                  />
                </TabsContent>
              </Tabs>
            </div>
              </>
            )}
          </div>

          <aside className="hidden lg:block">
            <div className="sticky top-20">
              <div className="overflow-hidden rounded-[10px] bg-card border border-border">
                <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
                  <div>
                    <h2 className="text-[0.85rem] font-semibold">Course content</h2>
                    <p className="text-[0.7rem] text-muted-foreground">
                      {course.chapters.length} chapters · {lessons.length} sections ·{" "}
                      {formatLength(lessons.reduce((sum, l) => sum + (l.end - l.start), 0))}
                    </p>
                  </div>
                  <span className="text-[0.68rem] font-medium tabular-nums text-muted-foreground">
                    <span aria-hidden="true">
                      {completed}/{lessons.length}
                    </span>
                    <span className="sr-only">
                      {completed} of {lessons.length} sections started
                    </span>
                  </span>
                </div>
                <div className="max-h-[calc(100vh-14rem)] overflow-y-auto">
                  <Curriculum
                    course={course}
                    activeLessonId={activeLesson.id}
                    grades={grades}
                    locks={locks}
                    quizzes={quizzes}
                    onSelect={selectLesson}
                    onExam={openExam}
                  />
                </div>
              </div>
            </div>
          </aside>
        </div>
      </main>

      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent side="right" className="w-[88%] max-w-sm gap-0 p-0">
          <SheetHeader className="border-b border-border/80">
            <SheetTitle>Course content</SheetTitle>
            <SheetDescription>
              {completed} of {lessons.length} sections started
            </SheetDescription>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto">
            <Curriculum
              course={course}
              activeLessonId={activeLesson.id}
              grades={grades}
              locks={locks}
              quizzes={quizzes}
              onSelect={selectLesson}
              onExam={openExam}
            />
          </div>
          <div className="border-t border-border/80 p-3 bg-muted/20">
            <Link
              href={`/course/${course.slug}/project`}
              onClick={() => setDrawerOpen(false)}
              className={cn(
                "group flex items-center justify-between gap-3 rounded-[6px] border border-border p-3 transition-colors hover:border-primary",
                project?.passed ? "bg-success" : "bg-card",
              )}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex size-8 shrink-0 items-center justify-center rounded-[4px] border border-border bg-primary text-primary-foreground">
                  <Sparkles className="size-3.5 fill-current" />
                </div>
                <div className="min-w-0 text-left">
                  <span className="block text-[0.8rem] font-semibold text-foreground">
                    Final Capstone Project
                  </span>
                  <span className="block truncate text-[0.68rem] text-muted-foreground">
                    {project?.passed ? "Passed" : "Test complete course knowledge"}
                  </span>
                </div>
              </div>
              <ArrowUpRight className="size-4 shrink-0 text-muted-foreground" />
            </Link>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

/** Why a sealed section is shut, and the one action that opens it. */
function LockedLessonPanel({
  lessonTitle,
  reason,
  blockerLabel,
  onBlocker,
  backLabel,
  onBack,
}: {
  lessonTitle: string;
  reason: string;
  blockerLabel?: string;
  onBlocker?: () => void;
  backLabel: string;
  onBack: () => void;
}) {
  return (
    <div className="flex flex-col items-start gap-4 rounded-[10px] border border-border bg-card p-6">
      <span className="grid size-11 place-items-center rounded-[6px] border border-warning/40 bg-warning-soft text-warning-ink">
        <Lock className="size-5" />
      </span>
      <div>
        <p className="text-[0.68rem] font-semibold uppercase tracking-wider text-muted-foreground">
          Section locked
        </p>
        <h2 className="mt-0.5 text-base font-bold tracking-tight sm:text-lg">{lessonTitle}</h2>
        <p className="mt-1.5 max-w-prose text-[0.85rem] leading-relaxed text-muted-foreground">
          {reason}
        </p>
      </div>
      <div className="flex flex-wrap gap-2.5">
        {blockerLabel && onBlocker && (
          <Button onClick={onBlocker} className="h-10 max-w-64">
            <span className="truncate">{blockerLabel}</span>
          </Button>
        )}
        <Button variant="outline" onClick={onBack} className="h-10">
          {backLabel}
        </Button>
      </div>
    </div>
  );
}
