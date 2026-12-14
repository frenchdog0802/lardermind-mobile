import React from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { BannerItem, WeekBanner } from '../../types';

/** Renders the backend banner exactly as returned: no matching, no counting, no formatting. */
function Section({ title, items, withListed }: { title: string; items: BannerItem[]; withListed?: boolean }) {
    const { t } = useTranslation();
    if (items.length === 0) return null;
    return (
        <View className="mb-2">
            <Text className="text-sm font-semibold text-ink mb-1">{title}</Text>
            {items.map((item) => (
                <Text key={item.key} className="text-sm text-muted" testID={`banner-item-${item.key}`}>
                    {`${item.displayName} ${item.quantityLabel}`}
                    {withListed && item.listedLabel ? ` (${t('calendar.alreadyListed', { label: item.listedLabel })})` : ''}
                </Text>
            ))}
        </View>
    );
}

export function WeekShortageBanner({
    banner,
    adding,
    onAddMissing,
}: {
    banner: WeekBanner | null | undefined;
    adding?: boolean;
    onAddMissing?: () => void;
}) {
    const { t } = useTranslation();
    if (!banner) return null;
    if (banner.needCount + banner.onListCount + banner.toTasteCount === 0) return null;
    return (
        <View className="mb-4 bg-surface border border-line rounded-2xl p-3" testID="week-shortage-banner">
            <Section title={t('calendar.bannerNeed', { count: banner.needCount })} items={banner.need} withListed />
            <Section title={t('calendar.bannerOnList', { count: banner.onListCount })} items={banner.onList} />
            <Section title={t('calendar.bannerToTaste', { count: banner.toTasteCount })} items={banner.toTaste} />
            {banner.needCount > 0 && onAddMissing ? (
                <TouchableOpacity
                    onPress={onAddMissing}
                    disabled={adding}
                    className="bg-herb py-2 rounded-lg items-center mt-1"
                    testID="banner-add-missing"
                >
                    {adding ? (
                        <ActivityIndicator color="#fff" />
                    ) : (
                        <Text className="text-white text-sm font-medium">{t('calendar.addMissing')}</Text>
                    )}
                </TouchableOpacity>
            ) : null}
        </View>
    );
}
