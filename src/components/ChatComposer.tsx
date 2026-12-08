import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  PermissionsAndroid,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import AudioRecorderPlayer from 'react-native-audio-recorder-player';
import Animated, {
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import {toast} from '../store/useToastStore';
import {colors, shadow, spacing, type as fontSizes} from '../theme';
import {GiphySheet} from './GiphySheet';

const formatDuration = (seconds: number) => {
  const minutes = String(Math.floor(seconds / 60)).padStart(2, '0');
  const rest = String(seconds % 60).padStart(2, '0');
  return `${minutes}:${rest}`;
};

type ChatComposerProps = {
  value: string;
  onChangeText: (text: string) => void;
  onSend: () => void;
  onSendAudio: (uri: string, durationMs: number) => void;
  onSendGif: (url: string) => void;
  bottomInset?: number;
};

export function ChatComposer({
  value,
  onChangeText,
  onSend,
  onSendAudio,
  onSendGif,
  bottomInset = 0,
}: ChatComposerProps) {
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [gifOpen, setGifOpen] = useState(false);
  const recorder = useRef(new AudioRecorderPlayer()).current;
  const elapsedRef = useRef(0);

  const typing = !recording && value.trim().length > 0;
  const action = recording ? 'stop' : typing ? 'send' : 'mic';

  // One persistent pill morphs between mic and send; only the icon layers
  // cross-fade, so the button never jumps or remounts mid-gesture.
  const actionProgress = useSharedValue(0);
  useEffect(() => {
    actionProgress.value = withSpring(action === 'mic' ? 0 : 1, {
      damping: 14,
      stiffness: 220,
    });
  }, [action, actionProgress]);

  const micLayerStyle = useAnimatedStyle(() => ({
    opacity: 1 - actionProgress.value,
    transform: [{scale: 1 - actionProgress.value * 0.3}],
  }));

  const actionLayerStyle = useAnimatedStyle(() => ({
    opacity: actionProgress.value,
    transform: [{scale: 0.7 + actionProgress.value * 0.3}],
  }));

  // Collapsing the slot (plus its gap) is what makes the input widen smoothly
  // rather than jump the moment the camera fades.
  const cameraSlotStyle = useAnimatedStyle(() => {
    const progress = Math.min(1, Math.max(0, actionProgress.value));
    return {
      width: 44 * (1 - progress),
      marginRight: -spacing.sm * progress,
      opacity: 1 - progress,
    };
  });

  const pulse = useSharedValue(1);
  useEffect(() => {
    pulse.value = recording
      ? withRepeat(withTiming(0.3, {duration: 700}), -1, true)
      : withTiming(1, {duration: 160});
  }, [pulse, recording]);

  const dotStyle = useAnimatedStyle(() => ({opacity: pulse.value}));

  const startRecording = useCallback(async () => {
    if (Platform.OS === 'android') {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
      );
      if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
        toast('Microphone permission is needed for voice notes.');
        return;
      }
    }

    try {
      await recorder.startRecorder();
      elapsedRef.current = 0;
      setElapsed(0);
      setRecording(true);
      recorder.addRecordBackListener(event => {
        elapsedRef.current = event.currentPosition;
        setElapsed(Math.floor(event.currentPosition / 1000));
      });
    } catch {
      toast('Could not start recording.');
    }
  }, [recorder]);

  const stopRecording = useCallback(async () => {
    setRecording(false);
    setElapsed(0);
    recorder.removeRecordBackListener();

    try {
      const uri = await recorder.stopRecorder();
      // Ignore taps that never became a real voice note.
      if (uri && elapsedRef.current > 400) {
        onSendAudio(uri, elapsedRef.current);
      }
    } catch {
      toast('Could not finish the recording.');
    }
  }, [onSendAudio, recorder]);

  useEffect(
    () => () => {
      recorder.removeRecordBackListener();
      recorder.stopRecorder().catch(() => {});
    },
    [recorder],
  );

  const handleSend = useCallback(() => {
    if (typing) {
      onSend();
    }
  }, [onSend, typing]);

  return (
    <View style={[styles.wrap, {marginBottom: spacing.sm + bottomInset}]}>
      <View style={styles.bar}>
        {recording ? (
          <Animated.View
            entering={FadeIn.duration(180)}
            exiting={FadeOut.duration(120)}
            style={styles.body}>
            <View style={styles.recordLeft}>
              <Animated.View style={[styles.dot, dotStyle]} />
              <Text style={styles.timer}>{formatDuration(elapsed)}</Text>
            </View>
            <Text numberOfLines={1} style={styles.hint}>
              Slide to cancel
            </Text>
          </Animated.View>
        ) : (
          <Animated.View
            entering={FadeIn.duration(160)}
            exiting={FadeOut.duration(120)}
            style={styles.body}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Emoji"
              hitSlop={spacing.sm}>
              <Ionicons
                name="happy-outline"
                size={22}
                color={colors.textSecondary}
              />
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Attach"
              hitSlop={spacing.sm}
              style={styles.circle}>
              <Ionicons name="attach" size={20} color={colors.textSecondary} />
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Send a GIF"
              hitSlop={spacing.sm}
              onPress={() => setGifOpen(true)}
              style={styles.gifButton}>
              <Text style={styles.gifText}>GIF</Text>
            </Pressable>

            <TextInput
              value={value}
              onChangeText={onChangeText}
              onSubmitEditing={handleSend}
              placeholder="Message"
              placeholderTextColor={colors.textSecondary}
              style={styles.input}
              multiline={false}
              returnKeyType="send"
              accessibilityLabel="Message"
            />

            <Animated.View
              pointerEvents={typing ? 'none' : 'auto'}
              style={[styles.cameraSlot, cameraSlotStyle]}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Camera"
                hitSlop={spacing.sm}
                style={styles.circle}>
                <Ionicons
                  name="camera-outline"
                  size={20}
                  color={colors.textSecondary}
                />
              </Pressable>
            </Animated.View>
          </Animated.View>
        )}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            recording
              ? 'Stop recording'
              : typing
              ? 'Send message'
              : 'Record voice note'
          }
          delayLongPress={200}
          onPress={typing ? handleSend : undefined}
          onLongPress={typing || recording ? undefined : startRecording}
          onPressOut={recording ? stopRecording : undefined}
          style={({pressed}) => [styles.actionPill, pressed && styles.pressed]}>
          <Animated.View
            pointerEvents="none"
            style={[styles.iconLayer, micLayerStyle]}>
            <Ionicons name="mic-outline" size={20} color={colors.onAccent} />
          </Animated.View>
          <Animated.View
            pointerEvents="none"
            style={[styles.iconLayer, actionLayerStyle]}>
            <Ionicons
              name={recording ? 'trash-outline' : 'send'}
              size={20}
              color={colors.onAccent}
            />
          </Animated.View>
        </Pressable>
      </View>

      <GiphySheet
        visible={gifOpen}
        onClose={() => setGifOpen(false)}
        onPick={url => {
          setGifOpen(false);
          onSendGif(url);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 30,
    backgroundColor: colors.surface,
    ...shadow.composer,
  },
  body: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  circle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.iconCircle,
  },
  cameraSlot: {
    height: 44,
    overflow: 'hidden',
  },
  input: {
    flex: 1,
    paddingVertical: 0,
    fontSize: fontSizes.md,
    color: colors.textPrimary,
  },
  gifButton: {
    height: 30,
    paddingHorizontal: 8,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: colors.textSecondary,
  },
  gifText: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.4,
    color: colors.textSecondary,
  },
  actionPill: {
    minWidth: 56,
    height: 44,
    paddingHorizontal: 16,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accentPrimary,
  },
  iconLayer: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
  recordLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.danger,
  },
  timer: {
    fontSize: fontSizes.sm,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
    color: colors.textPrimary,
  },
  hint: {
    flex: 1,
    textAlign: 'center',
    fontSize: fontSizes.sm,
    color: colors.textSecondary,
  },
});
