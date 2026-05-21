import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function isAuthed(): Promise<boolean> {
  const store = await cookies();
  const cookie = store.get("master_auth");
  return !!cookie && cookie.value === process.env.MASTER_SECRET;
}

export function unauthorized() {
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}
