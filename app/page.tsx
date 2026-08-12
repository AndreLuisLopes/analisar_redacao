"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, Camera, Check, ChevronDown, FileText, History, ImagePlus, LoaderCircle, PenLine, RotateCcw, Sparkles, X } from "lucide-react";
import type { EssayAnalysis } from "@/lib/types";

type SavedAnalysis = EssayAnalysis & { id: string; date: string; theme: string };

const steps = ["Lendo sua escrita", "Identificando a estrutura", "Avaliando as competências", "Preparando seu feedback"];

function compressImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const max = 1600;
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.78));
    };
    img.onerror = reject;
    img.src = url;
  });
}

export default function Home() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [image, setImage] = useState<string>();
  const [fileName, setFileName] = useState("");
  const [theme, setTheme] = useState("");
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [result, setResult] = useState<EssayAnalysis>();
  const [error, setError] = useState("");
  const [history, setHistory] = useState<SavedAnalysis[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  useEffect(() => {
    try { setHistory(JSON.parse(localStorage.getItem("essay-history") || "[]")); } catch {}
  }, []);

  useEffect(() => {
    if (!loading) return;
    const timer = setInterval(() => setLoadingStep((s) => Math.min(s + 1, steps.length - 1)), 1800);
    return () => clearInterval(timer);
  }, [loading]);

  async function selectFile(file?: File) {
    if (!file) return;
    if (!file.type.startsWith("image/")) return setError("Escolha uma imagem JPG, PNG ou HEIC.");
    if (file.size > 12 * 1024 * 1024) return setError("A imagem deve ter no máximo 12 MB.");
    setError("");
    setFileName(file.name);
    try { setImage(await compressImage(file)); } catch { setError("Não foi possível ler esta imagem."); }
  }

  async function analyze() {
    if (!image) return;
    setLoading(true); setLoadingStep(0); setError("");
    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image, theme: theme.trim() }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Não foi possível corrigir sua redação.");
      setResult(data);
      const saved = { ...data, id: crypto.randomUUID(), date: new Date().toISOString(), theme: theme || "Tema livre" };
      const updated = [saved, ...history].slice(0, 8);
      setHistory(updated);
      localStorage.setItem("essay-history", JSON.stringify(updated));
    } catch (e) { setError(e instanceof Error ? e.message : "Erro inesperado."); }
    finally { setLoading(false); }
  }

  function reset() { setResult(undefined); setImage(undefined); setFileName(""); setTheme(""); setError(""); }

  return (
    <main>
      <header className="topbar">
        <a className="brand" href="#"><span className="brand-mark"><PenLine size={19}/></span><span>entrelinhas</span></a>
        <button className="history-button" onClick={() => setShowHistory(true)}><History size={17}/> Meu histórico</button>
      </header>

      {!result ? (
        <section className="hero page-enter">
          <div className="eyebrow"><Sparkles size={14}/> Sua escrita, cada vez melhor</div>
          <h1>Todo grande texto<br/>começa com um <em>rascunho.</em></h1>
          <p className="subtitle">Envie uma foto da sua redação e receba uma análise completa,<br className="desktop"/> clara e feita para você evoluir.</p>

          <div className="workspace-card">
            <div className="field-group">
              <label htmlFor="theme">Tema da redação <span>opcional</span></label>
              <input id="theme" value={theme} onChange={(e) => setTheme(e.target.value)} placeholder="Ex: Desafios para a valorização da cultura indígena no Brasil" maxLength={180}/>
            </div>
            <div
              className={`dropzone ${dragging ? "dragging" : ""} ${image ? "has-image" : ""}`}
              onDragOver={(e) => {e.preventDefault(); setDragging(true)}}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {e.preventDefault(); setDragging(false); selectFile(e.dataTransfer.files[0])}}
              onClick={() => !image && inputRef.current?.click()}
            >
              <input ref={inputRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => selectFile(e.target.files?.[0])}/>
              {image ? <>
                <img src={image} alt="Prévia da redação"/>
                <div className="image-info"><span><Check size={15}/> {fileName}</span><button onClick={(e) => {e.stopPropagation(); setImage(undefined)}} aria-label="Remover"><X size={16}/></button></div>
              </> : <>
                <div className="upload-icon"><ImagePlus size={28}/></div>
                <strong>Arraste sua foto aqui</strong>
                <p>ou clique para escolher do dispositivo</p>
                <span className="file-hint">JPG, PNG ou HEIC · até 12 MB</span>
                <button className="camera-link" type="button"><Camera size={16}/> Tirar uma foto</button>
              </>}
            </div>
            {error && <div className="error-message">{error}</div>}
            <button className="primary-button" disabled={!image || loading} onClick={analyze}>
              {loading ? <><LoaderCircle className="spin" size={19}/>{steps[loadingStep]}…</> : <>Analisar minha redação <ArrowRight size={19}/></>}
            </button>
            <p className="privacy">Sua foto é usada apenas para a análise e não fica salva em nossos servidores.</p>
          </div>

          <div className="features">
            <div><span>01</span><strong>Fotografe</strong><p>Uma foto nítida da redação inteira.</p></div>
            <div><span>02</span><strong>Envie</strong><p>A IA lê e avalia seu texto.</p></div>
            <div><span>03</span><strong>Evolua</strong><p>Receba orientações práticas.</p></div>
          </div>
        </section>
      ) : <Results result={result} reset={reset}/>}

      {showHistory && <div className="modal-backdrop" onMouseDown={() => setShowHistory(false)}>
        <aside className="history-panel" onMouseDown={(e) => e.stopPropagation()}>
          <div className="panel-head"><div><span className="overline">SEU PROGRESSO</span><h2>Histórico</h2></div><button onClick={() => setShowHistory(false)}><X/></button></div>
          {history.length ? history.map((item) => <button className="history-item" key={item.id} onClick={() => {setResult(item); setShowHistory(false)}}>
            <div><strong>{item.theme}</strong><span>{new Date(item.date).toLocaleDateString("pt-BR")}</span></div><b>{item.score}</b>
          </button>) : <div className="empty-history"><FileText/><p>Suas análises aparecerão aqui.</p></div>}
        </aside>
      </div>}
    </main>
  );
}

function Results({ result, reset }: { result: EssayAnalysis; reset: () => void }) {
  const [openText, setOpenText] = useState(false);
  return <section className="results page-enter">
    <div className="results-heading"><div><span className="overline">ANÁLISE CONCLUÍDA</span><h1>Seu texto, <em>mais forte.</em></h1><p>{result.summary}</p></div><button className="secondary-button" onClick={reset}><RotateCcw size={17}/> Nova redação</button></div>
    <div className="score-grid">
      <div className="total-score"><span>SUA NOTA</span><strong>{result.score}</strong><small>de 1000 pontos</small><div className="score-track"><i style={{width: `${result.score / 10}%`}}/></div></div>
      <div className="competencies">
        {result.competencies.map((c, i) => <div className="competency" key={i}><div className="competency-top"><span><b>C{i+1}</b>{c.name}</span><strong>{c.score}<small>/200</small></strong></div><div className="mini-track"><i style={{width: `${c.score / 2}%`}}/></div><p>{c.feedback}</p></div>)}
      </div>
    </div>
    <div className="feedback-grid">
      <FeedbackCard title="O que você fez bem" items={result.strengths} tone="good"/>
      <FeedbackCard title="Pontos para ajustar" items={result.corrections} tone="attention"/>
      <FeedbackCard title="Próximos passos" items={result.nextSteps} tone="next"/>
    </div>
    <button className="transcription-toggle" onClick={() => setOpenText(!openText)}><span><FileText size={18}/> Transcrição identificada</span><ChevronDown className={openText ? "rotated" : ""}/></button>
    {openText && <div className="transcription">{result.transcription}</div>}
  </section>;
}

function FeedbackCard({ title, items, tone }: { title: string; items: string[]; tone: string }) {
  return <article className={`feedback-card ${tone}`}><h3>{title}</h3>{items.map((x, i) => <p key={i}><span>{i + 1}</span>{x}</p>)}</article>;
}
