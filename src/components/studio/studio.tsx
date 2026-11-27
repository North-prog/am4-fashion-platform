"use client";

import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { estimatePrice } from "@/lib/pricing";
import { formatMoney, tr } from "@/lib/i18n-utils";
import type { PriceEstimate } from "@/lib/types";
import type { ActionState } from "@/server/action-utils";
import type { StudioCatalog } from "@/server/services/studio";
import { estimateDesign, saveDesign, submitOrder } from "@/server/studio-actions";
import { EditorialImage } from "@/components/brand/editorial-image";
import { GarmentPreview, type PreviewSlots } from "./garment-preview";

export type StudioInitial = {
  designId?: string; name?: string; modelId?: string; fabricId?: string | null; colorId?: string | null;
  selections?: Record<string, string>; rush?: boolean; notes?: string | null; measurementProfileId?: string | null;
};
type Props = {
  catalog: StudioCatalog;
  initial: StudioInitial;
  user: { signedIn: boolean; name?: string; country?: string | null; phone?: string | null };
  profiles: { id: string; name: string; verified: boolean }[];
};

const STEPS = ["garment", "fabric", "details", "measurements", "review"] as const;
const DRAFT_KEY = "am4-studio-draft";

export function Studio({ catalog, initial, user, profiles }: Props) {
  const t = useTranslations("studio");
  const te = useTranslations("errors");
  const locale = useLocale();
  const router = useRouter();
  const money = (n: number) => formatMoney(n, catalog.config.currency, locale);

  const [step, setStep] = useState(initial.modelId ? 1 : 0);
  const [category, setCategory] = useState<string>("all");
  const [modelId, setModelId] = useState(initial.modelId ?? "");
  const [fabricId, setFabricId] = useState<string | null>(initial.fabricId ?? null);
  const [colorId, setColorId] = useState<string | null>(initial.colorId ?? null);
  const [selections, setSelections] = useState<Record<string, string>>(initial.selections ?? {});
  const [rush, setRush] = useState(!!initial.rush);
  const [notes, setNotes] = useState(initial.notes ?? "");
  const [designId, setDesignId] = useState(initial.designId ?? "");
  const [designName, setDesignName] = useState(initial.name ?? "");
  const [mode, setMode] = useState<"profile" | "appointment">(profiles.length ? "profile" : "appointment");
  const [profileId, setProfileId] = useState(initial.measurementProfileId ?? profiles[0]?.id ?? "");
  const [shippingId, setShippingId] = useState(catalog.shipping[0]?.id ?? "");
  const [code, setCode] = useState("");

  // Restore an unsaved draft (e.g. after signing in) when the page was opened without a specific design.
  const restored = useRef(false);
  useEffect(() => {
    // Runs once: server re-renders after an action pass a new catalog object, which must not reset the draft.
    if (restored.current) return;
    restored.current = true;
    if (initial.modelId || initial.designId) return;
    try {
      const d = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null");
      if (d?.modelId && catalog.models.some((m) => m.model.id === d.modelId)) {
        setModelId(d.modelId); setFabricId(d.fabricId ?? null); setColorId(d.colorId ?? null);
        setSelections(d.selections ?? {}); setRush(!!d.rush); setNotes(d.notes ?? ""); setStep(Math.min(Number(d.step) || 1, 3));
      }
    } catch { /* storage unavailable */ }
  }, [catalog.models, initial.modelId, initial.designId]);
  useEffect(() => {
    if (!modelId) return;
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify({ modelId, fabricId, colorId, selections, rush, notes, step })); } catch { /* ignore */ }
  }, [modelId, fabricId, colorId, selections, rush, notes, step]);

  const entry = catalog.models.find((m) => m.model.id === modelId);
  const model = entry?.model;
  const fabrics = useMemo(() => catalog.fabrics.filter((f) => entry?.fabricIds.includes(f.id)), [catalog.fabrics, entry]);
  const fabric = fabrics.find((f) => f.id === fabricId);
  const colors = useMemo(() => (fabric && fabric.colorIds.length ? catalog.colors.filter((c) => fabric.colorIds.includes(c.id)) : catalog.colors), [catalog.colors, fabric]);
  const color = colors.find((c) => c.id === colorId);
  const groups = useMemo(() => catalog.groups.filter((g) => entry?.groupKeys.includes(g.key)), [catalog.groups, entry]);

  // Effective option per group: explicit choice, else the default for required groups.
  const chosen = groups.map((g) => {
    const o = g.options.find((x) => x.key === selections[g.key]) ?? g.options.find((x) => x.isDefault) ?? (g.isRequired ? g.options[0] : undefined);
    return { g, o };
  });
  const slots: PreviewSlots = {};
  for (const { g, o } of chosen) if (g.previewSlot && o?.previewValue) slots[g.previewSlot as keyof PreviewSlots] = o.previewValue;
  const shipping = catalog.shipping.find((s) => s.id === shippingId);

  const local: PriceEstimate | null = model ? estimatePrice({
    model: { basePrice: model.basePrice, priceType: model.priceType, complexity: model.complexity, fabricMeters: model.fabricMeters, leadTimeWeeks: model.leadTimeWeeks },
    fabric: fabric ? { pricePerMeter: fabric.pricePerMeter } : null,
    options: chosen.filter((c) => c.o).map(({ o }) => ({ priceDelta: o!.priceDelta, complexityDelta: o!.complexityDelta, leadTimeDays: o!.leadTimeDays, name: o!.name })),
    config: { ...catalog.config, currency: model.currency || catalog.config.currency }, rush, shipping: step === 4 ? shipping?.price ?? 0 : 0,
  }) : null;

  const [quote, quoteAction, quoting] = useActionState<ActionState<PriceEstimate>, FormData>(estimateDesign, { status: "idle" });
  const [saved, saveAction, saving] = useActionState<ActionState<{ id: string }>, FormData>(saveDesign, { status: "idle" });
  const [submitted, submitAction, submitting] = useActionState<ActionState<{ id: string }>, FormData>(submitOrder, { status: "idle" });
  useEffect(() => { if (saved.status === "success" && saved.data?.id) setDesignId(saved.data.id); }, [saved]);
  useEffect(() => {
    if (submitted.status === "success" && submitted.data?.id) {
      try { localStorage.removeItem(DRAFT_KEY); } catch { /* ignore */ }
      router.push(`/account/orders/${submitted.data.id}`);
    }
  }, [submitted, router]);
  // A server estimate is only shown while it matches the current choices (it resets when anything changes).
  const [quoteKey, setQuoteKey] = useState("");
  const choiceKey = JSON.stringify([modelId, fabricId, colorId, selections, rush, shippingId, code]);
  const shownQuote = quote.status === "success" && quoteKey === choiceKey ? quote.data : undefined;
  const estimate = shownQuote ?? local;

  const pickModel = (id: string) => {
    const next = catalog.models.find((m) => m.model.id === id);
    if (!next) return;
    setModelId(id);
    if (fabricId && !next.fabricIds.includes(fabricId)) { setFabricId(null); setColorId(null); }
    setSelections((s) => Object.fromEntries(Object.entries(s).filter(([k]) => next.groupKeys.includes(k))));
    setStep(1);
  };
  const pickFabric = (id: string) => {
    setFabricId(id);
    const f = catalog.fabrics.find((x) => x.id === id);
    if (f && colorId && f.colorIds.length && !f.colorIds.includes(colorId)) setColorId(null);
  };

  const canNext = [!!model, !fabrics.length || (!!fabric && (!!color || colors.length === 0)), true, true, true][step];
  const errs = { ...(submitted.status === "error" ? submitted.errors : {}), ...(saved.status === "error" ? saved.errors : {}) };
  const errorMessage = (s: ActionState<unknown>) => (s.status === "error" && s.message ? (te.has(s.message) ? te(s.message) : s.message) : null);
  const nextHref = `/${locale}/studio${modelId ? `?model=${model?.slug}` : ""}`;

  const shownModels = catalog.models.filter((m) => category === "all" || m.rootCategoryId === category);

  return (
    <form className="container-x grid gap-10 pb-28 lg:grid-cols-12">
      {/* All choices travel as hidden inputs so the same form can be saved, estimated or submitted. */}
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="modelId" value={modelId} />
      <input type="hidden" name="fabricId" value={fabricId ?? ""} />
      <input type="hidden" name="colorId" value={colorId ?? ""} />
      {chosen.map(({ g, o }) => o && <input key={g.key} type="hidden" name={`opt_${g.key}`} value={o.key} />)}
      <input type="hidden" name="rush" value={rush ? "true" : ""} />
      <input type="hidden" name="notes" value={notes} />
      <input type="hidden" name="designId" value={designId} />
      <input type="hidden" name="measurementMode" value={mode} />
      <input type="hidden" name="measurementProfileId" value={mode === "profile" ? profileId : ""} />
      <input type="hidden" name="shippingMethodId" value={shippingId} />
      <input type="hidden" name="discountCode" value={code} />

      <aside className="lg:col-span-5">
        <div className="lg:sticky lg:top-24">
          <div className="relative border border-line bg-surface">
            {model ? (
              <GarmentPreview silhouette={model.silhouette} slots={slots} color={color?.hex} pattern={fabric?.pattern} title={tr(model.name, locale)} className="mx-auto h-[420px] w-full max-w-[260px] md:h-[520px] md:max-w-[300px]" />
            ) : (
              <div className="grid h-[420px] place-items-center p-10 text-center text-muted md:h-[520px]">{t("pickFirst")}</div>
            )}
            <p className="absolute bottom-3 start-3 text-[0.65rem] text-muted">{t("previewNote")}</p>
          </div>
          {model && estimate && (
            <div className="mt-4 border border-line p-5">
              <div className="flex items-baseline justify-between gap-4">
                <p className="display text-2xl">{tr(model.name, locale)}</p>
                <p className="text-xl">{estimate.indicative ? t("fromPrice", { price: money(estimate.total) }) : money(estimate.total)}</p>
              </div>
              <p className="mt-1 text-sm text-muted">{t("weeks", { weeks: estimate.weeks })}</p>
              <p className="mt-2 text-xs text-muted">{shownQuote ? t("serverEstimate") : t("liveEstimate")}</p>
            </div>
          )}
        </div>
      </aside>

      <div className="lg:col-span-7">
        <ol className="mb-10 flex flex-wrap gap-2" aria-label={t("stepsLabel")}>
          {STEPS.map((s, i) => (
            <li key={s}>
              <button type="button" disabled={i > 0 && !model} onClick={() => setStep(i)} aria-current={i === step ? "step" : undefined}
                className={`border px-3 py-2 text-xs uppercase tracking-[0.14em] rtl:tracking-normal disabled:opacity-40 ${i === step ? "border-ink bg-ink text-paper" : "border-line"}`}>
                {i + 1}. {t(`steps.${s}`)}
              </button>
            </li>
          ))}
        </ol>

        {step === 0 && (
          <section aria-labelledby="st-garment">
            <h2 id="st-garment" className="display mb-6 text-3xl md:text-4xl">{t("chooseGarment")}</h2>
            <div className="mb-6 flex flex-wrap gap-2">
              {[{ id: "all", name: { en: t("all"), fa: t("all") } }, ...catalog.categories.filter((c) => catalog.models.some((m) => m.rootCategoryId === c.id))].map((c) => (
                <button key={c.id} type="button" onClick={() => setCategory(c.id)} aria-pressed={category === c.id}
                  className={`border px-4 py-2 text-sm ${category === c.id ? "border-ink bg-ink text-paper" : "border-line"}`}>{tr(c.name, locale)}</button>
              ))}
            </div>
            <ul className="grid grid-cols-2 gap-4 md:grid-cols-3">
              {shownModels.map(({ model: m }) => (
                <li key={m.id}>
                  <button type="button" onClick={() => pickModel(m.id)} aria-pressed={m.id === modelId} className={`group block w-full text-start ${m.id === modelId ? "outline outline-2 outline-offset-4 outline-ink" : ""}`}>
                    <EditorialImage media={m.images?.[0]} locale={locale} className="aspect-[3/4]" imgClassName="transition-transform duration-700 group-hover:scale-105" />
                    <span className="mt-2 block text-sm">{tr(m.name, locale)}</span>
                    <span className="block text-xs text-muted">{m.basePrice != null && m.priceType !== "quote" ? t("fromPrice", { price: formatMoney(m.basePrice, m.currency, locale) }) : t("onQuote")}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {step === 1 && model && (
          <section aria-labelledby="st-fabric" className="space-y-10">
            <h2 id="st-fabric" className="display text-3xl md:text-4xl">{t("chooseFabric")}</h2>
            {fabrics.length === 0 ? <p className="text-muted">{t("noFabrics")}</p> : (
              <fieldset>
                <legend className="eyebrow mb-4">{t("fabric")}</legend>
                <ul className="grid gap-3 sm:grid-cols-2">
                  {fabrics.map((f) => (
                    <li key={f.id}>
                      <label className={`flex cursor-pointer gap-4 border p-4 transition-colors ${f.id === fabricId ? "border-ink" : "border-line hover:border-muted"}`}>
                        <input type="radio" name="_fabric" className="sr-only" checked={f.id === fabricId} onChange={() => pickFabric(f.id)} />
                        <GarmentSwatch pattern={f.pattern} color={(f.id === fabricId && color?.hex) || catalog.colors.find((c) => c.id === f.colorIds[0])?.hex || "#d8cdbd"} />
                        <span className="min-w-0">
                          <span className="block font-medium">{tr(f.name, locale)}</span>
                          <span className="block text-xs text-muted">{[f.composition, f.weight, t(`patterns.${f.pattern}`)].filter(Boolean).join(" · ")}</span>
                          <span className="block text-xs">{t("perMeter", { price: formatMoney(f.pricePerMeter, catalog.config.currency, locale) })}{f.stockMeters <= f.lowStockMeters ? ` · ${t("lowStock")}` : ""}</span>
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
              </fieldset>
            )}
            {colors.length > 0 && (
              <fieldset>
                <legend className="eyebrow mb-4">{t("color")}{color ? `: ${tr(color.name, locale)}` : ""}</legend>
                <div className="flex flex-wrap gap-3">
                  {colors.map((c) => (
                    <label key={c.id} title={tr(c.name, locale)} className="cursor-pointer">
                      <input type="radio" name="_color" className="peer sr-only" checked={c.id === colorId} onChange={() => setColorId(c.id)} />
                      <span className="block h-11 w-11 rounded-full border border-line ring-offset-2 ring-offset-[var(--color-paper)] peer-checked:ring-2 peer-checked:ring-ink peer-focus-visible:ring-2 peer-focus-visible:ring-accent" style={{ background: c.hex }} />
                      <span className="sr-only">{tr(c.name, locale)}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
          </section>
        )}

        {step === 2 && model && (
          <section aria-labelledby="st-details" className="space-y-10">
            <h2 id="st-details" className="display text-3xl md:text-4xl">{t("shapeDetails")}</h2>
            {groups.length === 0 && <p className="text-muted">{t("noOptions")}</p>}
            {chosen.map(({ g, o: current }) => (
              <fieldset key={g.key}>
                <legend className="eyebrow mb-1">{tr(g.name, locale)}</legend>
                {g.help && <p className="mb-3 text-sm text-muted">{tr(g.help, locale)}</p>}
                <div className="flex flex-wrap gap-2">
                  {!g.isRequired && !g.options.some((o) => o.isDefault) && (
                    <OptionChip label={t("none")} checked={!current} onChange={() => setSelections((s) => { const n = { ...s }; delete n[g.key]; return n; })} name={`_g_${g.key}`} />
                  )}
                  {g.options.map((o) => (
                    <OptionChip key={o.key} name={`_g_${g.key}`} checked={current?.key === o.key} onChange={() => setSelections((s) => ({ ...s, [g.key]: o.key }))}
                      label={tr(o.name, locale)} extra={[o.priceDelta ? `+${money(o.priceDelta)}` : "", o.leadTimeDays ? t("days", { days: o.leadTimeDays }) : ""].filter(Boolean).join(" · ")} />
                  ))}
                </div>
              </fieldset>
            ))}
            <label className="flex items-start gap-3 border border-line p-4">
              <input type="checkbox" checked={rush} onChange={(e) => setRush(e.target.checked)} className="mt-1 h-4 w-4 accent-[var(--color-ink)]" />
              <span><span className="block font-medium">{t("rush")}</span><span className="text-sm text-muted">{t("rushHint", { percent: Math.round((catalog.config.rushMultiplier - 1) * 100) })}</span></span>
            </label>
            <div className="flex flex-col gap-1">
              <label htmlFor="st-notes" className="eyebrow">{t("notes")}</label>
              <textarea id="st-notes" className="field resize-y" rows={4} maxLength={3000} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={t("notesPlaceholder")} dir="auto" />
            </div>
          </section>
        )}

        {step === 3 && model && (
          <section aria-labelledby="st-measure" className="space-y-6">
            <h2 id="st-measure" className="display text-3xl md:text-4xl">{t("measurements")}</h2>
            {!user.signedIn ? (
              <p className="text-muted">{t("signInForMeasurements")}</p>
            ) : (
              <fieldset className="space-y-3">
                <legend className="sr-only">{t("measurements")}</legend>
                {profiles.map((p) => (
                  <label key={p.id} className={`flex cursor-pointer items-center justify-between gap-4 border p-4 ${mode === "profile" && profileId === p.id ? "border-ink" : "border-line"}`}>
                    <span className="flex items-center gap-3"><input type="radio" name="_m" checked={mode === "profile" && profileId === p.id} onChange={() => { setMode("profile"); setProfileId(p.id); }} className="accent-[var(--color-ink)]" />{p.name}</span>
                    <span className="text-xs text-muted">{p.verified ? t("verified") : t("unverified")}</span>
                  </label>
                ))}
                <label className={`flex cursor-pointer items-center gap-3 border p-4 ${mode === "appointment" ? "border-ink" : "border-line"}`}>
                  <input type="radio" name="_m" checked={mode === "appointment"} onChange={() => setMode("appointment")} className="accent-[var(--color-ink)]" />
                  <span><span className="block">{t("appointment")}</span><span className="text-sm text-muted">{t("appointmentHint")}</span></span>
                </label>
                <a href={`/${locale}/account/measurements/new`} target="_blank" rel="noopener" className="link-underline inline-block text-sm">{t("addProfile")}</a>
              </fieldset>
            )}
            {entry && entry.fieldKeys.length > 0 && (
              <p className="text-sm text-muted">{t("fieldsNeeded", { list: catalog.fields.filter((f) => entry.fieldKeys.includes(f.key) && f.isRequired).map((f) => tr(f.label, locale)).join(", ") })}</p>
            )}
          </section>
        )}

        {step === 4 && model && estimate && (
          <section aria-labelledby="st-review" className="space-y-10">
            <h2 id="st-review" className="display text-3xl md:text-4xl">{t("review")}</h2>
            <dl className="divide-y divide-line border-y border-line text-sm">
              {estimate.lines.map((l, i) => <div key={i} className="flex justify-between gap-4 py-2"><dt>{tr(l.label, locale)}{l.detail ? <span className="text-muted"> · {l.detail}</span> : null}</dt><dd>{money(l.amount)}</dd></div>)}
              {estimate.discount > 0 && <div className="flex justify-between gap-4 py-2"><dt>{t("discount")}</dt><dd>−{money(estimate.discount)}</dd></div>}
              <div className="flex justify-between gap-4 py-2"><dt>{t("shipping")}</dt><dd>{money(estimate.shipping)}</dd></div>
              <div className="flex justify-between gap-4 py-3 text-base font-semibold"><dt>{t("total")}</dt><dd>{money(estimate.total)}</dd></div>
              <div className="flex justify-between gap-4 py-2 text-muted"><dt>{t("deposit", { percent: catalog.config.depositPercent })}</dt><dd>{money(estimate.deposit)}</dd></div>
            </dl>
            <p className="text-xs text-muted">{t("estimateDisclaimer")}</p>

            <fieldset>
              <legend className="eyebrow mb-3">{t("shippingMethod")}</legend>
              <div className="space-y-2">
                {catalog.shipping.map((s) => (
                  <label key={s.id} className={`flex cursor-pointer items-center justify-between gap-4 border p-4 ${s.id === shippingId ? "border-ink" : "border-line"}`}>
                    <span className="flex items-center gap-3"><input type="radio" name="_ship" checked={s.id === shippingId} onChange={() => setShippingId(s.id)} className="accent-[var(--color-ink)]" />{tr(s.name, locale)}</span>
                    <span className="text-sm text-muted">{s.price ? money(s.price) : t("free")}{s.estimatedDays && s.estimatedDays !== "—" ? ` · ${t("businessDays", { days: s.estimatedDays })}` : ""}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            {shipping && shipping.kind !== "pickup" && (
              <fieldset className="grid gap-4 md:grid-cols-2">
                <legend className="eyebrow mb-3">{t("address")}</legend>
                {(["name", "line1", "line2", "city", "region", "postalCode", "country", "phone"] as const).map((k) => (
                  <div key={k} className={`flex flex-col gap-1 ${k === "line1" || k === "line2" ? "md:col-span-2" : ""}`}>
                    <label htmlFor={`addr_${k}`} className="eyebrow">{t(`addr.${k}`)}</label>
                    <input id={`addr_${k}`} name={`addr_${k}`} className="field" dir={k === "phone" || k === "postalCode" ? "ltr" : "auto"}
                      defaultValue={k === "name" ? user.name : k === "country" ? user.country ?? "" : k === "phone" ? user.phone ?? "" : ""}
                      aria-invalid={Boolean(errs[`addr_${k}`]) || undefined} maxLength={200} />
                    {errs[`addr_${k}`] && <p role="alert" className="text-sm text-[#9b2c2c]">{te.has(errs[`addr_${k}`]) ? te(errs[`addr_${k}`]) : errs[`addr_${k}`]}</p>}
                  </div>
                ))}
              </fieldset>
            )}

            <div className="flex flex-wrap items-end gap-3">
              <div className="flex flex-1 flex-col gap-1">
                <label htmlFor="st-code" className="eyebrow">{t("discountCode")}</label>
                <input id="st-code" className="field uppercase" dir="ltr" maxLength={40} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} />
              </div>
              <button type="submit" formAction={(fd) => { setQuoteKey(choiceKey); quoteAction(fd); }} disabled={quoting} className="btn btn-outline">{quoting ? t("checking") : t("applyCode")}</button>
            </div>
            {quote.status === "error" && quoteKey === choiceKey && <p role="alert" className="text-sm text-[#9b2c2c]">{errorMessage(quote)}</p>}
            {shownQuote && <p role="status" className="text-sm">{t("estimateConfirmed")}</p>}

            {user.signedIn ? (
              <>
                <div className="flex flex-col gap-1">
                  <label htmlFor="st-files" className="eyebrow">{t("references")}</label>
                  <input id="st-files" type="file" name="references" multiple accept="image/jpeg,image/png,image/webp,application/pdf" className="field" />
                  <p className="text-xs text-muted">{t("referencesHint")}</p>
                </div>
                <label className="flex items-start gap-3 text-sm">
                  <input type="checkbox" name="consent" className="mt-1 h-4 w-4 accent-[var(--color-ink)]" aria-invalid={Boolean(errs.consent) || undefined} />
                  <span>{t("consent")}</span>
                </label>
                {errs.consent && <p role="alert" className="text-sm text-[#9b2c2c]">{te(errs.consent)}</p>}
                {errs.measurementProfileId && <p role="alert" className="text-sm text-[#9b2c2c]">{t("chooseMeasurements")}</p>}
                {errorMessage(submitted) && <p role="alert" className="border-s-2 border-[#9b2c2c] bg-surface px-4 py-3 text-sm">{errorMessage(submitted)}</p>}
                <button type="submit" formAction={submitAction} disabled={submitting} className="btn btn-solid w-full">{submitting ? t("submitting") : t("submitOrder")}</button>
                <p className="text-xs text-muted">{t("submitNote")}</p>
              </>
            ) : (
              <div className="border border-line p-6">
                <p className="mb-4">{t("signInToOrder")}</p>
                <div className="flex flex-wrap gap-3">
                  <Link href={{ pathname: "/login", query: { next: nextHref } }} className="btn btn-solid">{t("signIn")}</Link>
                  <Link href={{ pathname: "/register", query: { next: nextHref } }} className="btn btn-outline">{t("register")}</Link>
                </div>
              </div>
            )}
          </section>
        )}

        {model && user.signedIn && step > 0 && (
          <div className="mt-10 flex flex-wrap items-end gap-3 border-t border-line pt-6">
            <div className="flex flex-1 flex-col gap-1">
              <label htmlFor="st-name" className="eyebrow">{t("designName")}</label>
              <input id="st-name" name="name" className="field" maxLength={80} value={designName} onChange={(e) => setDesignName(e.target.value)} placeholder={tr(model.name, locale)} />
            </div>
            <button type="submit" formAction={saveAction} disabled={saving} className="btn btn-outline">{saving ? t("saving") : designId ? t("updateDesign") : t("saveDesign")}</button>
            {saved.status === "success" && <p role="status" className="w-full text-sm">{t("designSaved")} <Link href="/account/designs" className="link-underline">{t("viewDesigns")}</Link></p>}
            {errorMessage(saved) && <p role="alert" className="w-full text-sm text-[#9b2c2c]">{errorMessage(saved)}</p>}
          </div>
        )}

        <div className="mt-10 flex justify-between gap-4">
          <button type="button" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0} className="btn btn-outline disabled:invisible">{t("back")}</button>
          {step < STEPS.length - 1 && <button type="button" onClick={() => setStep((s) => s + 1)} disabled={!canNext} className="btn btn-solid disabled:opacity-40">{t("next")}</button>}
        </div>
      </div>
    </form>
  );
}

function OptionChip({ label, extra, checked, onChange, name }: { label: string; extra?: string; checked: boolean; onChange: () => void; name: string }) {
  return (
    <label className="cursor-pointer">
      <input type="radio" name={name} className="peer sr-only" checked={checked} onChange={onChange} />
      <span className="inline-flex flex-col border border-line px-4 py-2 text-sm transition-colors peer-checked:border-ink peer-checked:bg-ink peer-checked:text-paper peer-focus-visible:outline peer-focus-visible:outline-1">
        {label}{extra && <span className="text-[0.7rem] opacity-70">{extra}</span>}
      </span>
    </label>
  );
}

function GarmentSwatch({ pattern, color }: { pattern: string; color: string }) {
  return (
    <svg viewBox="0 0 40 40" className="h-12 w-12 shrink-0 border border-line" aria-hidden>
      <defs>
        <pattern id={`sw-${pattern}-${color.slice(1)}`} width="8" height="8" patternUnits="userSpaceOnUse">
          <rect width="8" height="8" fill={color} />
          {pattern === "stripe" && <rect width="2" height="8" fill="#0002" />}
          {pattern === "check" && <><rect width="8" height="1.5" fill="#0002" /><rect width="1.5" height="8" fill="#0002" /></>}
          {pattern === "herringbone" && <path d="M0 8 L4 0 L8 8" stroke="#0003" fill="none" strokeWidth="0.8" />}
          {pattern === "dots" && <circle cx="4" cy="4" r="1.2" fill="#0003" />}
          {pattern === "floral" && <circle cx="4" cy="4" r="2" fill="#fff4" />}
          {pattern === "jacquard" && <path d="M4 0.5 L7.5 4 L4 7.5 L0.5 4Z" stroke="#0003" fill="none" strokeWidth="0.6" />}
        </pattern>
      </defs>
      <rect width="40" height="40" fill={`url(#sw-${pattern}-${color.slice(1)})`} />
    </svg>
  );
}
