/**
 * Earnings tab: wallet balance, summary stats, payouts and transaction history.
 */
import React, { useCallback, useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import {
  ArrowDownToLine,
  CalendarDays,
  Clock3,
  CreditCard,
  IndianRupee,
  Info,
  Receipt,
  ShieldCheck,
  Wallet,
} from 'lucide-react-native';
import {
  AppHeader,
  AppText,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  Page,
  Row,
  SectionHeader,
} from '@/components/ui';
import { TransactionRow } from '@/components/cards';
import { colors, font, gradients, radius } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useFocusQuery } from '@/hooks/useFocusQuery';
import { api } from '@/services/api';
import type { EarningsResponse, Transaction } from '@/constants/types';
import { formatFeePercent, formatMoney } from '@/utils/format';

function groupByMonth(items: Transaction[]) {
  const groups: { key: string; label: string; net: number; items: Transaction[] }[] = [];
  for (const item of items) {
    const date = new Date(item.createdAt);
    const key = `${date.getFullYear()}-${date.getMonth()}`;
    let group = groups.find((entry) => entry.key === key);
    if (!group) {
      group = {
        key,
        label: date.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }),
        net: 0,
        items: [],
      };
      groups.push(group);
    }
    group.items.push(item);
    if (item.walletAffected !== false) {
      group.net += item.type === 'credit' ? item.amount : -item.amount;
    }
  }
  return groups;
}

export default function EarningsScreen() {
  const router = useRouter();
  const { profile } = useAuth();
  const loadEarnings = useCallback(
    () => api.get<EarningsResponse>('/creator/earnings').then((response) => response.data),
    [],
  );
  const query = useFocusQuery<EarningsResponse>(loadEarnings);

  const data = query.data;
  const groups = useMemo(() => groupByMonth(data?.transactions || []), [data]);

  if (query.loading && !data) {
    return (
      <Page header={<AppHeader title="Earnings" subtitle="Payouts and withdrawals" />}>
        <LoadingState label="Loading your payments…" />
      </Page>
    );
  }

  if (query.error && !data) {
    return (
      <Page header={<AppHeader title="Earnings" subtitle="Payouts and withdrawals" />}>
        <ErrorState message={query.error} onRetry={query.reload} />
      </Page>
    );
  }

  if (!data) return null;
  const feePercentLabel = formatFeePercent(data.summary.feePercent ?? 10);

  return (
    <Page
      header={<AppHeader title="Earnings" subtitle="Payouts and withdrawals" />}
      refreshing={query.refreshing}
      onRefresh={query.refetch}
    >
      <LinearGradient colors={gradients.hero} style={styles.hero}>
        <View style={styles.heroOrb} />
        <Row justify="space-between" align="flex-start">
          <View>
            <AppText variant="tiny" color="rgba(255,255,255,0.55)" style={{ letterSpacing: 1.1 }}>
              {data.balance < 0 ? 'WALLET BALANCE · NEGATIVE' : 'AVAILABLE BALANCE'}
            </AppText>
            <AppText style={styles.balance}>{formatMoney(data.balance)}</AppText>
          </View>
          <View style={styles.shield}>
            <ShieldCheck size={15} color={colors.success} />
          </View>
        </Row>

        <View style={styles.heroStats}>
          <View style={{ flex: 1 }}>
            <AppText variant="tiny" color="rgba(255,255,255,0.50)">
              This month
            </AppText>
            <AppText variant="h3" color={colors.white} style={{ marginTop: 2 }}>
              {formatMoney(data.summary.thisMonth)}
            </AppText>
          </View>
          <View style={styles.heroDivider} />
          <View style={{ flex: 1 }}>
            <AppText variant="tiny" color="rgba(255,255,255,0.50)">
              In progress
            </AppText>
            <AppText variant="h3" color={colors.white} style={{ marginTop: 2 }}>
              {formatMoney(data.summary.inProgress)}
            </AppText>
          </View>
          <View style={styles.heroDivider} />
          <View style={{ flex: 1 }}>
            <AppText variant="tiny" color="rgba(255,255,255,0.50)">
              Withdrawn
            </AppText>
            <AppText variant="h3" color={colors.white} style={{ marginTop: 2 }}>
              {formatMoney(data.summary.withdrawn)}
            </AppText>
          </View>
        </View>

        <Pressable
          onPress={() => {
            if (data.balance >= 0) router.push('/withdraw');
          }}
          disabled={data.balance < 0}
          accessibilityRole="button"
          accessibilityState={{ disabled: data.balance < 0 }}
          style={({ pressed }) => [
            styles.withdrawButton,
            data.balance < 0 && { opacity: 0.55 },
            pressed && { opacity: 0.85 },
          ]}
        >
          <ArrowDownToLine size={16} color={colors.dark} />
          <AppText variant="label" color={colors.dark} style={{ fontFamily: font.bold }}>
            {data.balance < 0 ? 'Clear negative balance to withdraw' : 'Withdraw to UPI'}
          </AppText>
        </Pressable>
      </LinearGradient>

      {data.balance < 0 ? (
        <View style={styles.negativeBanner}>
          <Info size={15} color={colors.danger} />
          <View style={{ flex: 1 }}>
            <AppText variant="label" color={colors.danger} style={{ fontFamily: font.bold }}>
              Wallet is negative by {formatMoney(Math.abs(data.balance))}
            </AppText>
            <AppText variant="tiny" style={{ marginTop: 2, lineHeight: 16 }}>
              This is the unpaid {feePercentLabel}% platform fee from cash bookings. Complete wallet or online
              bookings to adjust it automatically, or clear the balance before withdrawing.
            </AppText>
          </View>
        </View>
      ) : null}

      <View style={styles.statsGrid}>
        <Card style={styles.statCard}>
          <View style={[styles.statIcon, { backgroundColor: colors.successSoft }]}>
            <IndianRupee size={17} color={colors.success} />
          </View>
          <AppText variant="tiny">Lifetime net earned</AppText>
          <AppText variant="h3" style={{ marginTop: 2 }}>
            {formatMoney(data.summary.totalEarned)}
          </AppText>
        </Card>
        <Card style={styles.statCard}>
          <View style={[styles.statIcon, { backgroundColor: colors.warningSoft }]}>
            <Clock3 size={17} color={colors.warning} />
          </View>
          <AppText variant="tiny">Pending payout</AppText>
          <AppText variant="h3" style={{ marginTop: 2 }}>
            {formatMoney(data.summary.inProgress)}
          </AppText>
        </Card>
      </View>

      <Card style={styles.feeCard}>
        <View style={[styles.statIcon, { backgroundColor: colors.dangerSoft }]}>
          <Receipt size={17} color={colors.danger} />
        </View>
        <View style={{ flex: 1 }}>
          <AppText variant="tiny">PLATFORM FEES PAID ({feePercentLabel}%)</AppText>
          <AppText variant="h3" style={{ marginTop: 2 }}>
            {formatMoney(data.summary.platformFees || 0)}
          </AppText>
          <AppText variant="tiny" style={{ marginTop: 3, lineHeight: 16 }}>
            Deducted from each completed booking. For cash bookings the fee is debited from your
            wallet, which can go negative.
          </AppText>
        </View>
      </Card>

      <Pressable
        onPress={() => router.push('/edit-profile')}
        style={({ pressed }) => [styles.upiCard, pressed && { opacity: 0.8 }]}
        accessibilityRole="button"
        accessibilityLabel="Payout UPI"
      >
        <View style={styles.upiIcon}>
          <CreditCard size={18} color={colors.primaryDark} />
        </View>
        <View style={{ flex: 1 }}>
          <AppText variant="tiny">PAYOUT UPI</AppText>
          <AppText variant="label" style={{ marginTop: 2, fontFamily: font.bold }}>
            {data.payoutUpi || profile?.name || 'Add your UPI ID'}
          </AppText>
        </View>
        <AppText variant="label" color={colors.primaryDark}>
          {data.payoutUpi ? 'Change' : 'Add'}
        </AppText>
      </Pressable>

      <SectionHeader title="Transaction history" />

      {groups.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Receipt size={24} color={colors.primaryDark} />}
            title="No transactions yet"
            message="Complete your first shoot and your payouts, bonuses and withdrawals will appear here."
          />
        </Card>
      ) : (
        groups.map((group) => (
          <View key={group.key} style={{ marginBottom: 18 }}>
            <View style={styles.groupHeader}>
              <AppText variant="tiny" style={{ fontFamily: font.bold, letterSpacing: 0.8 }}>
                {group.label.toUpperCase()}
              </AppText>
              <AppText
                variant="tiny"
                color={group.net < 0 ? colors.danger : colors.success}
                style={{ fontFamily: font.semibold }}
              >
                Net {group.net < 0 ? formatMoney(group.net) : `+${formatMoney(group.net)}`}
              </AppText>
            </View>
            <Card padded={false}>
              {group.items.map((item, index) => (
                <TransactionRow
                  key={item.id}
                  item={item}
                  last={index === group.items.length - 1}
                />
              ))}
            </Card>
          </View>
        ))
      )}

      <View style={styles.note}>
        <Wallet size={14} color={colors.muted} />
        <AppText variant="tiny" style={{ flex: 1, lineHeight: 16 }}>
          Withdrawals are processed to UPI within 24 working hours. Minimum withdrawal is ₹500 and
          the wallet must not be negative.
        </AppText>
      </View>

      <View style={styles.note}>
        <CalendarDays size={14} color={colors.muted} />
        <AppText variant="tiny" style={{ flex: 1, lineHeight: 16 }}>
          Wallet/online bookings credit your payout after the {feePercentLabel}% platform fee. Cash
          bookings debit only the {feePercentLabel}% fee from your wallet.
        </AppText>
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  hero: {
    borderRadius: radius.xl,
    padding: 18,
    overflow: 'hidden',
    marginTop: 6,
  },
  heroOrb: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(240,90,40,0.22)',
    right: -70,
    top: -90,
  },
  balance: {
    fontFamily: font.extraBold,
    fontSize: 34,
    color: colors.white,
    letterSpacing: -1.2,
    marginTop: 3,
  },
  shield: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: 'rgba(14,159,118,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroStats: { flexDirection: 'row', alignItems: 'center', marginTop: 18 },
  heroDivider: { width: 1, height: 30, backgroundColor: 'rgba(255,255,255,0.10)' },
  withdrawButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: colors.white,
    borderRadius: radius.sm,
    paddingVertical: 12,
    marginTop: 18,
  },
  statsGrid: { flexDirection: 'row', gap: 12, marginTop: 12 },
  negativeBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
    backgroundColor: colors.dangerSoft,
    borderRadius: radius.lg,
    padding: 13,
    marginTop: 12,
  },
  feeCard: { flexDirection: 'row', alignItems: 'flex-start', gap: 11, marginTop: 12 },
  statCard: { flex: 1, padding: 14 },
  statIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  upiCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.lg,
    padding: 14,
    marginTop: 12,
  },
  upiIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    paddingHorizontal: 2,
  },
  note: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    paddingHorizontal: 4,
    marginTop: 2,
    marginBottom: 8,
  },
});
