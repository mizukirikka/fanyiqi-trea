"use client";

import { FunctionPageLayout } from "@/components/layout/function-page-layout";
import { SelectionTranslator } from "@/components/translator/selection-translator";

export default function SelectionPage() {
  return (
    <FunctionPageLayout title="划选翻译" subtitle="Selection Translator">
      <SelectionTranslator />
    </FunctionPageLayout>
  );
}
