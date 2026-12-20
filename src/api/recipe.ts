import { api } from './client';
import { Recipe, ApiResponse, RecipePhotoResult } from '../types';

export const recipeApi = {
    list: (q?: string): Promise<ApiResponse<Recipe[]>> =>
        api.get<Recipe[]>(q ? `recipe?q=${encodeURIComponent(q)}` : 'recipe'),

    get: (id: string | number): Promise<ApiResponse<Recipe>> =>
        api.get<Recipe>(`recipe/${id}`),

    create: (data: Partial<Recipe>): Promise<ApiResponse<Recipe>> =>
        api.post<Recipe>('recipe', data),

    update: (id: string | number, data: Partial<Recipe>): Promise<ApiResponse<Recipe>> =>
        api.put<Recipe>(`recipe/${id}`, data),

    /** Pro-only. Does not consume AI message quota. 403 `pro_required` / `signup_required`. */
    estimateNutrition: (id: string | number, servings?: number): Promise<ApiResponse<Recipe>> =>
        api.post<Recipe>(`recipe/${id}/nutrition`, servings ? { servings } : {}),

    /** Generates (or returns cached) dish photo. 429 RECIPE_PHOTO_QUOTA_EXCEEDED, 502 RECIPE_PHOTO_FAILED. */
    generateRecipePhoto: (
        recipeId: string | number,
        options?: { force?: boolean },
    ): Promise<ApiResponse<RecipePhotoResult>> =>
        api.post<RecipePhotoResult>(`recipe/${recipeId}/photo`, options?.force ? { force: true } : {}),

    delete: (id: string | number): Promise<ApiResponse<void>> =>
        api.delete<void>(`recipe/${id}`),
};
