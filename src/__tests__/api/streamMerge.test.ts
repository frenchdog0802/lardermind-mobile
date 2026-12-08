import { fetch as expoFetch } from 'expo/fetch';
import { chatApi } from '../../api/chat';
import { applyStreamEvent, mergeStreamedFinal, type StreamView } from '../../api/streamMerge';

jest.mock('expo/fetch', () => ({ fetch: jest.fn() }));
jest.mock('../../api/auth-helper', () => ({
    authHelper: {
        getJWT: jest.fn(async () => 'test-jwt'),
        authenticate: jest.fn(),
        clearJWT: jest.fn(),
        isAuthenticated: jest.fn(),
    },
}));

const PRE = "I'll check your preferences, pantry, and saved recipes first...";
const POST = 'Here is your plan. '.repeat(60).trim();

const sse = (event: string, data: unknown) => `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
function chunks(text: string, n: number): string[] {
    const size = Math.ceil(text.length / n);
    const out: string[] = [];
    for (let i = 0; i < text.length; i += size) out.push(text.slice(i, i + size));
    return out;
}
function body(payload: string): ReadableStream<Uint8Array> {
    const enc = new TextEncoder();
    return new ReadableStream({
        start(c) {
            // Deliver in small pieces so events straddle read boundaries.
            for (let i = 0; i < payload.length; i += 97) c.enqueue(enc.encode(payload.slice(i, i + 97)));
            c.close();
        },
    });
}

/** Run the real SSE consumer; handlers mirror the screen via the shared pure reducer. */
async function run(payload: string) {
    (expoFetch as jest.Mock).mockResolvedValue({ ok: true, body: body(payload) });
    let state: StreamView = { content: '', settled: false };
    const lengths: number[] = [];
    const step = (e: Parameters<typeof applyStreamEvent>[1]) => {
        state = applyStreamEvent(state, e);
        lengths.push(state.content.length);
    };
    await chatApi.streamSend(
        { message: 'hi' },
        {
            onToken: (text) => step({ kind: 'token', text }),
            onReset: () => step({ kind: 'reset' }),
            onStatus: (s) => step({ kind: 'status', message: s.message }),
            onSessionTitle: () => step({ kind: 'session_title' }),
            onInterrupt: (r) => step({ kind: 'interrupt', message: r.message ?? '' }),
            onDone: (r) => step({ kind: 'done', message: r.message ?? '' }),
            onError: (m) => {
                throw new Error(`unexpected error event: ${m}`);
            },
        },
    );
    return { state, lengths };
}
function expectNeverShrinks(lengths: number[]) {
    for (let i = 1; i < lengths.length; i++) {
        expect(lengths[i]).toBeGreaterThanOrEqual(lengths[i - 1]);
    }
}

describe('mergeStreamedFinal', () => {
    it('uses the final text when it contains the streamed text', () => {
        expect(mergeStreamedFinal('Hello', 'Hello world')).toBe('Hello world');
        expect(mergeStreamedFinal('Hello  world', 'Hello world!')).toBe('Hello world!');
    });
    it('keeps streamed text when the final does not start with it or is shorter', () => {
        expect(mergeStreamedFinal('Checking...', 'Plan')).toBe('Checking...\n\nPlan');
        expect(mergeStreamedFinal('Sure, adding eggs.', 'Sure')).toBe('Sure, adding eggs.\n\nSure');
    });
    it('does not duplicate when the final is the last streamed segment', () => {
        expect(mergeStreamedFinal('A\n\nB', 'B')).toBe('A\n\nB');
    });
    it('returns the final text when nothing was streamed', () => {
        expect(mergeStreamedFinal('', 'Final')).toBe('Final');
    });
});

describe('captured SSE sequences through chatApi.streamSend', () => {
    it('plan request: tokens, status, reset, tokens, title, done(post-reset text only)', async () => {
        const payload =
            sse('session', { sessionId: 's1' }) +
            sse('status', { message: 'Thinking' }) +
            chunks(PRE, 9).map((t) => sse('token', t)).join('') +
            sse('status', { tool: 'listPantry', message: 'Checking your pantry…' }) +
            sse('reset', {}) +
            chunks(POST, 122).map((t) => sse('token', t)).join('') +
            sse('session_title', { sessionId: 's1', title: 'Plan' }) +
            sse('done', { type: 'text', message: POST, data: {} });
        const { state, lengths } = await run(payload);
        expectNeverShrinks(lengths);
        expect(state.content.startsWith(PRE)).toBe(true);
        expect(state.content.endsWith(POST)).toBe(true);
        expect(state.settled).toBe(true);
    });

    it('simple question: done equals streamed text', async () => {
        const text = 'A simple answer. '.repeat(10).trim();
        const payload =
            sse('status', { message: 'Thinking' }) +
            chunks(text, 74).map((t) => sse('token', t)).join('') +
            sse('session_title', { sessionId: 's1', title: 'Q' }) +
            sse('done', { type: 'text', message: text, data: {} });
        const { state, lengths } = await run(payload);
        expectNeverShrinks(lengths);
        expect(state.content).toBe(text);
    });

    it('interrupt with a short message keeps the streamed text', async () => {
        const payload =
            chunks('Sure, adding eggs to your list.', 5).map((t) => sse('token', t)).join('') +
            sse('status', { message: 'Adding to shopping list…' }) +
            sse('reset', {}) +
            sse('interrupt', { type: 'interrupt', message: 'Approval needed', data: {} });
        const { state, lengths } = await run(payload);
        expectNeverShrinks(lengths);
        expect(state.content.startsWith('Sure, adding eggs to your list.')).toBe(true);
        expect(state.content).toContain('Approval needed');
    });

    it('new server sequence with separator token: done holds everything', async () => {
        const full = `${PRE}\n\n${POST}`;
        const payload =
            chunks(PRE, 9).map((t) => sse('token', t)).join('') +
            sse('token', '\n\n') +
            chunks(POST, 50).map((t) => sse('token', t)).join('') +
            sse('done', { type: 'text', message: full, data: {} });
        const { state, lengths } = await run(payload);
        expectNeverShrinks(lengths);
        expect(state.content).toBe(full);
    });
});
