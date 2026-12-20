import React from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator } from 'react-native';
import { CameraIcon, ImageIcon, RefreshCwIcon } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { CachedImage } from '../ui/CachedImage';
import { colors } from '../../theme/tokens';

type Props = {
  recipeId: string;
  url?: string | null;
  height: number;
  /** 'card' keeps rounded top corners only; 'hero' rounds all corners. */
  variant: 'card' | 'hero';
  generating: boolean;
  onGenerate: (recipeId: string, force: boolean) => void;
};

export function RecipePhotoBanner({ recipeId, url, height, variant, generating, onGenerate }: Props) {
  const { t } = useTranslation();
  const radius = variant === 'card'
    ? { borderTopLeftRadius: 12, borderTopRightRadius: 12 }
    : { borderRadius: 16 };
  const hasPhoto = Boolean(url);
  const label = generating
    ? t('recipes.photo.generating')
    : hasPhoto
      ? t('recipes.photo.regenerate')
      : t('recipes.photo.generate');
  const compact = variant === 'card' && !hasPhoto;

  const button = (
    <TouchableOpacity
      testID={`recipe-photo-btn-${recipeId}`}
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={generating}
      onPress={() => onGenerate(recipeId, hasPhoto)}
      hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
      className={`flex-row items-center rounded-full px-3 py-1.5 ${hasPhoto ? 'bg-black/50' : 'bg-surface border border-line'}`}
    >
      {generating ? (
        <ActivityIndicator size="small" color={hasPhoto ? '#fff' : colors.herb} />
      ) : hasPhoto ? (
        <RefreshCwIcon size={14} color="#fff" />
      ) : (
        <CameraIcon size={14} color={colors.herb} />
      )}
      <Text className={`text-xs font-medium ml-1.5 ${hasPhoto ? 'text-white' : 'text-herb-deep'}`}>{label}</Text>
    </TouchableOpacity>
  );

  if (hasPhoto) {
    // Card variant: regenerate lives on the detail screen to keep list scanning clean.
    return (
      <View style={{ width: '100%', height }}>
        <CachedImage
          uri={url}
          recyclingKey={`${recipeId}-${url}`}
          contentFit="cover"
          style={[{ width: '100%', height }, radius]}
          transition={variant === 'hero' ? 200 : 0}
        />
        {variant === 'hero' || generating ? (
          <View style={{ position: 'absolute', right: 10, bottom: 10 }}>{button}</View>
        ) : null}
      </View>
    );
  }

  return (
    <View
      style={[{ width: '100%', height: compact ? 72 : height, backgroundColor: colors.linen, alignItems: 'center', justifyContent: 'center' }, radius]}
    >
      {!compact ? <ImageIcon size={32} color={colors.muted} style={{ marginBottom: 8 }} /> : null}
      {button}
    </View>
  );
}
