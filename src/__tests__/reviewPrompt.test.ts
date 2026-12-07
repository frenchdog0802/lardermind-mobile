import AsyncStorage from '@react-native-async-storage/async-storage';
import * as StoreReview from 'expo-store-review';
import { maybeRequestReview, REVIEW_PROMPT_KEY } from '../utils/reviewPrompt';

jest.mock('expo-store-review', () => ({
    isAvailableAsync: jest.fn(),
    hasAction: jest.fn(),
    requestReview: jest.fn(),
}));

jest.mock('@react-native-async-storage/async-storage', () => {
    const store: Record<string, string> = {};
    return {
        __esModule: true,
        default: {
            getItem: jest.fn(async (k: string) => store[k] ?? null),
            setItem: jest.fn(async (k: string, v: string) => { store[k] = v; }),
            __reset: () => { for (const k of Object.keys(store)) delete store[k]; },
        },
    };
});

const mocked = StoreReview as jest.Mocked<typeof StoreReview>;

describe('maybeRequestReview', () => {
    beforeEach(() => {
        (AsyncStorage as unknown as { __reset: () => void }).__reset();
        mocked.isAvailableAsync.mockResolvedValue(true);
        mocked.hasAction.mockResolvedValue(true);
        mocked.requestReview.mockResolvedValue(undefined);
    });

    it('prompts once and not a second time', async () => {
        await maybeRequestReview();
        await maybeRequestReview();
        expect(mocked.requestReview).toHaveBeenCalledTimes(1);
        expect(AsyncStorage.setItem).toHaveBeenCalledWith(REVIEW_PROMPT_KEY, '1');
    });

    it('does not prompt (or set the flag) when unavailable', async () => {
        mocked.isAvailableAsync.mockResolvedValue(false);
        await maybeRequestReview();
        expect(mocked.requestReview).not.toHaveBeenCalled();
        expect(AsyncStorage.setItem).not.toHaveBeenCalled();
    });

    it('never throws', async () => {
        mocked.requestReview.mockRejectedValue(new Error('boom'));
        await expect(maybeRequestReview()).resolves.toBeUndefined();
    });
});
