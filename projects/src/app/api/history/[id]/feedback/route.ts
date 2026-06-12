import { NextRequest, NextResponse } from "next/server";
import { getSupabaseClient } from "@/storage/database/supabase-client";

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

  const client = getSupabaseClient();

  const { data, error } = await client
    .from("translation_history")
    .update({ feedback })
    .eq("id", id)
    .select()
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { error: `更新失败: ${error.message}` },
      { status: 500 }
    );
  }

  if (!data) {
    return NextResponse.json(
      { error: "记录不存在" },
      { status: 404 }
    );
  }

  return NextResponse.json({ data });
}
