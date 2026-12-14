import React from 'react';
import { render } from '@testing-library/react-native';
import ChatEmptyState from '../../components/chat/ChatEmptyState';

jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (k: string, o?: { name?: string }) => (o?.name ? `${k}:${o.name}` : k) }),
}));
jest.mock('../../contexts/authContext', () => ({
  useAuth: () => ({ user: { name: '呆呆', first_name: '家毓' } }),
}));

it('greets with the profile name, not the login first_name', () => {
  const { getByText, queryByText } = render(<ChatEmptyState />);
  expect(getByText('home.welcomeBack:呆呆')).toBeTruthy();
  expect(queryByText(/家毓/)).toBeNull();
});

it('empty state is a scroll container so tall content cannot overlap header/composer', () => {
  const { getByTestId } = render(<ChatEmptyState suggestedPrompts={['a']} onSelectPrompt={() => {}} />);
  const el = getByTestId('chat-empty-state');
  expect(el.type).toMatch(/ScrollView/);
  const style = el.props.contentContainerStyle;
  expect(style.flexGrow).toBe(1);
  expect(el.props.keyboardShouldPersistTaps).toBe('handled');
});
