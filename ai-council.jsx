import { useState, useEffect, useRef } from "react";

const MODELS = [
  {
    id: "gpt",
    name: "GPT-4o",
    color: "#10a37f",
    glow: "rgba(16,163,127,0.4)",
    icon: "⬡",
    persona: "You are GPT-4o by OpenAI. You are precise, structured, and comprehensive. Answer the user's question directly and thoroughly. Be factual and well-organized."
  },
  {
    id: "gemini",
    name: "Gemini",
    color: "#4285F4",
    glow: "rgba(66,133,244,0.4)",
    icon: "✦",
    persona: "You are Gemini by Google. You are creative, multimodal-minded, and curious. Answer the user's question with fresh perspectives and broad context."
  },
  {
    id: "mistral",
    name: "Mistral",
    color: "#FF7000",
    glow: "rgba(255,112,0,0.4)",
    icon: "◈",
    persona: "You are Mistral, a French AI known for efficiency and nuance. Answer the user's question concisely, with European sensibility and sharp reasoning."
  },
  {
    id: "claude",
    name: "Claude",
    color: "#CC785C",
    glow: "rgba(204,120,92,0.4)",
    icon: "◎",
    persona: "You are Claude by Anthropic. You are thoughtful, honest, and nuanced. Answer the user's question with careful reasoning and genuine helpfulness."
  }
];

async function callClaude(systemPrompt, userMessage) {
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1000,
      system: systemPrompt,
      messages: [{ role: "user", content: userMessage }]
    })
  });
  const data = await response.json();
  return data.content?.[0]?.text || "Erreur de réponse.";
}

function TypingText({ text, speed = 12 }) {
  const [displayed, setDisplayed] = useState("");
  const [done, setDone] = useState(false);
  useEffect(() => {
    setDisplayed("");
    setDone(false);
    if (!text) return;
    let i = 0;
    const interval = setInterval(() => {
      i++;
      setDisplayed(text.slice(0, i));
      if (i >= text.length) { clearInterval(interval); setDone(true); }
    }, speed);
    return () => clearInterval(interval);
  }, [text]);
  return <span>{displayed}{!done && <span className="cursor">▋</span>}</span>;
}

function PulsingOrb({ color, glow, active }) {
  return (
    <div style={{
      width: 10, height: 10, borderRadius: "50%",
      background: active ? color : "#333",
      boxShadow: active ? `0 0 12px 4px ${glow}` : "none",
      transition: "all 0.4s ease",
      animation: active ? "pulse 1.2s ease-in-out infinite" : "none"
    }} />
  );
}

export default function AICouncil() {
  const [query, setQuery] = useState("");
  const [phase, setPhase] = useState("idle"); // idle | thinking | debating | synthesizing | done
  const [modelResponses, setModelResponses] = useState({});
  const [activeModels, setActiveModels] = useState([]);
  const [synthesis, setSynthesis] = useState("");
  const [expandedModel, setExpandedModel] = useState(null);
  const inputRef = useRef();

  const reset = () => {
    setPhase("idle");
    setModelResponses({});
    setActiveModels([]);
    setSynthesis("");
    setExpandedModel(null);
  };

  const handleSearch = async () => {
    if (!query.trim() || phase !== "idle") return;
    setPhase("thinking");
    setModelResponses({});
    setSynthesis("");
    setActiveModels([]);
    setExpandedModel(null);

    // Parallel calls to all 4 "AI personas"
    setPhase("debating");
    const promises = MODELS.map(async (model) => {
      setActiveModels(prev => [...prev, model.id]);
      const response = await callClaude(
        model.persona + "\n\nKeep your response under 120 words. Be direct.",
        query
      );
      setModelResponses(prev => ({ ...prev, [model.id]: response }));
      return { id: model.id, response };
    });

    const results = await Promise.all(promises);

    // Synthesis call
    setPhase("synthesizing");
    const allResponses = results.map(r => {
      const m = MODELS.find(m => m.id === r.id);
      return `[${m.name}]: ${r.response}`;
    }).join("\n\n");

    const synthSystem = `You are a master AI synthesizer. You receive responses from 4 different AI models (GPT-4o, Gemini, Mistral, Claude) on the same question. Your job is to:
1. Find the best insights from each
2. Reconcile any differences
3. Produce ONE perfect, unified answer in the same language as the user's question
4. Be clear, complete, and concise (max 200 words)
5. Do NOT say "according to X model" — just give the best unified answer
6. Start directly with the answer, no preamble`;

    const finalAnswer = await callClaude(
      synthSystem,
      `User question: "${query}"\n\nModel responses:\n\n${allResponses}\n\nProvide the unified best answer:`
    );

    setSynthesis(finalAnswer);
    setPhase("done");
  };

  const handleKey = (e) => {
    if (e.key === "Enter") handleSearch();
  };

  const phaseLabel = {
    idle: "",
    thinking: "Initialisation du conseil...",
    debating: "Les IA débattent entre elles...",
    synthesizing: "Fusion des réponses...",
    done: "Réponse unifiée"
  };

  return (
    <div style={{
      minHeight: "100vh",
      background: "#0a0a0f",
      fontFamily: "'Georgia', serif",
      color: "#e8e4dc",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      padding: "40px 20px",
      position: "relative",
      overflow: "hidden"
    }}>
      <style>{`
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }
        @keyframes fadeIn { from{opacity:0;transform:translateY(10px)} to{opacity:1;transform:translateY(0)} }
        @keyframes shimmer { 0%{background-position:-200% center} 100%{background-position:200% center} }
        @keyframes orbitSpin { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
        .cursor { animation: pulse 0.8s infinite; }
        .model-card { animation: fadeIn 0.5s ease forwards; cursor: pointer; }
        .model-card:hover { filter: brightness(1.1); }
        .search-input { background: transparent; border: none; outline: none; color: #e8e4dc; font-size: 18px; font-family: 'Georgia', serif; flex: 1; }
        .search-input::placeholder { color: #444; }
        .search-btn:hover { opacity: 0.8; }
        .search-btn:active { transform: scale(0.97); }
        .new-search-btn:hover { background: #1a1a22 !important; }
      `}</style>

      {/* Background grid */}
      <div style={{
        position: "fixed", inset: 0, pointerEvents: "none", zIndex: 0,
        backgroundImage: "linear-gradient(rgba(255,255,255,0.02) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.02) 1px, transparent 1px)",
        backgroundSize: "60px 60px"
      }} />

      {/* Header */}
      <div style={{ textAlign: "center", marginBottom: 48, position: "relative", zIndex: 1 }}>
        <div style={{
          fontSize: 11, letterSpacing: "0.4em", color: "#555", textTransform: "uppercase",
          marginBottom: 16
        }}>Conseil d'Intelligence Artificielle</div>
        <h1 style={{
          fontSize: "clamp(32px, 5vw, 56px)", fontWeight: 400, margin: 0,
          background: "linear-gradient(135deg, #e8e4dc 0%, #888 50%, #e8e4dc 100%)",
          backgroundSize: "200% auto",
          WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
          animation: "shimmer 4s linear infinite",
          letterSpacing: "-0.02em"
        }}>OMNISCIENT</h1>
        <div style={{ fontSize: 13, color: "#444", marginTop: 10, letterSpacing: "0.1em" }}>
          4 IA · 1 Réponse Parfaite
        </div>
      </div>

      {/* AI Model indicators */}
      <div style={{
        display: "flex", gap: 24, marginBottom: 36, zIndex: 1,
        flexWrap: "wrap", justifyContent: "center"
      }}>
        {MODELS.map(model => (
          <div key={model.id} style={{
            display: "flex", alignItems: "center", gap: 8,
            opacity: phase === "idle" ? 0.4 : 1,
            transition: "opacity 0.3s"
          }}>
            <PulsingOrb
              color={model.color}
              glow={model.glow}
              active={activeModels.includes(model.id)}
            />
            <span style={{ fontSize: 12, color: "#666", letterSpacing: "0.05em" }}>
              {model.name}
            </span>
          </div>
        ))}
      </div>

      {/* Search bar */}
      {phase === "idle" && (
        <div style={{
          width: "100%", maxWidth: 680, position: "relative", zIndex: 1,
          animation: "fadeIn 0.4s ease"
        }}>
          <div style={{
            display: "flex", alignItems: "center",
            background: "#111118",
            border: "1px solid #2a2a35",
            borderRadius: 16,
            padding: "16px 20px",
            boxShadow: "0 0 40px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.04)"
          }}>
            <span style={{ color: "#444", marginRight: 14, fontSize: 18 }}>⌕</span>
            <input
              ref={inputRef}
              className="search-input"
              placeholder="Posez n'importe quelle question..."
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={handleKey}
              autoFocus
            />
            <button
              className="search-btn"
              onClick={handleSearch}
              style={{
                background: "#1e1e2a",
                border: "1px solid #3a3a50",
                borderRadius: 10,
                color: "#e8e4dc",
                padding: "8px 20px",
                cursor: "pointer",
                fontSize: 13,
                letterSpacing: "0.05em",
                transition: "all 0.2s",
                whiteSpace: "nowrap"
              }}>
              Consulter →
            </button>
          </div>
          <div style={{ textAlign: "center", marginTop: 12, fontSize: 11, color: "#333", letterSpacing: "0.1em" }}>
            APPUYEZ SUR ENTRÉE OU CLIQUEZ POUR LANCER LE CONSEIL
          </div>
        </div>
      )}

      {/* Processing phases */}
      {(phase === "thinking" || phase === "debating" || phase === "synthesizing") && (
        <div style={{
          width: "100%", maxWidth: 680, zIndex: 1,
          animation: "fadeIn 0.4s ease"
        }}>
          {/* Query display */}
          <div style={{
            background: "#111118", border: "1px solid #2a2a35",
            borderRadius: 12, padding: "14px 20px", marginBottom: 24,
            fontSize: 15, color: "#888"
          }}>
            <span style={{ color: "#444", marginRight: 8 }}>⌕</span>
            {query}
          </div>

          {/* Phase indicator */}
          <div style={{
            textAlign: "center", marginBottom: 28,
            fontSize: 12, letterSpacing: "0.2em", color: "#555",
            textTransform: "uppercase"
          }}>
            <span style={{ animation: "pulse 1.5s infinite" }}>● </span>
            {phaseLabel[phase]}
          </div>

          {/* Model response cards */}
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {MODELS.map((model, i) => (
              <div
                key={model.id}
                className="model-card"
                style={{
                  background: "#0e0e18",
                  border: `1px solid ${modelResponses[model.id] ? model.color + "40" : "#1e1e2a"}`,
                  borderRadius: 12, padding: "14px 18px",
                  opacity: activeModels.includes(model.id) ? 1 : 0.3,
                  transition: "all 0.4s ease",
                  animationDelay: `${i * 0.1}s`
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: modelResponses[model.id] ? 10 : 0 }}>
                  <span style={{ color: model.color, fontSize: 16 }}>{model.icon}</span>
                  <span style={{ fontSize: 12, color: model.color, letterSpacing: "0.1em" }}>{model.name}</span>
                  {activeModels.includes(model.id) && !modelResponses[model.id] && (
                    <span style={{ marginLeft: "auto", fontSize: 11, color: "#444", animation: "pulse 1s infinite" }}>
                      en réflexion...
                    </span>
                  )}
                  {modelResponses[model.id] && (
                    <span style={{ marginLeft: "auto", fontSize: 11, color: model.color }}>✓ prêt</span>
                  )}
                </div>
                {modelResponses[model.id] && (
                  <div style={{ fontSize: 13, color: "#666", lineHeight: 1.6, borderTop: "1px solid #1a1a22", paddingTop: 10 }}>
                    {modelResponses[model.id].slice(0, 100)}...
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Final synthesis */}
      {phase === "done" && (
        <div style={{
          width: "100%", maxWidth: 720, zIndex: 1,
          animation: "fadeIn 0.6s ease"
        }}>
          {/* Query display */}
          <div style={{
            background: "#111118", border: "1px solid #2a2a35",
            borderRadius: 12, padding: "14px 20px", marginBottom: 24,
            fontSize: 15, color: "#888"
          }}>
            <span style={{ color: "#444", marginRight: 8 }}>⌕</span>
            {query}
          </div>

          {/* Main synthesis card */}
          <div style={{
            background: "linear-gradient(135deg, #0e0e18 0%, #111120 100%)",
            border: "1px solid #2a2a40",
            borderRadius: 18,
            padding: "28px 32px",
            marginBottom: 20,
            boxShadow: "0 0 60px rgba(100,100,200,0.05), inset 0 1px 0 rgba(255,255,255,0.04)"
          }}>
            <div style={{
              display: "flex", alignItems: "center", gap: 10, marginBottom: 20
            }}>
              <div style={{
                display: "flex", gap: 4
              }}>
                {MODELS.map(m => (
                  <span key={m.id} style={{ color: m.color, fontSize: 14 }}>{m.icon}</span>
                ))}
              </div>
              <span style={{ fontSize: 11, letterSpacing: "0.2em", color: "#555", textTransform: "uppercase" }}>
                Réponse Unifiée
              </span>
            </div>
            <div style={{ fontSize: 16, lineHeight: 1.8, color: "#d4cfc5" }}>
              <TypingText text={synthesis} speed={10} />
            </div>
          </div>

          {/* Individual responses accordion */}
          <div style={{ marginBottom: 24 }}>
            <div style={{
              fontSize: 11, letterSpacing: "0.2em", color: "#444",
              textTransform: "uppercase", marginBottom: 12, paddingLeft: 4
            }}>
              Détail des réponses individuelles
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {MODELS.map(model => (
                <div
                  key={model.id}
                  className="model-card"
                  onClick={() => setExpandedModel(expandedModel === model.id ? null : model.id)}
                  style={{
                    background: "#0c0c14",
                    border: `1px solid ${expandedModel === model.id ? model.color + "60" : "#1a1a24"}`,
                    borderRadius: 12,
                    overflow: "hidden",
                    transition: "all 0.3s ease"
                  }}
                >
                  <div style={{
                    display: "flex", alignItems: "center", gap: 10,
                    padding: "12px 16px"
                  }}>
                    <span style={{ color: model.color }}>{model.icon}</span>
                    <span style={{ fontSize: 13, color: model.color }}>{model.name}</span>
                    <span style={{
                      marginLeft: "auto", fontSize: 11, color: "#444",
                      transition: "transform 0.2s",
                      transform: expandedModel === model.id ? "rotate(180deg)" : "none"
                    }}>▾</span>
                  </div>
                  {expandedModel === model.id && (
                    <div style={{
                      padding: "0 16px 16px",
                      fontSize: 13, color: "#888",
                      lineHeight: 1.7,
                      borderTop: `1px solid ${model.color}20`,
                      animation: "fadeIn 0.3s ease"
                    }}>
                      {modelResponses[model.id]}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* New search */}
          <button
            className="new-search-btn"
            onClick={reset}
            style={{
              width: "100%",
              background: "#0e0e18",
              border: "1px solid #2a2a35",
              borderRadius: 12,
              color: "#666",
              padding: "14px",
              cursor: "pointer",
              fontSize: 13,
              letterSpacing: "0.1em",
              transition: "all 0.2s",
              fontFamily: "'Georgia', serif"
            }}>
            ← Nouvelle question
          </button>
        </div>
      )}

      {/* Footer */}
      <div style={{
        position: "fixed", bottom: 20, zIndex: 1,
        fontSize: 10, color: "#2a2a2a", letterSpacing: "0.2em"
      }}>
        OMNISCIENT · 4 MODÈLES · 1 VÉRITÉ
      </div>
    </div>
  );
}
