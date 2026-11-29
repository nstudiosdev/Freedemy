/**
 * The status bar under every screen: the product's scope on the left, the
 * builder's credit on the right.
 */
export function WatermarkFooter() {
  return (
    <footer className="mt-auto border-t border-border bg-background">
      <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-2 px-4 py-3 text-[0.75rem] text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <p className="m-0 flex items-center gap-2">
          <span aria-hidden="true" className="text-primary">
            ✦
          </span>
          Freedemy is for coding and computer-science lectures only.
        </p>
        <p className="m-0">Built by NStudios</p>
      </div>
    </footer>
  );
}
