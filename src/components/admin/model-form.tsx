"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { saveModel } from "@/server/admin/catalog-actions";
import type { GarmentModel } from "@/server/services/content";
import { ActionForm, Checkbox, Input, Select, Submit, TextArea } from "@/components/forms/action-form";
import { LocalizedInput } from "./fields";

const SILHOUETTES = ["dress", "top", "outerwear", "trousers", "skirt", "suit"] as const;
type Opt = { value: string; label: string };

export function ModelForm({ model, categories, collections, defaultCurrency }: { model: GarmentModel | null; categories: Opt[]; collections: Opt[]; defaultCurrency: string }) {
  const t = useTranslations("admin.catalog");
  const router = useRouter();
  const m = model;
  const major = (n: number | null | undefined) => (n == null ? "" : (n / 100).toFixed(2));
  return (
    <ActionForm action={saveModel} successText={t("saved")} className="grid max-w-4xl gap-6"
      onSuccess={(d) => { const id = (d as { id?: string } | undefined)?.id; if (!m && id) router.replace(`/admin/catalog/models/${id}`); }}>
      {m && <input type="hidden" name="id" value={m.id} />}
      <LocalizedInput name="name" label={t("name")} value={m?.name} required />
      <div className="grid gap-4 md:grid-cols-3">
        <Input name="slug" label={t("slug")} defaultValue={m?.slug ?? ""} dir="ltr" hint={t("slugHint")} />
        <Select name="categoryId" label={t("category")} defaultValue={m?.categoryId ?? categories[0]?.value} options={categories} />
        <Select name="collectionId" label={t("collection")} defaultValue={m?.collectionId ?? ""} options={[{ value: "", label: "—" }, ...collections]} />
      </div>
      <LocalizedInput name="summary" label={t("summary")} value={m?.summary} multiline rows={2} />
      <LocalizedInput name="description" label={t("description")} value={m?.description} multiline rows={5} />
      <div className="grid gap-4 md:grid-cols-2">
        <TextArea name="details_en" label={`${t("details")} · EN`} defaultValue={(m?.details ?? []).map((d) => d.en).join("\n")} rows={4} dir="ltr" hint={t("detailsHint")} />
        <TextArea name="details_fa" label={`${t("details")} · FA`} defaultValue={(m?.details ?? []).map((d) => d.fa ?? "").join("\n")} rows={4} dir="rtl" />
      </div>
      <div className="grid gap-4 md:grid-cols-4">
        <Select name="priceType" label={t("priceType")} defaultValue={m?.priceType ?? "from"} options={(["fixed", "from", "quote"] as const).map((v) => ({ value: v, label: t(`priceTypes.${v}`) }))} />
        <Input name="basePrice" label={t("basePrice")} defaultValue={major(m?.basePrice)} inputMode="decimal" dir="ltr" />
        <Input name="currency" label={t("currency")} defaultValue={m?.currency ?? defaultCurrency} maxLength={3} dir="ltr" />
        <Input name="leadTimeWeeks" label={t("leadTime")} defaultValue={m?.leadTimeWeeks ? String(m.leadTimeWeeks) : ""} inputMode="numeric" dir="ltr" />
      </div>
      <div className="grid gap-4 md:grid-cols-4">
        <Select name="silhouette" label={t("silhouette")} defaultValue={m?.silhouette ?? "dress"} options={SILHOUETTES.map((s) => ({ value: s, label: t(`silhouettes.${s}`) }))} />
        <Input name="complexity" label={t("complexity")} defaultValue={String(m?.complexity ?? 2)} inputMode="numeric" dir="ltr" hint={t("complexityHint")} />
        <Input name="fabricMeters" label={t("fabricMeters")} defaultValue={String(m?.fabricMeters ?? 2.5)} inputMode="decimal" dir="ltr" />
        <Input name="sortOrder" label={t("sort")} defaultValue={String(m?.sortOrder ?? 0)} inputMode="numeric" dir="ltr" />
      </div>
      <TextArea name="images" label={t("images")} rows={3} dir="ltr" hint={t("imagesHint")}
        defaultValue={(m?.images ?? []).filter((i) => i.src).map((i) => i.src).join("\n")} />
      <div className="flex flex-wrap gap-6">
        <Checkbox name="isPublished" label={t("published")} defaultChecked={m?.isPublished ?? false} />
        <Checkbox name="isFeatured" label={t("featured")} defaultChecked={m?.isFeatured} />
        <Checkbox name="isCustomizable" label={t("customizable")} defaultChecked={m?.isCustomizable ?? true} />
      </div>
      <Submit>{m ? t("save") : t("create")}</Submit>
    </ActionForm>
  );
}
