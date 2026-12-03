"use client"

import { useState } from "react"
import Link from "next/link"

import {
  approachLabels,
  evaluationApproaches,
  type EvaluationApproach,
  isExperimentProposal,
  type ExperimentSource,
  type ExperimentProposal,
  type ProposalTextField,
  type SourceKind
} from "@/lib/experimentation"

type WorkspaceProps = {
  sources: ExperimentSource[]
  initialSource: ExperimentSource
}

type ReviewStatus =
  | "pending"
  | "accepted"
  | "revision"
  | "rejected"

const reviewLabels: Record<ReviewStatus, string> = {
  pending: "Awaiting human review",
  accepted: "Accepted for further planning",
  revision: "Needs revision",
  rejected: "Rejected"
}

const reviewStyles: Record<ReviewStatus, {
  panel: string
  active: string
  idle: string
}> = {
  pending: {
    panel: "bg-slate-50 text-slate-800",
    active: "",
    idle: ""
  },
  accepted: {
    panel: "bg-emerald-50 text-emerald-800",
    active: "border-emerald-700 bg-emerald-700 text-white",
    idle: "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
  },
  revision: {
    panel: "bg-amber-50 text-amber-800",
    active: "border-amber-600 bg-amber-600 text-white",
    idle: "border-amber-200 text-amber-700 hover:bg-amber-50"
  },
  rejected: {
    panel: "bg-red-50 text-red-800",
    active: "border-red-700 bg-red-700 text-white",
    idle: "border-red-200 text-red-700 hover:bg-red-50"
  }
}

const reviewActions = [
  { value: "accepted", label: "Accept draft", icon: "✓" },
  { value: "revision", label: "Needs revision", icon: "↻" },
  { value: "rejected", label: "Reject", icon: "×" }
] as const

const proposalGroups: {
  title: string
  fields: [ProposalTextField, string][]
}[] = [
  {
    title: "Problem & Opportunity",
    fields: [
      ["problemStatement", "Problem Statement"],
      ["opportunity", "Opportunity"]
    ]
  },
  {
    title: "Hypothesis & Audience",
    fields: [
      ["hypothesis", "Testable Hypothesis"],
      ["targetAudience", "Target Audience"],
      ["eligibility", "Eligibility Criteria"]
    ]
  },
  {
    title: "Evaluation Design",
    fields: [
      ["intervention", "Proposed Action"],
      ["evaluationDesign", "Evaluation Approach"],
      ["control", "Control / Comparison"],
      ["treatment", "Treatment"]
    ]
  },
  {
    title: "Measurement & Decision",
    fields: [
      ["primaryMetric", "Primary Metric / Outcome"],
      ["secondaryMetrics", "Secondary Metrics"],
      ["evaluationPeriod", "Evaluation Period"],
      ["guardrails", "Guardrails"],
      ["decisionCriteria", "Decision Criteria"]
    ]
  },
  {
    title: "Critical Review",
    fields: [
      ["assumptions", "Assumptions"],
      ["limitations", "Limitations"],
      ["openQuestions", "Open Questions"]
    ]
  }
]

function sourceKey(source: ExperimentSource) {
  return `${source.kind}:${source.id}`
}

function getSourceLink(source: ExperimentSource) {
  return source.kind === "b2b"
    ? `/accounts/${source.id}`
    : `/behaviour/${source.id}`
}

function getStatusStyle(status: string) {
  if (
    status === "HIGH RISK" ||
    status === "At Risk"
  ) {
    return "bg-red-100 text-red-700"
  }

  if (
    status === "MEDIUM RISK" ||
    status === "Declining"
  ) {
    return "bg-amber-100 text-amber-700"
  }

  return "bg-emerald-100 text-emerald-700"
}


const iconPaths = {
  activity: [
    "M3 12h4l3-7 4 14 3-7h4"
  ],
  trend: [
    "m3 17 6-6 4 4 8-8",
    "M15 7h6v6"
  ],
  bulb: [
    "M9 18h6",
    "M10 22h4",
    "M9 15a6 6 0 1 1 6 0v3H9z"
  ],
  flask: [
    "M9 3h6",
    "M10 3v7L4 20a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1l-6-10V3",
    "M7 16h10"
  ],
  chart: [
    "M3 3v18h18",
    "M8 16v-4",
    "M13 16V8",
    "M18 16V5"
  ],
  shield: [
    "m12 3 8 4v5c0 5-4 8-8 10-4-2-8-5-8-10V7z",
    "M12 8v5",
    "M12 16h.01"
  ],
  arrow: [
    "M4 12h16",
    "m14 6 6 6-6 6"
  ],
  users: [
    "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2",
    "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8",
    "M22 21v-2a4 4 0 0 0-3-4",
    "M16 3a4 4 0 0 1 0 8"
  ],
  clock: [
    "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20",
    "M12 6v6l4 2"
  ],
  check: [
    "m5 12 4 4L19 6"
  ],
  layers: [
    "m12 3 10 5-10 5L2 8z",
    "m2 12 10 5 10-5",
    "m2 16 10 5 10-5"
  ],
  info: [
    "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20",
    "M12 11v6",
    "M12 7h.01"
  ]
} as const

type IconName = keyof typeof iconPaths

function ProposalIcon({
  name,
  className = "text-slate-500"
}: {
  name: IconName
  className?: string
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={"h-[18px] w-[18px] shrink-0 " + className}
    >
      {iconPaths[name].map((path, index) => (
        <path key={index} d={path} />
      ))}
    </svg>
  )
}

const groupIcons: IconName[] = [
  "activity",
  "bulb",
  "flask",
  "chart",
  "shield"
]

const groupTones = [
  "text-slate-600",
  "text-indigo-700",
  "text-indigo-700",
  "text-teal-700",
  "text-amber-700"
]

function evidenceTone(
  observation: ExperimentSource["observations"][number]
) {
  const number = Number.parseFloat(observation.value)
  const label = observation.label

  if (label === "Health Score") {
    return number < 55
      ? "text-red-700"
      : number < 75
        ? "text-amber-700"
        : "text-emerald-700"
  }

  if (
    label === "Seat Utilisation" ||
    label === "Workflow Adoption"
  ) {
    return number < 50
      ? "text-red-700"
      : number < 70
        ? "text-amber-700"
        : "text-emerald-700"
  }

  if (label === "Usage Trend") {
    return number < -10
      ? "text-red-700"
      : number < 0
        ? "text-amber-700"
        : "text-emerald-700"
  }

  if (label.includes("vs Baseline")) {
    return number <= -50
      ? "text-red-700"
      : number <= -20
        ? "text-amber-700"
        : "text-slate-700"
  }

  if (label === "Critical Support Tickets") {
    return number > 0
      ? "text-red-700"
      : "text-emerald-700"
  }

  if (label === "Open Support Tickets") {
    return number >= 5
      ? "text-red-700"
      : number >= 3
        ? "text-amber-700"
        : "text-slate-900"
  }

  if (label === "Days to Renewal") {
    return number < 30
      ? "text-red-700"
      : number <= 60
        ? "text-amber-700"
        : "text-slate-900"
  }

  if (label === "First Warning") {
    return observation.value === "No warning"
      ? "text-emerald-700"
      : "text-amber-700"
  }

  if (label === "Routine Status") {
    return observation.value === "At Risk"
      ? "text-red-700"
      : observation.value === "Declining"
        ? "text-amber-700"
        : "text-emerald-700"
  }

  return "text-slate-900"
}

type FieldVisual = {
  icon: IconName
  tone: string
  card: string
}

function fieldVisual(
  field: ProposalTextField,
  source: ExperimentSource
): FieldVisual {

  const neutral: FieldVisual = {
    icon: "info",
    tone: "text-slate-500",
    card: "border-slate-200 bg-white"
  }

  if (field === "problemStatement") {
    if (
      source.status === "HIGH RISK" ||
      source.status === "At Risk"
    ) {
      return {
        icon: "activity",
        tone: "text-red-700",
        card: "border-red-200 bg-red-50/40"
      }
    }

    if (
      source.status === "MEDIUM RISK" ||
      source.status === "Declining"
    ) {
      return {
        icon: "activity",
        tone: "text-amber-700",
        card: "border-amber-200 bg-amber-50/40"
      }
    }

    return { ...neutral, icon: "activity" }
  }

  const styles: Partial<Record<ProposalTextField, FieldVisual>> = {
    opportunity: {
      icon: "trend",
      tone: "text-emerald-700",
      card: "border-emerald-200 bg-emerald-50/40"
    },
    hypothesis: {
      icon: "bulb",
      tone: "text-indigo-700",
      card: "border-indigo-200 bg-indigo-50/40 md:col-span-2"
    },
    targetAudience: {
      ...neutral,
      icon: "users"
    },
    eligibility: {
      ...neutral,
      icon: "check"
    },
    intervention: {
      ...neutral,
      icon: "arrow"
    },
    evaluationDesign: {
      ...neutral,
      icon: "flask"
    },
    control: {
      icon: "layers",
      tone: "text-slate-600",
      card: "border-slate-200 bg-slate-50"
    },
    treatment: {
      icon: "flask",
      tone: "text-indigo-700",
      card: "border-indigo-200 bg-indigo-50/40"
    },
    primaryMetric: {
      icon: "chart",
      tone: "text-teal-700",
      card: "border-teal-200 bg-teal-50/40"
    },
    secondaryMetrics: {
      ...neutral,
      icon: "chart"
    },
    evaluationPeriod: {
      ...neutral,
      icon: "clock"
    },
    guardrails: {
      icon: "shield",
      tone: "text-amber-800",
      card: "border-amber-200 bg-amber-50/50"
    },
    decisionCriteria: {
      icon: "arrow",
      tone: "text-indigo-700",
      card: "border-indigo-200 bg-indigo-50/30 md:col-span-2"
    },
    assumptions: {
      icon: "bulb",
      tone: "text-amber-800",
      card: "border-amber-200 bg-amber-50/40"
    },
    limitations: {
      icon: "shield",
      tone: "text-amber-800",
      card: "border-amber-200 bg-amber-50/40"
    },
    openQuestions: {
      ...neutral,
      card: "border-slate-200 bg-white md:col-span-2"
    }
  }

  return styles[field] ?? neutral
}

// Emphasise values without interpreting them as proven impact.
// Plain React text only; no AI-controlled HTML or styling.

function highlightProposalText(
  value: string,
  field: ProposalTextField
) {
  const pattern =
    /([-−+]?\d+(?:[.,]\d+)?%|\b\d+[- ](?:day|days|week|weeks|month|months)\b|\b(?:At Risk|High Risk|Stable|Declining|no intervention|not applicable|stop|pause)\b)/gi

  return value.split(pattern).map((part, index) => {
    if (index % 2 === 0) return part

    const stopSignal =
      (field === "guardrails" || field === "decisionCriteria") &&
      /^(stop|pause)$/i.test(part)

    return (
      <strong
        key={index}
        className={stopSignal
          ? "font-semibold text-red-700"
          : "font-semibold text-slate-900"}
      >
        {part}
      </strong>
    )
  })
}

const approachNextSteps: Record<EvaluationApproach, string> = {
  controlled_experiment:
    "Validate eligibility, sample requirements, success criteria and guardrails before approving further experiment planning.",
  pilot:
    "Confirm feasibility, participant acceptability and operational capacity before considering a limited pilot.",
  research:
    "Agree on research questions, recruitment criteria and the evidence required before designing an intervention.",
  monitor:
    "Agree on the next observation period and review criteria. Avoid unnecessary intervention."
}

const reviewNextSteps: Record<ReviewStatus, string> = {
  pending:
    "Review the evidence, assumptions and proposed evaluation before making a decision.",
  accepted:
    "Continue with human-led planning and validate the outstanding prerequisites. No experiment or intervention has been authorised.",
  revision:
    "Document the required changes in your reviewer notes before reconsidering the proposal.",
  rejected:
    "Do not proceed with this proposal. Reassess the evidence or consider an alternative approach."
}

export default function ExperimentationWorkspace({
  sources,
  initialSource
}: WorkspaceProps) {

  const [selectedKey, setSelectedKey] =
    useState(sourceKey(initialSource))

  const [lastSelectedIds, setLastSelectedIds] =
    useState<Record<SourceKind, string>>({
      b2b: initialSource.kind === "b2b"
        ? initialSource.id
        : "northstar",
      b2c: initialSource.kind === "b2c"
        ? initialSource.id
        : "MEM-011"
    })

  const [proposal, setProposal] =
    useState<ExperimentProposal | null>(null)

  const [isLoading, setIsLoading] = useState(false)

  const [error, setError] =
    useState<string | null>(null)

  const [reviewStatus, setReviewStatus] =
    useState<ReviewStatus>("pending")

  const [reviewNote, setReviewNote] = useState("")
  const [showEvidence, setShowEvidence] = useState(true)

  const [preferredApproach, setPreferredApproach] =
    useState<EvaluationApproach | "auto">("auto")

  const source =
    sources.find(item => sourceKey(item) === selectedKey) ??
    initialSource

  const availableSources = sources.filter(
    item => item.kind === source.kind
  )

  function resetProposal() {
    setProposal(null)
    setError(null)
    setReviewStatus("pending")
    setReviewNote("")
    setShowEvidence(true)
  }

  function changeSource(key: string) {
    const nextSource = sources.find(
      item => sourceKey(item) === key
    )

    if (!nextSource) return

    setLastSelectedIds(previous => ({
      ...previous,
      [nextSource.kind]: nextSource.id
    }))

    setSelectedKey(key)
    setPreferredApproach("auto")
    resetProposal()
  }

  function changeKind(kind: SourceKind) {
    if (kind === source.kind) return

    const defaultId = lastSelectedIds[kind]

    const nextSource =
      sources.find(
        item => item.kind === kind && item.id === defaultId
      ) ??
      sources.find(item => item.kind === kind)

    if (nextSource) {
      changeSource(sourceKey(nextSource))
    }
  }

  async function generateProposal() {
    resetProposal()
    setIsLoading(true)

    try {
      const response = await fetch(
        "/api/experimentation/generate",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            kind: source.kind,
            id: source.id,
            preferredApproach:
              preferredApproach === "auto"
                ? undefined
                : preferredApproach
          })
        }
      )

      const result: unknown = await response.json()

      if (!response.ok) {
        const message =
          typeof result === "object" &&
          result !== null &&
          "error" in result &&
          typeof result.error === "string"
            ? result.error
            : "Unable to generate proposal."

        throw new Error(message)
      }

      if (
        typeof result !== "object" ||
        result === null ||
        !("proposal" in result) ||
        !isExperimentProposal(
          result.proposal,
          source.allowedApproaches
        )
      ) {
        throw new Error("Invalid proposal structure.")
      }

      setProposal(result.proposal)
      setShowEvidence(false)

    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to generate proposal."
      )
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="space-y-6">

      {/* 01: Signal selection and deterministic evidence */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">

        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          01 · Select & Understand
        </p>

        <h2 className="mt-2 text-2xl font-semibold">
          Signal Source & Evidence
        </h2>

        <p className="mt-2 text-sm leading-6 text-slate-600">
          Choose an existing customer record as the starting
          point for an evaluation proposal.
        </p>

        <fieldset disabled={isLoading} className="mt-6">
          <legend className="mb-2 text-sm font-medium">
            Use case
          </legend>

          <div className="grid gap-3 sm:grid-cols-2">

            {([
              ["b2b", "B2B · Customer Health"],
              ["b2c", "B2C · Behaviour Insights"]
            ] as const).map(([kind, label]) => (
              <button
                type="button"
                key={kind}
                onClick={() => changeKind(kind)}
                aria-pressed={source.kind === kind}
                className={`rounded-lg border px-4 py-3 text-left text-sm font-medium transition disabled:opacity-60 ${
                  source.kind === kind
                    ? "border-slate-900 bg-slate-900 text-white"
                    : "border-slate-200 bg-white hover:bg-slate-50"
                }`}
              >
                {label}
              </button>
            ))}

          </div>

          <label
            htmlFor="signal-source"
            className="mt-5 block text-sm font-medium"
          >
            Select customer record
          </label>

          <select
            id="signal-source"
            value={selectedKey}
            onChange={event => changeSource(event.target.value)}
            className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 disabled:opacity-60"
          >
            {availableSources.map(item => (
              <option
                key={sourceKey(item)}
                value={sourceKey(item)}
              >
                {item.label} · {item.status}
              </option>
            ))}
          </select>

          <label
            htmlFor="preferred-approach"
            className="mt-4 block text-sm font-medium"
          >
            Preferred Evaluation Approach
          </label>

          <select
            id="preferred-approach"
            value={preferredApproach}
            onChange={event => {
              setPreferredApproach(
                event.target.value as EvaluationApproach | "auto"
              )
              resetProposal()
            }}
            className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 disabled:opacity-60"
          >
            <option value="auto">
              Recommend best approach
            </option>

            {evaluationApproaches.map(approach => (
              <option
                key={approach}
                value={approach}
                disabled={!source.allowedApproaches.includes(approach)}
              >
                {approachLabels[approach]}
                {!source.allowedApproaches.includes(approach)
                  ? " · Not indicated"
                  : ""}
              </option>
            ))}
          </select>

          <p className="mt-2 text-xs leading-5 text-slate-500">
            Explore a preferred evaluation method or let AI
            recommend one. Evidence, feasibility and guardrails
            take priority over the selected preference.
          </p>

        </fieldset>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">

          <div className="flex flex-wrap items-center gap-3">
            <h3 className="text-lg font-semibold">
              {source.label}
            </h3>

            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(source.status)}`}>
              {source.status}
            </span>
          </div>

          <Link
            href={getSourceLink(source)}
            className="text-sm text-slate-500 underline underline-offset-4 hover:text-slate-900"
          >
            View original record →
          </Link>

        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">

          <p className="text-sm font-medium text-slate-600">
            Observed Evidence
          </p>

          <button
            type="button"
            aria-expanded={showEvidence}
            aria-controls="source-evidence"
            onClick={() => setShowEvidence(value => !value)}
            className="rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            {showEvidence ? "Hide evidence ↑" : "Show full evidence ↓"}
          </button>

        </div>

        {!showEvidence && (
          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {source.observations.filter((item, index) =>
              source.kind === "b2b"
                ? index < 4
                : index < 3 || item.label === "Month 3 vs Baseline"
            ).map(item => (
              <div key={item.label} className="rounded-md bg-slate-50 px-3 py-2">
                <p className="text-xs text-slate-500">{item.label}</p>
                <p className={"mt-1 text-sm font-semibold " + evidenceTone(item)}>{item.value}</p>
              </div>
            ))}
          </div>
        )}

        <div id="source-evidence" hidden={!showEvidence}>

        <p className="mt-4 text-xs font-medium uppercase tracking-wide text-slate-500">
          Observed evidence · Application calculated
        </p>

        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {source.observations.map(observation => (
            <div
              key={observation.label}
              className="rounded-lg border border-slate-200 bg-slate-50 p-4"
            >
              <p className="text-xs text-slate-500">
                {observation.label}
              </p>

              <p className={"mt-2 text-xl font-semibold " + evidenceTone(observation)}>
                {observation.value}
              </p>
            </div>
          ))}
        </div>

        <details className="mt-5 rounded-lg border border-slate-200 p-4">

          <summary className="cursor-pointer text-sm font-medium">
            Source context & known limitations
          </summary>

          <div className="mt-4 grid gap-5 md:grid-cols-2">

            <div>
              <h4 className="text-sm font-semibold">
                Context
              </h4>
              <ul className="mt-2 list-disc space-y-2 pl-4 text-sm leading-6 text-slate-600">
                {source.context.map(item => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-amber-800">
                Limitations
              </h4>
              <ul className="mt-2 list-disc space-y-2 pl-4 text-sm leading-6 text-slate-600">
                {source.limitations.map(item => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>

          </div>
        </details>

        <div className="mt-5 rounded-lg bg-slate-50 p-4">

          <p className="text-sm font-semibold">
            Eligible evaluation approaches
          </p>

          <div className="mt-3 flex flex-wrap gap-2">
            {source.allowedApproaches.map(approach => (
              <span
                key={approach}
                className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
              >
                {approachLabels[approach]}
              </span>
            ))}
          </div>

          <p className="mt-3 text-xs leading-5 text-slate-500">
            These are candidate approaches, not a confirmation
            of experiment feasibility. Research or monitoring
            may be more appropriate than intervention.
          </p>

        </div>

        </div>

        <div className="mt-4 flex flex-wrap items-center gap-4">

          <button
            type="button"
            onClick={generateProposal}
            disabled={isLoading}
            className="rounded-lg bg-slate-900 px-5 py-3 text-sm font-medium text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-400"
          >
            {isLoading
              ? "Generating proposal..."
              : proposal
                ? "Generate New Draft"
                : "Generate Experiment Proposal"}
          </button>

          <span className="text-xs text-slate-500">
            On-demand AI generation · Synthetic data
          </span>

          {proposal && (
            <a
              href="#evaluation-proposal"
              className="inline-flex items-center gap-1 text-sm font-medium text-indigo-700 underline underline-offset-4"
            >
              View proposal
              <span aria-hidden="true">↓</span>
            </a>
          )}

        </div>

        {proposal && (
          <p className="mt-3 text-xs text-slate-500">
            Generating a new draft or changing the source
            replaces the current proposal and review.
          </p>
        )}

        {isLoading && (
          <div
            role="status"
            className="mt-4 rounded-lg bg-slate-50 p-4 text-sm leading-6 text-slate-600"
          >
            Preparing a structured proposal from the selected
            evidence, including evaluation design, metrics,
            assumptions and guardrails.
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800"
          >
            {error} Please try again.
          </div>
        )}

      </section>

      {/* 02: AI-generated evaluation proposal */}
      <section id="evaluation-proposal" className="rounded-xl border border-slate-200 bg-white p-6">

        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          02 · Design & Validate
        </p>

        <h2 className="mt-2 text-2xl font-semibold">
          {proposal
            ? proposal.approach === "research"
              ? "Research Proposal"
              : proposal.approach === "monitor"
                ? "Monitoring Proposal"
                : proposal.approach === "pilot"
                  ? "Pilot Proposal"
                  : "Experiment Proposal"
            : "Evaluation Proposal"}
        </h2>

        {!proposal ? (
          <div className="mt-5 rounded-lg bg-slate-50 p-5 text-sm leading-7 text-slate-600">
            {isLoading
              ? "Your proposal is being generated."
              : "Generate a proposal to explore a testable hypothesis and an appropriate evaluation approach."}
          </div>
        ) : (
          <div className="mt-6">

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-5">

              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                AI-generated draft · <span className="text-indigo-700">{approachLabels[proposal.approach]}</span>
              </p>

              <h3 className="mt-3 text-xl font-semibold leading-8">
                {proposal.title}
              </h3>

              <p className="mt-2 text-sm text-slate-600">
                Based on {source.label} · Human review required
              </p>

              {preferredApproach !== "auto" &&
                preferredApproach !== proposal.approach && (
                <p className="mt-3 rounded-md bg-amber-50 p-3 text-xs leading-5 text-amber-800">
                  Requested: {approachLabels[preferredApproach]}.
                  Recommended: {approachLabels[proposal.approach]}.
                  Review the evaluation design and limitations
                  before proceeding.
                </p>
              )}

              <div className="mt-4 rounded-lg border border-indigo-200 bg-white p-3">

                <div className="flex items-start gap-2">
                  <ProposalIcon
                    name="arrow"
                    className="mt-0.5 text-indigo-700"
                  />

                  <div>
                    <p className="text-sm font-semibold text-indigo-800">
                      Recommended Next Step
                    </p>

                    <p className="mt-1 text-sm leading-6 text-slate-700">
                      {approachNextSteps[proposal.approach]}
                    </p>

                    <a
                      href="#human-review"
                      className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-indigo-700 underline underline-offset-4"
                    >
                      Continue to Human Review
                      <span aria-hidden="true">↓</span>
                    </a>
                  </div>
                </div>

              </div>

            </div>

            <div className="mt-5 space-y-5">

              {proposalGroups.map((group, index) => (
                <div
                  key={group.title}
                  className="border-t border-slate-200 pt-4"
                >
                  <h3 className="flex items-center gap-2 text-lg font-semibold">
                    <ProposalIcon
                      name={groupIcons[index] ?? "info"}
                      className={groupTones[index]}
                    />
                    {String(index + 1).padStart(2, "0")} · {group.title}
                  </h3>

                  <div className="mt-3 grid gap-3 md:grid-cols-2">

                    {group.fields.filter(([field]) => {
                      const nonExperimental =
                        proposal.approach === "research" ||
                        proposal.approach === "monitor"

                      const comparisonField =
                        field === "control" || field === "treatment"

                      return !(
                        nonExperimental &&
                        comparisonField &&
                        /^(not applicable|n\/a)\b/i.test(
                          proposal[field].trim()
                        )
                      )
                    }).map(([field, label]) => (
                      <div
                        key={field}
                        className={"rounded-lg border p-3 " + fieldVisual(field, source).card}
                      >
                        <h4 className={"flex items-center gap-2 text-sm font-semibold " + fieldVisual(field, source).tone}>
                          <ProposalIcon
                            name={fieldVisual(field, source).icon}
                            className={fieldVisual(field, source).tone}
                          />
                          {field === "hypothesis" && proposal.approach === "research"
                            ? "Research Hypothesis"
                            : field === "hypothesis" && proposal.approach === "monitor"
                              ? "Monitoring Assumption"
                              : label}
                        </h4>

                        <p className={
                          "mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700 " +
                          (field === "hypothesis" ||
                           field === "primaryMetric"
                            ? "font-medium"
                            : "")
                        }>
                          {highlightProposalText(proposal[field], field)}
                        </p>
                      </div>
                    ))}

                  </div>
                </div>
              ))}

            </div>

            <p className="mt-6 border-t border-slate-200 pt-4 text-xs leading-5 text-slate-500">
              This is a proposed evaluation design, not an
              experiment result. Assumptions, feasibility and
              measurement requirements need human validation.
            </p>

          </div>
        )}

      </section>

      {/* 03: Human review */}
      <section id="human-review" className="rounded-xl border border-slate-200 bg-white p-6">

        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          03 · Human Decision
        </p>

        <h2 className="mt-2 text-2xl font-semibold">
          Review & Next Steps
        </h2>

        {!proposal ? (
          <p className="mt-4 text-sm leading-6 text-slate-500">
            Generate a proposal before reviewing its evidence,
            assumptions and evaluation design.
          </p>
        ) : (
          <div className="mt-5">

            <div className={`rounded-lg p-4 ${reviewStyles[reviewStatus].panel}`}>
              <p className="text-xs opacity-70">
                Review status
              </p>

              <p
                aria-live="polite"
                className="mt-1 text-sm font-semibold"
              >
                {reviewLabels[reviewStatus]}
              </p>
            </div>

            <label
              htmlFor="review-note"
              className="mt-5 block text-sm font-semibold"
            >
              Reviewer notes
            </label>

            <textarea
              id="review-note"
              value={reviewNote}
              onChange={event => setReviewNote(event.target.value)}
              placeholder="What needs validation? What would you change before proceeding?"
              rows={4}
              className="mt-2 w-full resize-y rounded-lg border border-slate-300 bg-white p-4 text-sm leading-6 text-slate-900"
            />

            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {reviewActions.map(action => (
                <button
                  key={action.value}
                  type="button"
                  aria-pressed={reviewStatus === action.value}
                  onClick={() => setReviewStatus(action.value)}
                  className={`rounded-lg border px-4 py-3 text-sm font-medium transition ${
                    reviewStatus === action.value
                      ? reviewStyles[action.value].active
                      : reviewStyles[action.value].idle
                  }`}
                >
                  <span aria-hidden="true" className="mr-2">{action.icon}</span>{action.label}
                </button>
              ))}
            </div>

            <div className="mt-4 flex items-start gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
              <ProposalIcon
                name="arrow"
                className="mt-0.5 text-slate-600"
              />
              <div>
                <p className="text-sm font-semibold">
                  What happens next?
                </p>
                <p className="mt-1 text-sm leading-6 text-slate-600">
                  {reviewNextSteps[reviewStatus]}
                </p>
              </div>
            </div>

            <p className="mt-4 text-xs leading-5 text-slate-500">
              Review decisions and notes are held in this
              workspace session only. Accepting a draft does
              not approve or execute an experiment.
            </p>

          </div>
        )}

      </section>

    </div>
  )
}
