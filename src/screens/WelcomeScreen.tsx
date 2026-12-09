import React, {useEffect, useMemo, useState} from 'react';
import {Dimensions, Pressable, StyleSheet, Text, View} from 'react-native';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import FastImage, {type FastImageProps} from 'react-native-fast-image';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Video from 'react-native-video';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {media} from '../assets/media';
import type {AuthStackParamList} from '../navigation/types';
import {colors, layout, radii, spacing, type} from '../theme';

const {width: SCREEN_WIDTH} = Dimensions.get('window');
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/** Fresco-style portraits until the generated collage_* files are dropped in. */
const FALLBACK_PORTRAITS = [
  'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=420&q=80',
  'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=420&q=80',
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=420&q=80',
  'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=420&q=80',
];

type CollageCardProps = {
  source: FastImageProps['source'];
  top: number;
  left: number;
  size: number;
  rotate: string;
  delay: number;
  tint: string;
};

function CollageCard({
  source,
  top,
  left,
  size,
  rotate,
  delay,
  tint,
}: CollageCardProps) {
  const [failed, setFailed] = useState(false);
  const float = useSharedValue(0);
  const intro = useSharedValue(0);

  useEffect(() => {
    intro.value = withDelay(delay, withSpring(1, {damping: 12, stiffness: 90}));
    float.value = withDelay(
      delay + 400,
      withRepeat(
        withTiming(1, {duration: 3200, easing: Easing.inOut(Easing.sin)}),
        -1,
        true,
      ),
    );
  }, [delay, float, intro]);

  const style = useAnimatedStyle(() => ({
    opacity: intro.value,
    transform: [
      {translateY: -10 * float.value + 10 * intro.value},
      {scale: 0.8 + intro.value * 0.2},
      {rotate},
    ],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.card,
        {top, left, width: size, height: size * 1.18},
        style,
      ]}>
      {failed || !source ? (
        <View style={[styles.cardFallback, {backgroundColor: tint}]}>
          <Ionicons
            name="person"
            size={size * 0.32}
            color={colors.terracottaDeep}
          />
        </View>
      ) : (
        <FastImage
          source={source}
          style={styles.cardImage}
          resizeMode="cover"
          onError={() => setFailed(true)}
        />
      )}
      <View style={styles.cardTape} />
    </Animated.View>
  );
}

function FallbackBackdrop() {
  const drift = useSharedValue(0);

  useEffect(() => {
    drift.value = withRepeat(
      withTiming(1, {duration: 9000, easing: Easing.inOut(Easing.quad)}),
      -1,
      true,
    );
  }, [drift]);

  const blobStyle = useAnimatedStyle(() => ({
    transform: [
      {translateX: -40 + drift.value * 60},
      {translateY: drift.value * 30},
      {scale: 1 + drift.value * 0.12},
    ],
  }));

  const secondStyle = useAnimatedStyle(() => ({
    transform: [
      {translateY: 30 - drift.value * 50},
      {translateX: drift.value * -30},
    ],
  }));

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Animated.View style={[styles.blob, styles.blobOne, blobStyle]} />
      <Animated.View style={[styles.blob, styles.blobTwo, secondStyle]} />
      <View style={styles.blobThree} />
    </View>
  );
}

export function WelcomeScreen({
  navigation,
}: NativeStackScreenProps<AuthStackParamList, 'Welcome'>) {
  const insets = useSafeAreaInsets();
  const scrollY = useSharedValue(0);
  const ctaScale = useSharedValue(1);

  const onScroll = useAnimatedScrollHandler(event => {
    scrollY.value = event.contentOffset.y;
  });

  const collageStyle = useAnimatedStyle(() => ({
    transform: [
      {translateY: interpolate(scrollY.value, [0, 420], [0, -130])},
      {scale: interpolate(scrollY.value, [0, 420], [1, 1.08])},
    ],
  }));

  const headlineStyle = useAnimatedStyle(() => ({
    transform: [{translateY: interpolate(scrollY.value, [0, 420], [0, 70])}],
  }));

  const ctaStyle = useAnimatedStyle(() => ({
    transform: [{scale: ctaScale.value}],
  }));

  const portraits = useMemo(() => {
    if (media.collage.length > 0) {
      return media.collage.map(source => ({source}));
    }
    return FALLBACK_PORTRAITS.map(uri => ({source: {uri}}));
  }, []);

  const cardLayout = [
    {top: 6, left: SCREEN_WIDTH * 0.06, size: 132, rotate: '-9deg', delay: 120},
    {top: 74, left: SCREEN_WIDTH * 0.38, size: 118, rotate: '7deg', delay: 260},
    {
      top: 12,
      left: SCREEN_WIDTH * 0.66,
      size: 108,
      rotate: '-4deg',
      delay: 380,
    },
    {
      top: 168,
      left: SCREEN_WIDTH * 0.24,
      size: 100,
      rotate: '4deg',
      delay: 500,
    },
  ];

  return (
    <View style={styles.root}>
      {media.introVideo ? (
        <Video
          source={media.introVideo}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
          repeat
          muted
          playInBackground={false}
        />
      ) : (
        <FallbackBackdrop />
      )}
      <View style={styles.scrim} pointerEvents="none" />

      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: insets.top + spacing.sm,
            paddingBottom: insets.bottom + spacing.xl,
          },
        ]}>
        <Animated.View entering={FadeIn.duration(700)} style={styles.brandRow}>
          <Text style={styles.brand}>PROJECTILE</Text>
          <View style={styles.livePill}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>THE CIRCLE</Text>
          </View>
        </Animated.View>

        <Animated.View style={[styles.collage, collageStyle]}>
          {cardLayout.map((card, index) => (
            <CollageCard
              key={index}
              source={portraits[index % portraits.length].source}
              top={card.top}
              left={Math.min(card.left, SCREEN_WIDTH - card.size - 12)}
              size={card.size}
              rotate={card.rotate}
              delay={card.delay}
              tint={colors.collage[index % colors.collage.length]}
            />
          ))}
          <View style={styles.collageTag}>
            <Text style={styles.collageTagText}>REAL PEOPLE · REAL WINS</Text>
          </View>
        </Animated.View>

        <Animated.View style={[styles.headlineWrap, headlineStyle]}>
          <Animated.Text
            entering={FadeInDown.delay(180).duration(560)}
            style={styles.eyebrow}>
            THE ANTIDOTE TO DOOMSCROLLING
          </Animated.Text>
          <Animated.Text
            entering={FadeInDown.delay(280)
              .duration(600)
              .springify()
              .damping(16)}
            style={styles.headline}>
            NO{'\n'}NOISE.
          </Animated.Text>
          <Animated.View
            entering={FadeInDown.delay(420)
              .duration(600)
              .springify()
              .damping(16)}
            style={styles.headlineAltRow}>
            <Text style={styles.headlineAlt}>JUST US.</Text>
            <View style={styles.underline} />
          </Animated.View>
          <Animated.Text
            entering={FadeInDown.delay(560).duration(500)}
            style={styles.copy}>
            Stop watching strangers. Start building with the people who actually
            matter.
          </Animated.Text>
        </Animated.View>

        <Animated.View
          entering={FadeInDown.delay(720).duration(500)}
          style={styles.footer}>
          <AnimatedPressable
            accessibilityRole="button"
            accessibilityLabel="Get started"
            onPress={() => navigation.navigate('Email')}
            onPressIn={() => {
              ctaScale.value = withSpring(0.95, {damping: 12, stiffness: 320});
            }}
            onPressOut={() => {
              ctaScale.value = withSpring(1, {damping: 8, stiffness: 180});
            }}
            style={[styles.cta, ctaStyle]}>
            <Text style={styles.ctaText}>Get Started</Text>
            <View style={styles.ctaArrow}>
              <Ionicons
                name="arrow-forward"
                size={20}
                color={colors.terracottaDeep}
              />
            </View>
          </AnimatedPressable>
          <Text style={styles.footnote}>
            Your journey starts in about 30 seconds.
          </Text>
          {__DEV__ && !media.introVideo ? (
            <Text style={styles.devHint}>
              Drop intro_video.mp4 + collage_*.png in src/assets/media
            </Text>
          ) : null}
        </Animated.View>
      </Animated.ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...layout.fill,
    backgroundColor: colors.terracottaDeep,
  },
  scrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(36, 28, 25, 0.28)',
  },
  blob: {
    position: 'absolute',
    borderRadius: radii.pill,
    backgroundColor: colors.accentPrimary,
  },
  blobOne: {
    width: 340,
    height: 340,
    top: -100,
    right: -110,
    opacity: 0.72,
  },
  blobTwo: {
    width: 260,
    height: 260,
    top: 240,
    left: -120,
    backgroundColor: colors.accentLight,
    opacity: 0.34,
  },
  blobThree: {
    position: 'absolute',
    bottom: -160,
    right: -80,
    width: 380,
    height: 380,
    borderRadius: radii.pill,
    backgroundColor: colors.terracottaDeep,
    opacity: 0.6,
  },
  scrollContent: {
    paddingHorizontal: layout.screenPadding,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brand: {
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 3.2,
    color: colors.onAccent,
  },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.28)',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.accentLight,
  },
  liveText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.4,
    color: colors.onAccent,
  },
  collage: {
    height: 290,
    marginTop: spacing.lg,
  },
  card: {
    position: 'absolute',
    borderRadius: radii.lg,
    borderWidth: 3,
    borderColor: colors.background,
    backgroundColor: colors.surface,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.24,
    shadowRadius: 18,
    shadowOffset: {width: 0, height: 12},
  },
  cardImage: {
    ...StyleSheet.absoluteFillObject,
  },
  cardFallback: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTape: {
    position: 'absolute',
    top: 8,
    alignSelf: 'center',
    width: 34,
    height: 8,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.55)',
  },
  collageTag: {
    position: 'absolute',
    bottom: 6,
    right: 0,
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
    borderRadius: 6,
    backgroundColor: colors.background,
    transform: [{rotate: '-3deg'}],
  },
  collageTagText: {
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.2,
    color: colors.terracottaDeep,
  },
  headlineWrap: {
    marginTop: -64,
  },
  eyebrow: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: 4,
    overflow: 'hidden',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.8,
    color: colors.terracottaDeep,
    backgroundColor: colors.accentLight,
  },
  headline: {
    marginTop: spacing.sm,
    fontSize: Math.min(78, SCREEN_WIDTH * 0.2),
    lineHeight: Math.min(76, SCREEN_WIDTH * 0.19),
    fontWeight: '900',
    letterSpacing: -3.4,
    color: colors.onAccent,
  },
  headlineAltRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.md,
  },
  headlineAlt: {
    fontSize: Math.min(78, SCREEN_WIDTH * 0.2),
    lineHeight: Math.min(76, SCREEN_WIDTH * 0.19),
    fontWeight: '900',
    letterSpacing: -3.4,
    color: colors.accentLight,
  },
  underline: {
    flex: 1,
    height: 5,
    marginBottom: 16,
    borderRadius: 3,
    backgroundColor: colors.accentPrimary,
    transform: [{rotate: '-1.5deg'}],
  },
  copy: {
    marginTop: spacing.lg,
    maxWidth: 330,
    fontSize: type.md,
    lineHeight: 24,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.78)',
  },
  footer: {
    marginTop: spacing.xxl,
  },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 68,
    paddingLeft: spacing.xl,
    paddingRight: spacing.sm,
    borderRadius: radii.pill,
    backgroundColor: colors.background,
  },
  ctaText: {
    fontSize: 19,
    fontWeight: '900',
    letterSpacing: -0.4,
    color: colors.terracottaDeep,
  },
  ctaArrow: {
    width: 50,
    height: 50,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accentPrimary,
  },
  footnote: {
    marginTop: spacing.md,
    textAlign: 'center',
    fontSize: type.xs,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.62)',
  },
  devHint: {
    marginTop: spacing.sm,
    textAlign: 'center',
    fontSize: 10,
    color: 'rgba(255, 255, 255, 0.38)',
  },
});
