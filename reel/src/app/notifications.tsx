/**
 * Notifications screen with grouped items and deep links.
 */
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import {
  Bell,
  BellRing,
  CalendarCheck2,
  Check,
  CheckCheck,
  ChevronRight,
  Gift,
  Info,
  Sparkles,
} from 'lucide-react-native';
import { AppHeader, EmptyState, Screen } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { colors, font, radius } from '@/constants/theme';
import { AppNotification, NotificationType } from '@/constants/types';

const TYPE_STYLE: Partial<Record<NotificationType, { icon: React.ReactNode; bg: string; color: string }>> = {
  booking: { icon: <CalendarCheck2 size={17} color={colors.primary} />, bg: colors.primarySoft, color: colors.primary },
  offer: { icon: <Gift size={17} color={colors.warning} />, bg: colors.warningSoft, color: colors.warning },
  reminder: { icon: <BellRing size={17} color={colors.success} />, bg: colors.successSoft, color: colors.success },
  system: { icon: <Info size={17} color={colors.muted} />, bg: colors.surface, color: colors.muted },
};

export default function NotificationsScreen() {
  const router = useRouter();
  const { notifications, markNotificationRead, markAllNotificationsRead } = useApp();
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  const unread = notifications.filter((item) => !item.read).length;
  const visibleNotifications = useMemo(
    () => notifications.filter((item) => item.type !== 'message'),
    [notifications],
  );
  const filtered = useMemo(
    () => (filter === 'all' ? visibleNotifications : visibleNotifications.filter((item) => !item.read)),
    [filter, visibleNotifications],
  );

  const openNotification = (item: AppNotification) => {
    markNotificationRead(item.id);
    if (item.route) router.push(item.route as Href);
  };

  return (
    <Screen contentStyle={{ paddingBottom: 26 }}>
      <AppHeader
        title="Notifications"
        onBack={() => (router.canGoBack() ? router.back() : router.replace('/home'))}
        right={
          <Pressable onPress={markAllNotificationsRead} style={styles.markAll} disabled={unread === 0}>
            <CheckCheck size={14} color={unread > 0 ? colors.primary : colors.mutedLight} />
            <Text style={[styles.markAllText, unread === 0 && { color: colors.mutedLight }]}>Mark all</Text>
          </Pressable>
        }
      />

      <View style={styles.hero}>
        <View style={styles.heroIcon}><Bell size={20} color={colors.primary} /></View>
        <View style={{ flex: 1 }}>
          <Text style={styles.heroTitle}>
            {unread > 0 ? `${unread} new update${unread === 1 ? '' : 's'}` : 'You’re all caught up'}
          </Text>
          <Text style={styles.heroText}>
            {unread > 0 ? 'Booking updates, creator replies and offers, all in one place.' : 'Important updates will appear here.'}
          </Text>
        </View>
        {unread > 0 ? <View style={styles.unreadCount}><Text style={styles.unreadCountText}>{unread}</Text></View> : <Check size={18} color={colors.success} />}
      </View>

      <View style={styles.tabs}>
        {([
          { label: 'All', value: 'all', count: notifications.length },
          { label: 'Unread', value: 'unread', count: unread },
        ] as const).map((tab) => (
          <Pressable
            key={tab.value}
            onPress={() => setFilter(tab.value)}
            style={[styles.tab, filter === tab.value && styles.tabActive]}
          >
            <Text style={[styles.tabText, filter === tab.value && styles.tabTextActive]}>{tab.label}</Text>
            <View style={[styles.tabCount, filter === tab.value && styles.tabCountActive]}>
              <Text style={[styles.tabCountText, filter === tab.value && styles.tabCountTextActive]}>{tab.count}</Text>
            </View>
          </Pressable>
        ))}
      </View>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Bell size={27} color={colors.primary} />}
          title={filter === 'unread' ? 'No unread notifications' : 'Nothing here yet'}
          message="We’ll let you know when there’s a booking update, a new message or a special offer."
          actionLabel="Explore creators"
          onAction={() => router.push('/explore')}
        />
      ) : (
        <View style={styles.list}>
          {filtered.map((item, index) => {
            const style = TYPE_STYLE[item.type] || TYPE_STYLE.system!;
            const isToday = index < 3;
            if ((index === 0 && isToday) || (index === 3 && isToday)) {
              // Group headings are injected inline below when the timestamp changes.
            }
            return (
              <React.Fragment key={item.id}>
                {index === 0 ? <Text style={styles.groupLabel}>RECENT</Text> : null}
                {index === 3 ? <Text style={styles.groupLabel}>EARLIER</Text> : null}
                <Pressable
                  onPress={() => openNotification(item)}
                  style={({ pressed }) => [styles.item, !item.read && styles.itemUnread, pressed && { opacity: 0.8 }]}
                >
                  <View style={[styles.itemIcon, { backgroundColor: style.bg }]}>{style.icon}</View>
                  <View style={{ flex: 1 }}>
                    <View style={styles.itemTop}>
                      <Text style={[styles.itemTitle, !item.read && styles.itemTitleUnread]} numberOfLines={1}>{item.title}</Text>
                      {!item.read ? <View style={styles.unreadDot} /> : null}
                    </View>
                    <Text style={styles.itemMessage}>{item.message}</Text>
                    <Text style={styles.itemTime}>{item.time}</Text>
                  </View>
                  <ChevronRight size={15} color={colors.mutedLight} />
                </Pressable>
              </React.Fragment>
            );
          })}
        </View>
      )}

      <Pressable onPress={() => router.push('/settings')} style={styles.settingsLink}>
        <Sparkles size={14} color={colors.primary} />
        <Text style={styles.settingsText}>Manage notification preferences</Text>
        <ChevronRight size={14} color={colors.primary} />
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  markAll: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 2 },
  markAllText: { fontFamily: font.semibold, fontSize: 9.5, color: colors.primary },
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.primarySoft,
    borderRadius: radius.lg,
    padding: 13,
    marginTop: 7,
  },
  heroIcon: { width: 39, height: 39, borderRadius: 12, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  heroTitle: { fontFamily: font.bold, fontSize: 12, color: colors.ink },
  heroText: { fontFamily: font.regular, fontSize: 9.5, color: colors.body, marginTop: 3 },
  unreadCount: { minWidth: 25, height: 25, borderRadius: 13, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  unreadCountText: { fontFamily: font.bold, fontSize: 9.5, color: colors.white },
  tabs: { flexDirection: 'row', backgroundColor: colors.surface, borderRadius: 10, padding: 3, marginTop: 17, marginBottom: 4 },
  tab: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingVertical: 8, borderRadius: 8 },
  tabActive: { backgroundColor: colors.white, shadowColor: colors.ink, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4 },
  tabText: { fontFamily: font.semibold, fontSize: 10, color: colors.muted },
  tabTextActive: { color: colors.ink, fontFamily: font.bold },
  tabCount: { minWidth: 17, height: 15, borderRadius: 8, backgroundColor: colors.line, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  tabCountActive: { backgroundColor: colors.primarySoft },
  tabCountText: { fontFamily: font.bold, fontSize: 7, color: colors.muted },
  tabCountTextActive: { color: colors.primary },
  groupLabel: { fontFamily: font.bold, fontSize: 8, color: colors.muted, letterSpacing: 1.1, marginTop: 16, marginBottom: 7 },
  list: {},
  item: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 11,
    borderRadius: radius.md,
    marginBottom: 3,
  },
  itemUnread: { backgroundColor: colors.primarySoft },
  itemIcon: { width: 37, height: 37, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  itemTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  itemTitle: { fontFamily: font.semibold, fontSize: 11.5, color: colors.ink, flexShrink: 1 },
  itemTitleUnread: { fontFamily: font.bold },
  unreadDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.primary },
  itemMessage: { fontFamily: font.regular, fontSize: 9.5, lineHeight: 14, color: colors.body, marginTop: 3 },
  itemTime: { fontFamily: font.medium, fontSize: 8, color: colors.mutedLight, marginTop: 4 },
  settingsLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 15,
    marginTop: 15,
    borderTopWidth: 1,
    borderTopColor: colors.lineSoft,
  },
  settingsText: { fontFamily: font.semibold, fontSize: 9.5, color: colors.primary },
});
