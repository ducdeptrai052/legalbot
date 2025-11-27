import React, { useState } from "react";
import axios from "axios";
import ContractUploader from "./components/ContractUploader";
import RequestAnalyzer from "./components/RequestAnalyzer";
import ResultCard from "./components/ResultCard";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:3000/api";

function App() {
  const [token, setToken] = useState(localStorage.getItem("legalbot_token") || "");
  const [email, setEmail] = useState("");
  const [authState, setAuthState] = useState(null);
  const [analysisResult, setAnalysisResult] = useState(null);

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const response = await axios.post(`${API_BASE}/auth/login`, { email });
      setToken(response.data.token);
      localStorage.setItem("legalbot_token", response.data.token);
      setAuthState({ type: "success", message: "Authenticated." });
    } catch (error) {
      const message = error.response?.data?.error || "Login failed.";
      setAuthState({ type: "error", message });
    }
  };

  const handleLogout = async () => {
    if (token) {
      try {
        await axios.post(
          `${API_BASE}/auth/logout`,
          {},
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
      } catch (error) {
        // ignore logout errors (stateless)
      }
    }
    setToken("");
    localStorage.removeItem("legalbot_token");
    setAnalysisResult(null);
  };

  return (
    <div className="page">
      <header className="hero">
        <div>
          <p className="eyebrow">LegalBot</p>
          <h1>Contract-aware replies without legal risk</h1>
          <p className="muted">
            RAG on the exact customer contract, multi-agent guardrails, and dual-tone responses so
            Customer Support never over-promises.
          </p>
          <form className="auth-bar" onSubmit={handleLogin}>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="agent@company.com"
            />
            <button type="submit">{token ? "Refresh token" : "Get JWT"}</button>
            {token && (
              <button type="button" className="ghost" onClick={handleLogout}>
                Logout
              </button>
            )}
          </form>
          {authState && (
            <p className={authState.type === "error" ? "text-error" : "text-success"}>
              {authState.message}
            </p>
          )}
        </div>
      </header>

      <main className="grid">
        <ContractUploader
          apiBase={API_BASE}
          token={token}
          onIngested={(data) =>
            setAnalysisResult((prev) =>
              prev
                ? {
                    ...prev,
                    contractVersion: data.contractVersion,
                    clauses: [...(prev.clauses || []), data.clause],
                  }
                : null
            )
          }
        />
        <RequestAnalyzer apiBase={API_BASE} token={token} onAnalyzed={setAnalysisResult} />
      </main>

      <section>{analysisResult && <ResultCard result={analysisResult} />}</section>
    </div>
  );
}

export default App;
