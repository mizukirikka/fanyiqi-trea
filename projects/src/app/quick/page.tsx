"use client";

import { FunctionPageLayout } from "@/components/layout/function-page-layout";
import { QuickTranslator } from "@/components/translator/quick-translator";

export default function QuickPage() {
  return (
    <FunctionPageLayout title="快速翻译" subtitle="Quick Translator">
      <QuickTranslator />
    </FunctionPageLayout>
  );
}
