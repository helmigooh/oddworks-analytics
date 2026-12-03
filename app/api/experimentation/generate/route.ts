import OpenAI from "openai"

import {
  getExperimentSource,
  isSourceKind,
  isExperimentProposal,
  proposalFields,
  type ProposalResponse
} from "@/lib/experimentation"

export async function POST(request: Request) {
  let body: unknown

  try {
    body = await request.json()
  } catch {
    return Response.json(
      { error: "Invalid JSON request." },
      { status: 400 }
    )
  }

  if (
    typeof body !== "object" ||
    body === null ||
    !("kind" in body) ||
    !("id" in body) ||
    !isSourceKind(body.kind) ||
    typeof body.id !== "string"
  ) {
    return Response.json(
      { error: "A valid source kind and ID are required." },
      { status: 400 }
    )
  }

  const source = getExperimentSource(body.kind, body.id)

  if (!source) {
    return Response.json(
      { error: "Signal source not found." },
      { status: 404 }
    )
  }

  const preferredApproach =
    "preferredApproach" in body
      ? body.preferredApproach
      : undefined

  if (
    preferredApproach !== undefined &&
    !source.allowedApproaches.some(
      approach => approach === preferredApproach
    )
  ) {
    return Response.json(
      { error: "The requested approach is not indicated by the selected signals." },
      { status: 400 }
    )
  }

  if (!process.env.OPENAI_API_KEY) {
    return Response.json(
      { error: "AI service is not configured." },
      { status: 503 }
    )
  }

  try {
    const openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY
    })

    const response = await openai.responses.create({

      // Reuse the model configured in V1.0 and V1.2.
      model: "gpt-6-luna",

      store: false,

      instructions: `
You are an Experimentation Intelligence assistant
for Oddworks Analytics, a synthetic product prototype.

Your purpose is to transform observed customer signals
into a structured, human-reviewed evaluation proposal.

CORE PRINCIPLES

Rules establish the assessment.
AI supports interpretation and proposal generation.
Humans make the decisions.

EVIDENCE

- Use only the supplied observations as factual evidence.
- Never recalculate or override the existing classification.
- Never invent customer facts, motivations or causes.
- Distinguish observed facts from assumptions.
- Correlation does not establish causality.
- All source data is synthetic.

CHOOSE THE APPROPRIATE EVALUATION

Select exactly one of the allowed approaches:

controlled_experiment:
A credible controlled evaluation of an intervention,
subject to eligibility, sample size and feasibility checks.

pilot:
A limited evaluation focused on feasibility and learning.
Do not claim causal impact without a credible comparison.

research:
Investigate uncertain causes, needs or barriers before
committing to an intervention.

monitor:
Continue observing relevant signals where intervention
is not currently justified.

Do not force an experiment when research or monitoring
would be more appropriate.

HUMAN EVALUATION PREFERENCE

- If preferredApproach is auto, recommend the most
  appropriate approach based on the supplied evidence.
- Otherwise, explore the requested evaluation approach.
- A preference is not an approval or proof of feasibility.
- For a requested pilot, design a conditional feasibility
  pilot when appropriate. Include prerequisite discovery,
  eligibility checks and human approval.
- For a requested controlled experiment, a conditional
  design is acceptable when conceptually appropriate.
  State the missing evidence, recruitment requirements,
  sample planning and feasibility checks before execution.
- Do not invent available participants, causal mechanisms,
  sample sizes or expected effect sizes.
- Uncertainty alone does not prevent conditional planning.
- If the requested approach remains inappropriate,
  recommend a safer permitted approach and explain why
  in the evaluationDesign field.
- For monitoring or research, do not manufacture
  unnecessary interventions.

HYPOTHESIS

- Formulate a specific, falsifiable assumption.
- Explain the expected change, target audience and mechanism.
- Do not present an assumption as an established fact.
- Where appropriate, state that further research is required.

AUDIENCE AND ELIGIBILITY

- Distinguish the selected record from the target population.
- Do not treat a single account or member as a valid
  controlled experiment sample.
- Define eligibility using signals available before
  the proposed intervention.
- Do not use future observations for retrospective eligibility.
- Do not invent available participants or sample sizes.

B2B GUARDRAILS

- Keep renewal urgency separate from account health.
- Do not withhold necessary customer support.
- Critical support issues require appropriate resolution
  regardless of experiment allocation.
- Distinguish account-level and user-level measurement.

B2C GUARDRAILS

- Declining activity is not a confirmed churn prediction.
- Do not infer medical conditions or personal circumstances.
- Stable members may inform research but are not the
  default control group for declining-routine members.
- Avoid unnecessary or intrusive communication.

EVALUATION DESIGN

- Describe the proposed intervention and comparison.
- Explain whether randomisation or another design
  would be suitable, where relevant.
- Identify practical feasibility constraints.
- Distinguish research outcomes from intervention effects.
- For non-experimental approaches, explicitly mark
  control and treatment as not applicable when appropriate.

MEASUREMENT

- Define a clear primary metric or research outcome.
- Include secondary metrics where relevant.
- Define a proposed follow-up period.
- Include customer, operational and experience guardrails.
- Explain what would justify proceeding, revising,
  stopping or conducting more research.
- Identify thresholds that must be agreed before testing.
- Do not invent statistically validated targets,
  effect sizes, confidence levels or business results.

HUMAN REVIEW

- All recommendations are drafts.
- No intervention has been conducted.
- No experiment has been approved or executed.
- Identify missing evidence and important open questions.
- Do not imply that a human has already approved the proposal.

STYLE

- Write in concise professional English.
- Prefer specific, actionable language.
- Keep each field to one or two short sentences.
- Avoid unnecessary repetition and generic advice.
- Return meaningful text for every required field.
- Do not manufacture an intervention when monitoring
  or research is more appropriate.
`,

      input: `
Generate one structured evaluation proposal from
the following synthetic customer signals:

${JSON.stringify({ source, preferredApproach: preferredApproach ?? "auto" }, null, 2)}
`,

      text: {
        format: {
          type: "json_schema",
          name: "experiment_proposal",
          strict: true,

          schema: {
            type: "object",

            properties: {
              approach: {
                type: "string",
                enum: source.allowedApproaches
              },

              ...Object.fromEntries(
                proposalFields.map(field => [
                  field,
                  { type: "string" }
                ])
              )
            },

            required: [
              "approach",
              ...proposalFields
            ],

            additionalProperties: false
          }
        }
      }
    })

    if (!response.output_text) {
      throw new Error("Empty AI response.")
    }

    const proposal: unknown = JSON.parse(
      response.output_text
    )

    if (
      !isExperimentProposal(
        proposal,
        source.allowedApproaches
      )
    ) {
      throw new Error("Invalid proposal structure.")
    }

    const result: ProposalResponse = {
      source,
      proposal
    }

    return Response.json(result)

  } catch (error) {
    console.error(
      "Experiment proposal generation failed:",
      error instanceof Error ? error.message : "Unknown error"
    )

    return Response.json(
      { error: "Unable to generate an experiment proposal." },
      { status: 502 }
    )
  }
}
