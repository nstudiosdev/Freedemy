"use client";

import { useActionState, useId, useState } from "react";

import { createCourseAction } from "@/lib/actions/courses";
import { cn } from "@/lib/utils";

const PLACEHOLDER = "https://www.youtube.com/watch?v=…";

/**
 * The green prompt field. It is the real build entry point: the same server
 * action the rest of the app uses, so Enter either starts a course or says
 * exactly why the link was refused. No mockup message anywhere.
 */
export function BuildForm({ initialUrl = "" }: { initialUrl?: string }) {
  const fieldId = useId();
  const [value, setValue] = useState(initialUrl);
  const [state, formAction, pending] = useActionState(createCourseAction, null);
  const error = state?.error;

  return (
    <fieldset id="paste" className="min-w-0 scroll-mt-24 border border-primary px-3.5 pt-2 pb-3">
      <legend className="px-2 text-[0.7rem] font-bold tracking-[0.14em] text-primary uppercase">
        Paste a lecture link
      </legend>

      {/* No native bubble: Chrome's validation popup is UA-rendered and can't be
          themed, so it lands as a white card with an orange icon on a black
          page. The form carries `required`/`type=url` for the semantics, and
          the server's own message renders below the field in this world's ink. */}
      <form action={formAction} noValidate className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <label htmlFor={fieldId} className="font-bold text-strong">
          › build
        </label>
        <input
          id={fieldId}
          name="url"
          type="url"
          required
          autoComplete="off"
          spellCheck={false}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder={PLACEHOLDER}
          className="h-11 min-w-0 flex-1 basis-[260px] bg-transparent text-strong placeholder:text-muted-foreground"
        />
        <button
          type="submit"
          disabled={pending}
          className="min-h-11 px-2 font-bold text-strong transition-colors hover:text-primary disabled:opacity-50"
        >
          {pending ? "building…" : "enter ↵"}
        </button>
      </form>

      {error || pending ? (
        <div
          role="status"
          aria-live="polite"
          className={cn("mt-1 text-[0.8rem]", error ? "text-danger" : "text-primary")}
        >
          {error ? `✗ ${error}` : "› reading the link…"}
        </div>
      ) : null}
    </fieldset>
  );
}
