import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import SettingsScreen from '../../screens/SettingsScreen';

const mockUpdateName = jest.fn();
let mockSub = { isPro: false, loading: false };

jest.mock('../../contexts/authContext', () => ({
    useAuth: () => ({
        logout: jest.fn(),
        deleteAccount: jest.fn(),
        updateName: mockUpdateName,
        user: { id: 'u1', name: 'Dai Dai', first_name: 'Login', email: 'a@b.com' },
        isGuest: false,
    }),
}));
jest.mock('../../contexts/pantryContext', () => ({
    usePantry: () => ({ userSettings: { measurement_unit: 'metric' }, updateUserSettings: jest.fn() }),
}));
jest.mock('../../api/userPreferences', () => ({
    userPreferencesApi: { get: jest.fn(async () => null), update: jest.fn() },
}));
jest.mock('../../services/iapService', () => ({ useSubscription: () => mockSub }));
jest.mock('../../components/AppHeader', () => () => null);
jest.mock('@react-navigation/native', () => ({
    ...jest.requireActual('@react-navigation/native'),
    useNavigation: () => ({ navigate: jest.fn() }),
}));

describe('SettingsScreen profile name + upgrade button', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockSub = { isPro: false, loading: false };
    });

    it('initializes the name field from user.name', () => {
        const { getByDisplayValue } = render(<SettingsScreen />);
        expect(getByDisplayValue('Dai Dai')).toBeTruthy();
    });

    it('saves the trimmed name through updateName', async () => {
        mockUpdateName.mockResolvedValue({ success: true });
        const { getByDisplayValue, getByTestId } = render(<SettingsScreen />);
        fireEvent.changeText(getByDisplayValue('Dai Dai'), '  Alice  ');
        fireEvent.press(getByTestId('save-profile-button'));
        await waitFor(() => expect(mockUpdateName).toHaveBeenCalledWith('Alice'));
    });

    it('does not call the API when the name is unchanged', async () => {
        const { getByTestId } = render(<SettingsScreen />);
        fireEvent.press(getByTestId('save-profile-button'));
        await Promise.resolve();
        expect(mockUpdateName).not.toHaveBeenCalled();
    });

    it('shows a localized error when saving fails', async () => {
        mockUpdateName.mockResolvedValue({ success: false, message: '{"raw":"json"}' });
        const { getByDisplayValue, getByTestId, findByTestId } = render(<SettingsScreen />);
        fireEvent.changeText(getByDisplayValue('Dai Dai'), 'Alice');
        fireEvent.press(getByTestId('save-profile-button'));
        const err = await findByTestId('name-error');
        expect(err.props.children).toBe('settings.nameSaveError');
    });

    it('rejects an empty name without calling the API', async () => {
        const { getByDisplayValue, getByTestId, findByTestId } = render(<SettingsScreen />);
        fireEvent.changeText(getByDisplayValue('Dai Dai'), '   ');
        fireEvent.press(getByTestId('save-profile-button'));
        await findByTestId('name-error');
        expect(mockUpdateName).not.toHaveBeenCalled();
    });

    it('shows Upgrade for free users and hides it for Pro', () => {
        const free = render(<SettingsScreen />);
        expect(free.queryByTestId('upgrade-button')).toBeTruthy();
        free.unmount();
        mockSub = { isPro: true, loading: false };
        const pro = render(<SettingsScreen />);
        expect(pro.queryByTestId('upgrade-button')).toBeNull();
    });
});
