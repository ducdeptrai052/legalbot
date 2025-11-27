import React, { useState } from "react";
import axios from "axios";

function RequestAnalyzer({ apiBase, token, onAnalyzed }) {
  const [customerId, setCustomerId] = useState("");
  const [message, setMessage] = useState("");
  const [context, setContext] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setStatus(null);
    try {
      const parsedContext = context ? JSON.parse(context) : {};
      const response = await axios.post(
        `${apiBase}/requests/analyze`,
        { customerId, message, context: parsedContext },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setStatus({ type: "success", message: "Analysis complete." });
      if (onAnalyzed) {
        onAnalyzed(response.data);
      }
    } catch (error) {
      const messageText =
        error.response?.data?.error ||
        error.message ||
        "Unable to analyze request. Check payload or token.";
      setStatus({ type: "error", message: messageText });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="panel">
      <div className="panel-header">
        <div>
          <p className="eyebrow">Customer request</p>
          <h2>RAG + multi-agent reply</h2>
          <p className="muted">
            Send the customer email, get a customer-safe reply and an internal legal note with
            citations.
          </p>
        </div>
      </div>
      <form className="form-grid" onSubmit={handleSubmit}>
        <label>
          Customer ID
          <input
            required
            value={customerId}
            onChange={(e) => setCustomerId(e.target.value)}
            placeholder="acme-001"
          />
        </label>
        <label className="full">
          Customer email / request
          <textarea
            required
            rows="4"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Please give me a full refund due to service delay..."
          />
        </label>
        <label className="full">
          Context (JSON optional)
          <textarea
            rows="3"
            value={context}
            onChange={(e) => setContext(e.target.value)}
            placeholder='{"invoiceId":"inv-102","sla_breach":"09/12"}'
          />
        </label>
        <div className="form-actions">
          <button type="submit" disabled={loading || !token}>
            {loading ? "Analyzing..." : "Analyze request"}
          </button>
          {!token && <p className="muted">Authenticate to run the analysis.</p>}
          {status && (
            <p className={status.type === "error" ? "text-error" : "text-success"}>{status.message}</p>
          )}
        </div>
      </form>
    </div>
  );
}

export default RequestAnalyzer;
