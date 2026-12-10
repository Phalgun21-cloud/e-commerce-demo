export function InfoPage({ title, legal = false, children }: { title: string; legal?: boolean; children: React.ReactNode }) {
  return (
    <article className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <h1 className="text-4xl sm:text-5xl">{title}</h1>
      {legal && <p className="mt-4 border border-line bg-linen p-3 text-sm">Demo content. This text must be reviewed by the business and a legal professional before the store goes live.</p>}
      <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-ink/90 [&_h2]:mt-8 [&_h2]:text-2xl [&_ul]:list-disc [&_ul]:pl-5">{children}</div>
    </article>
  );
}
