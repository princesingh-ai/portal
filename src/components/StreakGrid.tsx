import React, {useMemo, useState} from 'react';
import {Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Animated, {
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import {colors, layout, radii, shadow, spacing, type} from '../theme';
import type {UserActivity} from '../types';

const DAY_SIZE = 14;
const DAY_GAP = 6;
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const colorFor = (actionCount: number) => {
  if (actionCount === 0) {
    return colors.heatmap[0];
  }
  if (actionCount === 1) {
    return colors.heatmap[1];
  }
  if (actionCount <= 3) {
    return colors.heatmap[2];
  }
  if (actionCount <= 5) {
    return colors.heatmap[3];
  }
  if (actionCount <= 9) {
    return colors.heatmap[4];
  }
  return colors.heatmap[5];
};

type StreakDayProps = {
  day: UserActivity;
  index: number;
  selected: boolean;
  onSelect: (index: number) => void;
};

function StreakDay({day, index, selected, onSelect}: StreakDayProps) {
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{scale: scale.value}],
  }));

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={
        'Day ' + (index + 1) + ': ' + day.actionCount + ' actions'
      }
      accessibilityState={{selected}}
      onPressIn={() => {
        scale.value = withSpring(0.7, {damping: 12, stiffness: 340});
      }}
      onPressOut={() => {
        scale.value = withSpring(1, {damping: 10, stiffness: 240});
      }}
      onPress={() => onSelect(index)}
      style={[
        styles.day,
        {backgroundColor: colorFor(day.actionCount)},
        selected && styles.daySelected,
        animatedStyle,
      ]}
    />
  );
}

type StreakGridProps = {
  data: UserActivity[];
};

export function StreakGrid({data}: StreakGridProps) {
  const [selected, setSelected] = useState<number | null>(null);

  const days = useMemo(
    () =>
      data.length > 0
        ? data
        : Array.from({length: 35}, (_, index) => ({
            id: 'empty-' + index,
            userId: '',
            date: new Date().toISOString(),
            actionCount: 0,
          })),
    [data],
  );

  const activeDays = useMemo(
    () => data.filter(day => day.actionCount > 0).length,
    [data],
  );

  const currentStreak = useMemo(() => {
    let streak = 0;
    for (let index = data.length - 1; index >= 0; index -= 1) {
      if (data[index].actionCount === 0) {
        break;
      }
      streak += 1;
    }
    return streak;
  }, [data]);

  const selectedDay = selected !== null ? days[selected] : null;
  const level = Math.max(1, Math.floor(currentStreak / 3) + 1);

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.titleGroup}>
          <View style={styles.flame}>
            <Ionicons name="flame" size={15} color={colors.accentPrimary} />
          </View>
          <View style={styles.titleCopy}>
            <View style={styles.titleRow}>
              <Text style={styles.title}>Your streak</Text>
              <View style={styles.levelPill}>
                <Text style={styles.levelText}>LVL {level}</Text>
              </View>
            </View>
            <Text style={styles.subtitle}>
              {currentStreak > 0
                ? 'You are on a ' +
                  currentStreak +
                  '-day streak · ' +
                  activeDays +
                  ' active days'
                : 'Make a move to start your streak'}
            </Text>
          </View>
        </View>

        <Animated.View
          key={selected ?? 'hint'}
          entering={FadeIn.duration(150)}
          style={styles.tooltip}>
          <Text numberOfLines={1} style={styles.tooltipText}>
            {selectedDay
              ? '🔥 HYPE · Day ' +
                ((selected ?? 0) + 1) +
                ' · ' +
                selectedDay.actionCount +
                (selectedDay.actionCount === 1 ? ' action' : ' actions')
              : 'Tap a day for hype'}
          </Text>
        </Animated.View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        <View style={styles.grid}>
          {days.map((day, index) => (
            <StreakDay
              key={day.id}
              day={day}
              index={index}
              selected={selected === index}
              onSelect={setSelected}
            />
          ))}
        </View>
      </ScrollView>

      <View style={styles.legend}>
        <Text style={styles.legendText}>Less</Text>
        {colors.heatmap.map(color => (
          <View
            key={color}
            style={[styles.legendDot, {backgroundColor: color}]}
          />
        ))}
        <Text style={styles.legendText}>More</Text>
        <Text style={styles.legendSpacer}>Last 35 days</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: layout.screenPadding,
    marginBottom: spacing.xl,
    padding: spacing.lg,
    borderRadius: radii.xl,
    backgroundColor: colors.surface,
    ...shadow.card,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  titleGroup: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  flame: {
    width: 30,
    height: 30,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceHighlight,
  },
  titleCopy: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  levelPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radii.pill,
    backgroundColor: colors.accentPrimary,
  },
  levelText: {
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.8,
    color: colors.onAccent,
  },
  title: {
    fontSize: type.md,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  subtitle: {
    marginTop: 1,
    fontSize: type.xs,
    color: colors.textSecondary,
  },
  tooltip: {
    maxWidth: 132,
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
    borderRadius: radii.pill,
    backgroundColor: colors.textPrimary,
  },
  tooltipText: {
    fontSize: type.xs,
    fontWeight: '600',
    color: colors.onAccent,
  },
  scrollContent: {
    paddingTop: spacing.lg,
    paddingBottom: 2,
  },
  grid: {
    flexDirection: 'row',
    gap: DAY_GAP,
  },
  day: {
    width: DAY_SIZE,
    height: DAY_SIZE,
    borderRadius: 3,
  },
  daySelected: {
    borderWidth: 1.5,
    borderColor: colors.textPrimary,
  },
  legend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.md,
  },
  legendText: {
    fontSize: 10,
    color: colors.textSecondary,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 2,
  },
  legendSpacer: {
    marginLeft: 'auto',
    fontSize: 10,
    fontWeight: '600',
    color: colors.textSecondary,
  },
});
