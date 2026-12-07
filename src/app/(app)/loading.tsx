/** Skeleton shown while a signed-in page loads. The pulse is skipped under reduced motion. */
export default function Loading() {
  const block = "rounded-2xl bg-black/[0.05] motion-safe:animate-pulse";
  return (
    <div className="grid gap-6" role="status" aria-label="Loading">
      <div className="grid gap-2">
        <div className={`${block} h-9 w-64 rounded-xl`} />
        <div className={`${block} h-4 w-48 rounded-lg`} />
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className={`${block} h-28`} />
        ))}
      </div>
      <div className={`${block} h-72`} />
    </div>
  );
}
