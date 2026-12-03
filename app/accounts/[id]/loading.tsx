import ProductNavigation from "@/components/ProductNavigation"

export default function Loading() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-5xl px-6 py-10">

        <ProductNavigation active="health" />

        <div
          role="status"
          className="space-y-6"
        >
          <p className="text-sm text-slate-500">
            Loading account details...
          </p>

          <div className="h-10 w-64 animate-pulse rounded-lg bg-slate-200" />

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map(item => (
              <div
                key={item}
                className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white"
              />
            ))}
          </div>

          <div className="h-48 animate-pulse rounded-xl border border-slate-200 bg-white" />

        </div>
      </div>
    </main>
  )
}
