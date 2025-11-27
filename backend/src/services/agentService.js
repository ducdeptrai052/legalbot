const axios = require("axios");

const OPENAI_CHAT_MODEL = process.env.OPENAI_CHAT_MODEL || "gpt-4o-mini";
const OPENAI_CHAT_URL = "https://api.openai.com/v1/chat/completions";

function buildClauseContext(clauses) {
  return clauses
    .map(
      (clause) =>
        `Clause ${clause.clauseId}${clause.title ? ` - ${clause.title}` : ""}:\n${clause.body}\n`
    )
    .join("\n----\n");
}

async function callChat(messages, responseFormat) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is missing");
  }

  try {
    const response = await axios.post(
      OPENAI_CHAT_URL,
      {
        model: OPENAI_CHAT_MODEL,
        temperature: 0.2,
        response_format: responseFormat,
        messages,
      },
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
        },
      }
    );

    return response.data.choices[0].message.content;
  } catch (error) {
    const detail = error.response?.data?.error?.message || error.message;
    throw new Error(`OpenAI chat failed: ${detail}`);
  }
}

async function runLegalAgent({ requestText, clauses, contractVersion }) {
  const allowedCitations = clauses.map((c) => c.clauseId).filter(Boolean);
  const clauseContext = buildClauseContext(clauses);

  const systemPrompt = `You are LegalAgent. Interpret the provided contract clauses. Only use the supplied clauses and cite using their clauseId. Never invent clauses. Contract version: ${contractVersion.contractRef} v${contractVersion.version}. Allowed citations: ${allowedCitations.join(
    ", "
  )}`;

  const userPrompt = `Customer request:\n${requestText}\n\nRelevant clauses:\n${clauseContext}\n\nRespond in JSON with keys: analysis (short text), allowed_actions (list), prohibited_actions (list), citations (list of clauseIds from allowed citations). Keep visibility internal.`;

  const content = await callChat(
    [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    { type: "json_object" }
  );

  let parsed;
  try {
    parsed = JSON.parse(content);
  } catch (err) {
    throw new Error("Legal agent returned invalid JSON");
  }

  parsed.citations = (parsed.citations || []).filter((id) => allowedCitations.includes(id));
  return parsed;
}

async function runComplianceAgent({ requestText, legalFindings, clauses }) {
  const allowedCitations = clauses.map((c) => c.clauseId).filter(Boolean);
  const systemPrompt =
    "You are ComplianceAgent. Guard against over-promising, policy violations, and visibility leaks. Only allow citations from provided list.";

  const userPrompt = `Customer request: ${requestText}\nLegal findings: ${JSON.stringify(
    legalFindings
  )}\nAllowed citations: ${allowedCitations.join(
    ", "
  )}\nReturn JSON with fields: risks (list), safe_position (short text), citations (subset of allowed citations).`;

  const content = await callChat(
    [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    { type: "json_object" }
  );

  let parsed;
  try {
    parsed = JSON.parse(content);
  } catch (err) {
    throw new Error("Compliance agent returned invalid JSON");
  }

  parsed.citations = (parsed.citations || []).filter((id) => allowedCitations.includes(id));
  return parsed;
}

async function runCustomerAgent({ requestText, clauses, legalFindings, complianceFindings }) {
  const allowedCitations = clauses.map((c) => c.clauseId).filter(Boolean);
  const clauseContext = buildClauseContext(clauses);
  const systemPrompt =
    "You are CustomerAgent. Draft a concise, friendly reply that stays within contract terms. Do not expose internal reasoning. Cite clauseIds inline in square brackets using only provided IDs.";

  const userPrompt = `Customer request: ${requestText}\nRelevant clauses:\n${clauseContext}\nLegal findings: ${JSON.stringify(
    legalFindings
  )}\nCompliance constraints: ${JSON.stringify(
    complianceFindings
  )}\nAllowed citation IDs: ${allowedCitations.join(
    ", "
  )}\nReturn JSON with fields: customer_message (ready to send, keep under 180 words), citations (subset of allowed citations used in the message).`;

  const content = await callChat(
    [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    { type: "json_object" }
  );

  let parsed;
  try {
    parsed = JSON.parse(content);
  } catch (err) {
    throw new Error("Customer agent returned invalid JSON");
  }

  parsed.citations = (parsed.citations || []).filter((id) => allowedCitations.includes(id));
  return parsed;
}

async function orchestrateAgents({ requestText, clauses, contractVersion }) {
  const legalFindings = await runLegalAgent({ requestText, clauses, contractVersion });
  const complianceFindings = await runComplianceAgent({
    requestText,
    legalFindings,
    clauses,
  });
  const customerFacing = await runCustomerAgent({
    requestText,
    clauses,
    legalFindings,
    complianceFindings,
  });

  const allCitations = Array.from(
    new Set([
      ...(legalFindings.citations || []),
      ...(complianceFindings.citations || []),
      ...(customerFacing.citations || []),
    ])
  );

  return {
    legal: legalFindings,
    compliance: complianceFindings,
    customer: customerFacing,
    citations: allCitations,
  };
}

module.exports = {
  orchestrateAgents,
};
