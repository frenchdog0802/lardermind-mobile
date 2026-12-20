import { useCallback, useState } from 'react';
import { Alert } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { ApiResponse, RecipePhotoResult } from '../types';
import { recipePhotoErrorKind } from '../utils/recipePhoto';

type Generate = (id: string, options?: { force?: boolean }) => Promise<ApiResponse<RecipePhotoResult>>;

/** Tracks in-flight photo generations per recipe and shows localized error alerts. */
export function useRecipePhotoGenerator(generate: Generate, onSuccess?: (result: RecipePhotoResult) => void) {
  const { t } = useTranslation();
  const [busyIds, setBusyIds] = useState<Record<string, boolean>>({});

  const run = useCallback(
    async (id: string, force: boolean) => {
      setBusyIds((prev) => (prev[id] ? prev : { ...prev, [id]: true }));
      try {
        const res = await generate(id, force ? { force: true } : undefined);
        if (res.success && res.data) {
          onSuccess?.(res.data);
          return;
        }
        if (recipePhotoErrorKind(res) === 'quota') {
          Alert.alert(t('recipes.photo.quotaTitle'), t('recipes.photo.quotaBody'));
        } else {
          Alert.alert(t('recipes.photo.failedTitle'), t('recipes.photo.failedBody'));
        }
      } catch {
        Alert.alert(t('recipes.photo.failedTitle'), t('recipes.photo.failedBody'));
      } finally {
        setBusyIds((prev) => {
          const { [id]: _omit, ...rest } = prev;
          return rest;
        });
      }
    },
    [generate, onSuccess, t],
  );

  return { busyIds, run };
}
