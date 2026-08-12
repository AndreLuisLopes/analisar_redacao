import { NextRequest, NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { getSettings, saveSettings } from "@/lib/settings";

export async function GET(request: NextRequest) {
  if (!isAdmin(request)) return NextResponse.json({error:"Não autorizado."}, {status:401});
  return NextResponse.json(await getSettings());
}
export async function PUT(request: NextRequest) {
  if (!isAdmin(request)) return NextResponse.json({error:"Não autorizado."}, {status:401});
  const { prompt } = await request.json();
  if (typeof prompt !== "string" || prompt.trim().length < 50 || prompt.length > 6000) return NextResponse.json({error:"O prompt deve ter entre 50 e 6000 caracteres."}, {status:400});
  return NextResponse.json(await saveSettings(prompt.trim()));
}
