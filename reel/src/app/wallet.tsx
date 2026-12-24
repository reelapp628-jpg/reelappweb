/**
 * Wallet screen: balance, top-ups and transaction history.
 */
import React, { useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as Crypto from 'expo-crypto';
import { LinearGradient } from 'expo-linear-gradient';
import {
  ArrowDownLeft,
  ArrowUpRight,
  BadgeIndianRupee,
  Banknote,
  Check,
  ChevronRight,
  CreditCard,
  Clock3,
  Info,
  Plus,
  ShieldCheck,
  Sparkles,
  Wallet,
  XCircle,
  RotateCcw,
} from 'lucide-react-native';
import { AppHeader, BottomSheet, Button, EmptyState, Screen } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { colors, font, radius, shadowSoft } from '@/constants/theme';
import { formatCurrency } from '@/utils/format';
import { MAX_TOP_UP, MIN_TOP_UP, isWholeNumberInRange } from '@/utils/validation';

const TOP_UP_AMOUNTS = [500, 1000, 2000, 5000];
const PAYMENT_METHODS = [
  { id: 'upi', label: 'UPI', subtitle: 'Google Pay, PhonePe, Paytm' },
  { id: 'card', label: 'Credit / Debit card', subtitle: 'Visa, Mastercard, RuPay' },
  { id: 'netbanking', label: 'Net banking', subtitle: 'All major Indian banks' },
];

export default function WalletScreen() {
  const router = useRouter();
  const { walletBalance, transactions, addMoney, bookings, showToast, customerPaymentsEnabled } = useApp();
  const [topUpVisible, setTopUpVisible] = useState(false);
  const [amount, setAmount] = useState(1000);
  const [customAmount, setCustomAmount] = useState('');
  const [method, setMethod] = useState('upi');
  const [filter, setFilter] = useState<'all' | 'credit' | 'debit'>('all');
  const [processing, setProcessing] = useState(false);
  const [amountError, setAmountError] = useState('');
  const [topUpRequestKey, setTopUpRequestKey] = useState(() => Crypto.randomUUID());
  const paymentsAvailable = customerPaymentsEnabled && Platform.OS !== 'web';

  const spent = useMemo(
    () =>
      transactions
        .filter((item) => item.type === 'debit' && item.walletAffected)
        .reduce((sum, item) => sum + item.amount, 0),
    [transactions],
  );
  const added = useMemo(
    () =>
      transactions
        .filter((item) => item.type === 'credit' && item.walletAffected)
        .reduce((sum, item) => sum + item.amount, 0),
    [transactions],
  );
  const filtered = useMemo(
    () => (filter === 'all' ? transactions : transactions.filter((item) => item.type === filter)),
    [filter, transactions],
  );
  const upcomingTotal = useMemo(
    () =>
      bookings
        .filter((item) => item.status === 'upcoming' && item.paymentStatus === 'pending')
        .reduce((sum, item) => sum + item.amount, 0),
    [bookings],
  );

  const selectedAmount = customAmount ? Number(customAmount) || 0 : amount;

  const closeTopUp = () => {
    if (processing) return;
    setTopUpVisible(false);
    setAmountError('');
    setCustomAmount('');
    setAmount(1000);
  };

  const handleTopUp = () => {
    if (!isWholeNumberInRange(selectedAmount, MIN_TOP_UP, MAX_TOP_UP)) {
      const message = selectedAmount < MIN_TOP_UP
        ? `Minimum top-up amount is ₹${MIN_TOP_UP}`
        : selectedAmount > MAX_TOP_UP
          ? `Maximum top-up amount is ₹${MAX_TOP_UP.toLocaleString('en-IN')}`
          : 'Enter a valid whole-number amount';
      setAmountError(message);
      return;
    }
    setAmountError('');
    setProcessing(true);
    void (async () => {
      try {
        await addMoney(selectedAmount, method, topUpRequestKey);
        setProcessing(false);
        setTopUpVisible(false);
        setCustomAmount('');
        setAmount(1000);
        setTopUpRequestKey(Crypto.randomUUID());
        showToast(`${formatCurrency(selectedAmount)} added to your wallet`);
      } catch (error) {
        setProcessing(false);
        showToast(error instanceof Error ? error.message : 'Unable to add money');
      }
    })();
  };

  return (
    <>
      <Screen contentStyle={{ paddingBottom: 28 }}>
        <AppHeader title="My Wallet" onBack={() => (router.canGoBack() ? router.back() : router.replace('/home'))} />

        <LinearGradient
          colors={['#1E3A8A', '#2563EB'] as const}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.balanceCard}
        >
          <View style={styles.balanceCircle} />
          <View style={styles.balanceCircleTwo} />
          <View style={styles.balanceTop}>
            <View style={styles.balanceIcon}>
              <Wallet size={19} color={colors.white} />
            </View>
            <View style={styles.balanceBadge}>
              <ShieldCheck size={10} color="#BFDBFE" />
              <Text style={styles.balanceBadgeText}>Secure wallet</Text>
            </View>
          </View>
          <Text style={styles.balanceLabel}>Available balance</Text>
          <Text style={styles.balanceAmount}>{formatCurrency(walletBalance)}</Text>
          <View style={styles.balanceBottom}>
            <Pressable onPress={() => setTopUpVisible(true)} style={styles.addButton}>
              <Plus size={15} color={colors.primaryDeep} strokeWidth={2.6} />
              <Text style={styles.addButtonText}>Add money</Text>
            </Pressable>
            <View style={styles.balanceMeta}>
              <Text style={styles.balanceMetaLabel}>Pay after shoot</Text>
              <Text style={styles.balanceMetaValue}>{formatCurrency(upcomingTotal)}</Text>
            </View>
          </View>
        </LinearGradient>

        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: colors.successSoft }]}>
              <ArrowDownLeft size={15} color={colors.success} />
            </View>
            <View>
              <Text style={styles.statLabel}>Money added</Text>
              <Text style={styles.statValue}>{formatCurrency(added)}</Text>
            </View>
          </View>
          <View style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: colors.dangerSoft }]}>
              <ArrowUpRight size={15} color={colors.danger} />
            </View>
            <View>
              <Text style={styles.statLabel}>Total spent</Text>
              <Text style={styles.statValue}>{formatCurrency(spent)}</Text>
            </View>
          </View>
        </View>

        <View style={styles.actionsRow}>
          <Pressable onPress={() => setTopUpVisible(true)} style={styles.actionCard}>
            <View style={styles.actionIcon}><Plus size={18} color={colors.primary} /></View>
            <Text style={styles.actionTitle}>Add money</Text>
            <Text style={styles.actionText}>Top up instantly</Text>
            <ChevronRight size={16} color={colors.mutedLight} style={styles.actionArrow} />
          </Pressable>
          <Pressable
            onPress={() => router.push('/bookings')}
            style={styles.actionCard}
          >
            <View style={[styles.actionIcon, { backgroundColor: colors.successSoft }]}>
              <BadgeIndianRupee size={18} color={colors.success} />
            </View>
            <Text style={styles.actionTitle}>Payments</Text>
            <Text style={styles.actionText}>View bookings</Text>
            <ChevronRight size={16} color={colors.mutedLight} style={styles.actionArrow} />
          </Pressable>
        </View>

        <View style={styles.historyHeader}>
          <Text style={styles.historyTitle}>Transaction history</Text>
          <View style={styles.filterTabs}>
            {([
              { label: 'All', value: 'all' },
              { label: 'Added', value: 'credit' },
              { label: 'Spent', value: 'debit' },
            ] as const).map((tab) => (
              <Pressable key={tab.value} onPress={() => setFilter(tab.value)} style={[styles.filterTab, filter === tab.value && styles.filterTabActive]}>
                <Text style={[styles.filterText, filter === tab.value && styles.filterTextActive]}>{tab.label}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        {filtered.length === 0 ? (
          <EmptyState
            compact
            icon={<Wallet size={26} color={colors.primary} />}
            title="No transactions yet"
            message="Add money to your wallet and start booking creators."
            actionLabel="Add money"
            onAction={() => setTopUpVisible(true)}
          />
        ) : (
          <View style={styles.txList}>
            {filtered.map((tx) => {
                  const credit = tx.type === 'credit';
              const statusColor =
                tx.status === 'completed' || tx.status === 'refunded'
                  ? colors.success
                  : tx.status === 'pending'
                    ? colors.warning
                    : colors.danger;
              return (
                <View key={tx.id} style={styles.txRow}>
                  <View style={[styles.txIcon, { backgroundColor: credit ? colors.successSoft : colors.primarySoft }]}>
                    {credit ? (
                      <ArrowDownLeft size={16} color={colors.success} />
                    ) : (
                      <ArrowUpRight size={16} color={colors.primary} />
                    )}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.txTitle}>{tx.title}</Text>
                    <Text style={styles.txSubtitle}>
                      {tx.subtitle} · {tx.date}
                      {tx.method ? ` · ${tx.method === 'online' ? 'Online' : tx.method === 'wallet' ? 'Wallet' : tx.method.toUpperCase()}` : ''}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={[styles.txAmount, { color: credit ? colors.success : colors.ink }]}>
                      {credit ? '+' : '−'}{formatCurrency(tx.amount)}
                    </Text>
                    <View style={styles.txStatus}>
                      {tx.status === 'completed' ? (
                        <Check size={8} color={statusColor} strokeWidth={3} />
                      ) : tx.status === 'pending' ? (
                        <Clock3 size={8} color={statusColor} />
                      ) : tx.status === 'refunded' ? (
                        <RotateCcw size={8} color={statusColor} />
                      ) : (
                        <XCircle size={8} color={statusColor} />
                      )}
                      <Text style={[styles.txStatusText, { color: statusColor }]}>
                        {tx.status}{tx.walletAffected ? '' : ' · no wallet change'}
                      </Text>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        <View style={styles.infoCard}>
          <Sparkles size={15} color={colors.primary} />
          <Text style={styles.infoText}>
            Wallet money can be used for any booking on CreatorBook. Wallet refunds are credited instantly; online payments are refunded to the original payment method.
          </Text>
        </View>
      </Screen>

      <BottomSheet
        visible={topUpVisible}
        onClose={closeTopUp}
        title="Add money to wallet"
        subtitle="Choose an amount and payment method"
        footer={
          <Button
            label={
              processing
                ? 'Processing...'
                : paymentsAvailable
                  ? `Pay ${formatCurrency(selectedAmount || 0)}`
                  : 'Payments unavailable'
            }
            onPress={handleTopUp}
            loading={processing}
            disabled={!paymentsAvailable}
            icon={!processing ? <Plus size={17} color={colors.white} /> : undefined}
          />
        }
      >
        <Text style={styles.sheetLabel}>QUICK AMOUNTS</Text>
        <View style={styles.amountGrid}>
          {TOP_UP_AMOUNTS.map((value) => {
            const active = !customAmount && amount === value;
            return (
              <Pressable
                key={value}
                onPress={() => {
                  setAmount(value);
                  setCustomAmount('');
                  setTopUpRequestKey(Crypto.randomUUID());
                  setAmountError('');
                }}
                style={[styles.amountChip, active && styles.amountChipActive]}
              >
                <Text style={[styles.amountText, active && styles.amountTextActive]}>₹{value.toLocaleString('en-IN')}</Text>
                {active ? <Check size={12} color={colors.white} strokeWidth={3} /> : null}
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.sheetLabel}>OR ENTER CUSTOM AMOUNT</Text>
        <View style={[styles.customWrap, amountError ? styles.customWrapError : null]}>
          <Text style={styles.customRupee}>₹</Text>
          <CustomAmountInput
            value={customAmount}
            onChangeText={(text) => {
              setCustomAmount(text);
              setTopUpRequestKey(Crypto.randomUUID());
              setAmountError('');
            }}
          />
        </View>
        {amountError ? <Text style={styles.amountErrorText}>{amountError}</Text> : null}
        <Text style={styles.amountHint}>₹{MIN_TOP_UP} – ₹{MAX_TOP_UP.toLocaleString('en-IN')} per top-up</Text>

        <Text style={styles.sheetLabel}>PAYMENT METHOD</Text>
        <View style={styles.methodList}>
          {PAYMENT_METHODS.map((item) => {
            const active = method === item.id;
            return (
              <Pressable
                key={item.id}
                onPress={() => {
                  setMethod(item.id);
                  setTopUpRequestKey(Crypto.randomUUID());
                }}
                style={[styles.methodRow, active && styles.methodRowActive]}
              >
                <View style={styles.methodIcon}>
                  {item.id === 'upi' ? (
                    <Banknote size={17} color={colors.primary} />
                  ) : item.id === 'card' ? (
                    <CreditCard size={17} color={colors.primary} />
                  ) : (
                    <ShieldCheck size={17} color={colors.primary} />
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.methodTitle}>{item.label}</Text>
                  <Text style={styles.methodText}>{item.subtitle}</Text>
                </View>
                <View style={[styles.radio, active && styles.radioActive]}>
                  {active ? <View style={styles.radioDot} /> : null}
                </View>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.secureNote}>
          <Info size={13} color={colors.muted} />
          <Text style={styles.secureNoteText}>
            {paymentsAvailable
              ? 'Razorpay verifies each payment before your wallet is credited.'
              : 'Online top-ups are temporarily unavailable.'}
          </Text>
        </View>
      </BottomSheet>
    </>
  );
}

function CustomAmountInput({ value, onChangeText }: { value: string; onChangeText: (text: string) => void }) {
  return (
    <TextInput
      value={value}
      onChangeText={(text) => onChangeText(text.replace(/\D/g, '').slice(0, 6))}
      placeholder="Enter amount"
      placeholderTextColor={colors.mutedLight}
      keyboardType="number-pad"
      style={styles.customInput}
    />
  );
}

const styles = StyleSheet.create({
  balanceCard: { borderRadius: radius.xl, padding: 18, marginTop: 6, overflow: 'hidden' },
  balanceCircle: { position: 'absolute', width: 190, height: 190, borderRadius: 95, backgroundColor: 'rgba(255,255,255,0.06)', right: -50, top: -80 },
  balanceCircleTwo: { position: 'absolute', width: 130, height: 130, borderRadius: 65, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', right: 20, bottom: -60 },
  balanceTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  balanceIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' },
  balanceBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(255,255,255,0.12)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: radius.full },
  balanceBadgeText: { fontFamily: font.semibold, fontSize: 7.5, color: '#DBEAFE' },
  balanceLabel: { fontFamily: font.medium, fontSize: 9.5, color: 'rgba(255,255,255,0.66)', marginTop: 17 },
  balanceAmount: { fontFamily: font.extraBold, fontSize: 35, color: colors.white, letterSpacing: -1.2, marginTop: 3 },
  balanceBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 18 },
  addButton: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.white, paddingHorizontal: 13, paddingVertical: 9, borderRadius: radius.full },
  addButtonText: { fontFamily: font.bold, fontSize: 10, color: colors.primaryDeep },
  balanceMeta: { alignItems: 'flex-end' },
  balanceMetaLabel: { fontFamily: font.medium, fontSize: 7.5, color: 'rgba(255,255,255,0.55)' },
  balanceMetaValue: { fontFamily: font.bold, fontSize: 12, color: colors.white, marginTop: 2 },
  statsRow: { flexDirection: 'row', gap: 9, marginTop: 12 },
  statCard: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 9, padding: 11, borderRadius: radius.md, borderWidth: 1, borderColor: colors.lineSoft, ...shadowSoft },
  statIcon: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  statLabel: { fontFamily: font.medium, fontSize: 8, color: colors.muted },
  statValue: { fontFamily: font.bold, fontSize: 12, color: colors.ink, marginTop: 2 },
  actionsRow: { flexDirection: 'row', gap: 9, marginTop: 12 },
  actionCard: { flex: 1, padding: 12, borderRadius: radius.md, borderWidth: 1, borderColor: colors.lineSoft, position: 'relative', ...shadowSoft },
  actionIcon: { width: 34, height: 34, borderRadius: 10, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  actionTitle: { fontFamily: font.bold, fontSize: 11.5, color: colors.ink },
  actionText: { fontFamily: font.regular, fontSize: 8.5, color: colors.muted, marginTop: 2 },
  actionArrow: { position: 'absolute', right: 10, top: 12 },
  historyHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 23, marginBottom: 11 },
  historyTitle: { fontFamily: font.bold, fontSize: 16, color: colors.ink, letterSpacing: -0.3 },
  filterTabs: { flexDirection: 'row', backgroundColor: colors.surface, borderRadius: 8, padding: 2 },
  filterTab: { paddingHorizontal: 9, paddingVertical: 5, borderRadius: 7 },
  filterTabActive: { backgroundColor: colors.white, shadowColor: colors.ink, shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 3 },
  filterText: { fontFamily: font.semibold, fontSize: 8.5, color: colors.muted },
  filterTextActive: { color: colors.ink },
  txList: { gap: 3 },
  txRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.lineSoft },
  txIcon: { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  txTitle: { fontFamily: font.semibold, fontSize: 11.5, color: colors.ink },
  txSubtitle: { fontFamily: font.regular, fontSize: 8.5, color: colors.muted, marginTop: 2 },
  txAmount: { fontFamily: font.bold, fontSize: 12, letterSpacing: -0.2 },
  txStatus: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 2 },
  txStatusText: { fontFamily: font.medium, fontSize: 7.5, color: colors.muted },
  infoCard: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, padding: 12, borderRadius: radius.md, backgroundColor: colors.primarySoft, marginTop: 20 },
  infoText: { flex: 1, fontFamily: font.regular, fontSize: 9.5, lineHeight: 14, color: colors.primary },
  sheetLabel: { fontFamily: font.bold, fontSize: 8.5, color: colors.muted, letterSpacing: 1.1, marginTop: 12, marginBottom: 8 },
  amountGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  amountChip: { width: '48.6%', height: 44, borderRadius: radius.sm, borderWidth: 1.2, borderColor: colors.line, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6, backgroundColor: colors.white },
  amountChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  amountText: { fontFamily: font.bold, fontSize: 12.5, color: colors.inkSoft },
  amountTextActive: { color: colors.white },
  customWrap: { flexDirection: 'row', alignItems: 'center', height: 48, borderWidth: 1.2, borderColor: colors.line, borderRadius: radius.sm, paddingHorizontal: 13, backgroundColor: colors.surface },
  customWrapError: { borderColor: colors.danger },
  customRupee: { fontFamily: font.bold, fontSize: 15, color: colors.inkSoft, marginRight: 6 },
  customInput: { flex: 1, fontFamily: font.semibold, fontSize: 14, color: colors.ink, paddingVertical: 0 },
  amountErrorText: { fontFamily: font.medium, fontSize: 10, color: colors.danger, marginTop: 5 },
  amountHint: { fontFamily: font.regular, fontSize: 8.5, color: colors.muted, marginTop: 4 },
  methodList: { gap: 6 },
  methodRow: { flexDirection: 'row', alignItems: 'center', gap: 9, padding: 10, borderRadius: radius.sm, borderWidth: 1.2, borderColor: colors.line, backgroundColor: colors.white },
  methodRowActive: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  methodIcon: { width: 34, height: 34, borderRadius: 10, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  methodTitle: { fontFamily: font.semibold, fontSize: 11, color: colors.ink },
  methodText: { fontFamily: font.regular, fontSize: 8.5, color: colors.muted, marginTop: 2 },
  radio: { width: 17, height: 17, borderRadius: 9, borderWidth: 1.5, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  radioActive: { borderColor: colors.primary },
  radioDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.primary },
  secureNote: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 14, paddingHorizontal: 3, paddingBottom: 4 },
  secureNoteText: { fontFamily: font.regular, fontSize: 8.5, color: colors.muted },
});
