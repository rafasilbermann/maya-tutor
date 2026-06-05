import { useState, useEffect, useRef } from "react";
import Head from "next/head";

const USER_ID = "rafaella";

const WELCOME_MESSAGE = {
  role: "assistant",
  content: `Hey! I'm Maya, your English travel buddy 🌍 We've got two weeks to get you ready for Europe and I'm SO excited for this!\n\nLet's start easy — tell me: what are you most excited about on this trip? Don't worry about mistakes, just write! ✈️`,
};

function formatMessage(text) {
  text = text.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
  text = text.replace(/\*(.*?)\*/g, "<em>$1</em>");
  text = text.replace(/\n/g, "<br/>");
  return text;
}

function LockScreen({ onUnlock }) {
  const [pwd, setPwd] = useState("");
  const [error, setError] = useState(false);
  const [checking, setChecking] = useState(false);

  const tryUnlock = async () => {
    if (!pwd.trim()) return;
    setChecking(true);
    setError(false);
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: pwd }),
      });
      const data = await res.json();
      if (data.ok) { onUnlock(); }
      else { setError(true); setPwd(""); }
    } catch { setError(true); }
    finally { setChecking(false); }
  };

  return (
    <div style={{ fontFamily: "Georgia, serif", minHeight: "100vh", background: "#0d0d0d", color: "#f0ede6", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "20px" }}>
      <div style={{ width: "100%", maxWidth: "360px", textAlign: "center" }}>
        <div style={{ fontSize: "11px", letterSpacing: "4px", color: "#c8a96e", textTransform: "uppercase", marginBottom: "12px" }}>English Tutor</div>
        <h1 style={{ fontSize: "48px", fontWeight: "normal", margin: "0 0 4px", fontStyle: "italic" }}>Maya</h1>
        <p style={{ fontSize: "13px", color: "#555", marginBottom: "40px" }}>your bilingual travel buddy</p>
        <div style={{ width: "48px", height: "1px", background: "#2a2a2a", margin: "0 auto 40px" }} />
        <input type="password" value={pwd} onChange={e => { setPwd(e.target.value); setError(false); }}
          onKeyDown={e => e.key === "Enter" && tryUnlock()} placeholder="enter password" autoFocus
          style={{ width: "100%", background: "#111", border: `1px solid ${error ? "#c0392b" : "#2a2a2a"}`, borderRadius: "2px", color: "#f0ede6", padding: "14px 16px", fontSize: "15px", fontFamily: "Georgia, serif", outline: "none", textAlign: "center", letterSpacing: "4px", marginBottom: "12px" }}
          onFocus={e => !error && (e.target.style.borderColor = "#c8a96e")}
          onBlur={e => !error && (e.target.style.borderColor = "#2a2a2a")} />
        {error && <p style={{ fontSize: "12px", color: "#c0392b", marginBottom: "12px" }}>wrong password, try again</p>}
        <button onClick={tryUnlock} disabled={checking || !pwd.trim()}
          style={{ width: "100%", background: !pwd.trim() ? "#1e1e1e" : "#c8a96e", color: !pwd.trim() ? "#444" : "#0d0d0d", border: "none", borderRadius: "2px", padding: "14px", fontSize: "12px", letterSpacing: "3px", textTransform: "uppercase", cursor: !pwd.trim() ? "not-allowed" : "pointer", fontFamily: "Georgia, serif" }}>
          {checking ? "checking..." : "enter"}
        </button>
        <p style={{ fontSize: "11px", color: "#333", marginTop: "32px" }}>✈️ Jun 18, 2026</p>
      </div>
    </div>
  );
}

export default function Home() {
  const [unlocked, setUnlocked] = useState(false);
  const [messages, setMessages] = useState([WELCOME_MESSAGE]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [msgCount, setMsgCount] = useState(0);
  const [audioMode, setAudioMode] = useState(false);
  const [recording, setRecording] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [memorySummary, setMemorySummary] = useState(null);
  const [memoryHistory, setMemoryHistory] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);
  const mediaRecorderRef = useRef(null);

  useEffect(() => {
    if (sessionStorage.getItem("maya_unlocked") === "true") {
      setUnlocked(true);
      loadMemory();
    }
  }, []);

  const handleUnlock = () => {
    sessionStorage.setItem("maya_unlocked", "true");
    setUnlocked(true);
    loadMemory();
  };

  const loadMemory = async () => {
    try {
      const res = await fetch(`/api/memory?userId=${USER_ID}`);
      const data = await res.json();
      if (data.summary) setMemorySummary(data.summary);
      if (data.history?.length > 0) setMemoryHistory(data.history);
    } catch {}
  };

  const saveMemory = async (msgs) => {
    try {
      const userMessages = msgs.filter(m => m.role === "user").map(m => m.content).join(" | ");
      const newSession = { date: new Date().toLocaleDateString("pt-BR"), messages: msgs.length, topics: userMessages.slice(0, 200) };
      const updatedHistory = [...memoryHistory, newSession].slice(-20);
      const summary = `Last ${updatedHistory.length} sessions: ${updatedHistory.map(s => `[${s.date}: ${s.topics}]`).join(" ")}`.slice(0, 1000);
      await fetch("/api/memory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: USER_ID, summary, history: updatedHistory }),
      });
      setMemorySummary(summary);
      setMemoryHistory(updatedHistory);
    } catch {}
  };

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  // Free browser TTS
  const speak = (text) => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const clean = text.replace(/[❌✅💡🔊🌍✈️]/g, "").replace(/<[^>]+>/g, "").replace(/\*/g, "").replace(/&[a-z]+;/g, "").slice(0, 400);
    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.lang = "en-US";
    utterance.rate = 0.9;
    utterance.pitch = 1.1;
    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      const voice = voices.find(v => v.lang === "en-US" && v.name.toLowerCase().includes("female")) ||
                    voices.find(v => v.lang === "en-US" && v.name.toLowerCase().includes("samantha")) ||
                    voices.find(v => v.lang === "en-US") ||
                    voices.find(v => v.lang.startsWith("en"));
      if (voice) utterance.voice = voice;
    };
    loadVoices();
    if (window.speechSynthesis.getVoices().length === 0) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utterance);
  };

  const stopSpeaking = () => {
    window.speechSynthesis?.cancel();
    setSpeaking(false);
  };

  const sendMessage = async (textOverride) => {
    const text = (textOverride || input).trim();
    if (!text || loading) return;
    const newMessages = [...messages, { role: "user", content: text }];
    setMessages(newMessages);
    setInput("");
    setLoading(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: newMessages, memorySummary }),
      });
      const data = await res.json();
      const reply = data.reply || "Oops!";
      const finalMessages = [...newMessages, { role: "assistant", content: reply }];
      setMessages(finalMessages);
      setMsgCount(c => c + 1);
      // Audio plays only when user clicks ▶ listen
      if (finalMessages.filter(m => m.role === "user").length % 5 === 0) saveMemory(finalMessages);
    } catch {
      setMessages([...newMessages, { role: "assistant", content: "Oops! Try again 😅" }]);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const startRecording = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { alert("Use Chrome for voice recording!"); return; }
    const recognition = new SR();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    setRecording(true);
    recognition.start();
    recognition.onresult = e => { setRecording(false); sendMessage(e.results[0][0].transcript); };
    recognition.onerror = () => setRecording(false);
    recognition.onend = () => setRecording(false);
    mediaRecorderRef.current = recognition;
  };

  const endSession = () => {
    saveMemory(messages);
    setMessages([WELCOME_MESSAGE]);
    setMsgCount(0);
    stopSpeaking();
  };

  const today = new Date();
  const tripDate = new Date("2026-06-18");
  const daysLeft = Math.max(0, Math.ceil((tripDate - today) / (1000 * 60 * 60 * 24)));

  if (!unlocked) return <LockScreen onUnlock={handleUnlock} />;

  return (
    <>
      <Head><title>Maya — English Tutor</title><meta name="viewport" content="width=device-width, initial-scale=1" /></Head>
      <div style={{ fontFamily: "Georgia, serif", minHeight: "100vh", background: "#0d0d0d", color: "#f0ede6", display: "flex", flexDirection: "column", alignItems: "center", padding: "20px 16px" }}>
        <div style={{ width: "100%", maxWidth: "680px" }}>
          <div style={{ marginBottom: "24px", paddingBottom: "20px", borderBottom: "1px solid #2a2a2a" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div>
                <div style={{ fontSize: "11px", letterSpacing: "4px", color: "#c8a96e", textTransform: "uppercase", marginBottom: "6px" }}>English Tutor</div>
                <h1 style={{ fontSize: "36px", fontWeight: "normal", margin: 0, fontStyle: "italic" }}>Maya</h1>
                <div style={{ fontSize: "13px", color: "#666", marginTop: "4px" }}>your bilingual travel buddy</div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: "11px", letterSpacing: "2px", color: "#c8a96e", textTransform: "uppercase", marginBottom: "4px" }}>Europe in</div>
                <div style={{ fontSize: "32px", lineHeight: 1 }}>{daysLeft}</div>
                <div style={{ fontSize: "11px", color: "#555", marginTop: "2px" }}>days ✈️</div>
              </div>
            </div>
            <div style={{ marginTop: "16px", display: "flex", alignItems: "center", gap: "16px", flexWrap: "wrap" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <span style={{ fontSize: "12px", color: "#555", letterSpacing: "1px" }}>MAYA'S VOICE</span>
                <div onClick={() => { setAudioMode(!audioMode); stopSpeaking(); }} style={{ width: "44px", height: "24px", borderRadius: "12px", background: audioMode ? "#c8a96e" : "#2a2a2a", cursor: "pointer", position: "relative", transition: "background 0.3s", border: "1px solid #333" }}>
                  <div style={{ width: "18px", height: "18px", borderRadius: "50%", background: audioMode ? "#0d0d0d" : "#555", position: "absolute", top: "2px", left: audioMode ? "22px" : "2px", transition: "left 0.3s" }} />
                </div>
                <span style={{ fontSize: "12px", color: audioMode ? "#c8a96e" : "#444" }}>{audioMode ? "ON" : "OFF"}</span>
              </div>
              {memoryHistory.length > 0 && (
                <button onClick={() => setShowHistory(!showHistory)}
                  style={{ background: "none", border: "1px solid #2a2a2a", color: "#666", padding: "4px 12px", borderRadius: "2px", fontSize: "11px", cursor: "pointer", letterSpacing: "1px", fontFamily: "Georgia, serif" }}>
                  {showHistory ? "hide history" : `📚 ${memoryHistory.length} sessions`}
                </button>
              )}
            </div>
            {memorySummary && !showHistory && (
              <div style={{ marginTop: "12px", padding: "10px 14px", background: "#141414", border: "1px solid #1e1e1e", borderRadius: "2px", fontSize: "12px", color: "#555" }}>
                💾 Maya remembers your previous sessions
              </div>
            )}
            {showHistory && memoryHistory.length > 0 && (
              <div style={{ marginTop: "12px", padding: "14px", background: "#111", border: "1px solid #1e1e1e", borderRadius: "2px", maxHeight: "180px", overflowY: "auto" }}>
                <div style={{ fontSize: "11px", letterSpacing: "2px", color: "#c8a96e", marginBottom: "10px" }}>PAST SESSIONS</div>
                {memoryHistory.slice().reverse().map((s, i) => (
                  <div key={i} style={{ marginBottom: "8px", paddingBottom: "8px", borderBottom: "1px solid #1a1a1a" }}>
                    <div style={{ fontSize: "11px", color: "#c8a96e" }}>{s.date} — {s.messages} messages</div>
                    <div style={{ fontSize: "12px", color: "#555", marginTop: "2px" }}>{s.topics.slice(0, 100)}...</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div style={{ background: "#111", border: "1px solid #1e1e1e", borderRadius: "2px", minHeight: "380px", maxHeight: "440px", overflowY: "auto", padding: "24px", display: "flex", flexDirection: "column", gap: "20px", marginBottom: "16px" }}>
            {messages.map((msg, i) => (
              <div key={i} style={{ display: "flex", justifyContent: msg.role === "user" ? "flex-end" : "flex-start", alignItems: "flex-end", gap: "10px" }}>
                {msg.role === "assistant" && (
                  <div style={{ width: "30px", height: "30px", borderRadius: "50%", background: speaking ? "#e8c97e" : "#c8a96e", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "14px", flexShrink: 0, boxShadow: speaking ? "0 0 12px #c8a96e88" : "none" }}>
                    {speaking ? "♪" : "M"}
                  </div>
                )}
                <div style={{ maxWidth: "80%" }}>
                  <div style={{ padding: "12px 16px", borderRadius: "2px", background: msg.role === "user" ? "#c8a96e" : "#1a1a1a", color: msg.role === "user" ? "#0d0d0d" : "#e8e4dc", fontSize: "14px", lineHeight: "1.65", border: msg.role === "assistant" ? "1px solid #242424" : "none" }}
                    dangerouslySetInnerHTML={{ __html: formatMessage(msg.content) }} />
                  {msg.role === "assistant" && (
                    <div style={{ marginTop: "6px" }}>
                      <button onClick={() => speaking ? stopSpeaking() : speak(msg.content)}
                        style={{ background: "none", border: "1px solid #2a2a2a", color: speaking ? "#c8a96e" : "#555", padding: "3px 10px", borderRadius: "2px", fontSize: "11px", cursor: "pointer", letterSpacing: "1px", fontFamily: "Georgia, serif" }}>
                        {speaking ? "⏹ stop" : "▶ listen"}
                      </button>
                    </div>
                  )}
                </div>
                {msg.role === "user" && (
                  <div style={{ width: "30px", height: "30px", borderRadius: "50%", background: "#2a2a2a", border: "1px solid #333", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "11px", flexShrink: 0, color: "#888" }}>you</div>
                )}
              </div>
            ))}
            {loading && (
              <div style={{ display: "flex", alignItems: "flex-end", gap: "10px" }}>
                <div style={{ width: "30px", height: "30px", borderRadius: "50%", background: "#c8a96e", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "14px" }}>M</div>
                <div style={{ background: "#1a1a1a", border: "1px solid #242424", padding: "12px 18px", borderRadius: "2px", display: "flex", gap: "5px", alignItems: "center" }}>
                  {[0,1,2].map(d => <div key={d} style={{ width: "6px", height: "6px", borderRadius: "50%", background: "#c8a96e", animation: "pulse 1.2s ease-in-out infinite", animationDelay: `${d*0.2}s` }} />)}
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <div style={{ display: "flex", gap: "10px", alignItems: "flex-end" }}>
            <button onClick={recording ? () => { mediaRecorderRef.current?.stop(); setRecording(false); } : startRecording} disabled={loading}
              style={{ width: "64px", height: "64px", borderRadius: "2px", background: recording ? "#c8a96e" : "#1a1a1a", border: `1px solid ${recording ? "#c8a96e" : "#2a2a2a"}`, color: recording ? "#0d0d0d" : "#666", fontSize: "22px", cursor: loading ? "not-allowed" : "pointer", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: recording ? "0 0 16px #c8a96e55" : "none" }}>
              {recording ? "⏹" : "🎙️"}
            </button>
            <textarea ref={inputRef} value={input} onChange={e => setInput(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
              placeholder={recording ? "Listening... speak now!" : "Type in English or use the mic 🎙️"}
              rows={2} disabled={recording}
              style={{ flex: 1, background: "#111", border: "1px solid #2a2a2a", borderRadius: "2px", color: "#f0ede6", padding: "12px 16px", fontSize: "14px", fontFamily: "Georgia, serif", resize: "none", outline: "none", lineHeight: "1.6" }}
              onFocus={e => e.target.style.borderColor = "#c8a96e"}
              onBlur={e => e.target.style.borderColor = "#2a2a2a"} />
            <button onClick={() => sendMessage()} disabled={loading || !input.trim() || recording}
              style={{ background: loading || !input.trim() ? "#1e1e1e" : "#c8a96e", color: loading || !input.trim() ? "#444" : "#0d0d0d", border: "none", borderRadius: "2px", padding: "12px 20px", fontSize: "13px", letterSpacing: "2px", textTransform: "uppercase", cursor: loading || !input.trim() ? "not-allowed" : "pointer", fontFamily: "Georgia, serif", height: "64px" }}>
              Send
            </button>
          </div>

          {recording && <div style={{ marginTop: "10px", textAlign: "center", color: "#c8a96e", fontSize: "13px", letterSpacing: "1px" }}>🔴 Recording... speak clearly and tap ⏹ when done</div>}

          <div style={{ marginTop: "16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ fontSize: "11px", color: "#444", letterSpacing: "1px" }}>{msgCount} messages today</div>
            <button onClick={endSession}
              style={{ background: "none", border: "1px solid #2a2a2a", color: "#555", padding: "6px 14px", borderRadius: "2px", fontSize: "11px", letterSpacing: "2px", textTransform: "uppercase", cursor: "pointer", fontFamily: "Georgia, serif" }}>
              End session
            </button>
          </div>
        </div>
        <style>{`@keyframes pulse{0%,100%{opacity:0.3;transform:scale(0.8)}50%{opacity:1;transform:scale(1)}}*{box-sizing:border-box}::-webkit-scrollbar{width:4px}::-webkit-scrollbar-track{background:#0d0d0d}::-webkit-scrollbar-thumb{background:#2a2a2a;border-radius:2px}`}</style>
      </div>
    </>
  );
}
