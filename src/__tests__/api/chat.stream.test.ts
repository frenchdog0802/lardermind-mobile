import { fetch as expoFetch } from 'expo/fetch';
import { chatApi } from '../../api/chat';

jest.mock('expo/fetch', () => ({
    fetch: jest.fn(),
}));

jest.mock('../../api/auth-helper', () => ({
    authHelper: {
        getJWT: jest.fn(async () => 'test-jwt'),
        authenticate: jest.fn(),
        clearJWT: jest.fn(),
        isAuthenticated: jest.fn(),
    },
}));

function sseStream(payload: string): ReadableStream<Uint8Array> {
    const encoder = new TextEncoder();
    return new ReadableStream({
        start(controller) {
            controller.enqueue(encoder.encode(payload));
            controller.close();
        },
    });
}

describe('chatApi.streamSend', () => {
    const originalFetch = global.fetch;

    beforeEach(() => {
        jest.clearAllMocks();
        // Simulate React Native global fetch: HTTP OK but no ReadableStream body.
        global.fetch = jest.fn(async () =>
            ({
                ok: true,
                body: null,
                text: async () => '',
            }) as unknown as Response,
        );
    });

    afterEach(() => {
        global.fetch = originalFetch;
    });

    it('uses expo/fetch so a null global response.body does not surface Stream response had no body', async () => {
        const donePayload = {
            type: 'text',
            message: 'Try a simple omelette.',
            data: {},
        };
        (expoFetch as jest.Mock).mockResolvedValue({
            ok: true,
            body: sseStream(
                `event: done\ndata: ${JSON.stringify(donePayload)}\n\n`,
            ),
        });

        const onToken = jest.fn();
        const onDone = jest.fn();
        const onError = jest.fn();

        await chatApi.streamSend(
            { message: 'What can I cook with what I have?' },
            { onToken, onDone, onError },
        );

        expect(expoFetch).toHaveBeenCalled();
        const fetchArg = (expoFetch as jest.Mock).mock.calls[0]?.[1] as {
            body?: string;
        };
        const body = JSON.parse(String(fetchArg?.body ?? '{}')) as {
            clientLocalDate?: string;
        };
        expect(body.clientLocalDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(global.fetch).not.toHaveBeenCalled();
        expect(onError).not.toHaveBeenCalled();
        expect(onDone).toHaveBeenCalledWith(donePayload);
    });

    it('treats SSE interrupt as terminal and does not call onError', async () => {
        const interruptPayload = {
            type: 'interrupt',
            message: 'Approval required before applying changes.',
            data: {
                sessionId: 's1',
                pendingTools: [{ name: 'createRecipe', argsSummary: '燙青菜' }],
            },
        };
        (expoFetch as jest.Mock).mockResolvedValue({
            ok: true,
            body: sseStream(
                `event: interrupt\ndata: ${JSON.stringify(interruptPayload)}\n\n`,
            ),
        });

        const onToken = jest.fn();
        const onDone = jest.fn();
        const onError = jest.fn();
        const onInterrupt = jest.fn();

        await chatApi.streamSend(
            { message: 'create side dishes' },
            { onToken, onDone, onError, onInterrupt },
        );

        expect(onInterrupt).toHaveBeenCalledWith(interruptPayload);
        expect(onError).not.toHaveBeenCalled();
        expect(onDone).not.toHaveBeenCalled();
    });

    it('delivers live tokens, reset and status in order; done stays authoritative; unknown events are ignored', async () => {
        const donePayload = { type: 'text', message: 'Your pantry is empty.', data: {} };
        const events = [
            ['session', '{"sessionId":"s1"}'],
            ['token', '"Let me check "'],
            ['reset', '{}'],
            ['status', '{"tool":"listPantry","message":"Checking your pantry…"}'],
            ['future_event', '{"x":1}'],
            ['token', '"Your pantry "'],
            ['token', '"is empty."'],
            ['done', JSON.stringify(donePayload)],
        ];
        const payload = events.map(([e, d]) => `event: ${e}\ndata: ${d}\n\n`).join('');
        // Split mid-event to exercise buffering.
        const bytes = new TextEncoder().encode(payload);
        const body = new ReadableStream<Uint8Array>({
            start(controller) {
                for (let i = 0; i < bytes.length; i += 13) controller.enqueue(bytes.slice(i, i + 13));
                controller.close();
            },
        });
        (expoFetch as jest.Mock).mockResolvedValue({ ok: true, body });

        const calls: string[] = [];
        const onError = jest.fn();
        await chatApi.streamSend(
            { message: 'what is in my pantry?' },
            {
                onToken: (t) => calls.push(`token:${t}`),
                onReset: () => calls.push('reset'),
                onStatus: (st) => calls.push(`status:${st.tool}:${st.message}`),
                onDone: (r) => calls.push(`done:${r.message}`),
                onError,
            },
        );

        expect(calls).toEqual([
            'token:Let me check ',
            'reset',
            'status:listPantry:Checking your pantry…',
            'token:Your pantry ',
            'token:is empty.',
            'done:Your pantry is empty.',
        ]);
        expect(onError).not.toHaveBeenCalled();
    });
});
