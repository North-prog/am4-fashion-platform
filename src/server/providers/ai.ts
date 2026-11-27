import "server-only";

/**
 * AI assistant architecture (NOT active in this deployment).
 *
 * No AI service or credentials are configured, so nothing in the UI offers AI features.
 * The size guide customers see is rule-based (src/lib/size.ts) and is labelled as such.
 *
 * To enable a feature later, implement `AiProvider` for a real service (for example Claude via the
 * Anthropic API for design assistance, or a dedicated try-on API), store its key as a Worker secret
 * (`wrangler secret put AI_API_KEY`), set AI_PROVIDER, and return the provider from getAiProvider().
 * Every capability is optional so a provider can support only what it really does.
 */
export type DesignSuggestionInput = { brief: string; locale: string; modelName?: string; availableOptions: Record<string, string[]> };
export type DesignSuggestion = { summary: string; selections: Record<string, string>; fabricSlug?: string; colorName?: string };

export interface AiProvider {
  id: string;
  /** Turns a customer's description into suggested studio choices (validated by resolveDesign before use). */
  suggestDesign?(input: DesignSuggestionInput): Promise<DesignSuggestion>;
  /** Suggests a size from measurements and garment type, with an explanation. */
  recommendSize?(input: { measurements: Record<string, number>; silhouette: string }): Promise<{ size: string; explanation: string }>;
  /** Renders the design on a customer photo. Requires explicit consent and private storage of the photo. */
  virtualTryOn?(input: { designSnapshot: unknown; photo: ArrayBuffer }): Promise<{ image: ArrayBuffer; contentType: string }>;
}

export function getAiProvider(env: Record<string, string | undefined>): AiProvider | null {
  // Intentionally null: no provider is implemented or configured. Never return a fake provider.
  void env;
  return null;
}
