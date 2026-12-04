import React from 'react';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AuthProvider, useAuth } from '../../contexts/authContext';
import { auth } from '../../api/api-auth';
import { authHelper } from '../../api/auth-helper';

jest.mock('../../api/api-auth', () => ({ auth: { updateName: jest.fn() } }));
jest.mock('../../api/auth-helper', () => ({
    authHelper: { getJWT: jest.fn(), clearJWT: jest.fn(), authenticate: jest.fn() },
    isJwtExpired: () => false,
}));
jest.mock('../../services/googleSignIn', () => ({ GoogleSignInError: class {}, signInForIdToken: jest.fn() }));
jest.mock('../../services/appleSignIn', () => ({ AppleSignInError: class {}, signInWithApple: jest.fn() }));
jest.mock('../../services/shoppingListOffline', () => ({
    clearUserOfflineData: jest.fn(),
    clearBackoff: jest.fn(),
}));

const stored = { id: 'u1', name: 'Old', first_name: 'Login', last_name: 'X', email: 'a@b.com' };

async function setup() {
    await AsyncStorage.setItem('user', JSON.stringify(stored));
    (authHelper.getJWT as jest.Mock).mockResolvedValue('jwt');
    const hook = renderHook(() => useAuth(), { wrapper: AuthProvider });
    await waitFor(() => expect(hook.result.current.user?.id).toBe('u1'));
    return hook;
}

describe('AuthContext.updateName', () => {
    it('updates the context user and the persisted copy on success', async () => {
        const hook = await setup();
        (auth.updateName as jest.Mock).mockResolvedValue({
            success: true,
            data: { ...stored, name: 'New Name' },
        });
        let res: { success: boolean } | undefined;
        await act(async () => {
            res = await hook.result.current.updateName('New Name');
        });
        expect(res?.success).toBe(true);
        expect(hook.result.current.user?.name).toBe('New Name');
        expect(hook.result.current.user?.first_name).toBe('Login');
        expect(JSON.parse((await AsyncStorage.getItem('user')) as string).name).toBe('New Name');
    });

    it('leaves the user untouched on failure', async () => {
        const hook = await setup();
        (auth.updateName as jest.Mock).mockResolvedValue({ success: false, message: 'nope' });
        let res: { success: boolean } | undefined;
        await act(async () => {
            res = await hook.result.current.updateName('Z');
        });
        expect(res?.success).toBe(false);
        expect(hook.result.current.user?.name).toBe('Old');
        expect(JSON.parse((await AsyncStorage.getItem('user')) as string).name).toBe('Old');
    });
});
