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
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import {toast} from '../store/useToastStore';
import {colors, shadow, spacing, type as fontSizes} from '../theme';
import {MediaSheet} from './MediaSheet';

const formatDuration = (seconds: number) => {
  const minutes = String(Math.floor(seconds / 60)).padStart(2, '0');
  const rest = String(seconds % 60).padStart(2, '0');
  return `${minutes}:${rest}`;
};

type RecordBarProps = {
  index: number;
  wave: SharedValue<number>;
};

function RecordBar({index, wave}: RecordBarProps) {
  const base = [0.55, 0.9, 0.7, 1, 0.65, 0.85][index % 6];
  const style = useAnimatedStyle(() => ({
    transform: [{scaleY: 0.3 + wave.value * base}],
  }));

  return <Animated.View style={[styles.waveBar, style]} />;
}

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
  const [mediaOpen, setMediaOpen] = useState(false);
  const recorder = useRef(new AudioRecorderPlayer()).current;
  const elapsedRef = useRef(0);
  const wave = useSharedValue(0);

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

  useEffect(() => {
    wave.value = recording
      ? withRepeat(withTiming(1, {duration: 520}), -1, true)
      : withTiming(0, {duration: 160});
  }, [recording, wave]);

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
        // The waveform runs on the UI thread; only the clock text ticks here.
        setElapsed(Math.floor(event.currentPosition / 1000));
      });
    } catch {
      toast('Could not start recording.');
    }
  }, [recorder]);

  const resetRecording = useCallback(async () => {
    setRecording(false);
    setElapsed(0);
    recorder.removeRecordBackListener();
    try {
      await recorder.stopRecorder();
    } catch {
      // Nothing to clean up.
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

  const handleAction = useCallback(() => {
    if (recording) {
      stopRecording();
    } else if (typing) {
      handleSend();
    } else {
      startRecording();
    }
  }, [handleSend, recording, startRecording, stopRecording, typing]);

  const insertEmoji = useCallback(
    (emoji: string) => onChangeText(`${value}${emoji}`),
    [onChangeText, value],
  );

  return (
    <View style={[styles.wrap, {marginBottom: spacing.sm + bottomInset}]}>
      <View style={styles.bar}>
        {recording ? (
          <Animated.View
            entering={FadeIn.duration(180)}
            exiting={FadeOut.duration(120)}
            style={styles.body}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Cancel voice note"
              hitSlop={spacing.sm}
              onPress={resetRecording}
              style={styles.circle}>
              <Ionicons name="close" size={20} color={colors.textSecondary} />
            </Pressable>
            <View style={styles.waveform}>
              {[0, 1, 2, 3, 4, 5, 6].map(index => (
                <RecordBar key={index} index={index} wave={wave} />
              ))}
            </View>
            <Text style={styles.timer}>{formatDuration(elapsed)}</Text>
            <Text numberOfLines={1} style={styles.hint}>
              Tap stop to send
            </Text>
          </Animated.View>
        ) : (
          <Animated.View
            entering={FadeIn.duration(160)}
            exiting={FadeOut.duration(120)}
            style={styles.body}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Emojis, GIFs and stickers"
              hitSlop={spacing.sm}
              onPress={() => setMediaOpen(true)}
              style={styles.circle}>
              <Ionicons
                name="albums-outline"
                size={20}
                color={colors.accentPrimary}
              />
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
          </Animated.View>
        )}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            recording
              ? 'Stop and send voice note'
              : typing
              ? 'Send message'
              : 'Record voice note'
          }
          onPress={handleAction}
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
              name={recording ? 'stop' : 'send'}
              size={recording ? 18 : 20}
              color={colors.onAccent}
            />
          </Animated.View>
        </Pressable>
      </View>

      <MediaSheet
        visible={mediaOpen}
        onClose={() => setMediaOpen(false)}
        onPickEmoji={insertEmoji}
        onPickMedia={url => {
          setMediaOpen(false);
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
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.iconCircle,
  },
  input: {
    flex: 1,
    paddingVertical: 0,
    fontSize: fontSizes.md,
    color: colors.textPrimary,
  },
  waveform: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    height: 26,
  },
  waveBar: {
    width: 3,
    height: 24,
    borderRadius: 2,
    backgroundColor: colors.accentPrimary,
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
  timer: {
    fontSize: fontSizes.sm,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    color: colors.textPrimary,
  },
  hint: {
    flex: 1,
    textAlign: 'right',
    fontSize: fontSizes.xs,
    color: colors.textSecondary,
  },
});
