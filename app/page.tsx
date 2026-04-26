export default function Home() {
  return (
    <main className="flex flex-1 items-center justify-center px-8 py-24">
      <div className="w-full max-w-2xl">
        <div className="mb-12 flex items-center gap-3 text-xs uppercase tracking-[0.2em] text-muted-foreground">
          <span className="h-px w-8 bg-border" />
          Lucid Care
          <span className="h-px w-8 bg-border" />
        </div>

        <h1 className="font-serif text-5xl leading-tight tracking-tight md:text-6xl">
          A learning platform for the people <em className="text-[var(--accent)]">closest to the customer</em>.
        </h1>

        <p className="mt-8 max-w-xl text-base leading-relaxed text-muted-foreground">
          Daily microlearning, scenario-based practice, and a manager heat map across six
          domains of Lucid product knowledge. Built for the Customer Care team.
        </p>

        <div className="mt-12 h-px w-16 bg-border" />

        <p className="mt-8 text-xs uppercase tracking-[0.18em] text-muted-foreground">
          Phase 1 checkpoint &middot; foundation deployed
        </p>
      </div>
    </main>
  );
}
