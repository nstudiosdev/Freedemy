"use client";

import {
  AlertTriangle,
  ArrowRight,
  Check,
  Loader2,
  RotateCcw,
  X,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";

import { BackButton } from "@/components/back-button";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import {
  startChapterQuizAction,
  submitChapterQuizAction,
} from "@/lib/actions/rigorous";
import type {
  ChapterQuizAnswer,
  ChapterQuizQuestion,
  ChapterQuizReview,
} from "@/lib/actions/types";
import { CHAPTER_EXAM_PASS } from "@/lib/locks";
import type { ChapterQuizProgress } from "@/lib/types";
import { cn } from "@/lib/utils";

const LETTERS = ["A", "B", "C", "D"];

type Phase = "intro" | "loading" | "taking" | "grading" | "graded" | "error";

type GradedResult = {
  score: number;
  correct: number;
  total: number;
  bestScore: number;
  attempts: number;
  review: ChapterQuizReview[];
};

const STATUS_TONE = {
  cleared: "border-success/40 bg-success-soft text-success-ink",
  best: "border-warning/40 bg-warning-soft text-warning-ink",
  open: "border-border bg-muted text-foreground",
} as const;

/** A calm status chip in the header band — state in words, not an icon tile. */
function StatusChip({ tone, children }: { tone: keyof typeof STATUS_TONE; children: ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-[3px] border px-2 py-1 text-[0.68rem] font-bold tracking-[0.08em] uppercase",
        STATUS_TONE[tone],
      )}
    >
      {children}
    </span>
  );
}

/**
 * The chapter-end exam, available in every mode. One window, three bands —
 * identity, the paper, the actions — so the intro, the questions and the
 * review all read as the same sitting rather than three different screens.
 *
 * Papers mix multiple choice, a written answer and (when the chapter shows
 * code) a coding task; they are written once on first open and cached
 * server-side, so retakes ask the same paper. A cleared run (>= 80%) opens the
 * next chapter in rigorous study mode; otherwise it simply records the score.
 */
export function ChapterExam({
  chapterIndex,
  chapterTitle,
  moduleId,
  progress,
  rigorous,
  hasNextChapter,
  onProgress,
  onClose,
  onNextChapter,
}: {
  chapterIndex: number;
  chapterTitle: string;
  moduleId: string;
  progress?: ChapterQuizProgress;
  /** Whether a cleared exam gates the next chapter (rigorous study mode). */
  rigorous: boolean;
  hasNextChapter: boolean;
  onProgress: (moduleId: string, progress: ChapterQuizProgress) => void;
  onClose: () => void;
  onNextChapter: () => void;
}) {
  const [phase, setPhase] = useState<Phase>("intro");
  const [questions, setQuestions] = useState<ChapterQuizQuestion[]>([]);
  const [choices, setChoices] = useState<Record<number, number>>({});
  const [texts, setTexts] = useState<Record<number, string>>({});
  const [result, setResult] = useState<GradedResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const answered =
    questions.filter((question, index) =>
      question.kind === "mcq"
        ? choices[index] !== undefined
        : Boolean((texts[index] ?? "").trim()),
    ).length;
  const canSubmit = questions.length > 0 && answered === questions.length;

  async function begin() {
    setPhase("loading");
    setError(null);

    const response = await startChapterQuizAction(moduleId);
    if (!response.ok) {
      setError(response.error);
      setPhase("error");
      return;
    }
    setQuestions(response.questions);
    setChoices({});
    setTexts({});
    setResult(null);
    setPhase("taking");
  }

  async function submit() {
    if (!canSubmit) return;
    setPhase("grading");

    const answers: ChapterQuizAnswer[] = questions.map((question, index) =>
      question.kind === "mcq"
        ? { choice: choices[index] ?? -1 }
        : { text: texts[index] ?? "" },
    );
    const response = await submitChapterQuizAction(moduleId, answers);

    if (!response.ok) {
      setError(response.error);
      setPhase("error");
      return;
    }

    setResult({
      score: response.score,
      correct: response.correct,
      total: response.total,
      bestScore: response.bestScore,
      attempts: response.attempts,
      review: response.review,
    });
    setPhase("graded");
    onProgress(moduleId, {
      bestScore: response.bestScore,
      attempts: response.attempts,
      passed: response.bestScore >= CHAPTER_EXAM_PASS,
    });

    if (response.score >= CHAPTER_EXAM_PASS) {
      toast.success(`Chapter cleared — ${response.score}%`);
    } else {
      toast(`${response.score}% — you need ${CHAPTER_EXAM_PASS}%. Retake any time.`);
    }
  }

  function retake() {
    setChoices({});
    setTexts({});
    setResult(null);
    setError(null);
    setPhase("taking");
  }

  const thisRunCleared = (result?.score ?? 0) >= CHAPTER_EXAM_PASS;
  // The pass is per chapter, not per sitting: a later retake below the mark
  // must not take a cleared chapter back.
  const passed = result ? result.bestScore >= CHAPTER_EXAM_PASS : Boolean(progress?.passed);
  const attempted = Boolean(result || (progress?.attempts ?? 0) > 0);
  const best = result?.bestScore ?? progress?.bestScore ?? 0;

  let verdict = "";
  if (result) {
    if (passed && thisRunCleared) {
      verdict = rigorous
        ? hasNextChapter
          ? "Chapter cleared — the next chapter is open."
          : "Chapter cleared — every chapter of this course is now open."
        : "Chapter cleared — this chapter's exam is passed.";
    } else if (passed) {
      verdict = `Already cleared on an earlier attempt (best ${result.bestScore}%). This run scored ${result.score}%, but the pass stands.`;
    } else {
      verdict = "Not cleared yet. Read the review below and retake it — attempts are unlimited.";
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <BackButton onClick={onClose}>Back to the section</BackButton>

      <div className="overflow-hidden rounded-[10px] border border-border bg-card text-card-foreground">
        {/* Identity: the chapter, what kind of sitting this is, and its state. */}
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 px-4 pt-4 pb-3 sm:px-5">
          <div className="min-w-0">
            <h2 className="m-0 text-lg leading-snug font-semibold tracking-tight text-strong">
              {chapterTitle}
            </h2>
            <p className="m-0 mt-1 text-[0.78rem] text-muted-foreground">
              Chapter {chapterIndex + 1} end exam · 5 questions · {CHAPTER_EXAM_PASS}% to pass
              {rigorous ? " · opens the next chapter" : ""}
            </p>
          </div>

          {phase === "taking" || phase === "grading" ? (
            <p className="m-0 shrink-0 text-[0.72rem] font-medium tabular-nums text-muted-foreground">
              {phase === "grading" ? "Grading…" : `${answered} of ${questions.length} answered`}
            </p>
          ) : (
            <StatusChip tone={passed ? "cleared" : attempted ? "best" : "open"}>
              {passed ? "Cleared" : attempted ? `Best ${best}%` : "Not started"}
            </StatusChip>
          )}
        </div>

        {(phase === "intro" || phase === "error") && (
          <>
            <div className="border-t border-border px-4 py-4 sm:px-5">
              <p className="m-0 max-w-[72ch] text-[0.92rem] leading-relaxed text-foreground">
                This exam covers everything the chapter taught. The paper is written once from
                this chapter&apos;s notes, so a retake asks the same five questions. Below the pass
                mark, read the feedback and retake it as often as you like.
              </p>
              {error && (
                <p
                  role="alert"
                  className="mt-3 flex items-start gap-2 rounded-[6px] border border-danger/30 bg-danger-soft px-3 py-2 text-[0.8rem] leading-relaxed text-danger-ink"
                >
                  <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                  {error}
                </p>
              )}
            </div>
            <div className="border-t border-border px-4 py-3.5 sm:px-5">
              <Button onClick={begin} className="h-11 min-w-36 gap-1.5">
                {phase === "error"
                  ? "Try again"
                  : progress?.attempts
                    ? "Retake the exam"
                    : "Begin exam"}
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Button>
            </div>
          </>
        )}

        {phase === "loading" && (
          <div className="flex items-center gap-3 border-t border-border px-4 py-5 text-[0.85rem] text-muted-foreground sm:px-5">
            <Loader2 className="size-4 animate-spin text-primary" aria-hidden="true" />
            Preparing the exam from this chapter&apos;s notes…
          </div>
        )}

        {(phase === "taking" || phase === "grading") && (
          <>
            <ol className="m-0 list-none border-t border-border p-0">
              {questions.map((question, index) => {
                if (question.kind === "mcq") {
                  const picked = choices[index];

                  return (
                    <li
                      key={question.id}
                      className={cn("px-4 py-4 sm:px-5", index > 0 && "border-t border-border")}
                    >
                      <div className="flex items-start gap-3">
                        <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-[3px] bg-muted text-[0.7rem] font-bold tabular-nums text-strong">
                          {index + 1}
                        </span>
                        <p className="m-0 text-[0.92rem] leading-snug font-medium text-strong">
                          {question.prompt}
                        </p>
                      </div>

                      <div className="mt-3 grid gap-2">
                        {question.options.map((option, optionIndex) => {
                          const selected = picked === optionIndex;

                          return (
                            <button
                              key={`${question.id}-${optionIndex}`}
                              type="button"
                              disabled={phase === "grading"}
                              aria-pressed={selected}
                              onClick={() =>
                                setChoices((current) => ({ ...current, [index]: optionIndex }))
                              }
                              className={cn(
                                "flex min-h-11 w-full items-center gap-3 rounded-[6px] border px-3 py-2.5 text-left text-[0.85rem] transition-colors disabled:cursor-default",
                                selected
                                  ? "border-primary bg-accent-soft text-strong"
                                  : "border-border bg-card hover:border-primary/40 hover:bg-accent-soft/60",
                              )}
                            >
                              <span
                                className={cn(
                                  "grid size-6 shrink-0 place-items-center rounded-[3px] border text-[0.68rem] font-semibold",
                                  selected
                                    ? "border-primary/40 bg-primary text-primary-foreground"
                                    : "border-border text-muted-foreground",
                                )}
                              >
                                {LETTERS[optionIndex]}
                              </span>
                              <span className="leading-snug">{option}</span>
                            </button>
                          );
                        })}
                      </div>
                    </li>
                  );
                }

                const value = texts[index] ?? "";

                return (
                  <li
                    key={question.id}
                    className={cn("px-4 py-4 sm:px-5", index > 0 && "border-t border-border")}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-[3px] bg-muted text-[0.7rem] font-bold tabular-nums text-strong">
                          {index + 1}
                        </span>
                        <p className="m-0 text-[0.92rem] leading-snug font-medium text-strong">
                          {question.prompt}
                        </p>
                      </div>
                      <span className="shrink-0 text-[0.62rem] font-bold tracking-[0.1em] text-muted-foreground uppercase">
                        [ {question.kind === "short" ? "written" : question.language} ]
                      </span>
                    </div>

                    <Textarea
                      value={value}
                      disabled={phase === "grading"}
                      onChange={(event) =>
                        setTexts((current) => ({ ...current, [index]: event.target.value }))
                      }
                      rows={question.kind === "code" ? 7 : 3}
                      spellCheck={question.kind !== "code"}
                      placeholder={
                        question.kind === "short"
                          ? "Write your answer in your own words…"
                          : `Write your ${question.language} here…`
                      }
                      className={cn(
                        "mt-3 text-[0.85rem]",
                        question.kind === "code" && "font-mono text-[0.78rem]",
                      )}
                    />
                  </li>
                );
              })}
            </ol>

            <div className="flex flex-wrap items-center gap-3 border-t border-border px-4 py-3.5 sm:px-5">
              <Button
                onClick={submit}
                disabled={!canSubmit || phase === "grading"}
                className="h-11 min-w-32 gap-1.5"
              >
                {phase === "grading" ? (
                  <>
                    <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                    Grading
                  </>
                ) : (
                  "Submit exam"
                )}
              </Button>
              {!canSubmit && (
                <p className="m-0 text-[0.75rem] text-muted-foreground">
                  Answer all {questions.length} questions to submit.
                </p>
              )}
            </div>
          </>
        )}

        {phase === "graded" && result && (
          <>
            <div
              className={cn(
                "border-t border-border px-4 py-4 sm:px-5",
                passed ? "bg-success-soft/50" : "bg-warning-soft/50",
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
                <p className="m-0 text-3xl leading-none font-bold tabular-nums text-strong">
                  {result.score}%
                </p>
                <p className="m-0 text-[0.75rem] tabular-nums text-muted-foreground">
                  {result.correct} of {result.total} correct · best {result.bestScore}% · need{" "}
                  {CHAPTER_EXAM_PASS}%
                </p>
              </div>
              <Progress value={result.score} className="mt-3" />
              <p
                className={cn(
                  "m-0 mt-2.5 text-[0.82rem] leading-relaxed",
                  passed ? "text-success-ink" : "text-warning-ink",
                )}
              >
                {verdict}
              </p>
            </div>

            <ol className="m-0 list-none border-t border-border p-0">
              {questions.map((question, index) => {
                const review = result.review[index];
                const correct = review
                  ? review.kind === "mcq"
                    ? review.picked !== null && review.picked === review.answer
                    : review.correct
                  : false;
                const isCode = question.kind === "code";

                return (
                  <li
                    key={question.id}
                    className={cn("px-4 py-4 sm:px-5", index > 0 && "border-t border-border")}
                  >
                    <div className="flex items-start gap-3">
                      <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-[3px] bg-muted text-[0.7rem] font-bold tabular-nums text-strong">
                        {index + 1}
                      </span>
                      <p className="m-0 text-[0.92rem] leading-snug font-medium text-strong">
                        {question.prompt}
                      </p>
                      <span
                        className={cn(
                          "ml-auto grid size-5 shrink-0 place-items-center rounded-[3px] text-primary-foreground",
                          correct ? "bg-success" : "bg-danger",
                        )}
                      >
                        {correct ? (
                          <Check className="size-3" aria-hidden="true" />
                        ) : (
                          <X className="size-3" aria-hidden="true" />
                        )}
                        <span className="sr-only">{correct ? "Correct" : "Incorrect"}</span>
                      </span>
                    </div>

                    {question.kind === "mcq" && review?.kind === "mcq" && (
                      <div className="mt-3 grid gap-1.5">
                        {question.options.map((option, optionIndex) => {
                          const isAnswer = review.answer === optionIndex;
                          const isPick = review.picked === optionIndex;

                          return (
                            <span
                              key={`${question.id}-${optionIndex}`}
                              className={cn(
                                "flex items-center gap-2.5 rounded-[6px] border px-3 py-2 text-[0.82rem] leading-snug",
                                isAnswer
                                  ? "border-success/40 bg-success-soft text-success-ink"
                                  : isPick
                                    ? "border-danger/40 bg-danger-soft text-danger-ink"
                                    : "border-border/70 text-muted-foreground",
                              )}
                            >
                              <span className="font-semibold">{LETTERS[optionIndex]}</span>
                              {option}
                              {isPick && !isAnswer && (
                                <span className="ml-auto text-[0.64rem] font-bold tracking-[0.08em] uppercase">
                                  Your pick
                                </span>
                              )}
                              {isAnswer && (
                                <span className="ml-auto text-[0.64rem] font-bold tracking-[0.08em] uppercase">
                                  Answer
                                </span>
                              )}
                            </span>
                          );
                        })}
                      </div>
                    )}

                    {review && review.kind !== "mcq" && (
                      <>
                        <div className="mt-3 divide-y divide-border border-y border-border">
                          <div className="py-2.5">
                            <p className="m-0 text-[0.62rem] font-bold tracking-[0.1em] text-muted-foreground uppercase">
                              Your {isCode ? "code" : "answer"}
                            </p>
                            <p
                              className={cn(
                                "m-0 mt-1 text-[0.8rem] leading-relaxed whitespace-pre-wrap",
                                review.correct ? "text-success-ink" : "text-danger-ink",
                                isCode && "font-mono text-[0.74rem]",
                              )}
                            >
                              {review.submitted || "(empty)"}
                            </p>
                          </div>
                          <div className="py-2.5">
                            <p className="m-0 text-[0.62rem] font-bold tracking-[0.1em] text-muted-foreground uppercase">
                              {isCode ? "Reference solution" : "Model answer"}
                            </p>
                            <p
                              className={cn(
                                "m-0 mt-1 text-[0.8rem] leading-relaxed whitespace-pre-wrap text-success-ink",
                                isCode && "font-mono text-[0.74rem]",
                              )}
                            >
                              {review.answer}
                            </p>
                          </div>
                        </div>

                        {review.feedback && (
                          <p className="m-0 mt-2.5 text-[0.78rem] leading-relaxed text-muted-foreground">
                            {review.feedback}
                          </p>
                        )}
                      </>
                    )}

                    {review?.explanation && (
                      <p className="m-0 mt-3 border-t border-border pt-2.5 text-[0.78rem] leading-relaxed text-muted-foreground">
                        {review.explanation}
                      </p>
                    )}
                  </li>
                );
              })}
            </ol>

            <div className="flex flex-wrap items-center gap-3 border-t border-border px-4 py-3.5 sm:px-5">
              {passed ? (
                <Button onClick={onNextChapter} className="h-11 gap-1.5">
                  {hasNextChapter
                    ? `Continue to chapter ${chapterIndex + 2}`
                    : "Back to the course"}
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Button>
              ) : (
                <Button onClick={retake} variant="outline" className="h-11 gap-1.5">
                  <RotateCcw className="size-3.5" aria-hidden="true" />
                  Retake the exam
                </Button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
