import React from 'react';
import { render } from '@testing-library/react-native';
import { WeekShortageBanner } from '../../components/calendar/WeekShortageBanner';
import { folderLabel } from '../../utils/recipeFolders';
import fixture from '../fixtures/banner-fixture.json';
import en from '../../i18n/locales/en.json';
import zh from '../../i18n/locales/zh.json';

jest.mock('react-i18next', () => {
  const zhJson = require('../../i18n/locales/zh.json');
  return {
    useTranslation: () => ({
      t: (key: string, opts?: Record<string, unknown>) => {
        const raw = key.split('.').reduce((o: any, k) => o?.[k], zhJson) ?? key;
        return String(raw).replace(/\{\{(\w+)\}\}/g, (_m, k) => String(opts?.[k] ?? ''));
      },
      i18n: { language: 'zh' },
    }),
    initReactI18next: { type: '3rdParty', init: jest.fn() },
  };
});

const banner = (fixture.response.data as any).banner;

const renderBanner = (props: Partial<React.ComponentProps<typeof WeekShortageBanner>> = {}) =>
  render(
    <WeekShortageBanner banner={banner} {...props} />,
  );

describe('WeekShortageBanner (backend fixture)', () => {
  it('renders need / onList / toTaste exactly as the server returned, with server counts', () => {
    const { getByText, getByTestId } = renderBanner();
    expect(getByText('需要購買（3）')).toBeTruthy();
    expect(getByText('已在購物清單（1）')).toBeTruthy();
    expect(getByText('適量調味（2）')).toBeTruthy();
    expect(getByTestId('banner-item-egg').props.children.join('')).toContain('雞蛋 3個');
    // tomato: 210 g still to buy, 510 g already listed (server labels, no client math)
    expect(getByTestId('banner-item-tomato').props.children.join('')).toContain('番茄 210 g');
    expect(getByTestId('banner-item-tomato').props.children.join('')).toContain('清單上已有 510 g');
    expect(getByTestId('banner-item-chicken thigh').props.children.join('')).toContain('雞腿肉 300 g');
    expect(getByTestId('banner-item-rice').props.children.join('')).toContain('米 200 g');
    expect(getByTestId('banner-item-salt').props.children.join('')).toContain('鹽 一小撮');
    expect(getByTestId('banner-item-black pepper').props.children.join('')).toContain('黑胡椒 to taste');
  });

  it('is stable across repeated renders', () => {
    const a = renderBanner().toJSON();
    const b = renderBanner().toJSON();
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });

  it('shows Add missing only when something is needed and fires once per press', () => {
    const onAdd = jest.fn();
    const { getByTestId, queryByTestId, rerender } = renderBanner({ onAddMissing: onAdd });
    require('@testing-library/react-native').fireEvent.press(getByTestId('banner-add-missing'));
    expect(onAdd).toHaveBeenCalledTimes(1);
    rerender(
      <WeekShortageBanner banner={{ ...banner, need: [], needCount: 0 }} onAddMissing={onAdd} />,
    );
    expect(queryByTestId('banner-add-missing')).toBeNull();
  });

  it('renders nothing for an empty banner', () => {
    const { toJSON } = renderBanner({
      banner: { need: [], onList: [], toTaste: [], needCount: 0, onListCount: 0, toTasteCount: 0 },
    });
    expect(toJSON()).toBeNull();
  });
});

describe('zh strings: default folders and suggestion cards', () => {
  const t = (key: string) => key.split('.').reduce((o: any, k) => o?.[k], zh as any) ?? key;
  it('translates default folders by system_key, never user folders', () => {
    expect(folderLabel({ name: 'Favorites', system_key: 'favorites' }, t)).toBe('我的最愛');
    expect(folderLabel({ name: 'Anything', system_key: 'uncategorized' }, t)).toBe('未分類');
    expect(folderLabel({ name: 'Dinner', system_key: null }, t)).toBe('晚餐'); // legacy name fallback
    expect(folderLabel({ name: 'Grandma', system_key: null }, t)).toBe('Grandma');
  });
  it('has zh translations for suggestion card strings (and en parity)', () => {
    for (const k of ['mealSuggestions', 'matchPercent', 'ifStaples', 'cookable'] as const) {
      expect((zh as any).ai[k]).toBeTruthy();
      expect((en as any).ai[k]).toBeTruthy();
    }
    expect((zh as any).ai.matchPercent).toContain('{{pct}}');
    expect((zh as any).ai.mealSuggestions).not.toBe((en as any).ai.mealSuggestions);
  });
});
