import { NextRequest, NextResponse } from "next/server";
import { getDb, translationHistory } from "@/storage/database/drizzle-client";
import { ilike, eq, desc, and, or } from "drizzle-orm";
import { sql } from "drizzle-orm";

// 获取已保存的翻译记录列表（查询 feedback='good' 的记录）
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const keyword = searchParams.get("keyword") || "";
  const page = parseInt(searchParams.get("page") || "1", 10);
  const pageSize = parseInt(searchParams.get("pageSize") || "20", 10);
  const direction = searchParams.get("direction") || "";

  try {
    const db = getDb();
    const offset = (page - 1) * pageSize;

    // Get total count of records with feedback='good'
    const countResult = await db.execute(
      sql`SELECT COUNT(*) as count FROM translation_history WHERE feedback = 'good'`
    );
    const total = Number(countResult.rows?.[0]?.count || 0);

    // Build query conditions
    const conditions = [eq(translationHistory.feedback, "good")];
    
    if (keyword) {
      conditions.push(
        or(
          ilike(translationHistory.source_text, `%${keyword}%`),
          ilike(translationHistory.translated_text, `%${keyword}%`)
        )!
      );
    }
    if (direction) {
      conditions.push(eq(translationHistory.direction, direction));
    }

    // Get paginated data with conditions
    const data = await db
      .select({
        id: translationHistory.id,
        sourceText: translationHistory.source_text,
        translatedText: translationHistory.translated_text,
        reading: translationHistory.reading,
        direction: translationHistory.direction,
        feedback: translationHistory.feedback,
        createdAt: translationHistory.created_at,
      })
      .from(translationHistory)
      .where(and(...conditions))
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
    console.error("Saved translations query error:", error);
    return NextResponse.json(
      { error: `查询失败: ${error instanceof Error ? error.message : "未知错误"}` },
      { status: 500 }
    );
  }
}

// POST 方法已废弃，现在通过 /api/history/[id]/feedback 来标记靠谱
export async function POST() {
  return NextResponse.json(
    { error: "此接口已废弃，请使用 /api/history/[id]/feedback 接口标记靠谱" },
    { status: 410 }
  );
}
