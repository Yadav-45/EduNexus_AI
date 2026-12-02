import React, { useEffect, useRef, useState } from "react";
import AppLayout from "../components/AppLayout";
import api from "../api/axios";
import { Bot, Send, Sparkles, ShieldCheck, RotateCcw, Copy, Check, AlertCircle, LoaderCircle, Users, ClipboardList } from "lucide-react";

const ROLE_PROMPTS = {
  OWNER: ["Give me a school performance overview", "How much fee is outstanding?", "How many active students do we have?", "How many admissions are pending?"],
  ADMIN: ["How many active students are there?", "How many admissions are pending?", "What should I review today?"],
  TEACHER: ["How can I support students who are falling behind?", "Help me plan a revision lesson", "Suggest ways to improve classroom engagement"],
  STUDENT: ["Explain a difficult topic in simple words", "Help me make a study plan", "How can I prepare for my next exam?"],
  PARENT: ["How can I support my child's learning at home?", "What questions should I ask the class teacher?", "Suggest a healthy study routine for my child"]
};
const ROLE_LABELS = { OWNER: "School leadership", ADMIN: "School administration", TEACHER: "Teaching assistant", STUDENT: "Learning assistant", PARENT: "Parent assistant" };
function makeMessage(role, text, extra = {}) { return { id: String(Date.now()) + "-" + String(Math.random()), role, text, time: new Date(), ...extra }; }

export default function AICopilot() {
  const [role, setRole] = useState((localStorage.getItem("user_role") || "ADMIN").toUpperCase());
  const [capabilities, setCapabilities] = useState([]);
  const [messages, setMessages] = useState([makeMessage("assistant", "Hello! I'm EduNexus AI Copilot. I can help you understand school information and work through questions based on the access available to your account. What would you like help with?")]);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copiedId, setCopiedId] = useState(null);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    let active = true;
    api.get("/ai/copilot/capabilities").then(({ data }) => {
      if (!active) return;
      setRole((data.role || role).toUpperCase());
      setCapabilities(data.capabilities || []);
    }).catch(() => {});
    return () => { active = false; };
  }, []);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [messages, loading]);
  const prompts = ROLE_PROMPTS[role] || ROLE_PROMPTS.ADMIN;

  async function sendMessage(value = question) {
    const text = value.trim();
    if (!text || loading) return;
    setError("");
    setMessages((items) => [...items, makeMessage("user", text)]);
    setQuestion("");
    setLoading(true);
    try {
      const { data } = await api.post("/ai/copilot", { question: text });
      if (!data?.success || !data?.answer) throw new Error("The Copilot returned an empty response.");
      setRole((data.role || role).toUpperCase());
      setMessages((items) => [...items, makeMessage("assistant", data.answer, { source: data.source || "EduNexus AI Copilot", suggestions: data.suggestions || [] })]);
    } catch (err) {
      const status = err.response?.status;
      const detail = err.response?.data?.detail;
      let message = "I couldn't reach the EduNexus Copilot service. Please try again.";
      if (status === 401) message = "Your session has expired or is not valid. Please sign in again.";
      else if (status === 403) message = "Your account does not currently have permission to use the Copilot.";
      else if (status === 503) message = "The school database is currently unavailable. The Copilot cannot safely answer school-data questions until the connection is restored.";
      else if (typeof detail === "string") message = detail;
      setError(message);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  }

  function resetChat() {
    setMessages([makeMessage("assistant", "Chat cleared. What would you like help with?")]);
    setError("");
  }
  async function copyText(id, text) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1500);
    } catch { setError("Clipboard access is unavailable in this browser."); }
  }

  return (
    <AppLayout title="EduNexus AI Copilot" subtitle="Your role-aware assistant for school operations, learning and decision support."
      actions={<button type="button" onClick={resetChat} className="btn btn-secondary" style={{display:"inline-flex",alignItems:"center",gap:8}}><RotateCcw size={14}/> Clear chat</button>}>
      <div className="copilot-layout" style={{display:"grid",gridTemplateColumns:"minmax(0,1fr) 280px",gap:18,minHeight:"calc(100vh - 180px)"}}>
        <section style={{display:"flex",flexDirection:"column",minHeight:560,background:"var(--bg-surface, #101827)",border:"1px solid var(--border-default, #263244)",borderRadius:16,overflow:"hidden"}}>
          <div style={{padding:"16px 20px",borderBottom:"1px solid var(--border-default, #263244)",display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,flexWrap:"wrap"}}>
            <div style={{display:"flex",alignItems:"center",gap:12}}>
              <div style={{width:42,height:42,borderRadius:13,display:"grid",placeItems:"center",background:"linear-gradient(135deg,#4f46e5,#0891b2)",color:"white"}}><Bot size={22}/></div>
              <div><div style={{fontWeight:750,color:"var(--text-bright, #f8fafc)"}}>EduNexus Copilot</div><div style={{fontSize:12,color:"var(--text-secondary, #94a3b8)"}}>{ROLE_LABELS[role] || "School assistant"}</div></div>
            </div>
            <div style={{display:"inline-flex",alignItems:"center",gap:7,padding:"6px 10px",borderRadius:999,border:"1px solid rgba(16,185,129,.25)",background:"rgba(16,185,129,.08)",fontSize:11,color:"#34d399"}}><ShieldCheck size={13}/> Authenticated session</div>
          </div>
          <div style={{flex:1,overflowY:"auto",padding:20,display:"flex",flexDirection:"column",gap:16}}>
            {messages.map((msg) => (
              <div key={msg.id} style={{display:"flex",gap:10,alignSelf:msg.role==="user"?"flex-end":"flex-start",maxWidth:"min(88%, 760px)",flexDirection:msg.role==="user"?"row-reverse":"row"}}>
                <div style={{width:32,height:32,flexShrink:0,borderRadius:10,display:"grid",placeItems:"center",background:msg.role==="user"?"#3730a3":"rgba(8,145,178,.15)",color:msg.role==="user"?"#fff":"#67e8f9"}}>{msg.role==="user"?<Users size={16}/>:<Bot size={17}/>}</div>
                <div style={{minWidth:0}}>
                  <div style={{padding:"13px 15px",borderRadius:msg.role==="user"?"14px 4px 14px 14px":"4px 14px 14px 14px",background:msg.role==="user"?"#3730a3":"rgba(148,163,184,.08)",border:"1px solid rgba(148,163,184,.14)",color:"var(--text-bright, #f8fafc)",fontSize:13.5,lineHeight:1.65,whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{msg.text}</div>
                  {msg.role==="assistant" && <div style={{display:"flex",alignItems:"center",gap:10,marginTop:6,fontSize:10.5,color:"var(--text-secondary, #94a3b8)"}}><span>{msg.source || "EduNexus AI"}</span><button type="button" onClick={()=>copyText(msg.id,msg.text)} aria-label="Copy answer" style={{display:"inline-flex",alignItems:"center",gap:4,border:0,background:"transparent",color:"inherit",cursor:"pointer"}}>{copiedId===msg.id?<Check size={12}/>:<Copy size={12}/>} {copiedId===msg.id?"Copied":"Copy"}</button></div>}
                  {msg.suggestions?.length>0 && <div style={{display:"flex",flexWrap:"wrap",gap:6,marginTop:10}}>{msg.suggestions.slice(0,4).map((item)=><button key={item} type="button" onClick={()=>sendMessage(item)} disabled={loading} style={{border:"1px solid rgba(99,102,241,.35)",background:"rgba(99,102,241,.08)",color:"#c7d2fe",borderRadius:999,padding:"6px 10px",fontSize:11,cursor:"pointer"}}>{item}</button>)}</div>}
                </div>
              </div>
            ))}
            {loading && <div style={{display:"flex",alignItems:"center",gap:9,color:"var(--text-secondary, #94a3b8)",fontSize:12}}><LoaderCircle size={16} className="animate-spin"/> Checking your access and preparing an answer…</div>}
            <div ref={bottomRef}/>
          </div>
          {error && <div role="alert" style={{margin:"0 18px 12px",padding:"10px 12px",borderRadius:10,display:"flex",gap:8,alignItems:"flex-start",background:"rgba(239,68,68,.08)",border:"1px solid rgba(239,68,68,.25)",color:"#fca5a5",fontSize:12}}><AlertCircle size={15} style={{flexShrink:0}}/>{error}</div>}
          <form onSubmit={(event)=>{event.preventDefault();sendMessage();}} style={{padding:14,borderTop:"1px solid var(--border-default, #263244)",display:"flex",gap:10,alignItems:"flex-end"}}>
            <textarea ref={inputRef} value={question} onChange={(event)=>setQuestion(event.target.value)} onKeyDown={(event)=>{if(event.key==="Enter"&&!event.shiftKey){event.preventDefault();sendMessage();}}} rows={2} maxLength={2000} placeholder="Ask EduNexus about your school…" aria-label="Message EduNexus Copilot" style={{flex:1,minWidth:0,resize:"vertical",maxHeight:130,padding:"12px 14px",borderRadius:11,border:"1px solid var(--border-default, #334155)",background:"rgba(2,6,23,.35)",color:"var(--text-bright, #f8fafc)",font:"inherit",fontSize:13,outline:"none"}}/>
            <button type="submit" disabled={loading||question.trim().length<3} aria-label="Send message" style={{width:44,height:44,flexShrink:0,border:0,borderRadius:11,display:"grid",placeItems:"center",background:loading||question.trim().length<3?"#334155":"linear-gradient(135deg,#4f46e5,#0891b2)",color:"white",cursor:loading?"wait":"pointer"}}><Send size={17}/></button>
          </form>
          <div style={{padding:"0 16px 12px",fontSize:10.5,color:"var(--text-secondary, #94a3b8)"}}>Read-only assistant. It cannot modify school records. Do not enter passwords or sensitive personal information.</div>
        </section>
        <aside style={{display:"flex",flexDirection:"column",gap:14}}>
          <div style={{padding:17,borderRadius:15,background:"var(--bg-surface, #101827)",border:"1px solid var(--border-default, #263244)"}}>
            <div style={{display:"flex",alignItems:"center",gap:8,fontWeight:700,fontSize:13,color:"var(--text-bright, #f8fafc)"}}><Sparkles size={16} color="#a5b4fc"/> Suggested questions</div>
            <div style={{display:"grid",gap:8,marginTop:13}}>{prompts.map((item)=><button key={item} type="button" onClick={()=>sendMessage(item)} disabled={loading} style={{textAlign:"left",padding:"10px 11px",borderRadius:10,border:"1px solid var(--border-default, #263244)",background:"rgba(148,163,184,.04)",color:"var(--text-secondary, #cbd5e1)",fontSize:11.5,lineHeight:1.45,cursor:"pointer"}}>{item}</button>)}</div>
          </div>
          <div style={{padding:17,borderRadius:15,background:"var(--bg-surface, #101827)",border:"1px solid var(--border-default, #263244)"}}>
            <div style={{fontWeight:700,fontSize:13,color:"var(--text-bright, #f8fafc)",marginBottom:12}}>Your access</div>
            <div style={{fontSize:12,color:"var(--text-secondary, #94a3b8)",marginBottom:10}}>Signed-in role</div>
            <div style={{display:"inline-flex",padding:"6px 10px",borderRadius:8,background:"rgba(99,102,241,.12)",color:"#c7d2fe",fontSize:11,fontWeight:700}}>{role}</div>
            <div style={{height:1,background:"var(--border-default, #263244)",margin:"14px 0"}}/>
            <div style={{fontSize:12,fontWeight:650,color:"var(--text-bright, #f8fafc)",marginBottom:8}}>Available capabilities</div>
            {capabilities.length ? capabilities.map((item)=><div key={item.name} style={{display:"flex",gap:7,alignItems:"flex-start",marginTop:8,fontSize:11.5,color:"var(--text-secondary, #cbd5e1)"}}><Check size={13} color="#34d399" style={{flexShrink:0,marginTop:1}}/><span>{item.name}</span></div>) : <div style={{fontSize:11.5,color:"var(--text-secondary, #94a3b8)"}}>Capabilities load after the backend connection is verified.</div>}
          </div>
          <div style={{padding:15,borderRadius:15,background:"rgba(8,145,178,.06)",border:"1px solid rgba(8,145,178,.2)",fontSize:11.5,lineHeight:1.6,color:"var(--text-secondary, #cbd5e1)"}}>
            <div style={{display:"flex",alignItems:"center",gap:7,fontWeight:700,color:"#67e8f9",marginBottom:6}}><ClipboardList size={14}/> Data protection</div>
            Responses are limited by your authenticated role. Chat messages are held in page memory only and are not saved to browser storage.
          </div>
        </aside>
      </div>
      <style>{'@media(max-width:900px){.copilot-layout{grid-template-columns:1fr!important}} .animate-spin{animation:copilot-spin 1s linear infinite}@keyframes copilot-spin{to{transform:rotate(360deg)}}'}</style>
    </AppLayout>
  );
}
