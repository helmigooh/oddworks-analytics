import accounts from "@/data/accounts.json"
import { fitnessMembers } from "@/data/fitness-members"

import {
  calculateHealthScore,
  calculateSeatUtilisation,
  getRiskLevel,
  type Account
} from "@/lib/health"

import { assessRoutine } from "@/lib/routine"

export type SourceKind = "b2b" | "b2c"

export const evaluationApproaches = [
  "controlled_experiment",
  "pilot",
  "research",
  "monitor"
] as const

export type EvaluationApproach =
  (typeof evaluationApproaches)[number]

export const approachLabels: Record<EvaluationApproach, string> = {
  controlled_experiment: "Controlled Experiment",
  pilot: "Pilot",
  research: "Research",
  monitor: "Monitor"
}

export type SignalObservation = {
  label: string
  value: string
}

export type ExperimentSource = {
  kind: SourceKind
  id: string
  label: string
  status: string
  observations: SignalObservation[]
  context: string[]
  limitations: string[]
  allowedApproaches: EvaluationApproach[]
}

export const proposalFields = [
  "title",
  "problemStatement",
  "opportunity",
  "hypothesis",
  "targetAudience",
  "eligibility",
  "intervention",
  "evaluationDesign",
  "control",
  "treatment",
  "primaryMetric",
  "secondaryMetrics",
  "evaluationPeriod",
  "guardrails",
  "decisionCriteria",
  "assumptions",
  "limitations",
  "openQuestions"
] as const

export type ProposalTextField =
  (typeof proposalFields)[number]

export type ExperimentProposal = {
  approach: EvaluationApproach
} & Record<ProposalTextField, string>

export type ProposalResponse = {
  source: ExperimentSource
  proposal: ExperimentProposal
}

export function isSourceKind(value: unknown): value is SourceKind {
  return value === "b2b" || value === "b2c"
}

export function formatPercent(value: number): string {
  return `${value > 0 ? "+" : ""}${value}%`
}

export function getExperimentSource(
  kind: SourceKind,
  id: string
): ExperimentSource | null {

  if (kind === "b2b") {
    const account = (accounts as Account[]).find(
      item => item.id === id
    )

    if (!account) return null

    const healthScore = calculateHealthScore(account)
    const riskLevel = getRiskLevel(healthScore)
    const seatUtilisation = Math.round(
      calculateSeatUtilisation(account)
    )

    const noMeaningfulDecline =
      riskLevel === "LOW" &&
      seatUtilisation >= 70 &&
      account.workflowAdoption >= 70 &&
      account.usageTrend >= 0 &&
      account.criticalSupportTickets === 0 &&
      account.openSupportTickets < 5

    return {
      kind,
      id: account.id,
      label: account.name,
      status: `${riskLevel} RISK`,

      observations: [
        {
          label: "Health Score",
          value: `${healthScore}/100`
        },
        {
          label: "Seat Utilisation",
          value: `${seatUtilisation}%`
        },
        {
          label: "Workflow Adoption",
          value: `${account.workflowAdoption}%`
        },
        {
          label: "Usage Trend",
          value: formatPercent(account.usageTrend)
        },
        {
          label: "Open Support Tickets",
          value: String(account.openSupportTickets)
        },
        {
          label: "Critical Support Tickets",
          value: String(account.criticalSupportTickets)
        },
        {
          label: "Days to Renewal",
          value: String(account.daysToRenewal)
        }
      ],

      context: [
        "B2B SaaS customer health demonstration.",
        "Usage trend compares the current 30 days with the previous 30 days.",
        "Renewal timing indicates urgency, not account health.",
        `Synthetic portfolio of ${accounts.length} accounts.`,
        "Health score and risk classification are calculated by existing application rules."
      ],

      limitations: [
        "Synthetic account data only.",
        "No verified causes of adoption or usage changes.",
        "No historical intervention outcomes.",
        "The small demonstration portfolio cannot establish statistical power.",
        "Critical support resolution must never be withheld for experimentation."
      ],

      allowedApproaches: noMeaningfulDecline
        ? ["research", "monitor"]
        : [...evaluationApproaches]
    }
  }

  const member = fitnessMembers.find(
    item => item.id === id
  )

  if (!member) return null

  const assessment = assessRoutine(member)

  const sameStatusCount = fitnessMembers.filter(
    item => assessRoutine(item).status === assessment.status
  ).length

  return {
    kind,
    id: member.id,
    label: member.name,
    status: assessment.status,

    observations: [
      {
        label: "Month 1 Visits",
        value: String(assessment.baselineVisits)
      },
      {
        label: "Month 2 Visits",
        value: String(assessment.month2Visits)
      },
      {
        label: "Month 3 Visits",
        value: String(assessment.currentVisits)
      },
      {
        label: "Month 2 vs Baseline",
        value: formatPercent(
          assessment.month2ChangePercent
        )
      },
      {
        label: "Month 3 vs Baseline",
        value: formatPercent(
          assessment.changePercent
        )
      },
      {
        label: "First Warning",
        value: assessment.firstWarningMonth
          ? `End of Month ${assessment.firstWarningMonth}`
          : "No warning"
      },
      {
        label: "Routine Status",
        value: assessment.status
      }
    ],

    context: [
      "B2C fitness membership demonstration.",
      "Three completed consecutive 30-day observation periods.",
      `Synthetic cohort of ${fitnessMembers.length} members.`,
      `${sameStatusCount} synthetic members share the selected routine status.`,
      "A shared status does not establish experiment eligibility.",
      "The selected member is an example signal source, not a sufficient experiment sample.",
      "The classification describes training activity, not proven churn risk."
    ],

    limitations: [
      "Synthetic member data only.",
      "Classification thresholds are illustrative and not validated.",
      "Attendance does not establish motivation, satisfaction or medical circumstances.",
      "Early warning signals are retrospective.",
      "Stable members are research references, not suitable default controls for declining members.",
      "Future eligibility must use only signals available at the time of intervention."
    ],

    allowedApproaches: assessment.status === "Stable"
      ? ["research", "monitor"]
      : [...evaluationApproaches]
  }
}

export function getExperimentSourceOptions() {
  const b2b = (accounts as Account[]).map(account => ({
    kind: "b2b" as const,
    id: account.id,
    label: account.name,
    status: `${getRiskLevel(
      calculateHealthScore(account)
    )} RISK`
  }))

  const b2c = fitnessMembers.map(member => ({
    kind: "b2c" as const,
    id: member.id,
    label: `${member.id} · ${member.name}`,
    status: assessRoutine(member).status
  }))

  return { b2b, b2c }
}

export function isExperimentProposal(
  value: unknown,
  allowedApproaches: EvaluationApproach[] =
    [...evaluationApproaches]
): value is ExperimentProposal {

  if (typeof value !== "object" || value === null) {
    return false
  }

  const record = value as Record<string, unknown>

  if (
    typeof record.approach !== "string" ||
    !allowedApproaches.some(
      approach => approach === record.approach
    )
  ) {
    return false
  }

  return proposalFields.every(
    field =>
      typeof record[field] === "string" &&
      (record[field] as string).trim().length > 0
  )
}
