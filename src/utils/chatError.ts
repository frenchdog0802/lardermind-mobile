/** Sentinel passed through `onError` when the failure should show the localized retry text. */
export const CHAT_REPLY_FAILED = '__chat_reply_failed__';

const INTERNAL_ERROR =
  /unterminated string|unexpected (token|end of json|non-whitespace)|in json at position|json parse|json\.parse|syntaxerror|is not valid json|network request failed/i;

/** True for raw parser / internal messages that must never be shown to users. */
export function isInternalChatError(message: string | undefined | null): boolean {
  if (!message) return false;
  return message === CHAT_REPLY_FAILED || INTERNAL_ERROR.test(message);
}
