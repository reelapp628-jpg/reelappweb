/**
 * Global app state: catalog, favourites, bookings, toasts and dialogs.
 */
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { colors, font, radius, shadow } from '@/constants/theme';
import { AppNotification, Booking, BookingDraft, Category, City, Influencer, Promotion, PromotionId, Transaction, User } from '@/constants/types';
import { adaptBooking, adaptCategory, adaptCity, adaptInfluencer, adaptNotification, adaptPromotion, adaptTransaction, adaptUser } from '@/services/adapters';
import { api, setAuthToken, setUnauthorizedHandler } from '@/services/api';
import { toIsoDate } from '@/utils/format';
import { checkoutErrorMessage, openRazorpayCheckout, PaymentOrder } from '@/services/payments';

const TOKEN_KEY = 'creatorbook.business.token';
const emptyUser: User = { name: '', email: '', phone: '', businessName: '', businessType: '', city: '', bio: '', avatar: { uri: '' } };
type CityEntry = { name: City; count: number };
type UserUpdates = Partial<Omit<User, 'avatar'>> & { avatar?: User['avatar'] | string };
type ContextValue = {
  user: User; authenticated: boolean; authLoading: boolean; login: (email: string, password: string) => Promise<void>;
  loginWithGoogle: (idToken: string) => Promise<{ needsProfileCompletion: boolean }>;
  signup: (body: Record<string, unknown>) => Promise<void>; logout: () => Promise<void>;
  deleteAccount: (password: string) => Promise<void>;
  updateUser: (updates: UserUpdates) => Promise<void>; selectedCity: City; setSelectedCity: (city: City) => void;
  cities: CityEntry[]; categories: Category[]; promotions: Promotion[]; influencers: Influencer[];
  cacheInfluencer: (influencer: Influencer) => void;
  refreshCatalog: () => Promise<void>; favorites: string[]; toggleFavorite: (id: string) => Promise<void>;
  bookingDraft: BookingDraft | null; startBooking: (id: string, promotionId?: PromotionId) => void;
  updateDraft: (updates: Partial<BookingDraft>) => void; clearDraft: () => void; bookings: Booking[];
  confirmBooking: (paymentMethod?: 'after' | 'wallet') => Promise<Booking | null>;
  createBookingPayment: (requestKey: string) => Promise<{ booking: Booking; payment: PaymentOrder | null } | null>;
  verifyBookingPayment: (id: string, payment: { paymentId: string; signature: string }) => Promise<Booking>;
  retryBookingPayment: (id: string) => Promise<PaymentOrder>;
  cancelBooking: (id: string) => Promise<void>;
  refreshBooking: (id: string) => Promise<void>;
  submitBookingReview: (id: string, rating: number, text: string) => Promise<void>;
  notifications: AppNotification[];
  markNotificationRead: (id: string) => Promise<void>; markAllNotificationsRead: () => Promise<void>;
  walletBalance: number; transactions: Transaction[];
  addMoney: (amount: number, method: string, requestKey: string) => Promise<void>;
  customerPaymentsEnabled: boolean;
  settings: { pushBooking: boolean; pushMessages: boolean; offers: boolean; theme: 'light' | 'dark' | 'system'; language: string };
  updateSettings: (updates: Partial<ContextValue['settings']>) => Promise<void>;
  createSupportTicket: (ticket: { subject: string; message: string; category?: string; reference?: string }) => Promise<void>;
  getSupportContent: () => Promise<any>;
  showToast: (message: string) => void; refresh: () => Promise<void>; loading: boolean;
};
const Context = createContext<ContextValue | null>(null);

const tomorrow = () => { const date = new Date(); date.setDate(date.getDate() + 1); return toIsoDate(date); };

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState(emptyUser);
  const [authenticated, setAuthenticated] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [loading, setLoading] = useState(false);
  const [selectedCity, setCity] = useState<City>('');
  const [cityTouched, setCityTouched] = useState(false);
  const [cities, setCities] = useState<CityEntry[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [influencers, setInfluencers] = useState<Influencer[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [bookingDraft, setBookingDraft] = useState<BookingDraft | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [walletBalance, setWalletBalance] = useState(0);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [customerPaymentsEnabled, setCustomerPaymentsEnabled] = useState(false);
  const [settings, setSettings] = useState<ContextValue['settings']>({ pushBooking: true, pushMessages: true, offers: true, theme: 'light', language: 'English' });
  const [toast, setToast] = useState<string | null>(null);
  const [toastOpacity] = useState(() => new Animated.Value(0));
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    Animated.timing(toastOpacity, { toValue: 1, duration: 160, useNativeDriver: true }).start();
    toastTimer.current = setTimeout(() => Animated.timing(toastOpacity, { toValue: 0, duration: 180, useNativeDriver: true }).start(() => setToast(null)), 2300);
  }, [toastOpacity]);

  const refreshCatalog = useCallback(async () => {
    const [cityData, categoryData, promotionData, influencerData, paymentCapabilities] = await Promise.all([
      api.public<{ cities: any[] }>('/cities'), api.public<any[]>('/categories'),
      api.public<any[]>('/promotions'), api.public<any[]>('/influencers?limit=50'),
      api.public<{ customerPaymentsEnabled?: boolean }>('/payments/capabilities'),
    ]);
    const nextCities = cityData.data.cities.map(adaptCity);
    setCities(nextCities);
    setCity((current) =>
      current && !nextCities.some((entry) => entry.name.toLowerCase() === current.toLowerCase()) ? '' : current,
    );
    setCategories(categoryData.data.map(adaptCategory));
    setPromotions(promotionData.data.map(adaptPromotion));
    setInfluencers(influencerData.data.map(adaptInfluencer));
    setCustomerPaymentsEnabled(Boolean(paymentCapabilities.data.customerPaymentsEnabled));
  }, []);

  const cacheInfluencer = useCallback((influencer: Influencer) => {
    setInfluencers((current) => {
      const index = current.findIndex((item) => item.id === influencer.id);
      if (index < 0) return [...current, influencer];
      if (current[index] === influencer) return current;
      const next = [...current];
      next[index] = influencer;
      return next;
    });
  }, []);

  const refresh = useCallback(async () => {
    if (!authenticated) return;
    setLoading(true);
    try {
      const [me, fav, book, note, wallet] = await Promise.all([
        api.get<any>('/auth/me'), api.get<any>('/favorites'), api.get<any[]>('/bookings?status=all&limit=50'),
        api.get<any[]>('/notifications?limit=100'), api.get<any>('/wallet?limit=100'),
      ]);
      setUser(adaptUser(me.data));
      setFavorites(fav.data.ids || []);
      setBookings(book.data.map(adaptBooking));
      setNotifications(note.data.map(adaptNotification).filter((item) => item.type !== 'message'));
      setWalletBalance(wallet.data.balance || 0);
      setTransactions(wallet.data.transactions.map(adaptTransaction));
      setSettings({ pushBooking: true, pushMessages: true, offers: true, theme: 'light', language: 'English', ...(me.data.settings || {}) });
    } finally { setLoading(false); }
  }, [authenticated]);

  const clearSession = useCallback(async () => {
    setAuthToken(null);
    await AsyncStorage.removeItem(TOKEN_KEY);
    setAuthenticated(false); setUser(emptyUser); setCity(''); setCityTouched(false); setBookingDraft(null);
    setBookings([]); setNotifications([]);
    setFavorites([]); setTransactions([]); setWalletBalance(0);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => { void clearSession(); });
    void Promise.all([
      Promise.resolve().then(() => refreshCatalog()).catch((error) => showToast(error.message)),
      AsyncStorage.getItem(TOKEN_KEY).then(async (value) => {
        if (value) { setAuthToken(value); setAuthenticated(true); }
      }),
    ]).finally(() => setAuthLoading(false));
    return () => setUnauthorizedHandler(null);
  }, [clearSession, refreshCatalog, showToast]);
  useEffect(() => { if (authenticated) void Promise.resolve().then(() => refresh()).catch((error) => showToast(error.message)); }, [authenticated, refresh, showToast]);

  const acceptSession = useCallback(async (data: any) => {
    if (data.user?.role && data.user.role !== 'business') throw new Error('This account is not a business account.');
    setAuthToken(data.token);
    await AsyncStorage.setItem(TOKEN_KEY, data.token);
    setUser(adaptUser(data.user)); setCity(''); setCityTouched(false); setAuthenticated(true);
  }, []);
  const login = useCallback(async (email: string, password: string) => acceptSession((await api.public<any>('/auth/login', 'POST', { email, password })).data), [acceptSession]);
  const loginWithGoogle = useCallback(async (idToken: string) => {
    const data = (await api.public<any>('/auth/google', 'POST', { idToken })).data;
    await acceptSession(data);
    return { needsProfileCompletion: Boolean(data.needsProfileCompletion) };
  }, [acceptSession]);
  const signup = useCallback(async (body: Record<string, unknown>) => acceptSession((await api.public<any>('/auth/signup', 'POST', body)).data), [acceptSession]);
  const deleteAccount = useCallback(async (password: string) => {
    await api.delete('/auth/me', { password });
    await clearSession();
  }, [clearSession]);

  const updateUser = useCallback(async (updates: UserUpdates) => {
    const payload: Record<string, unknown> = { ...updates };
    delete (payload as any).email;
    if (updates.avatar) payload.avatar = typeof updates.avatar === 'string' ? updates.avatar : updates.avatar.uri || '';
    const result = await api.patch<any>('/auth/me', payload);
    setUser(adaptUser(result.data));
    if (updates.city) { setCity(updates.city); setCityTouched(true); }
  }, []);
  const setSelectedCity = useCallback((city: City) => { setCity(city); setCityTouched(true); }, []);
  // Fall back to the city saved on the customer's profile until they pick or clear a city.
  const profileCity = user.city
    ? cities.find((entry) => entry.name.toLowerCase() === user.city.toLowerCase())?.name || ''
    : '';
  const activeCity = cityTouched ? selectedCity : selectedCity || profileCity;
  const toggleFavorite = useCallback(async (id: string) => {
    const removing = favorites.includes(id);
    setFavorites((old) => removing ? old.filter((item) => item !== id) : [...old, id]);
    try {
      const result = removing ? await api.delete<any>(`/favorites/${encodeURIComponent(id)}`) : await api.post<any>(`/favorites/${encodeURIComponent(id)}`);
      setFavorites(result.data.ids || []);
    } catch (error) { setFavorites((old) => removing ? [...old, id] : old.filter((item) => item !== id)); throw error; }
  }, [favorites]);

  const startBooking = useCallback((id: string, promotionId: PromotionId = 'reel') => setBookingDraft({
    influencerId: id, promotionId, date: tomorrow(), time: '10:00 AM', businessName: user.businessName,
    phone: user.phone || '', address: '', instructions: '', city: activeCity,
  }), [activeCity, user]);
  const updateDraft = useCallback((updates: Partial<BookingDraft>) => setBookingDraft((current) => current ? { ...current, ...updates } : null), []);
  const clearDraft = useCallback(() => setBookingDraft(null), []);

  const confirmBooking = useCallback(async (paymentMethod: 'after' | 'wallet' = 'after') => {
    if (!bookingDraft) return null;
    const result = await api.post<any>('/bookings', { ...bookingDraft, paymentMethod });
    const booking = adaptBooking(result.data);
    setBookings((old) => [booking, ...old]); setBookingDraft(null);
    await refresh();
    return booking;
  }, [bookingDraft, refresh]);
  const createBookingPayment = useCallback(async (requestKey: string) => {
    if (!bookingDraft) return null;
    const result = await api.post<any>('/bookings', {
      ...bookingDraft,
      paymentMethod: 'online',
      requestKey,
    });
    const booking = adaptBooking(result.data.booking);
    setBookings((old) => [booking, ...old.filter((item) => item.id !== booking.id)]);
    await refresh();
    return { booking, payment: result.data.payment as PaymentOrder | null };
  }, [bookingDraft, refresh]);
  const verifyBookingPayment = useCallback(async (
    id: string,
    payment: { paymentId: string; signature: string },
  ) => {
    const result = await api.post<any>(
      `/bookings/${encodeURIComponent(id)}/payment/verify`,
      payment,
    );
    const booking = adaptBooking(result.data);
    setBookings((old) => old.map((item) => item.id === id ? booking : item));
    setBookingDraft(null);
    await refresh();
    return booking;
  }, [refresh]);
  const retryBookingPayment = useCallback(async (id: string) => {
    const result = await api.post<any>(`/bookings/${encodeURIComponent(id)}/payment/order`, {});
    return result.data.payment as PaymentOrder;
  }, []);
  const cancelBooking = useCallback(async (id: string) => {
    const result = await api.patch<any>(`/bookings/${encodeURIComponent(id)}/cancel`, {});
    const updated = adaptBooking(result.data);
    setBookings((old) => old.map((item) => item.id === id ? updated : item));
    await refresh();
  }, [refresh]);
  const refreshBooking = useCallback(async (id: string) => {
    const result = await api.get<any>(`/bookings/${encodeURIComponent(id)}`);
    const updated = adaptBooking(result.data);
    setBookings((old) => old.map((item) => item.id === id ? updated : item));
  }, []);
  const submitBookingReview = useCallback(async (id: string, rating: number, text: string) => {
    const booking = bookings.find((item) => item.id === id);
    if (!booking || booking.status !== 'completed') {
      throw new Error('Only completed bookings can be reviewed.');
    }
    await api.post(
      `/influencers/${encodeURIComponent(booking.influencerId)}/reviews`,
      { bookingId: booking.id, rating, text: text.trim() },
    );
    setBookings((old) =>
      old.map((item) => item.id === id ? { ...item, reviewed: true } : item),
    );
    void refreshCatalog().catch(() => {});
  }, [bookings, refreshCatalog]);
  const markNotificationRead = useCallback(async (id: string) => {
    await api.patch(`/notifications/${encodeURIComponent(id)}/read`, {});
    setNotifications((old) => old.map((item) => item.id === id ? { ...item, read: true } : item));
  }, []);
  const markAllNotificationsRead = useCallback(async () => {
    await api.patch('/notifications/read-all', {});
    setNotifications((old) => old.map((item) => ({ ...item, read: true })));
  }, []);
  const addMoney = useCallback(async (amount: number, method: string, requestKey: string) => {
    if (!customerPaymentsEnabled) throw new Error('Online top-ups are temporarily unavailable.');
    const result = await api.post<{ payment: PaymentOrder | null; alreadyPaid: boolean }>(
      '/wallet/topup/orders',
      { amount, method, requestKey },
    );
    if (!result.data.payment) {
      await refresh();
      return;
    }
    let checkout: { razorpay_payment_id: string; razorpay_signature: string };
    try {
      checkout = await openRazorpayCheckout(result.data.payment, {
        name: user.name,
        email: user.email,
        contact: user.phone,
      }, 'CreatorBook wallet top-up');
    } catch (error) {
      throw new Error(checkoutErrorMessage(error));
    }
    await api.post(`/wallet/topup/${encodeURIComponent(result.data.payment.reference)}/verify`, {
      paymentId: checkout.razorpay_payment_id,
      signature: checkout.razorpay_signature,
    });
    await refresh();
  }, [customerPaymentsEnabled, refresh, user]);
  const updateSettings = useCallback(async (updates: Partial<ContextValue['settings']>) => {
    const result = await api.patch<any>('/settings', updates);
    setSettings((old) => ({ ...old, ...(result.data.settings || updates) }));
  }, []);
  const createSupportTicket = useCallback(async (ticket: { subject: string; message: string; category?: string; reference?: string }) => {
    await api.post('/support/tickets', ticket);
  }, []);
  const getSupportContent = useCallback(async () => (await api.public<any>('/support')).data, []);

  const value = useMemo<ContextValue>(() => ({
    user, authenticated, authLoading, login, loginWithGoogle, signup, logout: clearSession, deleteAccount, updateUser, selectedCity: activeCity, setSelectedCity,
    cities, categories, promotions, influencers, cacheInfluencer, refreshCatalog, favorites, toggleFavorite, bookingDraft,
    startBooking, updateDraft, clearDraft, bookings, confirmBooking, createBookingPayment,
     verifyBookingPayment, retryBookingPayment, cancelBooking, refreshBooking, submitBookingReview,
    notifications, markNotificationRead, markAllNotificationsRead, walletBalance,
    transactions, addMoney, customerPaymentsEnabled, settings, updateSettings, createSupportTicket, getSupportContent, showToast, refresh, loading,
  }), [user, authenticated, authLoading, login, signup, clearSession, deleteAccount, updateUser, activeCity, setSelectedCity, cities,
      categories, promotions, influencers, cacheInfluencer, refreshCatalog, favorites, toggleFavorite, loginWithGoogle, bookingDraft, startBooking,
      updateDraft, clearDraft, bookings, confirmBooking, createBookingPayment,
       verifyBookingPayment, retryBookingPayment, cancelBooking, refreshBooking, submitBookingReview,
     notifications, markNotificationRead, markAllNotificationsRead, walletBalance, transactions,
     addMoney, customerPaymentsEnabled, settings, updateSettings, createSupportTicket, getSupportContent, showToast, refresh, loading]);

  return <Context.Provider value={value}>{children}{toast ? <Animated.View style={[styles.toast, { opacity: toastOpacity }]} pointerEvents="none"><View style={styles.dot} /><Text style={styles.toastText}>{toast}</Text></Animated.View> : null}</Context.Provider>;
}

export function useApp() { const value = useContext(Context); if (!value) throw new Error('useApp must be used within AppProvider'); return value; }

const styles = StyleSheet.create({
  toast: { position: 'absolute', top: 58, alignSelf: 'center', maxWidth: '88%', backgroundColor: colors.ink, borderRadius: radius.full, paddingHorizontal: 16, paddingVertical: 11, flexDirection: 'row', alignItems: 'center', gap: 9, zIndex: 9999, ...shadow },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#60A5FA' },
  toastText: { color: colors.white, fontFamily: font.semibold, fontSize: 12.5, flexShrink: 1 },
});
