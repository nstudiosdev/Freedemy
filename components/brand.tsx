import Image from "next/image";
import Link from "next/link";

import { cn } from "@/lib/utils";

/**
 * The mortarboard + ribbon F from the brand sheet. The PNG is the trimmed
 * glyph alone (the wordmark in the source file is white, so it is set in type
 * here instead and inherits the text colour).
 */
export function BrandMark({ className }: { className?: string }) {
  return (
    <Image
      src="/freedemy-mark.png"
      alt=""
      width={32}
      height={32}
      priority
      aria-hidden
      className={cn("size-6 shrink-0", className)}
    />
  );
}

/**
 * The wordmark is a printed block: a hairline edge in the strong colour sitting
 * on a hard green cut-out. No radius, no blur — the same block language as the
 * prompt box below it.
 */
export function Brand({ className, href = "/" }: { className?: string; href?: string }) {
  return (
    <Link
      href={href}
      className={cn(
        "hard-shadow-primary inline-flex min-h-11 items-center border border-strong/80 px-3 leading-none font-bold whitespace-nowrap text-strong transition-colors hover:border-primary hover:text-primary",
        className,
      )}
    >
      Freedemy
    </Link>
  );
}
