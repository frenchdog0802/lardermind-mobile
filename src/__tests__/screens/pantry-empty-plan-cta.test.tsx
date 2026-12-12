/** Empty pantry shows a "plan my meals" button that opens Chat and auto-sends the prompt. */
import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import PantryInventoryScreen from '../../screens/PantryInventoryScreen';

const mockNavigate = jest.fn();

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ navigate: mockNavigate }),
}));

jest.mock('../../contexts/pantryContext', () => ({
  usePantry: () => ({
    pantryItems: [],
    updatePantryItem: jest.fn(),
    addPantryItem: jest.fn(),
    removePantryItem: jest.fn(),
    ingredients: [],
    fetchAllPantryItems: jest.fn(async () => undefined),
    userSettings: { measurement_unit: 'metric' },
    loading: false,
    errorByResource: {},
  }),
}));

jest.mock('../../hooks/useFocusRefresh', () => ({
  useFocusRefresh: () => ({ refresh: jest.fn(), refreshing: false, hasLoadedOnce: true }),
}));

jest.mock('../../components/AppHeader', () => ({
  __esModule: true,
  default: () => null,
}));

describe('PantryInventoryScreen empty state', () => {
  it('opens Chat with an auto-sent plan prompt', () => {
    const { getByTestId } = render(<PantryInventoryScreen />);
    fireEvent.press(getByTestId('pantry-plan-cta'));
    expect(mockNavigate).toHaveBeenCalledTimes(1);
    const arg = mockNavigate.mock.calls[0][0];
    expect(arg.name).toBe('Chat');
    expect(arg.params.autoSend).toBe(true);
    expect(typeof arg.params.initialPrompt).toBe('string');
    expect(arg.params.initialPrompt).toBe('ai.planPrompt');
    expect(arg.params.initialPrompt.length).toBeGreaterThan(10);
  });
});
