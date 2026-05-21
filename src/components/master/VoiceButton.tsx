"use client";

import { useRef, useState, useCallback, useEffect } from "react";
import { Mic, Loader2, X, MicOff } from "lucide-react";
import type { Ingredient } from "@/lib/ingredients";

interface ParseResult {
  ingredients: Ingredient[];
  strength: string;
  tableNumber: string | null;
  description: string | null;
}

interface Props {
  onResult: (result: ParseResult) => void;
}

type State = "idle" | "listening" | "processing" | "error";
type Mode = "speech" | "recorder" | "none";

async function parseTranscript(transcript: string): Promise<ParseResult> {
  const res = await fetch("/api/ai/parse-session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ transcript }),
  });
  const data = await res.json();
  if (data.error) throw new Error(data.error);
  return data;
}

async function transcribeAudio(blob: Blob): Promise<string> {
  const ext = blob.type.includes("ogg") ? "ogg" : blob.type.includes("webm") ? "webm" : "mp4";
  const file = new File([blob], `audio.${ext}`, { type: blob.type });
  const form = new FormData();
  form.append("audio", file);
  const res = await fetch("/api/ai/transcribe", { method: "POST", body: form });
  const data = await res.json();
  if (data.error) throw new Error(data.error);
  return data.transcript;
}

export default function VoiceButton({ onResult }: Props) {
  const [state, setState] = useState<State>("idle");
  const [displayTranscript, setDisplayTranscript] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [mode, setMode] = useState<Mode>("none");

  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const transcriptRef = useRef("");
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const hasSpeech = "SpeechRecognition" in window || "webkitSpeechRecognition" in window;
    const hasRecorder = "MediaRecorder" in window;
    if (hasSpeech) setMode("speech");
    else if (hasRecorder) setMode("recorder");
    else setMode("none");
  }, []);

  const showError = useCallback((msg: string) => {
    setErrorMsg(msg);
    setState("error");
    setTimeout(() => { setState("idle"); setErrorMsg(""); }, 3000);
  }, []);

  // ── Speech Recognition path (Chrome / Safari) ──────────────────────────
  const startSpeech = useCallback(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const SR: new () => SpeechRecognition = (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition;
    transcriptRef.current = "";
    const recognition = new SR();
    recognition.lang = "ru-RU";
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognitionRef.current = recognition;

    recognition.onstart = () => { setState("listening"); setDisplayTranscript(""); };
    recognition.onresult = (e: SpeechRecognitionEvent) => {
      const text = e.results[e.results.length - 1][0].transcript;
      transcriptRef.current = text;
      setDisplayTranscript(text);
    };
    recognition.onerror = (e: SpeechRecognitionErrorEvent) => {
      if (e.error === "aborted") return;
      showError("Не удалось распознать. Попробуй ещё раз.");
    };
    recognition.onend = () => {
      const final = transcriptRef.current.trim();
      if (!final) { setState("idle"); return; }
      setState("processing");
      parseTranscript(final)
        .then((r) => { onResult(r); setState("idle"); setDisplayTranscript(""); })
        .catch(() => showError("Ошибка AI. Попробуй ещё раз."));
    };
    recognition.start();
  }, [onResult, showError]);

  const stopSpeech = useCallback(() => {
    recognitionRef.current?.stop();
  }, []);

  // ── MediaRecorder path (Firefox / старый Android) ───────────────────────
  const startRecorder = useCallback(async () => {
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      showError("Нет доступа к микрофону");
      return;
    }

    // Выбираем поддерживаемый формат
    const mimeType = ["audio/webm", "audio/ogg;codecs=opus", "audio/mp4"]
      .find((t) => MediaRecorder.isTypeSupported(t)) ?? "";

    const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    chunksRef.current = [];
    recorderRef.current = recorder;

    recorder.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
    recorder.onstart = () => { setState("listening"); setDisplayTranscript(""); };

    recorder.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      const blob = new Blob(chunksRef.current, { type: mimeType || "audio/webm" });
      if (blob.size < 1000) { setState("idle"); return; }
      setState("processing");
      setDisplayTranscript("Распознаю голос…");
      transcribeAudio(blob)
        .then((transcript) => {
          setDisplayTranscript(transcript);
          return parseTranscript(transcript);
        })
        .then((r) => { onResult(r); setState("idle"); setDisplayTranscript(""); })
        .catch(() => showError("Ошибка распознавания. Попробуй ещё раз."));
    };

    recorder.start();
  }, [onResult, showError]);

  const stopRecorder = useCallback(() => {
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
  }, []);

  // ── Unified handlers ─────────────────────────────────────────────────────
  const handlePointerDown = useCallback(() => {
    if (state !== "idle") return;
    if (mode === "speech") startSpeech();
    else if (mode === "recorder") startRecorder();
    else showError("Микрофон не поддерживается в этом браузере");
  }, [state, mode, startSpeech, startRecorder, showError]);

  const handlePointerUp = useCallback(() => {
    if (mode === "speech") stopSpeech();
    else if (mode === "recorder") stopRecorder();
  }, [mode, stopSpeech, stopRecorder]);

  const isListening = state === "listening";
  const isProcessing = state === "processing";
  const isError = state === "error";

  return (
    <div className="flex flex-col items-center gap-2">
      {/* Status text */}
      <div className="min-h-5 flex items-center justify-center">
        {isListening && displayTranscript && (
          <p className="text-xs text-white/50 text-center px-4 truncate max-w-[280px]">
            {displayTranscript}
          </p>
        )}
        {isListening && !displayTranscript && (
          <p className="text-xs text-[#38bdf8]/70 animate-pulse">Слушаю…</p>
        )}
        {isProcessing && (
          <p className="text-xs text-white/40 animate-pulse">
            {displayTranscript || "Обрабатываю…"}
          </p>
        )}
        {isError && (
          <p className="text-xs text-red-400 flex items-center gap-1">
            <X className="w-3 h-3 shrink-0" /> {errorMsg}
          </p>
        )}
      </div>

      {/* Mic button */}
      <button
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        disabled={isProcessing}
        className="relative flex items-center justify-center rounded-full transition-all active:scale-95 disabled:opacity-50 select-none"
        style={{
          width: 64,
          height: 64,
          background: isListening
            ? "rgba(14,165,233,0.25)"
            : isError
              ? "rgba(239,68,68,0.15)"
              : "rgba(255,255,255,0.07)",
          border: `2px solid ${
            isListening
              ? "rgba(14,165,233,0.7)"
              : isError
                ? "rgba(239,68,68,0.5)"
                : "rgba(255,255,255,0.12)"
          }`,
          boxShadow: isListening ? "0 0 24px rgba(14,165,233,0.4)" : "none",
          touchAction: "none",
        }}
      >
        {isProcessing ? (
          <Loader2 className="w-6 h-6 text-white/60 animate-spin" />
        ) : mode === "none" ? (
          <MicOff className="w-6 h-6 text-white/30" />
        ) : (
          <Mic
            className="w-6 h-6 transition-colors"
            style={{
              color: isListening ? "#38bdf8" : isError ? "#f87171" : "rgba(255,255,255,0.5)",
            }}
          />
        )}

        {isListening && (
          <span
            className="absolute inset-0 rounded-full animate-ping"
            style={{ background: "rgba(14,165,233,0.2)" }}
          />
        )}
      </button>

      <p className="text-[10px] text-white/25 text-center leading-tight">
        {isListening
          ? "Отпусти когда закончишь"
          : mode === "none"
            ? "Не поддерживается"
            : "Держи и говори"}
      </p>
    </div>
  );
}
