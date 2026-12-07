import AsyncStorage from '@react-native-async-storage/async-storage';
import * as StoreReview from 'expo-store-review';

export const REVIEW_PROMPT_KEY = 'review_prompt_shown_v1';

/** Asks for an App Store rating once per install. Never throws. */
export async function maybeRequestReview(): Promise<void> {
    try {
        if (await AsyncStorage.getItem(REVIEW_PROMPT_KEY)) return;
        const available = await StoreReview.isAvailableAsync();
        const hasAction = await StoreReview.hasAction();
        if (!available || !hasAction) return;
        // Set the flag first so a crash/failure never causes a repeat prompt.
        await AsyncStorage.setItem(REVIEW_PROMPT_KEY, '1');
        await StoreReview.requestReview();
    } catch {
        // best-effort only
    }
}
