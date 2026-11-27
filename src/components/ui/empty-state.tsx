import type { ReactNode } from "react";
import { GarmentArt } from "@/components/brand/garment-art";

export function EmptyState({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-6 border border-line px-6 py-16 text-center">
      <GarmentArt art="sketch" className="h-40 w-32" tone="transparent" />
      <h3 className="display text-3xl">{title}</h3>
      <p className="max-w-md text-muted">{text}</p>
      {action}
    </div>
  );
}
