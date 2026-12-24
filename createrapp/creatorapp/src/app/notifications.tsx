/**
 * Notifications screen with grouped items and deep links.
 */
import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  Bell,
  CalendarDays,
  CheckCheck,
  Clock3,
  Info,
  Tag,
} from 'lucide-react-native';
import {
  AppHeader,
  AppText,
  Card,
  EmptyState,
  ErrorState,
  IconButton,
  LoadingState,
  Page,
  SectionHeader,
} from '@/components/ui';
import { colors, font, radius } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { useFocusQuery } from '@/hooks/useFocusQuery';
import { api, ApiError } from '@/services/api';
import type { AppNotification, NotificationType } from '@/constants/types';
import { timeAgo } from '@/utils/format';

const ICONS: Partial<Record<NotificationType, React.ComponentType<{ size?: number; color?: string }>>> = {
  booking: CalendarDays,
  offer: Tag,
  reminder: Clock3,
  system: Info,
};

const TONES: Partial<Record<NotificationType, { bg: string; color: string }>> = {
  booking: { bg: colors.primarySoft, color: colors.primaryDark },
  offer: { bg: colors.goldSoft, color: colors.gold },
  reminder: { bg: colors.warningSoft, color: colors.warning },
  system: { bg: colors.surfaceWarm, color: colors.muted },
};

export default function NotificationsScreen() {
  const router = useRouter();
  const { toast, refreshCounts } = useApp();
  const [marking, setMarking] = useState(false);
  const loadNotifications = useCallback(
    () => api.get<AppNotification[]>('/notifications').then((response) => response.data),
    [],
  );
  const query = useFocusQuery<AppNotification[]>(loadNotifications);

  const notifications = useMemo(
    () => (query.data ?? []).filter((item) => item.type !== 'message'),
    [query.data],
  );
  const unread = notifications.filter((item) => !item.read).length;

  const groups = useMemo(() => {
    const today: AppNotification[] = [];
    const earlier: AppNotification[] = [];
    const now = new Date();
    for (const item of notifications) {
      const date = new Date(item.createdAt);
      if (date.toDateString() === now.toDateString()) today.push(item);
      else earlier.push(item);
    }
    return [
      { label: 'Today', items: today },
      { label: 'Earlier', items: earlier },
    ].filter((group) => group.items.length);
  }, [notifications]);

  const markAll = async () => {
    if (!unread || marking) return;
    setMarking(true);
    try {
      await api.patch('/notifications/read-all');
      query.setData(notifications.map((item) => ({ ...item, read: true })));
      void refreshCounts();
      toast('All notifications marked as read.', 'success');
    } catch (error) {
      toast(error instanceof ApiError ? error.message : 'Could not update notifications.', 'error');
    } finally {
      setMarking(false);
    }
  };

  const open = async (item: AppNotification) => {
    const route = item.route || '';
    if (!item.read) {
      query.setData(notifications.map((entry) => (entry.id === item.id ? { ...entry, read: true } : entry)));
      api.patch(`/notifications/${item.id}/read`).then(() => refreshCounts()).catch(() => {});
    }

    const requestMatch = route.match(/^\/(?:requests|booking)\/([^/]+)/);
    if (requestMatch) {
      router.push({ pathname: '/request/[id]', params: { id: requestMatch[1] } });
      return;
    }
    if (route.startsWith('/earnings')) {
      router.push('/earnings');
      return;
    }
    if (route.startsWith('/profile')) {
      router.push('/profile');
      return;
    }
    if (route.startsWith('/requests') || route.startsWith('/explore') || !route) {
      router.push('/requests');
      return;
    }
    router.push('/');
  };

  return (
    <Page
      header={
        <AppHeader
          title="Notifications"
          subtitle={unread ? `${unread} unread` : 'All caught up'}
          onBack={() => router.back()}
          right={
            <IconButton
              icon={<CheckCheck size={18} color={unread ? colors.primaryDark : colors.mutedLight} />}
              label="Mark all as read"
              onPress={markAll}
              border={false}
              background="transparent"
            />
          }
        />
      }
      refreshing={query.refreshing}
      onRefresh={query.refetch}
    >
      {query.loading && !query.data ? (
        <LoadingState label="Loading notifications…" />
      ) : query.error && !query.data ? (
        <ErrorState message={query.error} onRetry={query.reload} />
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={<Bell size={24} color={colors.primaryDark} />}
          title="No notifications yet"
          message="Booking requests, messages and payout updates will appear here."
        />
      ) : (
        groups.map((group) => (
          <View key={group.label}>
            <SectionHeader title={group.label} style={{ marginTop: group.label === 'Today' ? 14 : 22 }} />
            <Card padded={false}>
              {group.items.map((item, index) => {
                const Icon = ICONS[item.type] || Info;
                const tone = TONES[item.type] || { bg: colors.surfaceWarm, color: colors.muted };
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => open(item)}
                    accessibilityRole="button"
                    style={({ pressed }) => [
                      styles.row,
                      index !== group.items.length - 1 && styles.rowDivider,
                      !item.read && styles.rowUnread,
                      pressed && { opacity: 0.7 },
                    ]}
                  >
                    <View style={[styles.icon, { backgroundColor: tone.bg }]}>
                      <Icon size={17} color={tone.color} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={styles.titleRow}>
                        <AppText
                          variant="label"
                          numberOfLines={1}
                          style={{ flex: 1, fontFamily: item.read ? font.medium : font.bold }}
                        >
                          {item.title}
                        </AppText>
                        <AppText variant="tiny">{timeAgo(item.createdAt)}</AppText>
                      </View>
                      <AppText variant="tiny" numberOfLines={2} style={{ marginTop: 3, lineHeight: 16 }}>
                        {item.message}
                      </AppText>
                    </View>
                    {!item.read ? <View style={styles.unreadDot} /> : null}
                  </Pressable>
                );
              })}
            </Card>
          </View>
        ))
      )}

      <View style={styles.footer}>
        <AppText variant="tiny" style={{ textAlign: 'center', lineHeight: 16 }}>
          We only notify you about requests, messages, payouts and important account updates.
        </AppText>
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
    padding: 14,
  },
  rowDivider: { borderBottomWidth: 1, borderBottomColor: colors.lineSoft },
  rowUnread: { backgroundColor: colors.primarySoft },
  icon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  unreadDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.primary,
    marginTop: 6,
  },
  footer: {
    marginTop: 22,
    paddingHorizontal: 24,
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.md,
    paddingVertical: 12,
  },
});
