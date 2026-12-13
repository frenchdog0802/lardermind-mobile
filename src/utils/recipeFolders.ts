import type { Folder, Recipe } from '../types';

export const UNCATEGORIZED_NAME = 'Uncategorized';
/** Id of the virtual Uncategorized group, used only when no real folder has that name. */
export const VIRTUAL_UNCATEGORIZED_ID = '__uncategorized__';

const isUncategorizedName = (name?: string) =>
  (name ?? '').trim().toLowerCase() === UNCATEGORIZED_NAME.toLowerCase();

/** Localized display label; only the default Uncategorized folder is translated. */
export function folderLabel(folder: Pick<Folder, 'name'>, t: (key: string) => string): string {
  return isUncategorizedName(folder.name) ? t('recipes.uncategorized') : folder.name;
}

/** Folders to show: real folders, plus a virtual Uncategorized group if none exists. */
export function withUncategorizedFolder(folders: Folder[]): Folder[] {
  if (folders.some((f) => isUncategorizedName(f.name))) return folders;
  return [
    { id: VIRTUAL_UNCATEGORIZED_ID, name: UNCATEGORIZED_NAME, icon: 'FolderIcon' },
    ...folders,
  ];
}

/** Resolve the folder id a recipe is displayed under (null/''/unknown -> Uncategorized). */
export function resolveFolderId(recipe: Pick<Recipe, 'folder_id'>, folders: Folder[]): string {
  const id = recipe.folder_id;
  if (id && folders.some((f) => f.id === id)) return id;
  const uncategorized = folders.find((f) => isUncategorizedName(f.name));
  return uncategorized ? uncategorized.id : VIRTUAL_UNCATEGORIZED_ID;
}

export function countRecipesByFolder(recipes: Recipe[], folders: Folder[]): Record<string, number> {
  const map: Record<string, number> = {};
  for (const r of recipes) {
    const id = resolveFolderId(r, folders);
    map[id] = (map[id] ?? 0) + 1;
  }
  return map;
}

/** Search matches name or ingredient across ALL recipes; empty query matches everything. */
export function recipeMatchesQuery(recipe: Recipe, rawQuery: string): boolean {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return true;
  return (
    (recipe.meal_name ?? '').toLowerCase().includes(query) ||
    Boolean(recipe.ingredients?.some((i) => (i.name ?? '').toLowerCase().includes(query)))
  );
}

export function filterRecipes(
  recipes: Recipe[],
  folders: Folder[],
  currentFolder: Folder | null,
  searchQuery: string,
): Recipe[] {
  const searching = searchQuery.trim().length > 0;
  return recipes.filter((r) => {
    if (searching) return recipeMatchesQuery(r, searchQuery);
    return !currentFolder || resolveFolderId(r, folders) === currentFolder.id;
  });
}
