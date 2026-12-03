import ProductNavigation from "@/components/ProductNavigation"
import { Suspense } from "react"
import type { Metadata } from "next"

import ExperimentationWorkspace from
  "@/components/ExperimentationWorkspace"

import {
  getExperimentSourceOptions,
  getExperimentSource,
  type ExperimentSource
} from "@/lib/experimentation"

export const metadata: Metadata = {
  title: "Experimentation Intelligence | Oddworks Analytics",
  description:
    "Transform customer signals into structured, human-reviewed experiment proposals."
}

async function ExperimentationContent({
  searchParams
}: {
  searchParams: Promise<{
    kind?: string | string[]
    id?: string | string[]
  }>
}) {
  const params = await searchParams
  const options = getExperimentSourceOptions()

  const sources: ExperimentSource[] = [
    ...options.b2b,
    ...options.b2c
  ].flatMap(option => {
    const source = getExperimentSource(
      option.kind,
      option.id
    )

    return source ? [source] : []
  })

  const defaultKind =
    params.kind === "b2c" ? "b2c" : "b2b"

  const defaultId =
    defaultKind === "b2c" ? "MEM-011" : "northstar"

  const initialSource =
    sources.find(
      source =>
        source.kind === params.kind &&
        source.id === params.id
    ) ??
    sources.find(
      source =>
        source.kind === defaultKind &&
        source.id === defaultId
    ) ??
    sources[0]

  if (!initialSource) {
    return <p className="p-6">No signal sources available.</p>
  }

  return (
        <ExperimentationWorkspace
          key={`${initialSource.kind}:${initialSource.id}`}
          sources={sources}
          initialSource={initialSource}
        />
  )
}

export default function ExperimentationPage({
  searchParams
}: Parameters<typeof ExperimentationContent>[0]) {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-7xl px-6 py-10">

        <ProductNavigation active="experimentation" />

        <header className="mb-8">
          <p className="mb-2 text-sm font-semibold uppercase tracking-[0.18em] text-slate-500">
            Oddworks Analytics · Experimentation Intelligence
          </p>

          <h1 className="text-3xl font-semibold tracking-tight">
            From Signals to Experiments
          </h1>

          <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-600">
            Transform observed customer signals into testable
            hypotheses, appropriate evaluation designs and
            measurable opportunities for human review.
          </p>

          <p className="mt-3 text-xs leading-5 text-slate-500">
            Rules establish the assessment.
            AI supports proposal generation.
            Humans make the decisions.
          </p>
        </header>

        <Suspense
          fallback={
            <section role="status" className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
              Loading experimentation workspace...
            </section>
          }
        >
          <ExperimentationContent
            searchParams={searchParams}
          />
        </Suspense>

        <footer className="mt-8 border-t border-slate-200 pt-5 text-xs leading-5 text-slate-500">
          Synthetic demonstration · AI-assisted decision support ·
          No experiment has been executed · No real customer data
        </footer>

      </div>
    </main>
  )
}
