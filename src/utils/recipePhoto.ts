import type { ApiResponse } from '../types';

export type RecipePhotoErrorKind = 'quota' | 'failed';

export function recipePhotoErrorKind(res: Pick<ApiResponse, 'code' | 'statusCode'>): RecipePhotoErrorKind {
    const code = (res.code ?? '').toUpperCase();
    if (code === 'RECIPE_PHOTO_QUOTA_EXCEEDED' || res.statusCode === 429) return 'quota';
    return 'failed';
}
