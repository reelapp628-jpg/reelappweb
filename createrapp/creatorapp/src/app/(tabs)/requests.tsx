/**
 * Requests tab: New / Upcoming / History inbox with accept and decline actions.
 */
import React, { useCallback, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { CalendarDays, Check, Inbox, Sparkles } from 'lucide-react-native';
import {
  AppHeader,
  AppText,
  Badge,
  EmptyState,
  ErrorState,
  LoadingState,
  Page,
  SegmentedControl,
} from '@/components/ui';
import { RequestCard } from '@/components/cards';
import { DeclineSheet } from '@/components/actions';
import { colors, font, radius } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { useFocusQuery } from '@/hooks/useFocusQuery';
import { api, ApiError } from '@/services/api';
import type { CreatorBooking } from '@/constants/types';

type Filter = 'pending' | 'accepted' | 'history';

const COPY: Record<Filter, { title: string; message: string }> = {
  pending: {
    title: 'No new requests',
    message: 'Keep your profile and portfolio updated. Local brands are always looking for creators like you.',
  },
  accepted: {
    title: 'No upcoming shoots',
    message: 'Accept a request and it will appear here with the shoot date, time and directions.',
  },
  history: {
    title: 'No past work yet',
    message: 'Completed and declined requests will be saved here once you finish your first shoot.',
  },
};

export default function RequestsScreen() {
  const router = useRouter();
  const { counts, toast, refreshCounts } = useApp();
  const [filter, setFilter] = useState<Filter>('pending');
  const [acceptingId, setAcceptingId] = useState<string | null>(null);
  const [declineTarget, setDeclineTarget] = useState<CreatorBooking | null>(null);
  const [declining, setDeclining] = useState(false);

  const load = useCallback(
    () =>
      api
        .get<CreatorBooking[]>(`/creator/requests?status=${filter}`)
        .then((response) => response.data),
    [filter],
  );

  const query = useFocusQuery<CreatorBooking[]>(load);
  const requests = useMemo(() => query.data || [], [query.data]);

  const showError = useCallback(
    (error: unknown) => {
      toast(error instanceof ApiError ? error.message : 'Something went wrong.', 'error');
    },
    [toast],
  );

  const accept = async (booking: CreatorBooking) => {
    setAcceptingId(booking.id);
    try {
      await api.patch(`/creator/requests/${booking.id}/accept`);
      toast('Request accepted. The business has been notified.', 'success');
      await query.refetch();
      void refreshCounts();
    } catch (error) {
      showError(error);
    } finally {
      setAcceptingId(null);
    }
  };

  const decline = async (reason: string) => {
    if (!declineTarget) return;
    setDeclining(true);
    try {
      await api.patch(`/creator/requests/${declineTarget.id}/decline`, { reason });
      toast('Request declined.', 'info');
      setDeclineTarget(null);
      await query.refetch();
      void refreshCounts();
    } catch (error) {
      showError(error);
    } finally {
      setDeclining(false);
    }
  };

  return (
    <Page
      header={
        <AppHeader
          title="Requests"
          subtitle={`${counts.pendingRequests} new · ${requests.length} in this view`}
        />
      }
      refreshing={query.refreshing}
      onRefresh={query.refetch}
    >
      <View style={{ marginTop: 6 }}>
        <SegmentedControl<Filter>
          options={[
            { value: 'pending', label: 'New', badge: counts.pendingRequests },
            { value: 'accepted', label: 'Upcoming' },
            { value: 'history', label: 'History' },
          ]}
          value={filter}
          onChange={setFilter}
        />
      </View>

      <View style={styles.thisMonth}>
        <View style={styles.calendarIcon}>
          <CalendarDays size={16} color={colors.primaryDark} />
        </View>
        <AppText variant="caption" color={colors.inkSoft} style={{ flex: 1 }}>
          {filter === 'pending'
            ? 'Respond quickly to keep your acceptance rate high.'
            : filter === 'accepted'
              ? 'Confirmed shoots are sorted by the nearest date.'
              : 'Your complete request history with every business.'}
        </AppText>
        {filter === 'pending' && counts.pendingRequests ? (
          <Badge label={`${counts.pendingRequests} waiting`} tone="warning" />
        ) : null}
      </View>

      {query.loading && !query.data ? (
        <LoadingState label="Loading your requests…" />
      ) : query.error && !query.data ? (
        <ErrorState message={query.error} onRetry={query.reload} />
      ) : requests.length === 0 ? (
        <EmptyState
          icon={
            filter === 'pending' ? (
              <Sparkles size={24} color={colors.primaryDark} />
            ) : (
              <Inbox size={24} color={colors.primaryDark} />
            )
          }
          title={COPY[filter].title}
          message={COPY[filter].message}
        />
      ) : (
        <View style={{ marginTop: 16 }}>
          {requests.map((booking) => (
            <RequestCard
              key={booking.id}
              booking={booking}
              accepting={acceptingId === booking.id}
              onPress={() => router.push({ pathname: '/request/[id]', params: { id: booking.id } })}
              onAccept={() => accept(booking)}
              onDecline={() => setDeclineTarget(booking)}
            />
          ))}

          {filter === 'accepted' ? (
            <View style={styles.tip}>
              <View style={styles.tipIcon}>
                <Check size={15} color={colors.success} />
              </View>
              <AppText variant="tiny" style={{ flex: 1, lineHeight: 17 }}>
                After the shoot, open the booking and tap <AppText variant="tiny" style={{ fontFamily: font.bold }}>Mark as completed</AppText> to release your payout.
              </AppText>
            </View>
          ) : null}
        </View>
      )}

      <DeclineSheet
        visible={Boolean(declineTarget)}
        onClose={() => setDeclineTarget(null)}
        onSubmit={decline}
        submitting={declining}
      />
    </Page>
  );
}

const styles = StyleSheet.create({
  thisMonth: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 11,
    marginTop: 14,
  },
  calendarIcon: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 4,
    marginTop: 6,
  },
  tipIcon: {
    width: 26,
    height: 26,
    borderRadius: 9,
    backgroundColor: colors.successSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
