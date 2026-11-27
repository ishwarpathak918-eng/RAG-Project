import { useEffect, useRef, useState } from "react";
import { Bot, BookOpen, FileText, Upload, Send, Trash2, Sparkles, PanelLeftClose, PanelLeftOpen, LoaderCircle, MessageSquare, Plus, CheckCircle2 } from "lucide-react";

const API = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/$/, "");

export default function App() {
  const [docs, setDocs] = useState([]);
  const [messages, setMessages] = useState([{ role: "assistant", content: "Hi! I'm Knowbase. Upload your notes, PDFs, or documents, then ask me anything about them. I'll show which passages I used." }]);
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [collapsed, setCollapsed] = useState(false);
  const [apiOnline, setApiOnline] = useState(false);
  const fileRef = useRef(null);
  const bottomRef = useRef(null);

  async function loadDocs() {
    try {
      const r = await fetch(`${API}/api/documents`);
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || "Could not load documents");
      setDocs(data.documents || []);
      setApiOnline(true);
    } catch { setApiOnline(false); }
  }
  useEffect(() => { loadDocs(); }, []);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, busy]);

  async function uploadFile(file) {
    if (!file) return;
    setError("");
    setUploading(true);
    const form = new FormData();
    form.append("file", file);
    try {
      const r = await fetch(`${API}/api/documents`, { method: "POST", body: form });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || "Upload failed");
      await loadDocs();
      setMessages(prev => [...prev, { role: "assistant", content: `I've indexed **${data.document.filename}** into ${data.document.chunks} searchable passages. Ask me a question about it.` }]);
    } catch (e) { setError(e.message); }
    finally { setUploading(false); if (fileRef.current) fileRef.current.value = ""; }
  }

  async function deleteDoc(id, name) {
    if (!confirm(`Remove ${name} from the knowledge base?`)) return;
    try {
      const r = await fetch(`${API}/api/documents/${id}`, { method: "DELETE" });
      const data = await r.json();
      if (!r.ok || !data.removed) throw new Error(data.error || "Could not remove document");
      await loadDocs();
    } catch (e) { setError(e.message); }
  }

  async function sendMessage(e) {
    e?.preventDefault();
    const q = question.trim();
    if (!q || busy) return;
    setQuestion("");
    setError("");
    const history = messages.filter(m => ["user", "assistant"].includes(m.role)).slice(-8).map(m => ({ role: m.role, content: m.content }));
    setMessages(prev => [...prev, { role: "user", content: q }]);
    setBusy(true);
    try {
      const r = await fetch(`${API}/api/chat`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q, history })
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || "Chat request failed");
      setMessages(prev => [...prev, { role: "assistant", content: data.answer, sources: data.sources || [] }]);
    } catch (e) {
      setMessages(prev => [...prev, { role: "assistant", content: `I couldn't complete that request: ${e.message}` }]);
    } finally { setBusy(false); }
  }

  return <div className="app-shell">
    <aside className={`sidebar ${collapsed ? "collapsed" : ""}`}>
      <div className="brand"><div className="brand-mark"><BookOpen size={19}/></div>{!collapsed && <div><strong>knowbase</strong><span>YOUR DOCUMENT ASSISTANT</span></div>}</div>
      <button className="new-chat" onClick={() => setMessages([{ role: "assistant", content: "New conversation started. Your indexed documents are still available — what would you like to know?" }])}><Plus size={17}/>{!collapsed && "New conversation"}</button>
      {!collapsed && <>
        <div className="side-heading"><span>KNOWLEDGE BASE</span><button title="Upload document" onClick={() => fileRef.current?.click()}><Plus size={16}/></button></div>
        <div className="doc-list">
          {docs.length === 0 ? <div className="empty-docs"><FileText size={22}/><p>No documents yet</p><span>Upload a file to give your chatbot knowledge.</span></div> :
            docs.map(doc => <div className="doc-row" key={doc.id}><FileText size={17}/><div className="doc-meta"><b title={doc.filename}>{doc.filename}</b><small>{doc.chunks} passages</small></div><button title="Remove document" onClick={() => deleteDoc(doc.id, doc.filename)}><Trash2 size={14}/></button></div>)}
        </div>
        <div className="sidebar-bottom"><div className={`status-dot ${apiOnline ? "online" : ""}`}></div><span>{apiOnline ? "API connected" : "Connecting to API..."}</span></div>
      </>}
      <button className="collapse-btn" onClick={() => setCollapsed(v => !v)}>{collapsed ? <PanelLeftOpen size={18}/> : <PanelLeftClose size={18}/>}</button>
    </aside>

    <main className="main">
      <header className="topbar"><div><span className="eyebrow">YOUR PRIVATE KNOWLEDGE SPACE</span><h1>Document chat</h1></div><div className="top-actions"><span className="secure"><span/> RAG-powered answers</span><button className="upload-top" onClick={() => fileRef.current?.click()}><Upload size={16}/> Add documents</button></div></header>
      <input ref={fileRef} type="file" accept=".pdf,.txt,.md,.docx" hidden onChange={e => uploadFile(e.target.files?.[0])}/>
      <section className="chat-area">
        {messages.length === 1 && <div className="welcome"><div className="welcome-icon"><Sparkles size={25}/></div><h2>Answers grounded in <em>your</em> documents.</h2><p>Upload your study material, project files, or notes. Ask questions in natural language and get answers with source passages.</p><div className="suggestions"><button onClick={() => setQuestion("Summarize the key points in my documents.")}>Summarize my documents <span>↗</span></button><button onClick={() => setQuestion("Create important questions from my notes.")}>Create important questions <span>↗</span></button><button onClick={() => setQuestion("Explain the most important concepts simply.")}>Explain concepts simply <span>↗</span></button></div></div>}
        <div className="messages">
          {messages.map((m, i) => <div className={`message ${m.role}`} key={i}><div className="avatar">{m.role === "assistant" ? <Bot size={18}/> : "You"}</div><div className="message-body"><div className="message-label">{m.role === "assistant" ? "KNOWBASE" : "YOU"}</div><div className="message-text">{m.content.split(/(\*\*.*?\*\*)/g).map((part, j) => part.startsWith("**") ? <strong key={j}>{part.slice(2,-2)}</strong> : part)}</div>
            {m.sources?.length > 0 && <div className="sources"><div className="sources-title"><BookOpen size={14}/> RETRIEVED SOURCES</div>{m.sources.map((s,j)=><div className="source-card" key={j}><div><b>{s.label}</b><span>{s.filename} · passage {s.passage}</span></div><p>{s.excerpt}{s.excerpt.length >= 260 ? "…" : ""}</p></div>)}</div>}
          </div></div>)}
          {busy && <div className="message assistant"><div className="avatar"><Bot size={18}/></div><div className="message-body"><div className="message-label">KNOWBASE</div><div className="thinking"><span/><span/><span/> Searching your knowledge base…</div></div></div>}
          <div ref={bottomRef}/>
        </div>
      </section>
      {error && <div className="error-banner">{error}<button onClick={() => setError("")}>Dismiss</button></div>}
      <footer className="composer-wrap"><form className="composer" onSubmit={sendMessage}><textarea value={question} onChange={e => setQuestion(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } }} placeholder="Ask a question about your documents…" rows={1}/><button type="submit" disabled={!question.trim() || busy}><Send size={17}/></button></form><div className="composer-note"><span><CheckCircle2 size={13}/> Answers use retrieved document context</span><span>Enter to send · Shift + Enter for new line</span></div></footer>
    </main>
  </div>;
}
