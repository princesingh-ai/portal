import React, {useCallback, useEffect, useState} from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import type {LayoutChangeEvent} from 'react-native';
import {BlurView} from '@react-native-community/blur';
import type {BottomTabBarProps} from '@react-navigation/bottom-tabs';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {colors, layout, radii, shadow, spacing} from '../theme';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

const ICONS: Record<string, {active: IconName; inactive: IconName}> = {
  Home: {active: 'home', inactive: 'home-outline'},
  Discover: {active: 'compass', inactive: 'compass-outline'},
  Chats: {active: 'chatbubbles', inactive: 'chatbubbles-outline'},
  Rooms: {active: 'mic', inactive: 'mic-outline'},
  Profile: {active: 'person', inactive: 'person-outline'},
};

const SPRING = {damping: 15, stiffness: 150, mass: 0.8};
const DOCK_PAD = 6;
const HIDDEN_OFFSET = 96;

type DockItemProps = {
  name: string;
  label: string;
  focused: boolean;
  onPress: () => void;
  onLongPress: () => void;
};

function DockItem({name, label, focused, onPress, onLongPress}: DockItemProps) {
  const press = useSharedValue(1);

  const pressStyle = useAnimatedStyle(() => ({
    transform: [{scale: press.value}],
  }));

  const icon = ICONS[name] ?? {active: 'ellipse', inactive: 'ellipse-outline'};

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{selected: focused}}
      onPress={onPress}
      onLongPress={onLongPress}
      onPressIn={() => {
        press.value = withTiming(0.9, {duration: 90});
      }}
      onPressOut={() => {
        press.value = withSpring(1, SPRING);
      }}
      style={styles.item}>
      <Animated.View style={[styles.itemInner, pressStyle]}>
        <Ionicons
          name={focused ? icon.active : icon.inactive}
          size={21}
          color={focused ? colors.textPrimary : colors.textSecondary}
        />
      </Animated.View>
    </Pressable>
  );
}

type GlassDockProps = BottomTabBarProps & {
  /** Slides the dock off screen for full-screen routes instead of unmounting it. */
  visible: boolean;
};

/**
 * Floating glass dock with a single pill that springs between tabs.
 * shortcut: Android BlurView clipping to the pill radius is best-effort; if it
 * bleeds on a device, drop BlurView and keep the translucent tint + shadow.
 */
export function GlassDock({
  state,
  descriptors,
  navigation,
  visible,
}: GlassDockProps) {
  const insets = useSafeAreaInsets();
  const [trayWidth, setTrayWidth] = useState(0);

  const slot = useSharedValue(0);
  const activeIndex = useSharedValue(state.index);
  const hidden = useSharedValue(visible ? 0 : 1);

  useEffect(() => {
    activeIndex.value = withSpring(state.index, SPRING);
  }, [activeIndex, state.index]);

  useEffect(() => {
    hidden.value = withTiming(visible ? 0 : 1, {duration: 200});
  }, [hidden, visible]);

  const handleTrayLayout = useCallback(
    (event: LayoutChangeEvent) => {
      const width = event.nativeEvent.layout.width;
      setTrayWidth(width);
      slot.value = state.routes.length ? width / state.routes.length : 0;
    },
    [slot, state.routes.length],
  );

  const pillStyle = useAnimatedStyle(() => ({
    transform: [{translateX: activeIndex.value * slot.value}],
  }));

  const dockStyle = useAnimatedStyle(() => ({
    opacity: 1 - hidden.value,
    transform: [{translateY: hidden.value * HIDDEN_OFFSET}],
  }));

  const pillWidth = trayWidth / (state.routes.length || 1) - DOCK_PAD * 2;

  return (
    <View
      pointerEvents={visible ? 'box-none' : 'none'}
      style={[styles.wrap, {paddingBottom: insets.bottom + spacing.md}]}>
      <Animated.View pointerEvents="box-none" style={dockStyle}>
        <View style={styles.dock}>
          <BlurView
            style={StyleSheet.absoluteFill}
            blurType="light"
            blurAmount={30}
            reducedTransparencyFallbackColor={colors.surface}
          />
          <View style={[StyleSheet.absoluteFill, styles.tint]} />

          <View style={styles.tray} onLayout={handleTrayLayout}>
            {pillWidth > 0 ? (
              <Animated.View
                style={[styles.pill, {width: pillWidth}, pillStyle]}
              />
            ) : null}

            {state.routes.map((route, index) => {
              const {options} = descriptors[route.key];
              const label =
                options.tabBarLabel !== undefined
                  ? String(options.tabBarLabel)
                  : options.title !== undefined
                  ? options.title
                  : route.name;
              const focused = state.index === index;

              const onPress = () => {
                const event = navigation.emit({
                  type: 'tabPress',
                  target: route.key,
                  canPreventDefault: true,
                });
                if (!focused && !event.defaultPrevented) {
                  navigation.navigate(route.name);
                }
              };

              return (
                <DockItem
                  key={route.key}
                  name={route.name}
                  label={label}
                  focused={focused}
                  onPress={onPress}
                  onLongPress={() =>
                    navigation.emit({type: 'tabLongPress', target: route.key})
                  }
                />
              );
            })}
          </View>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: layout.screenPadding,
    right: layout.screenPadding,
    bottom: 0,
  },
  dock: {
    height: layout.dockHeight,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    backgroundColor: colors.glass,
    overflow: 'hidden',
    ...shadow.dock,
  },
  tint: {
    backgroundColor: colors.glass,
  },
  tray: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  pill: {
    position: 'absolute',
    top: DOCK_PAD,
    left: DOCK_PAD,
    height: layout.dockHeight - DOCK_PAD * 2,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceHighlight,
  },
  item: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemInner: {
    width: 44,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
