/**
 * Shared types for the LarderMind mobile application
 * Migrated from Diet_APP web client
 */

export interface ApiResponse<T = unknown> {
    success: boolean;
    message?: string;
    data?: T;
    statusCode?: number;
    /** Machine-readable error code from the API error envelope (`version_conflict`, `reset_token_invalid`, `unauthorized`, …). */
    code?: string;
}

export type User = {
    id?: string;
    first_name: string;
    last_name: string;
    name: string;
    email: string;
    token?: string;
    /** Ephemeral guest trial (first-win bootstrap). */
    is_guest?: boolean;
};

export interface UserSettings {
    name: string;
    language: string;
    measurement_unit: string;
}

export interface UserPreferences {
    id?: string;
    allergies: string[];
    dislikes: string[];
    likes: string[];
    dietaryRestrictions: string[];
    householdNotes: string;
    measurementUnit: 'metric' | 'imperial';
    notes: string;
    /** When true, suggest path treats default staples as assumable. Default true. */
    assumeBasicSeasonings?: boolean;
}

export interface IngredientEntry {
    id: string;
    name: string;
    default_unit: string;
    unit_kind?: 'weight' | 'volume' | 'count';
    base_unit?: string;
    default_display_unit?: string;
    kind_locked?: boolean;
    image_url?: number;
}

export interface Folder {
    id: string;
    name: string;
    icon: string;
    /** Set by the backend for the five default folders; null for user folders. */
    system_key?: 'uncategorized' | 'favorites' | 'breakfast' | 'lunch' | 'dinner' | null;
}

export interface Recipe {
    id: string;
    folder_id: string;
    meal_name: string;
    instructions: string[];
    ingredients: {
        name: string;
        quantity: number;
        unit: string;
        /** Vague amount text ("少許", "a pinch"); quantity is 0 and unit '' when set. */
        amount_note?: string;
        ingredient_id?: string;
        unit_kind?: string;
        base_unit?: string;
        default_display_unit?: string;
    }[];
    image: {
        public_id: string;
        url: string;
    } | null;
    /** Servings the ingredient quantities are for (1..100). Absent on older backends. */
    servings?: number | null;
    /** Per-serving nutrition estimate. Null/absent when none stored. */
    nutrition?: RecipeNutrition | null;
}

/** Per-serving estimate (kcal; grams; sodium in mg). Always shown as an estimate. */
export interface RecipeNutrition {
    kcal: number;
    protein_g: number;
    carbs_g: number;
    fat_g: number;
    fiber_g?: number;
    sugar_g?: number;
    sodium_mg?: number;
    source?: 'llm' | 'user';
    /** Unix seconds. */
    updated_at?: number | null;
}

export type ShoppingListItem = {
    id: string;
    name: string;
    quantity: number;
    unit: string;
    /** Vague amount text; quantity is 0 and unit '' when set. */
    amount_note?: string;
    checked: boolean;
    /** True when quantity has been merged into pantry via batch sync. */
    synced_to_pantry?: boolean;
    ingredient_id?: string;
    unit_kind?: string;
    base_unit?: string;
    default_display_unit?: string;
    /** Server row version. Starts at 1 and increments on each accepted update. */
    version?: number;
};

export type SyncToPantryItemInput = {
    id: string;
    quantity?: number;
    unit?: string;
};

export type SyncToPantryResult = {
    synced: ShoppingListItem[];
    skipped: Array<{ id: string; reason: string }>;
};

export type UnsyncFromPantryResult = {
    unsynced: ShoppingListItem[];
    skipped: Array<{ id: string; reason: string }>;
};

export type ShoppingListSyncStatus = {
    isOnline: boolean;
    pendingCount: number;
    /** Ops moved off the queue after a permanent client error. */
    failedCount: number;
    isSyncing: boolean;
    lastSyncError: string | null;
    lastSyncedAt: number | null;
};

export interface PantryItem {
    id: string;
    name: string;
    quantity: number;
    item_planned?: number;
    item_to_buy?: number;
    unit: string;
    ingredient_id?: string;
    unit_kind?: string;
    base_unit?: string;
    default_display_unit?: string;
}

export interface RecipePhotoResult {
    recipe: Recipe;
    image: { url: string; public_id: string };
    cached: boolean;
    generated: boolean;
}

export interface MealPlan {
    id: string;
    meal_type: 'breakfast' | 'lunch' | 'dinner' | 'snack';
    serving_date: string; // YYYY-MM-DD
    recipe_id: string;
    meal_name: string;
    image?: string | null;
    recipe_image_url?: string | null;
    status?: 'PLANNED' | 'PENDING_CONFIRM' | 'CONFIRMED' | 'SKIPPED';
}

export interface MealConfirmShortage {
    ingredient_id?: string;
    name: string;
    needed: number;
    available: number;
    unit: string;
    amount_note?: string;
    /** Backend: already covered by the unchecked shopping list. */
    onShoppingList?: boolean;
    shoppingListQuantity?: number;
    shoppingListUnit?: string;
    stillNeeded?: number;
}

export interface ConfirmMealPlanResult {
    mealPlan: MealPlan;
    shortages: MealConfirmShortage[];
    deducted: Array<{
        ingredient_id?: string;
        name: string;
        deducted: number;
        previous_quantity: number;
        new_quantity: number;
        unit: string;
    }>;
    alreadyConfirmed: boolean;
}

export interface RecipeSuggestion {
    id: string;
    name: string;
    ingredients: {
        name: string;
        quantity: number;
        unit: string;
        amount_note?: string;
    }[];
    instructions: string[];
    cookTime?: number;
    difficulty?: string;
    image?: string;
    savedAt?: number;
}


// ---- Calendar availability (backend-computed banner; clients only render it) ----
export interface BannerItem {
    key: string;
    name: string;
    displayName: string;
    quantity: number | null;
    unit: string;
    quantityLabel: string;
    amount_note?: string;
    listed?: { name: string; quantity: number; unit: string };
    listedLabel?: string;
    firstDate: string;
    mealIds: string[];
}

export interface WeekBanner {
    need: BannerItem[];
    onList: BannerItem[];
    toTaste: BannerItem[];
    needCount: number;
    onListCount: number;
    toTasteCount: number;
}

export interface AvailabilityShortage {
    key: string;
    name: string;
    displayName: string;
    quantityLabel: string;
    needed: number;
    available: number;
    unit: string;
    onShoppingList: boolean;
    stillNeeded: number;
    shoppingListQuantity?: number;
    shoppingListUnit?: string;
    amount_note?: string;
    vague?: boolean;
}

export interface MealAvailability {
    meal_plan_id: string;
    serving_date: string;
    meal_name: string;
    meal_type: string;
    recipe_id?: string;
    status: 'ok' | 'short' | 'unknown';
    shortages: AvailabilityShortage[];
    toTaste: AvailabilityShortage[];
}

export interface WeekAvailability {
    banner: WeekBanner;
    version: string;
    meals: MealAvailability[];
}

export interface ShortagesToShoppingResult {
    addedCount: number;
    totalCount: number;
    skipped: Array<{ name: string; reason: string; meal_name?: string }>;
    availability: WeekAvailability;
}
