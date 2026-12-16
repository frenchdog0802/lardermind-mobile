import React, { useState } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useNavigation } from '@react-navigation/native';
import type { ApiResponse, Recipe } from '../../types';
import { colors } from '../../theme/tokens';
import { formatGrams, nutritionErrorKind } from '../../utils/nutrition';

type Props = {
  recipe: Recipe;
  onEstimate: (id: string, servings?: number) => Promise<ApiResponse<Recipe>>;
};

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-1 items-center">
      <Text className="font-medium text-ink">{value}</Text>
      <Text className="text-xs text-muted">{label}</Text>
    </View>
  );
}

/**
 * Per-serving nutrition on recipe detail. Hidden entirely when the backend sent no
 * `nutrition`/`servings` keys (older backend). Estimate/Refresh is Pro-only: the server
 * decides (403 pro_required) and we route to the existing Subscription screen.
 */
export default function NutritionPanel({ recipe, onEstimate }: Props) {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const [busy, setBusy] = useState(false);

  // Backend without the feature: neither key present.
  if (recipe.nutrition === undefined && recipe.servings === undefined) return null;

  const n = recipe.nutrition ?? null;

  const run = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await onEstimate(recipe.id);
      if (res.success) return;
      const kind = nutritionErrorKind(res);
      if (kind === 'pro_required') {
        Alert.alert(t('recipes.nutrition.proTitle'), t('recipes.nutrition.proBody'), [
          { text: t('recipes.nutrition.cancel'), style: 'cancel' },
          {
            text: t('recipes.nutrition.upgrade'),
            onPress: () => navigation.navigate('Subscription' as never),
          },
        ]);
      } else if (kind === 'signup_required') {
        Alert.alert(t('recipes.nutrition.proTitle'), t('recipes.nutrition.signupBody'));
      } else if (kind === 'rate_limited') {
        Alert.alert(t('recipes.nutrition.rateLimited'));
      } else {
        Alert.alert(t('recipes.nutrition.failed'));
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <View testID="nutrition-panel" className="border-b border-line py-4">
      <View className="flex-row items-center mb-2">
        <Text className="font-medium text-ink">{t('recipes.nutrition.title')}</Text>
        {n ? (
          <View className="ml-2 px-2 rounded-full bg-sage">
            <Text className="text-xs text-herb-deep">{t('recipes.nutrition.est')}</Text>
          </View>
        ) : null}
      </View>
      {recipe.servings ? (
        <Text className="text-xs text-muted mb-2">
          {t('recipes.nutrition.servings', { count: recipe.servings })}
        </Text>
      ) : null}

      {n ? (
        <>
          <View className="flex-row mb-2">
            <Stat label={t('recipes.nutrition.kcal')} value={`${Math.round(n.kcal)}`} />
            <Stat label={t('recipes.nutrition.protein')} value={`${formatGrams(n.protein_g)} g`} />
            <Stat label={t('recipes.nutrition.carbs')} value={`${formatGrams(n.carbs_g)} g`} />
            <Stat label={t('recipes.nutrition.fat')} value={`${formatGrams(n.fat_g)} g`} />
          </View>
          {n.fiber_g != null || n.sugar_g != null || n.sodium_mg != null ? (
            <View className="flex-row mb-2">
              {n.fiber_g != null ? (
                <Stat label={t('recipes.nutrition.fiber')} value={`${formatGrams(n.fiber_g)} g`} />
              ) : null}
              {n.sugar_g != null ? (
                <Stat label={t('recipes.nutrition.sugar')} value={`${formatGrams(n.sugar_g)} g`} />
              ) : null}
              {n.sodium_mg != null ? (
                <Stat label={t('recipes.nutrition.sodium')} value={`${Math.round(n.sodium_mg)} mg`} />
              ) : null}
            </View>
          ) : null}
          <Text className="text-xs text-muted mb-2">{t('recipes.nutrition.disclaimer')}</Text>
        </>
      ) : null}

      <TouchableOpacity
        testID="nutrition-estimate-button"
        onPress={run}
        disabled={busy}
        className="bg-sage py-2 rounded-lg flex-row items-center justify-center border border-line"
      >
        {busy ? (
          <>
            <ActivityIndicator size="small" color={colors.herb} />
            <Text className="text-herb-deep font-medium ml-2">{t('recipes.nutrition.estimating')}</Text>
          </>
        ) : (
          <Text className="text-herb-deep font-medium">
            {n ? t('recipes.nutrition.refresh') : t('recipes.nutrition.estimate')}
          </Text>
        )}
      </TouchableOpacity>
    </View>
  );
}
