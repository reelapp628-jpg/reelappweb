/**
 * Help screen: FAQs, contact options and support tickets.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  CalendarDays,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  CreditCard,
  Headphones,
  Mail,
  Phone,
  Send,
  ShieldCheck,
  Sparkles,
  Video,
  X,
} from 'lucide-react-native';
import { AppHeader, BottomSheet, Button, Input, Screen, SearchField } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { ApiError } from '@/services/api';
import { colors, font, radius, shadowSoft } from '@/constants/theme';

const SUBJECT_MIN = 3;
const SUBJECT_MAX = 140;
const MESSAGE_MIN = 10;
const MESSAGE_MAX = 2000;

type FaqGroup = { title: string; icon: string; faqs: { q: string; a: string }[] };
type ContactOption = { id: string; title: string; subtitle: string; action: 'chat' | 'call' | 'email' };
const FAQ_ICONS: Record<string, typeof CalendarDays> = { calendar: CalendarDays, card: CreditCard, video: Video };

export default function HelpScreen() {
  const router = useRouter();
  const { showToast, user, createSupportTicket, getSupportContent } = useApp();
  const [faqGroups, setFaqGroups] = useState<FaqGroup[]>([]);
  const [contactOptions, setContactOptions] = useState<ContactOption[]>([]);
  const [supportEmail, setSupportEmail] = useState('');
  const [supportPhone, setSupportPhone] = useState('');
  const [search, setSearch] = useState('');
  const [openFaq, setOpenFaq] = useState<string | null>(null);
  const [contactVisible, setContactVisible] = useState(false);
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ subject?: string; message?: string }>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    getSupportContent().then((content) => {
      if (!active) return;
      setFaqGroups(content.faqGroups || []);
      setContactOptions(content.contactOptions || []);
      setSupportEmail(content.supportEmail || '');
      setSupportPhone(content.supportPhone || '');
    }).catch((reason) => showToast(reason instanceof Error ? reason.message : 'Unable to load support content'));
    return () => { active = false; };
  }, [getSupportContent, showToast]);

  const filteredGroups = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return faqGroups;
    return faqGroups.map((group) => ({
      ...group,
      faqs: group.faqs.filter(
        (faq) => faq.q.toLowerCase().includes(query) || faq.a.toLowerCase().includes(query),
      ),
    })).filter((group) => group.faqs.length > 0 || group.title.toLowerCase().includes(query));
  }, [faqGroups, search]);

  const handleContact = async (action: 'chat' | 'call' | 'email') => {
    if (action === 'chat') {
      setContactVisible(true);
      return;
    }
    if (action === 'call') {
      if (supportPhone) Linking.openURL(`tel:${supportPhone.replace(/[^\d+]/g, '')}`).catch(() => showToast('Calling is unavailable on this device'));
      return;
    }
    if (supportEmail) Linking.openURL(`mailto:${supportEmail}`).catch(() => showToast('Email is unavailable on this device'));
  };

  const closeTicketSheet = () => {
    if (submitting) return;
    setContactVisible(false);
    setError('');
    setFieldErrors({});
  };

  const submitTicket = async () => {
    if (submitting) return;
    const nextErrors: { subject?: string; message?: string } = {};
    if (subject.trim().length < SUBJECT_MIN) nextErrors.subject = 'Add a short subject so we can help faster';
    if (description.trim().length < MESSAGE_MIN) nextErrors.message = 'Tell us a little more about the issue';
    setFieldErrors(nextErrors);
    setError('');
    if (Object.keys(nextErrors).length > 0) return;
    setSubmitting(true);
    try {
      await createSupportTicket({ subject: subject.trim(), message: description.trim(), category: 'other' });
      setSubmitting(false);
      setContactVisible(false);
      setSubject('');
      setDescription('');
      setFieldErrors({});
      showToast('Support ticket submitted');
    } catch (caught) {
      setSubmitting(false);
      if (caught instanceof ApiError && Object.keys(caught.fields).length > 0) {
        setFieldErrors({
          subject: caught.fields.subject || undefined,
          message: caught.fields.message || undefined,
        });
      } else {
        setError(caught instanceof Error ? caught.message : 'Unable to submit ticket');
      }
    }
  };

  return (
    <>
      <Screen contentStyle={{ paddingBottom: 28 }}>
        <AppHeader title="Help & Support" onBack={() => (router.canGoBack() ? router.back() : router.replace('/home'))} />

        <View style={styles.hero}>
          <View style={styles.heroShape} />
          <View style={styles.heroIcon}><Headphones size={24} color={colors.primary} /></View>
          <Text style={styles.heroTitle}>How can we help?</Text>
          <Text style={styles.heroText}>Browse help topics or send a request to our support team.</Text>
          <View style={styles.heroTag}>
            <ShieldCheck size={11} color={colors.success} />
            <Text style={styles.heroTagText}>CreatorBook Support</Text>
          </View>
        </View>

        <View style={styles.searchWrap}>
          <SearchField value={search} onChangeText={setSearch} placeholder="Search help topics..." />
        </View>

        <Text style={styles.sectionLabel}>GET IN TOUCH</Text>
        <View style={styles.contactList}>
        {contactOptions.filter((option) => option.action !== 'chat').map((option) => {
            const Icon = option.action === 'call' ? Phone : Mail;
            const tone = option.action === 'call' ? colors.success : colors.purple;
            const bg = option.action === 'call' ? colors.successSoft : colors.purpleSoft;
            return (
              <Pressable
                key={option.id}
                onPress={() => handleContact(option.action)}
                style={({ pressed }) => [styles.contactRow, pressed && { opacity: 0.8 }]}
              >
                <View style={[styles.contactIcon, { backgroundColor: bg }]}>
                  <Icon size={18} color={tone} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.contactTitle}>{option.title}</Text>
                  <Text style={styles.contactSubtitle}>{option.subtitle}</Text>
                </View>
                <ChevronRight size={16} color={colors.mutedLight} />
              </Pressable>
            );
          })}
        </View>

        <Pressable onPress={() => setContactVisible(true)} style={styles.ticketCard}>
          <View style={styles.ticketIcon}><Send size={17} color={colors.white} /></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.ticketTitle}>Raise a support ticket</Text>
            <Text style={styles.ticketText}>Describe your issue and submit it to our support team.</Text>
          </View>
          <ChevronRight size={17} color={colors.primary} />
        </Pressable>

        <View style={styles.faqHeader}>
          <Text style={styles.faqTitle}>Frequently asked questions</Text>
          {search ? <Text style={styles.faqCount}>{filteredGroups.reduce((sum, group) => sum + group.faqs.length, 0)} results</Text> : null}
        </View>

        {filteredGroups.length === 0 ? (
          <View style={styles.noResults}>
            <CircleHelp size={26} color={colors.primary} />
            <Text style={styles.noResultsTitle}>No answers found</Text>
            <Text style={styles.noResultsText}>Try a different keyword, or raise a support ticket and we’ll help personally.</Text>
            <Button
              label="Contact support"
              variant="secondary"
              size="md"
              fullWidth={false}
              style={{ marginTop: 14 }}
              onPress={() => setContactVisible(true)}
            />
          </View>
        ) : (
          filteredGroups.map((group) => {
            const Icon = FAQ_ICONS[group.icon] || CircleHelp;
            return (
              <View key={group.title} style={styles.faqGroup}>
                <View style={styles.faqGroupHeader}>
                  <View style={styles.faqGroupIcon}><Icon size={15} color={colors.primary} /></View>
                  <Text style={styles.faqGroupTitle}>{group.title}</Text>
                </View>
                {group.faqs.map((faq) => {
                  const open = openFaq === faq.q;
                  return (
                    <View key={faq.q} style={[styles.faqItem, open && styles.faqItemOpen]}>
                      <Pressable
                        onPress={() => setOpenFaq(open ? null : faq.q)}
                        style={styles.faqQuestionRow}
                      >
                        <Text style={[styles.faqQuestion, open && { color: colors.primary }]}>{faq.q}</Text>
                        <View style={[styles.faqChevron, open && { backgroundColor: colors.primarySoft }]}>
                          <ChevronDown
                            size={15}
                            color={open ? colors.primary : colors.muted}
                            style={{ transform: [{ rotate: open ? '180deg' : '0deg' }] }}
                          />
                        </View>
                      </Pressable>
                      {open ? <Text style={styles.faqAnswer}>{faq.a}</Text> : null}
                    </View>
                  );
                })}
              </View>
            );
          })
        )}

        <View style={styles.footerCard}>
          <Sparkles size={16} color={colors.primary} />
          <View style={{ flex: 1 }}>
            <Text style={styles.footerTitle}>Still need help?</Text>
            <Text style={styles.footerText}>
              Contact our support team for help with bookings, payments and your account.
            </Text>
          </View>
        </View>
        <Text style={styles.footerVersion}>{supportEmail ? `CreatorBook Support · ${supportEmail}` : 'CreatorBook Support'}</Text>
      </Screen>

      <BottomSheet
        visible={contactVisible}
        onClose={closeTicketSheet}
        title="Raise a support ticket"
        subtitle={`We’ll reply to ${user.email}`}
        footer={
          <Button
            label="Submit ticket"
            onPress={() => void submitTicket()}
            loading={submitting}
            icon={!submitting ? <Send size={16} color={colors.white} /> : undefined}
          />
        }
      >
        <View style={styles.sheetForm}>
          <Input
            label="Subject"
            placeholder="e.g. Need to reschedule my shoot"
            value={subject}
            onChangeText={(text) => {
              setSubject(text);
              setError('');
              setFieldErrors((current) => ({ ...current, subject: undefined }));
            }}
            maxLength={SUBJECT_MAX}
            error={fieldErrors.subject}
          />
          <Input
            label="Describe your issue"
            placeholder="Share as much detail as you can — booking ID, creator name, dates..."
            value={description}
            onChangeText={(text) => {
              setDescription(text);
              setError('');
              setFieldErrors((current) => ({ ...current, message: undefined }));
            }}
            multiline
            inputStyle={{ minHeight: 100 }}
            maxLength={MESSAGE_MAX}
            error={fieldErrors.message}
          />
          {error ? (
            <View style={styles.errorRow}>
              <X size={13} color={colors.danger} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}
          <View style={styles.sheetNote}>
            <ShieldCheck size={13} color={colors.success} />
            <Text style={styles.sheetNoteText}>Your details are only used to resolve this issue.</Text>
          </View>
        </View>
      </BottomSheet>
    </>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', backgroundColor: colors.primarySoft, borderRadius: radius.xl, padding: 20, marginTop: 7, overflow: 'hidden' },
  heroShape: { position: 'absolute', width: 160, height: 160, borderRadius: 80, backgroundColor: 'rgba(255,255,255,0.4)', top: -80, right: -30 },
  heroIcon: { width: 54, height: 54, borderRadius: 18, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...shadowSoft },
  heroTitle: { fontFamily: font.extraBold, fontSize: 22, color: colors.ink, letterSpacing: -0.7, marginTop: 12 },
  heroText: { fontFamily: font.regular, fontSize: 11, lineHeight: 17, color: colors.body, textAlign: 'center', maxWidth: 300, marginTop: 6 },
  heroTag: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(255,255,255,0.7)', paddingHorizontal: 9, paddingVertical: 5, borderRadius: radius.full, marginTop: 12 },
  heroTagText: { fontFamily: font.semibold, fontSize: 8, color: colors.success },
  searchWrap: { marginTop: 17 },
  sectionLabel: { fontFamily: font.bold, fontSize: 8.5, color: colors.muted, letterSpacing: 1.2, marginTop: 23, marginBottom: 9 },
  contactList: { gap: 5 },
  contactRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 },
  contactIcon: { width: 39, height: 39, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  contactTitle: { fontFamily: font.semibold, fontSize: 11.5, color: colors.ink },
  contactSubtitle: { fontFamily: font.regular, fontSize: 8.8, color: colors.muted, marginTop: 2 },
  ticketCard: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14, padding: 13, borderRadius: radius.md, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, ...shadowSoft },
  ticketIcon: { width: 37, height: 37, borderRadius: 11, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  ticketTitle: { fontFamily: font.bold, fontSize: 11.5, color: colors.ink },
  ticketText: { fontFamily: font.regular, fontSize: 8.8, lineHeight: 13, color: colors.muted, marginTop: 2 },
  faqHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 25, marginBottom: 11 },
  faqTitle: { fontFamily: font.bold, fontSize: 16, color: colors.ink, letterSpacing: -0.3 },
  faqCount: { fontFamily: font.medium, fontSize: 8.5, color: colors.muted },
  faqGroup: { marginBottom: 15 },
  faqGroupHeader: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 7 },
  faqGroupIcon: { width: 26, height: 26, borderRadius: 8, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  faqGroupTitle: { fontFamily: font.bold, fontSize: 11.5, color: colors.inkSoft },
  faqItem: { borderWidth: 1, borderColor: colors.lineSoft, borderRadius: radius.sm, marginBottom: 5, overflow: 'hidden', backgroundColor: colors.white },
  faqItemOpen: { borderColor: '#C7DDFB', backgroundColor: colors.primarySoft },
  faqQuestionRow: { flexDirection: 'row', alignItems: 'center', gap: 9, padding: 11 },
  faqQuestion: { flex: 1, fontFamily: font.semibold, fontSize: 10.8, lineHeight: 15.5, color: colors.inkSoft },
  faqChevron: { width: 24, height: 24, borderRadius: 8, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  faqAnswer: { fontFamily: font.regular, fontSize: 10, lineHeight: 16, color: colors.body, paddingHorizontal: 11, paddingBottom: 12, paddingTop: 1 },
  noResults: { alignItems: 'center', paddingVertical: 32 },
  noResultsTitle: { fontFamily: font.bold, fontSize: 15, color: colors.ink, marginTop: 11 },
  noResultsText: { fontFamily: font.regular, fontSize: 10.5, lineHeight: 16, color: colors.muted, textAlign: 'center', maxWidth: 260, marginTop: 5 },
  footerCard: { flexDirection: 'row', gap: 9, padding: 13, borderRadius: radius.md, backgroundColor: colors.surface, marginTop: 8 },
  footerTitle: { fontFamily: font.bold, fontSize: 10.8, color: colors.ink },
  footerText: { fontFamily: font.regular, fontSize: 9.5, lineHeight: 14, color: colors.muted, marginTop: 3 },
  footerVersion: { fontFamily: font.medium, fontSize: 8, color: colors.mutedLight, textAlign: 'center', marginTop: 20 },
  sheetForm: { gap: 14 },
  errorRow: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 2 },
  errorText: { fontFamily: font.medium, fontSize: 9.5, color: colors.danger },
  sheetNote: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 2 },
  sheetNoteText: { fontFamily: font.regular, fontSize: 8.5, color: colors.muted },
});
