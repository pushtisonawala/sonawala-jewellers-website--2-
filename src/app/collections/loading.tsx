export default function Loading() {
  return (
    <main className="mx-auto max-w-7xl px-4 py-8 lg:px-6" aria-busy="true" aria-label="Loading jewellery">
      <div className="mb-6 h-10 w-72 rounded-full bg-low" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:gap-4">{Array.from({ length: 6 }, (_, i) => <div key={i} className="rounded-lg border border-line bg-bright p-3"><div className="aspect-square rounded-md bg-low" /><div className="mt-3 h-4 w-3/4 rounded-full bg-low" /><div className="mt-2 h-4 w-1/3 rounded-full bg-low" /></div>)}</div>
    </main>
  );
}
