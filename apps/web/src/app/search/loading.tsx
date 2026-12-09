/** Shown while /search renders on first visit; later filter changes keep the page and dim the list. */
export default function Loading() {
  return (
    <div className="pt-16 lg:pt-20" aria-busy="true" aria-live="polite">
      <p className="sr-only">Loading homes</p>
      <div className="h-[4.25rem] border-b border-line" />
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,0.82fr)]">
        <div className="px-5 pt-8 sm:px-8 lg:px-12">
          <div className="h-10 w-64 animate-pulse rounded-theme bg-sunken" />
          <div className="mt-3 h-4 w-32 animate-pulse rounded-theme bg-sunken" />
          <div className="mt-8 grid gap-x-8 gap-y-12 sm:grid-cols-2">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i}>
                <div className="aspect-[4/3] animate-pulse rounded-theme bg-sunken" />
                <div className="mt-4 h-6 w-40 animate-pulse rounded-theme bg-sunken" />
                <div className="mt-2 h-4 w-56 animate-pulse rounded-theme bg-sunken" />
              </div>
            ))}
          </div>
        </div>
        <div className="hidden h-[calc(100dvh-9.25rem)] bg-sunken lg:block" />
      </div>
    </div>
  );
}
