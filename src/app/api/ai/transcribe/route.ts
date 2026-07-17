import { NextResponse } from "next/server";
import OpenAI from "openai";
import { isAuthed, unauthorized } from "@/lib/auth";

export async function POST(req: Request) {
  if (!await isAuthed()) return unauthorized();

  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json({ error: "OPENAI_API_KEY не настроен" }, { status: 500 });
  }

  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

  const formData = await req.formData();
  const audio = formData.get("audio") as File | null;

  if (!audio) {
    return NextResponse.json({ error: "audio обязателен" }, { status: 400 });
  }

  const MAX_SIZE = 10 * 1024 * 1024; // 10 МБ — голосовая команда мастера не бывает длиннее
  if (audio.size > MAX_SIZE) {
    return NextResponse.json({ error: "Файл слишком большой" }, { status: 413 });
  }

  const transcription = await openai.audio.transcriptions.create({
    file: audio,
    model: "whisper-1",
    language: "ru",
  });

  return NextResponse.json({ transcript: transcription.text });
}
