"use client";

import { FunctionPageLayout } from "@/components/layout/function-page-layout";
import { HistoryTab } from "@/components/translator/history-tab";

export default function HistoryPage() {
  return (
    <FunctionPageLayout title="历史记录" subtitle="Translation History">
      <HistoryTab />
    </FunctionPageLayout>
  );
}
