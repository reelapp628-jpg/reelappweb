/**
 * Help screen: FAQs, contact options and support tickets.
 */
import React, { useCallback, useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  ChevronDown,
  ChevronUp,
  Clock3,
  HelpCircle,
  LifeBuoy,
  Mail,
  Phone,
  Send,
  ShieldCheck,
} from 'lucide-react-native';
import {
  AppHeader,
  AppText,
  Badge,
  Button,
  Card,
  ErrorState,
  Input,
  LoadingState,
  Page,
  SectionHeader,
  Sheet,
} from '@/components/ui';
import { colors, font, radius } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { useFocusQuery } from '@/hooks/useFocusQuery';
import { api, ApiError } from '@/services/api';
import type { ContactOption, FaqGroup, SupportTicket } from '@/constants/types';

interface SupportContent {
  faqGroups: FaqGroup[];
  contactOptions: ContactOption[];
  supportEmail: string;
  supportPhone: string;
}

const CATEGORIES: { value: string; label: string }[] = [
  { value: 'booking', label: 'Booking' },
  { value: 'payment', label: 'Payments' },
  { value: 'account', label: 'Account' },
  { value: 'content', label: 'Content' },
  { value: 'other', label: 'Other' },
];

export default function HelpScreen() {
  const router = useRouter();
  const { toast } = useApp();
  const contentQuery = useFocusQuery<SupportContent>(
    useCallback(
      () => api.public<SupportContent>('/support?audience=creator').then((response) => response.data),
      [],
    ),
  );
  const ticketsQuery = useFocusQuery<SupportTicket[]>(
    useCallback(
      () => api.get<SupportTicket[]>('/support/tickets').then((response) => response.data),
      [],
    ),
  );

  const [expanded, setExpanded] = useState<string | null>(null);
  const [ticketOpen, setTicketOpen] = useState(false);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [category, setCategory] = useState('booking');
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ subject?: string; message?: string }>({});

  const content = contentQuery.data;
  const tickets = ticketsQuery.data || [];

  const openContact = async (option: ContactOption) => {
    if (option.action === 'chat') {
      setTicketOpen(true);
      return;
    }
    const url =
      option.action === 'call' ? `tel:${content?.supportPhone}` : `mailto:${content?.supportEmail}`;
    try {
      const supported = await Linking.canOpenURL(url);
      if (!supported) throw new Error('unsupported');
      await Linking.openURL(url);
    } catch {
      toast('Could not open that app on this device.', 'error');
    }
  };

  const closeTicket = () => {
    if (submitting) return;
    setTicketOpen(false);
    setFieldErrors({});
  };

  const createTicket = async () => {
    if (submitting) return;
    const nextErrors: { subject?: string; message?: string } = {};
    if (subject.trim().length < 3) nextErrors.subject = 'Add a short subject for your request.';
    if (message.trim().length < 10) nextErrors.message = 'Describe your issue in a little more detail.';
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      toast('Please check the highlighted fields.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/support/tickets', {
        subject: subject.trim(),
        message: message.trim(),
        category,
      });
      toast('Support ticket created. Our team will reply soon.', 'success');
      setSubject('');
      setMessage('');
      setFieldErrors({});
      setTicketOpen(false);
      await ticketsQuery.refetch();
    } catch (error) {
      if (error instanceof ApiError && Object.keys(error.fields).length) {
        setFieldErrors({
          subject: error.fields.subject || undefined,
          message: error.fields.message || undefined,
        });
      } else {
        toast(error instanceof ApiError ? error.message : 'Could not create your ticket.', 'error');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Page
      header={<AppHeader title="Help & support" onBack={() => router.back()} />}
      refreshing={contentQuery.refreshing}
      onRefresh={() => {
        void contentQuery.refetch();
        void ticketsQuery.refetch();
      }}
    >
      <View style={styles.hero}>
        <View style={styles.heroIcon}>
          <LifeBuoy size={20} color={colors.white} />
        </View>
        <View style={{ flex: 1 }}>
          <AppText variant="label" color={colors.white} style={{ fontFamily: font.bold }}>
            Creator support
          </AppText>
          <AppText variant="tiny" color="rgba(255,255,255,0.62)" style={{ marginTop: 2 }}>
            Real humans, weekday replies within a few hours.
          </AppText>
        </View>
        <Badge label="Online" tone="success" />
      </View>

      {contentQuery.loading && !content ? (
        <LoadingState label="Loading help centre…" />
      ) : contentQuery.error && !content ? (
        <ErrorState message={contentQuery.error} onRetry={contentQuery.reload} />
      ) : content ? (
        <>
          <SectionHeader title="Talk to us" />
          <Card padded={false}>
            {content.contactOptions.filter((option) => option.action !== 'chat').map((option, index, options) => {
              const Icon = option.action === 'call' ? Phone : Mail;
              return (
                <Pressable
                  key={option.id}
                  onPress={() => openContact(option)}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.contactRow,
                    index !== options.length - 1 && styles.divider,
                    pressed && { opacity: 0.7 },
                  ]}
                >
                  <View style={styles.contactIcon}>
                    <Icon size={17} color={colors.primaryDark} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <AppText variant="label" style={{ fontFamily: font.semibold }}>
                      {option.title}
                    </AppText>
                    <AppText variant="tiny" style={{ marginTop: 2 }}>
                      {option.subtitle}
                    </AppText>
                  </View>
                  <Send size={15} color={colors.mutedLight} />
                </Pressable>
              );
            })}
          </Card>

          <SectionHeader title="FAQ" />
          {content.faqGroups.map((group) => (
            <View key={group.title} style={{ marginBottom: 14 }}>
              <AppText variant="label" style={{ marginBottom: 7, fontFamily: font.bold }}>
                {group.title}
              </AppText>
              <Card padded={false}>
                {group.faqs.map((faq, index) => {
                  const key = `${group.title}-${index}`;
                  const open = expanded === key;
                  return (
                    <View
                      key={key}
                      style={index !== group.faqs.length - 1 ? styles.faqDivider : undefined}
                    >
                      <Pressable
                        onPress={() => setExpanded(open ? null : key)}
                        accessibilityRole="button"
                        accessibilityState={{ expanded: open }}
                        style={({ pressed }) => [styles.faqQuestion, pressed && { opacity: 0.7 }]}
                      >
                        <AppText
                          variant="label"
                          style={{ flex: 1, fontFamily: open ? font.bold : font.medium }}
                        >
                          {faq.q}
                        </AppText>
                        {open ? (
                          <ChevronUp size={16} color={colors.muted} />
                        ) : (
                          <ChevronDown size={16} color={colors.muted} />
                        )}
                      </Pressable>
                      {open ? (
                        <AppText
                          variant="caption"
                          color={colors.body}
                          style={{ paddingHorizontal: 14, paddingBottom: 14, lineHeight: 19 }}
                        >
                          {faq.a}
                        </AppText>
                      ) : null}
                    </View>
                  );
                })}
              </Card>
            </View>
          ))}
        </>
      ) : null}

      <SectionHeader
        title="Your tickets"
        actionLabel="New ticket"
        onAction={() => setTicketOpen(true)}
      />
      {ticketsQuery.loading && !ticketsQuery.data ? (
        <LoadingState label="Loading tickets…" />
      ) : tickets.length === 0 ? (
        <Card>
          <View style={styles.emptyTickets}>
            <View style={styles.emptyIcon}>
              <HelpCircle size={20} color={colors.primaryDark} />
            </View>
            <AppText variant="caption" color={colors.muted} style={{ textAlign: 'center', marginTop: 8 }}>
              No tickets yet. Create one if you need help with a booking, payout or account.
            </AppText>
          </View>
        </Card>
      ) : (
        tickets.map((ticket) => (
          <Card key={ticket.id} style={{ marginBottom: 10 }}>
            <View style={styles.ticketHead}>
              <AppText variant="label" style={{ flex: 1, fontFamily: font.bold }} numberOfLines={1}>
                {ticket.subject}
              </AppText>
              <Badge
                label={ticket.status.replace('_', ' ')}
                tone={ticket.status === 'resolved' ? 'success' : ticket.status === 'open' ? 'warning' : 'primary'}
              />
            </View>
            <AppText variant="tiny" numberOfLines={2} style={{ marginTop: 5, lineHeight: 16 }}>
              {ticket.message}
            </AppText>
            <View style={styles.ticketMeta}>
              <Clock3 size={12} color={colors.muted} />
              <AppText variant="tiny">
                {new Date(ticket.createdAt).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                })}
              </AppText>
              <AppText variant="tiny">·</AppText>
              <AppText variant="tiny">{ticket.reference || ticket.category}</AppText>
            </View>
          </Card>
        ))
      )}

      <View style={styles.safety}>
        <ShieldCheck size={15} color={colors.success} />
        <AppText variant="tiny" style={{ flex: 1, lineHeight: 16 }}>
          CreatorBook will never ask for your password, OTP or UPI PIN. Report suspicious messages
          to support immediately.
        </AppText>
      </View>

      <Sheet
        visible={ticketOpen}
        onClose={closeTicket}
        title="New support ticket"
        footer={
          <Button
            label="Submit ticket"
            onPress={() => void createTicket()}
            loading={submitting}
            icon={<Send size={15} color={colors.white} />}
          />
        }
      >
        <Input
          label="Subject"
          placeholder="What do you need help with?"
          value={subject}
          onChangeText={(value) => {
            setSubject(value);
            setFieldErrors((current) => ({ ...current, subject: undefined }));
          }}
          maxLength={140}
          error={fieldErrors.subject}
        />
        <AppText variant="label" style={{ marginBottom: 7 }}>
          Category
        </AppText>
        <View style={styles.chips}>
          {CATEGORIES.map((item) => {
            const active = category === item.value;
            return (
              <Pressable
                key={item.value}
                onPress={() => setCategory(item.value)}
                style={[styles.chip, active && styles.chipActive]}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <AppText variant="tiny" color={active ? colors.primaryDark : colors.inkSoft} style={{ fontFamily: font.semibold }}>
                  {item.label}
                </AppText>
              </Pressable>
            );
          })}
        </View>
        <Input
          label="Describe the issue"
          placeholder="Share booking IDs, dates or screenshots details…"
          value={message}
          onChangeText={(value) => {
            setMessage(value);
            setFieldErrors((current) => ({ ...current, message: undefined }));
          }}
          multiline
          maxLength={2000}
          error={fieldErrors.message}
          containerStyle={{ marginTop: 14, marginBottom: 4 }}
        />
      </Sheet>
    </Page>
  );
}

const styles = StyleSheet.create({
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    backgroundColor: colors.dark,
    borderRadius: radius.lg,
    padding: 14,
    marginTop: 6,
  },
  heroIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactRow: { flexDirection: 'row', alignItems: 'center', gap: 11, padding: 14 },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.lineSoft },
  contactIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  faqDivider: { borderBottomWidth: 1, borderBottomColor: colors.lineSoft },
  faqQuestion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  emptyTickets: { alignItems: 'center', paddingVertical: 8 },
  emptyIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ticketHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  ticketMeta: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 8 },
  safety: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: colors.successSoft,
    borderRadius: radius.md,
    padding: 12,
    marginTop: 10,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 99,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surfaceWarm,
  },
  chipActive: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
});
