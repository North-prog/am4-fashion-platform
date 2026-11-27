"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { saveFabric } from "@/server/admin/catalog-actions";
import type { Fabric } from "@/server/services/studio";
import { ActionForm, Checkbox, Input, Select, Submit } from "@/components/forms/action-form";
import { CheckboxGroup, LocalizedInput } from "./fields";

const PATTERNS = ["solid", "stripe", "check", "herringbone", "floral", "jacquard", "dots"] as const;
type Opt = { value: string; label: string };

export function FabricForm({ fabric: f, colors, categories }: { fabric: Fabric | null; colors: Opt[]; categories: Opt[] }) {
  const t = useTranslations("admin.fabrics");
  const router = useRouter();
  return (
    <ActionForm action={saveFabric} successText={t("saved")} className="grid max-w-4xl gap-6"
      onSuccess={(d) => { const id = (d as { id?: string } | undefined)?.id; if (!f && id) router.replace(`/admin/fabrics/${id}`); }}>
      {f && <input type="hidden" name="id" value={f.id} />}
      <LocalizedInput name="name" label={t("name")} value={f?.name} required />
      <LocalizedInput name="description" label={t("description")} value={f?.description} multiline rows={2} />
      <div className="grid gap-4 md:grid-cols-4">
        <Input name="slug" label={t("slug")} defaultValue={f?.slug ?? ""} dir="ltr" />
        <Input name="material" label={t("material")} defaultValue={f?.material ?? ""} />
        <Input name="composition" label={t("composition")} defaultValue={f?.composition ?? ""} />
        <Input name="weight" label={t("weight")} defaultValue={f?.weight ?? ""} />
      </div>
      <div className="grid gap-4 md:grid-cols-5">
        <Select name="pattern" label={t("pattern")} defaultValue={f?.pattern ?? "solid"} options={PATTERNS.map((p) => ({ value: p, label: t(`patterns.${p}`) }))} />
        <Input name="pricePerMeter" label={t("pricePerMeter")} defaultValue={f ? (f.pricePerMeter / 100).toFixed(2) : ""} inputMode="decimal" dir="ltr" />
        <Input name="stockMeters" label={t("stock")} defaultValue={String(f?.stockMeters ?? 0)} inputMode="decimal" dir="ltr" />
        <Input name="lowStockMeters" label={t("lowStock")} defaultValue={String(f?.lowStockMeters ?? 5)} inputMode="decimal" dir="ltr" />
        <Input name="sortOrder" label={t("sort")} defaultValue={String(f?.sortOrder ?? 0)} inputMode="numeric" dir="ltr" />
      </div>
      <CheckboxGroup name="colorIds" label={t("availableColors")} options={colors} selected={f?.colorIds ?? []} />
      <CheckboxGroup name="categoryIds" label={t("categories")} options={categories} selected={f?.categoryIds ?? []} />
      <p className="-mt-4 text-xs text-muted">{t("categoriesHint")}</p>
      <Checkbox name="isActive" label={t("active")} defaultChecked={f?.isActive ?? true} />
      <Submit>{f ? t("save") : t("create")}</Submit>
    </ActionForm>
  );
}
