/**
 * Streamed chat text must never vanish. The `done` / `interrupt` message is authoritative
 * only when it contains what the user already watched appear; otherwise the streamed text
 * is kept and the final text follows it.
 */
const stripWs = (s: string): string => s.replace(/\s+/g, '');

export function mergeStreamedFinal(streamed: string, finalText: string): string {
    const seen = streamed.trim();
    if (!seen) return finalText;
    const seenKey = stripWs(seen);
    const finalKey = stripWs(finalText);
    if (!finalKey) return seen;
    if (finalKey.length >= seenKey.length && finalKey.startsWith(seenKey)) return finalText;
    // Final text is the last streamed segment: the streamed text already is the full reply.
    if (seenKey.endsWith(finalKey)) return seen;
    return `${seen}\n\n${finalText.trim()}`;
}

export type StreamEvent =
    | { kind: 'token'; text: string }
    | { kind: 'status'; message: string }
    | { kind: 'reset' }
    | { kind: 'session_title' }
    | { kind: 'done' | 'interrupt'; message: string };

export interface StreamView {
    content: string;
    statusText?: string;
    settled: boolean;
}

/** Pure model of how the chat bubble reacts to each SSE event (mirrors the UI handlers). */
export function applyStreamEvent(state: StreamView, event: StreamEvent): StreamView {
    switch (event.kind) {
        case 'token':
            return { ...state, content: state.content + event.text, statusText: undefined };
        case 'status':
            return { ...state, statusText: event.message };
        case 'reset':
            // Legacy event: never clears content.
            return { ...state, statusText: undefined };
        case 'done':
        case 'interrupt':
            return {
                content: mergeStreamedFinal(state.content, event.message),
                statusText: undefined,
                settled: true,
            };
        default:
            return state;
    }
}
