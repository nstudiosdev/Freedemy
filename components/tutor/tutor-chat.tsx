"use client";

import { ArrowUp, Loader2, Play } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Markdown } from "@/components/markdown";
import { askTutorAction } from "@/lib/actions/tutor";
import type { TutorMessage } from "@/lib/actions/types";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { formatClock } from "@/lib/format";
import type { KeyTerm } from "@/lib/types";
import { cn } from "@/lib/utils";

export function TutorChat({
  courseSlug,
  lessonId,
  lessonSummary,
  keyTerms,
  initialMessages,
}: {
  courseSlug: string;
  lessonId: string;
  lessonSummary: string;
  keyTerms: KeyTerm[];
  initialMessages: TutorMessage[];
}) {
  const [messages, setMessages] = useState<TutorMessage[]>(initialMessages);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);
  const localId = useRef(0);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [messages, pending]);

  async function send(question: string) {
    const trimmed = question.trim();
    if (!trimmed || pending) return;

    const optimistic: TutorMessage = {
      id: `local-${(localId.current += 1)}`,
      role: "user",
      content: trimmed,
      at: null,
      createdAt: new Date().toISOString(),
    };

    setMessages((current) => [...current, optimistic]);
    setInput("");
    setPending(true);

    try {
      const result = await askTutorAction({ lessonId, question: trimmed });
      if (result.ok) {
        setMessages((current) => [...current, result.message]);
      } else {
        toast.error(result.error);
      }
    } catch {
      toast.error("The tutor could not answer just now.");
    } finally {
      setPending(false);
    }
  }

  const suggestions = [
    keyTerms[0] ? `What does ${keyTerms[0].term} mean here?` : "Explain this section simply",
    "Where would I use this in real code?",
    "Check my understanding of this section",
  ];

  return (
    <div className="grid gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
      {/* What the tutor can see. One panel, two bands — the same grammar as the
          course tabs — instead of two floating cards. */}
      <aside className="flex flex-col gap-3">
        <div className="overflow-hidden rounded-[10px] border border-border bg-card text-card-foreground">
          <div className="border-b border-border px-4 py-3">
            <h2 className="m-0 text-[0.7rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">
              This section
            </h2>
          </div>
          <p className="m-0 px-4 py-3.5 text-[0.85rem] leading-relaxed text-foreground">
            {lessonSummary}
          </p>

          {keyTerms.length > 0 && (
            <div className="border-t border-border px-4 py-3.5">
              <h3 className="m-0 text-[0.7rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">
                Key terms
              </h3>
              <dl className="m-0 mt-3 flex flex-col gap-3">
                {keyTerms.slice(0, 6).map((term) => (
                  <div key={term.term}>
                    <dt className="text-[0.85rem] leading-snug font-bold text-strong">
                      {term.term}
                    </dt>
                    <dd className="m-0 mt-0.5 text-[0.8rem] leading-relaxed text-muted-foreground">
                      {term.definition}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      </aside>

      <div className="flex h-[min(68vh,620px)] min-h-[420px] flex-col overflow-hidden rounded-[10px] border border-border bg-card">
        <div className="flex shrink-0 items-center gap-3 border-b border-border px-4 py-3">
          <div className="min-w-0">
            <p className="m-0 text-[0.85rem] font-semibold text-strong">
              Ask about this assignment
            </p>
            <p className="m-0 text-[0.72rem] text-muted-foreground">
              Answers are grounded in this section&apos;s notes and exercises
            </p>
          </div>
        </div>

        {/* No conversation yet: the whole pane is the invitation, rather than a
            note pinned to the top of an empty scroll box. */}
        {messages.length === 0 ? (
          <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 px-6 py-8 text-center">
            <p className="m-0 max-w-[46ch] text-[0.85rem] leading-relaxed text-muted-foreground">
              I&apos;ve read this section&apos;s notes, quiz and coding tasks. Ask me to explain a
              concept, debug your approach, or quiz you before you submit.
            </p>
            <div className="flex flex-wrap justify-center gap-1.5">
              {suggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => send(suggestion)}
                  className="min-h-9 rounded-[4px] border border-border bg-background px-3 py-1.5 text-[0.72rem] text-muted-foreground transition-colors hover:border-primary hover:text-primary"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <ScrollArea className="h-full min-h-0 flex-1">
            <div className="flex flex-col gap-3 px-4 py-4">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={cn("flex", message.role === "user" ? "justify-end" : "justify-start")}
                >
                  <div
                    className={cn(
                      "max-w-[85%] rounded-[10px] px-3.5 py-2.5 text-[0.85rem] leading-relaxed",
                      message.role === "user"
                        ? "rounded-br-sm bg-primary whitespace-pre-line text-primary-foreground"
                        : "rounded-bl-sm bg-muted text-foreground/90",
                    )}
                  >
                    {message.role === "assistant" ? (
                      <Markdown content={message.content} />
                    ) : (
                      message.content
                    )}

                    {message.role === "assistant" &&
                      message.at !== null &&
                      message.at !== undefined && (
                        <Link
                          href={`/course/${courseSlug}#lesson-${lessonId}`}
                          className="mt-2 flex w-fit items-center gap-1 rounded-[4px] border border-primary/30 px-2 py-0.5 text-[0.68rem] font-bold text-primary transition-colors hover:border-primary hover:bg-primary/10"
                        >
                          <Play className="size-2.5 fill-current" aria-hidden="true" />
                          {formatClock(message.at)}
                        </Link>
                      )}
                  </div>
                </div>
              ))}

              {pending && (
                <div className="flex justify-start">
                  <div className="flex items-center gap-1.5 rounded-[10px] rounded-bl-[2px] bg-muted px-3.5 py-3">
                    <Loader2 className="size-3.5 animate-spin text-muted-foreground" />
                    <span className="text-[0.72rem] text-muted-foreground">Thinking…</span>
                  </div>
                </div>
              )}

              <div ref={endRef} />
            </div>
          </ScrollArea>
        )}

        <div className="flex shrink-0 items-end gap-2 border-t border-border p-3">
          <Textarea
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                void send(input);
              }
            }}
            placeholder="Ask about this section…"
            rows={1}
            className="min-h-10 flex-1 resize-none py-2.5 text-[0.85rem]"
          />
          <Button
            size="icon"
            onClick={() => void send(input)}
            disabled={!input.trim() || pending}
            aria-label="Send question"
            className="size-10 shrink-0 rounded-lg"
          >
            {pending ? <Loader2 className="animate-spin" /> : <ArrowUp />}
          </Button>
        </div>
      </div>
    </div>
  );
}
