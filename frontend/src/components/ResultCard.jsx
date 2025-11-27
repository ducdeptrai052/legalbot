import React from "react";

function Pill({ children }) {
  return <span className="pill">{children}</span>;
}

function CitationList({ citations }) {
  if (!citations || !citations.length) return <p className="muted">No citations returned.</p>;
  return (
    <div className="citations">
      {citations.map((c) => (
        <Pill key={c}>{c}</Pill>
      ))}
    </div>
  );
}

function ClauseList({ clauses }) {
  if (!clauses || !clauses.length) return null;
  return (
    <div className="clauses">
      {clauses.map((clause) => (
        <div key={clause.id} className="clause-card">
          <div className="clause-header">
            <Pill>{clause.clauseId}</Pill>
            {clause.title && <strong>{clause.title}</strong>}
          </div>
          <p>{clause.body}</p>
        </div>
      ))}
    </div>
  );
}

function ResultCard({ result }) {
  if (!result || !result.responses) return null;
  const { contractVersion, responses, clauses } = result;

  return (
    <div className="panel">
      <div className="panel-header">
        <div>
          <p className="eyebrow">Output</p>
          <h2>Customer-ready + legal note</h2>
          <p className="muted">
            LegalBot keeps the customer reply aligned with contract version{" "}
            <strong>
              {contractVersion.contractRef} / {contractVersion.version}
            </strong>
          </p>
        </div>
      </div>

      <div className="card-grid">
        <div className="card">
          <p className="eyebrow">Customer tone</p>
          <h3>Ready to send</h3>
          <p>{responses.customer.customer_message}</p>
          <CitationList citations={responses.customer.citations} />
        </div>

        <div className="card">
          <p className="eyebrow">Legal tone</p>
          <h3>Internal note</h3>
          <ul className="bullet-list">
            <li>{responses.legal.analysis}</li>
            {responses.legal.allowed_actions?.map((a) => (
              <li key={`allow-${a}`}>Allow: {a}</li>
            ))}
            {responses.legal.prohibited_actions?.map((p) => (
              <li key={`block-${p}`}>Block: {p}</li>
            ))}
          </ul>
          <CitationList citations={responses.legal.citations} />
        </div>

        <div className="card">
          <p className="eyebrow">Compliance gate</p>
          <h3>Risks</h3>
          <ul className="bullet-list">
            {responses.compliance.risks?.length ? (
              responses.compliance.risks.map((risk) => <li key={risk}>{risk}</li>)
            ) : (
              <li className="muted">No risks flagged.</li>
            )}
          </ul>
          <p className="muted">Safe position: {responses.compliance.safe_position}</p>
          <CitationList citations={responses.compliance.citations} />
        </div>
      </div>

      <div className="panel-footer">
        <div>
          <p className="eyebrow">Relevant clauses</p>
          <ClauseList clauses={clauses} />
        </div>
      </div>
    </div>
  );
}

export default ResultCard;
