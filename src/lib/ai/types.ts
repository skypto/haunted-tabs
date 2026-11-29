// Haunted Tabs — on-device AI types (Chrome built-in Prompt API only).
export type AIProvider = 'chrome_ai';
export type LMAvailability = 'unavailable' | 'downloadable' | 'downloading' | 'available';
export type AIErrorCode =
  | 'AI_DISABLED'
  | 'UNSUPPORTED'
  | 'UNAVAILABLE'
  | 'DOWNLOAD_REQUIRED'
  | 'EMPTY_RESPONSE'
  | 'UNKNOWN';
/** Codes that just mean "Chrome AI cannot run here"; shown by the status badge, not as errors. */
export const LOCAL_UNAVAILABLE_CODES: readonly AIErrorCode[] = [
  'UNSUPPORTED',
  'UNAVAILABLE',
  'DOWNLOAD_REQUIRED',
];
export interface GenerateRequest {
  systemPrompt?: string;
  prompt: string;
  maxTokens?: number;
}
export interface GenerateSuccess {
  ok: true;
  text: string;
  provider: AIProvider;
  /** Human label detail: "Chrome on-device". */
  source: string;
}
export interface GenerateError {
  ok: false;
  error: string;
  code: AIErrorCode;
}
export type GenerateResult = GenerateSuccess | GenerateError;
export interface LanguageModelSession {
  prompt(text: string): Promise<string>;
  destroy(): void;
}
export interface LanguageModelCreateOptions {
  expectedInputs?: { type: 'text'; languages?: string[] }[];
  expectedOutputs?: { type: 'text'; languages?: string[] }[];
  monitor?: (monitor: {
    addEventListener(
      type: 'downloadprogress',
      listener: (event: { loaded?: number; total?: number }) => void,
    ): void;
  }) => void;
}
export interface LanguageModelStatic {
  availability?(options?: LanguageModelCreateOptions): Promise<LMAvailability>;
  create(options?: LanguageModelCreateOptions): Promise<LanguageModelSession>;
  capabilities?(
    options?: LanguageModelCreateOptions,
  ): Promise<{ available?: 'readily' | 'after-download' | string }>;
}
