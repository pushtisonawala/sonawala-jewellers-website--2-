export default function Loading() {
  return (
    <main className="mx-auto max-w-7xl px-4 py-10 lg:px-6" aria-busy="true" aria-label="Loading jewellery">
      <div className="mb-8 h-9 w-52 rounded-md bg-low" />
      <div className="grid grid-cols-2 gap-x-3 gap-y-8 lg:grid-cols-4 lg:gap-6">{Array.from({ length: 8 }, (_, i) => <div key={i}><div className="aspect-square rounded-md bg-gulabi-soft" /><div className="mt-3 h-4 w-3/4 rounded-sm bg-low" /><div className="mt-2 h-4 w-1/3 rounded-sm bg-low" /></div>)}</div>
    </main>
  );
}
