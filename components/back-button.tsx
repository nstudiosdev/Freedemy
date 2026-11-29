import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * The back control, one shape everywhere: a bordered block with the arrow,
 * 44px tall so it meets the same touch target as the other controls. The exam,
 * the tutor, the project and the course used to draw this three different ways.
 */
const backButtonClass =
  "h-11 w-fit gap-2 rounded-[6px] border-border bg-card px-3 text-xs font-bold text-foreground transition-colors hover:border-primary hover:text-primary";

type BackControlProps = {
  children: ReactNode;
  className?: string;
};

/** A back control that leaves the page. */
export function BackLink({ href, children, className }: BackControlProps & { href: string }) {
  return (
    <Button
      variant="outline"
      size="sm"
      className={cn(backButtonClass, className)}
      render={<Link href={href} />}
      nativeButton={false}
    >
      <ArrowLeft className="size-3.5" aria-hidden="true" />
      <span>{children}</span>
    </Button>
  );
}

/** A back control that returns within the page (the exam). */
export function BackButton({
  onClick,
  children,
  className,
}: BackControlProps & { onClick: () => void }) {
  return (
    <Button
      variant="outline"
      size="sm"
      className={cn(backButtonClass, className)}
      onClick={onClick}
    >
      <ArrowLeft className="size-3.5" aria-hidden="true" />
      <span>{children}</span>
    </Button>
  );
}
