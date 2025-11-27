import React, { useState } from "react";
import axios from "axios";

const emptyForm = {
  customerId: "",
  contractRef: "",
  version: "",
  clauseId: "",
  title: "",
  body: "",
  effectiveFrom: "",
  effectiveTo: "",
};

function ContractUploader({ apiBase, token, onIngested }) {
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setStatus(null);
    try {
      const response = await axios.post(`${apiBase}/contracts/clauses`, form, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setStatus({ type: "success", message: "Clause ingested and indexed." });
      setForm(emptyForm);
      if (onIngested) {
        onIngested(response.data);
      }
    } catch (error) {
      const message =
        error.response?.data?.error || "Failed to ingest clause. Check inputs and token.";
      setStatus({ type: "error", message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="panel">
      <div className="panel-header">
        <div>
          <p className="eyebrow">Contract intake</p>
          <h2>Chunk & index clauses</h2>
          <p className="muted">
            Store contract text with citations so LegalBot can retrieve the right obligations per
            customer and version.
          </p>
        </div>
      </div>
      <form className="form-grid" onSubmit={handleSubmit}>
        <label>
          Customer ID
          <input
            required
            name="customerId"
            value={form.customerId}
            onChange={handleChange}
            placeholder="acme-001"
          />
        </label>
        <label>
          Contract Ref
          <input
            required
            name="contractRef"
            value={form.contractRef}
            onChange={handleChange}
            placeholder="MSA-2025"
          />
        </label>
        <label>
          Version
          <input
            required
            name="version"
            value={form.version}
            onChange={handleChange}
            placeholder="v1.2"
          />
        </label>
        <label>
          Clause ID
          <input
            required
            name="clauseId"
            value={form.clauseId}
            onChange={handleChange}
            placeholder="3.2.a"
          />
        </label>
        <label>
          Title
          <input name="title" value={form.title} onChange={handleChange} placeholder="Refund rules" />
        </label>
        <label>
          Effective From
          <input name="effectiveFrom" type="date" value={form.effectiveFrom} onChange={handleChange} />
        </label>
        <label>
          Effective To
          <input name="effectiveTo" type="date" value={form.effectiveTo} onChange={handleChange} />
        </label>
        <label className="full">
          Clause text
          <textarea
            required
            rows="4"
            name="body"
            value={form.body}
            onChange={handleChange}
            placeholder="Paste the exact clause text here..."
          />
        </label>
        <div className="form-actions">
          <button type="submit" disabled={loading || !token}>
            {loading ? "Indexing..." : "Ingest clause"}
          </button>
          {!token && <p className="muted">Authenticate first to ingest.</p>}
          {status && (
            <p className={status.type === "error" ? "text-error" : "text-success"}>{status.message}</p>
          )}
        </div>
      </form>
    </div>
  );
}

export default ContractUploader;
