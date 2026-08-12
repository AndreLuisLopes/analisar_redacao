"use client";

import { FormEvent, useEffect, useState } from "react";
import { ArrowLeft, Check, Eye, EyeOff, LoaderCircle, LockKeyhole, LogOut, PenLine, Save, Settings2 } from "lucide-react";

export default function AdminPage() {
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [updatedAt, setUpdatedAt] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function loadSettings() {
    const res = await fetch("/api/admin/settings");
    if (res.ok) { const data = await res.json(); setPrompt(data.prompt); setUpdatedAt(data.updatedAt); setAuthenticated(true); }
    else setAuthenticated(false);
  }
  useEffect(() => { loadSettings(); }, []);

  async function login(e: FormEvent) {
    e.preventDefault(); setBusy(true); setMessage("");
    const res = await fetch("/api/admin/login", { method: "POST", headers: {"Content-Type":"application/json"}, body: JSON.stringify({password}) });
    setBusy(false);
    if (res.ok) loadSettings(); else setMessage("Senha incorreta. Tente novamente.");
  }

  async function save() {
    setBusy(true); setMessage("");
    const res = await fetch("/api/admin/settings", {method:"PUT", headers:{"Content-Type":"application/json"}, body:JSON.stringify({prompt})});
    const data = await res.json(); setBusy(false);
    if (res.ok) { setUpdatedAt(data.updatedAt); setMessage("Prompt salvo com sucesso."); } else setMessage(data.error || "Não foi possível salvar.");
  }

  async function logout() { await fetch("/api/admin/logout", {method:"POST"}); setAuthenticated(false); setPassword(""); }

  if (authenticated === null) return <div className="admin-loading"><LoaderCircle className="spin"/></div>;
  if (!authenticated) return <main className="admin-login">
    <a className="brand" href="/"><span className="brand-mark"><PenLine size={19}/></span><span>entrelinhas</span></a>
    <form className="login-card page-enter" onSubmit={login}>
      <div className="admin-icon"><LockKeyhole/></div><span className="overline">ÁREA RESTRITA</span><h1>Olá, administrador.</h1><p>Entre para configurar a experiência de correção.</p>
      <label>Senha</label><div className="password-field"><input type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Sua senha de acesso" autoFocus/><button type="button" onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff/> : <Eye/>}</button></div>
      {message && <div className="error-message">{message}</div>}
      <button className="primary-button" disabled={busy || !password}>{busy ? <LoaderCircle className="spin"/> : <>Entrar <ArrowLeft className="login-arrow"/></>}</button>
      <a href="/" className="back-link"><ArrowLeft/> Voltar para o início</a>
    </form>
  </main>;

  return <main className="admin-page">
    <header className="topbar"><a className="brand" href="/"><span className="brand-mark"><PenLine size={19}/></span><span>entrelinhas</span></a><button className="history-button" onClick={logout}><LogOut size={16}/> Sair</button></header>
    <section className="admin-content page-enter">
      <div className="admin-title"><div><span className="overline">PAINEL ADMINISTRATIVO</span><h1>Configure a <em>correção.</em></h1><p>Ajuste as instruções que orientam a inteligência artificial.</p></div><div className="admin-icon"><Settings2/></div></div>
      <div className="prompt-card"><div className="prompt-head"><div><h2>Prompt de análise</h2><p>Este texto será enviado junto com cada redação.</p></div><span>{prompt.length} caracteres</span></div>
        <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} maxLength={6000}/>
        <div className="prompt-footer"><small>{updatedAt && `Última alteração: ${new Date(updatedAt).toLocaleString("pt-BR")}`}</small><button className="primary-button compact" onClick={save} disabled={busy || prompt.trim().length < 50}>{busy ? <LoaderCircle className="spin"/> : <><Save size={17}/> Salvar alterações</>}</button></div>
        {message && <div className={message.includes("sucesso") ? "success-message" : "error-message"}><Check size={16}/>{message}</div>}
      </div>
      <div className="cost-tip"><strong>Como economizamos créditos</strong><p>As fotos são comprimidas antes do envio, processadas em baixa resolução e a resposta tem um limite de tamanho. Um prompt direto também reduz o consumo.</p></div>
    </section>
  </main>;
}
