import { NextRequest, NextResponse } from "next/server";
import { getDb, translationHistory } from "@/storage/database/drizzle-client";
import { eq } from "drizzle-orm";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const { feedback } = await request.json();

  if (!id) {
    return NextResponse.json({ error: "缺少记录ID" }, { status: 400 });
  }

  if (!feedback || !["good", "bad"].includes(feedback)) {
    return NextResponse.json(
      { error: "反馈值必须是 good 或 bad" },
      { status: 400 }
    );
  }

  try {
    const db = getDb();

    const result = await db
      .update(translationHistory)
      .set({ feedback })
      .where(eq(translationHistory.id, id))
      .returning();

    if (result.length === 0) {
      return NextResponse.json(
        { error: "记录不存在" },
        { status: 404 }
      );
    }

    const updated = result[0];
    return NextResponse.json({
      data: {
        id: updated.id,
        source_text: updated.source_text,
        translated_text: updated.translated_text,
        reading: updated.reading,
        direction: updated.direction,
        feedback: updated.feedback,
        created_at: updated.created_at,
      }
    });
  } catch (error) {
    console.error("Feedback update error:", error);
    return NextResponse.json(
      { error: `更新失败: ${error instanceof Error ? error.message : "未知错误"}` },
      { status: 500 }
    );
  }
}
