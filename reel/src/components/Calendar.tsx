/**
 * Month calendar picker used on the booking date step.
 */
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { colors, font } from '@/constants/theme';
import { toIsoDate } from '@/utils/format';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function Calendar({
  selectedDate,
  onSelectDate,
}: {
  selectedDate: string;
  onSelectDate: (date: string) => void;
}) {
  const today = useMemo(() => {
    const value = new Date();
    value.setHours(12, 0, 0, 0);
    return value;
  }, []);
  const initial = selectedDate ? new Date(`${selectedDate}T12:00:00`) : today;
  const [visibleMonth, setVisibleMonth] = useState(new Date(initial.getFullYear(), initial.getMonth(), 1));
  const [selectedMonth, setSelectedMonth] = useState(selectedDate ? new Date(`${selectedDate}T12:00:00`) : null);

  const days = useMemo(() => {
    const year = visibleMonth.getFullYear();
    const month = visibleMonth.getMonth();
    const firstWeekday = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    const cells: (number | null)[] = [];
    for (let i = 0; i < firstWeekday; i += 1) cells.push(null);
    for (let day = 1; day <= totalDays; day += 1) cells.push(day);
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [visibleMonth]);

  const monthLabel = visibleMonth.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  const currentMonthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const canGoPrev = visibleMonth.getTime() > currentMonthStart.getTime();
  const maxMonth = new Date(today.getFullYear(), today.getMonth() + 4, 1);
  const canGoNext = visibleMonth.getTime() < maxMonth.getTime();

  const changeMonth = (direction: number) => {
    setVisibleMonth(new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + direction, 1));
  };

  return (
    <View style={styles.calendar}>
      <View style={styles.monthRow}>
        <Pressable
          onPress={() => canGoPrev && changeMonth(-1)}
          style={[styles.monthButton, !canGoPrev && styles.monthButtonDisabled]}
          disabled={!canGoPrev}
        >
          <ChevronLeft size={17} color={canGoPrev ? colors.ink : colors.mutedLight} />
        </Pressable>
        <View style={styles.monthLabelWrap}>
          <Text style={styles.monthLabel}>{monthLabel}</Text>
          {selectedMonth ? (
            <Text style={styles.monthHint}>
              Selected {selectedMonth.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
            </Text>
          ) : (
            <Text style={styles.monthHint}>Pick a shoot date</Text>
          )}
        </View>
        <Pressable
          onPress={() => canGoNext && changeMonth(1)}
          style={[styles.monthButton, !canGoNext && styles.monthButtonDisabled]}
          disabled={!canGoNext}
        >
          <ChevronRight size={17} color={canGoNext ? colors.ink : colors.mutedLight} />
        </Pressable>
      </View>

      <View style={styles.weekRow}>
        {WEEKDAYS.map((day) => (
          <Text key={day} style={styles.weekday}>{day}</Text>
        ))}
      </View>

      <View style={styles.daysGrid}>
        {days.map((day, index) => {
          if (!day) return <View key={`empty-${index}`} style={styles.dayCell} />;
          const date = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), day, 12);
          const iso = toIsoDate(date);
          const isPast = date.getTime() < today.getTime();
          const isToday = iso === toIsoDate(today);
          const isSelected = iso === selectedDate;
          return (
            <Pressable
              key={iso}
              disabled={isPast}
              onPress={() => {
                onSelectDate(iso);
                setSelectedMonth(date);
              }}
              style={styles.dayCell}
            >
              <View style={[styles.dayCircle, isToday && !isSelected && styles.todayCircle, isSelected && styles.selectedCircle]}>
                <Text
                  style={[
                    styles.dayText,
                    isPast && styles.dayTextPast,
                    isToday && !isSelected && styles.todayText,
                    isSelected && styles.selectedText,
                  ]}
                >
                  {day}
                </Text>
              </View>
              {!isPast && !isSelected ? <View style={styles.availableDot} /> : null}
            </Pressable>
          );
        })}
      </View>
      <View style={styles.legendRow}>
        <View style={[styles.legendDot, { backgroundColor: colors.success }]} />
        <Text style={styles.legendText}>Available</Text>
        <View style={[styles.legendDot, { backgroundColor: colors.mutedLight, marginLeft: 13 }]} />
        <Text style={styles.legendText}>Unavailable</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  calendar: {},
  monthRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 15 },
  monthButton: {
    width: 34,
    height: 34,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthButtonDisabled: { backgroundColor: colors.surface, borderColor: colors.lineSoft },
  monthLabelWrap: { alignItems: 'center' },
  monthLabel: { fontFamily: font.bold, fontSize: 13.5, color: colors.ink },
  monthHint: { fontFamily: font.medium, fontSize: 8.5, color: colors.muted, marginTop: 2 },
  weekRow: { flexDirection: 'row', marginBottom: 6 },
  weekday: {
    width: '14.2857%',
    textAlign: 'center',
    fontFamily: font.bold,
    fontSize: 9,
    color: colors.muted,
    letterSpacing: 0.2,
  },
  daysGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell: { width: '14.2857%', alignItems: 'center', paddingVertical: 3 },
  dayCircle: { width: 33, height: 33, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  todayCircle: { borderWidth: 1.2, borderColor: colors.primary },
  selectedCircle: { backgroundColor: colors.primary, shadowColor: colors.primary, shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.3, shadowRadius: 6 },
  dayText: { fontFamily: font.semibold, fontSize: 11.5, color: colors.inkSoft },
  dayTextPast: { color: colors.mutedLight, fontFamily: font.medium },
  todayText: { color: colors.primary },
  selectedText: { color: colors.white, fontFamily: font.bold },
  availableDot: { width: 3, height: 3, borderRadius: 2, backgroundColor: colors.success, marginTop: 1 },
  legendRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, marginTop: 10 },
  legendDot: { width: 5, height: 5, borderRadius: 3 },
  legendText: { fontFamily: font.medium, fontSize: 8.5, color: colors.muted },
});
