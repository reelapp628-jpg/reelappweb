/**
 * Action sheets used on creator screens (e.g. decline request reason sheet).
 */
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { AppText, Button, Input, Sheet } from '@/components/ui';
import { colors, font } from '@/constants/theme';
import { formatFeePercent, formatMoney } from '@/utils/format';
import { isValidHttpUrl } from '@/utils/validation';

const REASONS = [
  'Already booked that day',
  'Date is too close',
  'Budget does not match',
  'Not my content niche',
];
const REASON_MAX = 300;
const REEL_URL_MAX = 500;

export function DeclineSheet({
  visible,
  onClose,
  onSubmit,
  submitting,
  error,
}: {
  visible: boolean;
  onClose: () => void;
  onSubmit: (reason: string) => void;
  submitting?: boolean;
  error?: string;
}) {
  // Mount the body only while open so its draft state always starts clean.
  if (!visible) return null;
  return <DeclineSheetBody onClose={onClose} onSubmit={onSubmit} submitting={submitting} error={error} />;
}

function DeclineSheetBody({
  onClose,
  onSubmit,
  submitting,
  error,
}: {
  onClose: () => void;
  onSubmit: (reason: string) => void;
  submitting?: boolean;
  error?: string;
}) {
  const [reason, setReason] = useState('');
  const [localError, setLocalError] = useState('');

  const submit = () => {
    if (submitting) return;
    const clean = reason.trim();
    if (clean.length > REASON_MAX) {
      setLocalError(`Keep the reason under ${REASON_MAX} characters.`);
      return;
    }
    setLocalError('');
    onSubmit(clean);
  };

  return (
    <Sheet
      visible
      onClose={() => {
        if (!submitting) onClose();
      }}
      title="Decline this request?"
      footer={
        <View style={{ gap: 8 }}>
          <Button
            label="Decline request"
            variant="danger"
            loading={submitting}
            onPress={submit}
          />
          <Button label="Keep request" variant="ghost" onPress={onClose} disabled={submitting} />
        </View>
      }
    >
      <AppText variant="body" color={colors.muted} style={{ marginBottom: 14 }}>
        The business is notified and any wallet or online payment is refunded automatically. A short
        reason helps them plan better.
      </AppText>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
        {REASONS.map((item) => {
          const active = reason === item;
          return (
            <AppText
              key={item}
              variant="label"
              onPress={() => {
                if (submitting) return;
                setReason(active ? '' : item);
                setLocalError('');
              }}
              style={{
                paddingHorizontal: 12,
                paddingVertical: 8,
                borderRadius: 99,
                overflow: 'hidden',
                borderWidth: 1,
                borderColor: active ? colors.primary : colors.line,
                backgroundColor: active ? colors.primarySoft : colors.surface,
                color: active ? colors.primaryDark : colors.inkSoft,
                fontFamily: font.medium,
                fontSize: 12,
              }}
            >
              {item}
            </AppText>
          );
        })}
      </View>
      <Input
        label="Reason (optional)"
        placeholder="Add a note for the business"
        value={reason}
        onChangeText={(value) => {
          setReason(value);
          setLocalError('');
        }}
        multiline
        maxLength={REASON_MAX}
        error={localError || error}
      />
    </Sheet>
  );
}

export function CompleteSheet({
  visible,
  onClose,
  onSubmit,
  submitting,
  businessName,
  error,
  paymentMethod,
  amount,
  platformFee,
  feePercent = 0,
  earning,
}: {
  visible: boolean;
  onClose: () => void;
  onSubmit: (otp: string, reelUrl: string, cashCollected: boolean) => void;
  submitting?: boolean;
  businessName: string;
  error?: string;
  paymentMethod: 'after' | 'wallet' | 'online';
  amount: number;
  platformFee: number;
  feePercent?: number;
  earning: number;
}) {
  if (!visible) return null;
  return (
    <CompleteSheetBody
      onClose={onClose}
      onSubmit={onSubmit}
      submitting={submitting}
      businessName={businessName}
      error={error}
      paymentMethod={paymentMethod}
      amount={amount}
      platformFee={platformFee}
      feePercent={feePercent}
      earning={earning}
    />
  );
}

function CompleteSheetBody({
  onClose,
  onSubmit,
  submitting,
  businessName,
  error,
  paymentMethod,
  amount,
  platformFee,
  feePercent = 0,
  earning,
}: {
  onClose: () => void;
  onSubmit: (otp: string, reelUrl: string, cashCollected: boolean) => void;
  submitting?: boolean;
  businessName: string;
  error?: string;
  paymentMethod: 'after' | 'wallet' | 'online';
  amount: number;
  platformFee: number;
  feePercent?: number;
  earning: number;
}) {
  const [reelUrl, setReelUrl] = useState('');
  const [otp, setOtp] = useState('');
  const [urlError, setUrlError] = useState('');
  const [cashCollected, setCashCollected] = useState(false);
  const isCash = paymentMethod === 'after';
  const hasFee = platformFee > 0;
  const feeRateLabel = formatFeePercent(feePercent);

  const submit = () => {
    if (submitting) return;
    const clean = reelUrl.trim();
    if (clean && !isValidHttpUrl(clean)) {
      setUrlError('Enter a valid link that starts with http:// or https://');
      return;
    }
    setUrlError('');
    if (!/^\d{4}$/.test(otp.trim())) {
      setUrlError('Enter the 4-digit OTP shared by the customer.');
      return;
    }
    if (!clean) {
      setUrlError('Enter the reel link before confirming.');
      return;
    }
    if (isCash && !cashCollected) {
      setUrlError(`Confirm that you received ${formatMoney(amount)} cash from ${businessName}.`);
      return;
    }
    onSubmit(otp.trim(), clean, isCash ? cashCollected : false);
  };

  return (
    <Sheet
      visible
      onClose={() => {
        if (!submitting) onClose();
      }}
      title="Mark shoot as completed"
      footer={
        <View style={{ gap: 8 }}>
          <Button
            label={
              isCash
                ? hasFee
                  ? `Complete & settle ${feeRateLabel}% fee`
                  : 'Complete shoot'
                : 'Complete & get paid'
            }
            loading={submitting}
            onPress={submit}
          />
          <Button label="Not yet" variant="ghost" onPress={onClose} disabled={submitting} />
        </View>
      }
    >
      <AppText variant="body" color={colors.muted} style={{ marginBottom: 12 }}>
        {isCash
          ? hasFee
            ? `Collect ${formatMoney(amount)} cash from ${businessName}, then enter the customer OTP and reel link. The ${feeRateLabel}% platform fee (${formatMoney(platformFee)}) will be deducted from your wallet after completion.`
            : `Collect ${formatMoney(amount)} cash from ${businessName}, then enter the customer OTP and reel link. No platform fee applies to this legacy booking.`
          : hasFee
            ? `${businessName} has already paid ${formatMoney(amount)} via ${
                paymentMethod === 'wallet' ? 'CreatorBook Wallet' : 'online payment'
              }. After the ${feeRateLabel}% platform fee (${formatMoney(platformFee)}), ${formatMoney(earning)} will be credited to your wallet on completion.`
            : `${businessName} has already paid ${formatMoney(amount)} via ${
                paymentMethod === 'wallet' ? 'CreatorBook Wallet' : 'online payment'
              }. Your full payout of ${formatMoney(earning)} will be credited to your wallet on completion.`}
      </AppText>

      {isCash ? (
        <Pressable
          onPress={() => {
            setCashCollected((value) => !value);
            setUrlError('');
          }}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: cashCollected }}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            padding: 12,
            borderRadius: 12,
            borderWidth: 1.2,
            borderColor: cashCollected ? colors.success : colors.line,
            backgroundColor: cashCollected ? colors.successSoft : colors.surface,
            marginBottom: 14,
          }}
        >
          <View
            style={{
              width: 21,
              height: 21,
              borderRadius: 6,
              borderWidth: 1.5,
              borderColor: cashCollected ? colors.success : colors.muted,
              backgroundColor: cashCollected ? colors.success : 'transparent',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {cashCollected ? <Check size={13} color={colors.white} strokeWidth={3} /> : null}
          </View>
          <View style={{ flex: 1 }}>
            <AppText variant="label" style={{ fontFamily: font.bold }}>
              Cash received: {formatMoney(amount)}
            </AppText>
            <AppText variant="tiny" style={{ marginTop: 2 }}>
              {hasFee
                ? `I have collected the full payment from ${businessName}. Platform fee ${formatMoney(platformFee)} will be debited from my wallet (balance can go negative).`
                : `I have collected the full payment from ${businessName}. No platform fee applies to this booking.`}
            </AppText>
          </View>
        </Pressable>
      ) : null}

      <Input
        label="Customer OTP"
        placeholder="4-digit OTP from customer"
        value={otp}
        onChangeText={(value) => {
          setOtp(value.replace(/\D/g, '').slice(0, 4));
          setUrlError('');
        }}
        keyboardType="number-pad"
        maxLength={4}
      />
      <Input
        label="Delivered reel link"
        placeholder="https://instagram.com/reel/..."
        value={reelUrl}
        onChangeText={(value) => {
          setReelUrl(value);
          setUrlError('');
        }}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        maxLength={REEL_URL_MAX}
        error={urlError || error}
      />
    </Sheet>
  );
}
