import { NextRequest, NextResponse } from "next/server";
import { getDb, translationHistory } from "@/storage/database/drizzle-client";
import { ilike, eq, desc, and, or } from "drizzle-orm";
import { sql } from "drizzle-orm";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const keyword = searchParams.get("keyword") || "";
  const page = parseInt(searchParams.get("page") || "1", 10);
  const pageSize = parseInt(searchParams.get("pageSize") || "20", 10);
  const direction = searchParams.get("direction") || "";

  try {
    const db = getDb();
    const offset = (page - 1) * pageSize;

    // Get total count using raw SQL
    const countResult = await db.execute(sql`SELECT COUNT(*) as count FROM translation_history`);
    const total = Number(countResult.rows?.[0]?.count || 0);

    // Build query conditions - use snake_case column names from schema
    const conditions = [];
    if (keyword) {
      conditions.push(
        or(
          ilike(translationHistory.source_text, `%${keyword}%`),
          ilike(translationHistory.translated_text, `%${keyword}%`)
        )
      );
    }
    if (direction) {
      conditions.push(eq(translationHistory.direction, direction));
    }

    // Build query with all conditions
    const baseQuery = db
      .select({
        id: translationHistory.id,
        sourceText: translationHistory.source_text,
        translatedText: translationHistory.translated_text,
        reading: translationHistory.reading,
        direction: translationHistory.direction,
        feedback: translationHistory.feedback,
        createdAt: translationHistory.created_at,
      })
      .from(translationHistory);

    const query = conditions.length > 0
      ? baseQuery.where(and(...conditions))
      : baseQuery;

    const data = await query
      .orderBy(desc(translationHistory.created_at))
      .limit(pageSize)
      .offset(offset);

    // Convert to snake_case for API compatibility
    const formattedData = data.map(item => ({
      id: item.id,
      source_text: item.sourceText,
      translated_text: item.translatedText,
      reading: item.reading,
      direction: item.direction,
      feedback: item.feedback,
      created_at: item.createdAt,
    }));

    return NextResponse.json({
      data: formattedData,
      total,
      page,
      pageSize,
    });
  } catch (error) {
    console.error("History query error:", error);
    return NextResponse.json(
      { error: `查询失败: ${error instanceof Error ? error.message : "未知错误"}` },
      { status: 500 }
    );
  }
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

  try {
    const db = getDb();

    const result = await db
      .insert(translationHistory)
      .values({
        source_text: source_text,
        translated_text: translated_text,
        reading: reading || null,
        direction: direction || "ja2zh",
      })
      .returning();

    if (result.length === 0) {
      return NextResponse.json({ error: "保存失败" }, { status: 500 });
    }

    const inserted = result[0];
    return NextResponse.json({
      data: {
        id: inserted.id,
        source_text: inserted.source_text,
        translated_text: inserted.translated_text,
        reading: inserted.reading,
        direction: inserted.direction,
        created_at: inserted.created_at,
      }
    });
  } catch (error) {
    console.error("History insert error:", error);
    return NextResponse.json(
      { error: `保存失败: ${error instanceof Error ? error.message : "未知错误"}` },
      { status: 500 }
    );
  }
}
