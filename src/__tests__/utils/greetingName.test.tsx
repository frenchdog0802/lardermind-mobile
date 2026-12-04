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
