/**
 * Withdraw earnings screen: UPI withdrawal form.
 */
import React, { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as Crypto from 'expo-crypto';
import { ArrowDownToLine, CreditCard, IndianRupee, Info, ShieldCheck, Wallet } from 'lucide-react-native';
import {
  AppHeader,
  AppText,
  Button,
  Card,
  ErrorState,
  Input,
  LoadingState,
  Page,
} from '@/components/ui';
import { colors, font, radius } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { useFocusQuery } from '@/hooks/useFocusQuery';
import { api, ApiError } from '@/services/api';
import type { EarningsResponse } from '@/constants/types';
import { formatMoney } from '@/utils/format';
import {
  MAX_WITHDRAWAL,
  MIN_WITHDRAWAL,
  firstFieldError,
  isWholeNumberInRange,
  isValidUpi,
} from '@/utils/validation';

export default function WithdrawScreen() {
  const router = useRouter();
  const { toast, refreshCounts } = useApp();
  const query = useFocusQuery<EarningsResponse>(
    useCallback(
      () => api.get<EarningsResponse>('/creator/earnings').then((response) => response.data),
      [],
    ),
  );

  const [amount, setAmount] = useState('');
  const [upiOverride, setUpiOverride] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [amountError, setAmountError] = useState('');
  const [upiError, setUpiError] = useState('');
  const [requestKey, setRequestKey] = useState(() => Crypto.randomUUID());

  const data = query.data;
  const upi = upiOverride ?? data?.payoutUpi ?? '';

  const submit = async () => {
    if (!data || submitting) return;
    if (data.balance < 0) {
      setError(
        `Your wallet is negative by ${formatMoney(Math.abs(data.balance))} due to pending platform fees. Clear the balance before withdrawing.`,
      );
      return;
    }
    const nextAmountError = !isWholeNumberInRange(amount, MIN_WITHDRAWAL, MAX_WITHDRAWAL)
      ? Number(amount) > MAX_WITHDRAWAL
        ? `Maximum withdrawal is ${formatMoney(MAX_WITHDRAWAL)}.`
        : `Enter a whole-number amount of at least ${formatMoney(MIN_WITHDRAWAL)}.`
      : Number(amount) > data.balance
        ? 'Amount is more than your available balance.'
        : '';
    const nextUpiError = !isValidUpi(upi)
      ? 'Enter a valid UPI ID, e.g. yourname@upi.'
      : '';
    setAmountError(nextAmountError);
    setUpiError(nextUpiError);
    setError('');
    if (nextAmountError || nextUpiError) return;

    const value = Number(amount);
    setSubmitting(true);
    try {
      const response = await api.post<{
        balance: number;
        payout?: { status: string; reference: string; utr: string };
      }>('/creator/earnings/withdraw', {
        amount: value,
        upi: upi.trim(),
        requestKey,
      });
      toast(
        `${response.message || `${formatMoney(value)} withdrawal requested`}. ${formatMoney(response.data.balance)} left in your balance.`,
        response.data.payout?.status === 'processed' ? 'success' : 'info',
      );
      setRequestKey(Crypto.randomUUID());
      void refreshCounts();
      router.back();
    } catch (caught) {
      if (caught instanceof ApiError && Object.keys(caught.fields).length) {
        setAmountError(firstFieldError(caught.fields, 'amount'));
        setUpiError(firstFieldError(caught.fields, 'upi'));
      } else {
        if (caught instanceof ApiError && caught.status >= 400 && caught.status < 500) {
          setRequestKey(Crypto.randomUUID());
        }
        setError(caught instanceof ApiError ? caught.message : 'Could not start this withdrawal.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Page header={<AppHeader title="Withdraw earnings" onBack={() => router.back()} />}>
      {query.loading && !data ? (
        <LoadingState label="Checking your balance…" />
      ) : query.error && !data ? (
        <ErrorState message={query.error} onRetry={query.reload} />
      ) : data ? (
        <>
          <Card style={styles.balanceCard}>
            <View style={styles.balanceIcon}>
              <Wallet size={20} color={colors.success} />
            </View>
            <View style={{ flex: 1 }}>
              <AppText variant="tiny">AVAILABLE BALANCE</AppText>
              <AppText variant="h1" style={{ marginTop: 2 }}>
                {formatMoney(data.balance)}
              </AppText>
            </View>
            <View style={styles.minPill}>
              <AppText variant="tiny" color={colors.muted}>
                Min {formatMoney(MIN_WITHDRAWAL)}
              </AppText>
            </View>
          </Card>

          {data.balance < 0 ? (
            <View style={styles.negativeBalance}>
              <Info size={15} color={colors.danger} />
              <View style={{ flex: 1 }}>
                <AppText variant="label" color={colors.danger} style={{ fontFamily: font.bold }}>
                  Wallet is negative by {formatMoney(Math.abs(data.balance))}
                </AppText>
                <AppText variant="tiny" style={{ marginTop: 2, lineHeight: 16 }}>
                  Withdrawals are blocked while your wallet is negative. The pending platform fee
                  from cash bookings will be adjusted automatically when you complete wallet
                  or online bookings.
                </AppText>
              </View>
            </View>
          ) : data.balance < MIN_WITHDRAWAL ? (
            <View style={styles.lowBalance}>
              <Info size={15} color={colors.warning} />
              <AppText variant="tiny" style={{ flex: 1, lineHeight: 16 }}>
                You need at least {formatMoney(MIN_WITHDRAWAL)} to withdraw. Complete more shoots to
                unlock payouts.
              </AppText>
            </View>
          ) : null}

          {data.payoutsEnabled === false ? (
            <View style={styles.lowBalance}>
              <Info size={15} color={colors.warning} />
              <AppText variant="tiny" style={{ flex: 1, lineHeight: 16 }}>
                Payouts are temporarily unavailable. RazorpayX account and webhook setup is required;
                your balance will not be debited until payouts are enabled.
              </AppText>
            </View>
          ) : null}

          {error ? (
            <View style={styles.errorBanner}>
              <AppText variant="label" color={colors.danger} style={{ fontFamily: font.medium }}>
                {error}
              </AppText>
            </View>
          ) : null}

          <AppText style={styles.sectionLabel}>AMOUNT</AppText>
          <Card>
            <Input
              label="How much do you want to withdraw?"
              value={amount}
              onChangeText={(value) => {
                setAmount(value.replace(/[^0-9]/g, '').slice(0, 6));
                setRequestKey(Crypto.randomUUID());
                setAmountError('');
                setError('');
              }}
              placeholder="0"
              keyboardType="number-pad"
              icon={<IndianRupee size={17} color={colors.muted} />}
              error={amountError}
              containerStyle={{ marginBottom: 10 }}
            />
            <View style={styles.quickAmounts}>
              {[500, 1000, 2000].map((value) => (
                <Pressable
                  key={value}
                  onPress={() => {
                    setAmount(String(Math.min(value, data.balance)));
                    setAmountError('');
                  }}
                  disabled={value > data.balance}
                  style={({ pressed }) => [
                    styles.quickAmount,
                    value > data.balance && { opacity: 0.4 },
                    pressed && { opacity: 0.7 },
                  ]}
                >
                  <AppText variant="tiny" color={colors.primaryDark} style={{ fontFamily: font.semibold }}>
                    {formatMoney(value)}
                  </AppText>
                </Pressable>
              ))}
              <Pressable
                onPress={() => {
                  if (data.balance < MIN_WITHDRAWAL) return;
                  setAmount(String(Math.floor(data.balance)));
                  setAmountError('');
                }}
                disabled={data.balance < MIN_WITHDRAWAL}
                style={({ pressed }) => [
                  styles.quickAmount,
                  data.balance < MIN_WITHDRAWAL && { opacity: 0.4 },
                  pressed && { opacity: 0.7 },
                ]}
              >
                <AppText variant="tiny" color={colors.primaryDark} style={{ fontFamily: font.semibold }}>
                  All
                </AppText>
              </Pressable>
            </View>
          </Card>

          <AppText style={styles.sectionLabel}>PAYOUT ACCOUNT</AppText>
          <Card>
            <Input
              label="UPI ID"
              value={upi}
              onChangeText={(value) => {
                setUpiOverride(value);
                setRequestKey(Crypto.randomUUID());
                setUpiError('');
                setError('');
              }}
              placeholder="yourname@upi"
              autoCapitalize="none"
              autoCorrect={false}
              icon={<CreditCard size={17} color={colors.muted} />}
              error={upiError}
              containerStyle={{ marginBottom: 6 }}
            />
            <View style={styles.securityRow}>
              <ShieldCheck size={14} color={colors.success} />
              <AppText variant="tiny" style={{ flex: 1, lineHeight: 16 }}>
                Payouts are sent to the UPI ID linked to your CreatorBook account.
              </AppText>
            </View>
          </Card>

          <View style={styles.summary}>
            <View style={styles.summaryRow}>
              <AppText variant="caption" color={colors.body}>Withdrawal amount</AppText>
              <AppText variant="label">{formatMoney(Number(amount) || 0)}</AppText>
            </View>
            <View style={styles.summaryRow}>
              <AppText variant="caption" color={colors.body}>Processing fee</AppText>
              <AppText variant="label" color={colors.success}>Free</AppText>
            </View>
            <View style={styles.summaryRow}>
              <AppText variant="caption" color={colors.body}>You receive</AppText>
              <AppText variant="label" style={{ fontFamily: font.bold }}>
                {formatMoney(Number(amount) || 0)}
              </AppText>
            </View>
          </View>

          <Button
            label="Request withdrawal"
            onPress={() => void submit()}
            loading={submitting}
            disabled={
              data.balance < 0 ||
              data.balance < MIN_WITHDRAWAL ||
              data.payoutsEnabled === false
            }
            size="lg"
            icon={<ArrowDownToLine size={17} color={colors.white} />}
            style={{ marginTop: 18 }}
          />

          <View style={styles.note}>
            <Info size={14} color={colors.muted} />
            <AppText variant="tiny" style={{ flex: 1, lineHeight: 16 }}>
              The withdrawal amount is reserved while RazorpayX processes the UPI transfer. Failed
              or reversed transfers are returned to your wallet.
            </AppText>
          </View>
        </>
      ) : null}
    </Page>
  );
}

const styles = StyleSheet.create({
  balanceCard: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 8 },
  balanceIcon: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: colors.successSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  minPill: {
    backgroundColor: colors.surfaceWarm,
    borderRadius: 99,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  lowBalance: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: colors.warningSoft,
    borderRadius: radius.md,
    padding: 12,
    marginTop: 12,
  },
  negativeBalance: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: colors.dangerSoft,
    borderRadius: radius.md,
    padding: 12,
    marginTop: 12,
  },
  errorBanner: {
    backgroundColor: colors.dangerSoft,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 11,
    marginTop: 12,
  },
  sectionLabel: {
    fontFamily: font.bold,
    fontSize: 10.5,
    letterSpacing: 1.6,
    color: colors.muted,
    marginTop: 22,
    marginBottom: 9,
    paddingHorizontal: 2,
  },
  quickAmounts: { flexDirection: 'row', gap: 8 },
  quickAmount: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 9,
    borderRadius: radius.sm,
    backgroundColor: colors.primarySoft,
  },
  securityRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 7, marginTop: 2 },
  summary: {
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.md,
    padding: 14,
    marginTop: 16,
    gap: 9,
  },
  summaryRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  note: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    paddingHorizontal: 4,
    marginTop: 14,
  },
});
