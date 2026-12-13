import {
  VIRTUAL_UNCATEGORIZED_ID,
  countRecipesByFolder,
  filterRecipes,
  resolveFolderId,
  withUncategorizedFolder,
} from '../../utils/recipeFolders';
import { buildPlanPrompt, localDateString } from '../../utils/planPrompt';

const r = (id: string, folder_id: any, name = id, ings: string[] = []) =>
  ({ id, folder_id, meal_name: name, instructions: [], ingredients: ings.map((n) => ({ name: n })) }) as any;
const f = (id: string, name: string) => ({ id, name, icon: 'FolderIcon' });

describe('recipe folders', () => {
  const recipes = [r('a', null), r('b', ''), r('c', 'gone'), r('d', 'f1', 'Soup', ['carrot'])];

  it('adds a virtual Uncategorized group and counts orphans there', () => {
    const folders = withUncategorizedFolder([f('f1', 'Dinner')]);
    expect(folders[0].id).toBe(VIRTUAL_UNCATEGORIZED_ID);
    const counts = countRecipesByFolder(recipes, folders);
    expect(counts[VIRTUAL_UNCATEGORIZED_ID]).toBe(3);
    expect(counts.f1).toBe(1);
  });

  it('uses a real Uncategorized folder case-insensitively', () => {
    const folders = withUncategorizedFolder([f('u', 'uncategorized'), f('f1', 'Dinner')]);
    expect(folders).toHaveLength(2);
    expect(resolveFolderId(recipes[2], folders)).toBe('u');
    expect(filterRecipes(recipes, folders, folders[0], '').map((x) => x.id)).toEqual(['a', 'b', 'c']);
  });

  it('search covers all folders', () => {
    const folders = withUncategorizedFolder([f('f1', 'Dinner')]);
    expect(filterRecipes(recipes, folders, folders[0], 'carrot').map((x) => x.id)).toEqual(['d']);
  });
});

describe('plan prompt', () => {
  it('includes today and 7 days', () => {
    const t = ((_k: string, o: any) => `7 dinners ${o.date}`) as any;
    expect(buildPlanPrompt(t, new Date(2026, 0, 5))).toBe('7 dinners 2026-01-05');
    expect(localDateString(new Date(2026, 11, 12))).toBe('2026-12-12');
  });
});

describe('default folder labels', () => {
    const { folderLabel: label } = require('../../utils/recipeFolders');
    const t = (k: string) => `T:${k}`;
    it('translates default folders only', () => {
        expect(label({ name: 'Favorites' }, t)).toBe('T:recipes.folderFavorites');
        expect(label({ name: 'dinner' }, t)).toBe('T:recipes.folderDinner');
        expect(label({ name: 'My Soups' }, t)).toBe('My Soups');
    });
});
