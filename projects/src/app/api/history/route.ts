import { NextRequest, NextResponse } from "next/server";
import { getSupabaseClient } from "@/storage/database/supabase-client";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const keyword = searchParams.get("keyword") || "";
  const page = parseInt(searchParams.get("page") || "1", 10);
  const pageSize = parseInt(searchParams.get("pageSize") || "20", 10);
  const direction = searchParams.get("direction") || "";

  const client = getSupabaseClient();

  let query = client
    .from("translation_history")
    .select("id, source_text, translated_text, reading, direction, feedback, created_at", {
      count: "exact",
    })
    .order("created_at", { ascending: false })
    .range((page - 1) * pageSize, page * pageSize - 1);

  if (keyword) {
    const escapedKeyword = keyword.replace(/[%_]/g, "\\$&");
    query = query.or(
      `source_text.ilike.%${escapedKeyword}%,translated_text.ilike.%${escapedKeyword}%`
    );
  }

  if (direction) {
    query = query.eq("direction", direction);
  }

  const { data, error, count } = await query;

  if (error) {
    return NextResponse.json(
      { error: `查询失败: ${error.message}` },
      { status: 500 }
    );
  }

  return NextResponse.json({
    data,
    total: count,
    page,
    pageSize,
  });
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { source_text, translated_text, reading, direction } = body;

  if (!source_text || !translated_text) {
    return NextResponse.json(
      { error: "源文本和翻译文本不能为空" },
      { status: 400 }
    );
  }

  const client = getSupabaseClient();

  const { data, error } = await client
    .from("translation_history")
    .insert({
      source_text,
      translated_text,
      reading: reading || null,
      direction: direction || "ja2zh",
    })
    .select()
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { error: `保存失败: ${error.message}` },
      { status: 500 }
    );
  }

  return NextResponse.json({ data });
}
