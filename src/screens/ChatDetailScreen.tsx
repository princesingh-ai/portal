import React, {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  InteractionManager,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type {NativeScrollEvent, NativeSyntheticEvent} from 'react-native';
import {FlashList} from '@shopify/flash-list';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Animated, {FadeIn, FadeInUp, FadeOut} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {Avatar, AvatarStack} from '../components/Avatar';
import {ChatComposer} from '../components/ChatComposer';
import {
  ChatMessageBubble,
  type ReplyPreview,
} from '../components/ChatMessageBubble';
import type {ChatStackParamList} from '../navigation/types';
import {uploadMedia} from '../services/api';
import {useAuthStore} from '../store/useAuthStore';
import {useChatStore, useThread} from '../store/useChatStore';
import type {MessageAttachment} from '../store/useChatStore';
import {toast} from '../store/useToastStore';
import {
  colors,
  layout,
  radii,
  shadow,
  spacing,
  type as fontSizes,
} from '../theme';
import {dayKey, formatDateDivider} from '../utils/time';
import type {Message} from '../types';

/** Rows are flattened so date dividers can live in the same FlashList. */
type Row =
  | {kind: 'date'; key: string; label: string}
  | {
      kind: 'message';
      message: Message;
      senderName: string | null;
      groupTop: boolean;
      groupBottom: boolean;
      replyTo: ReplyPreview | null;
    };

const AT_BOTTOM_THRESHOLD = 24;
/** Same sender inside this window is rendered as one tight bubble group. */
const GROUP_WINDOW = 2 * 60_000;

/** Short label for a quoted or replied-to message. */
const previewOf = (message: Message) =>
  message.text ||
  (message.type === 'audio'
    ? 'Voice note'
    : message.type === 'gif'
    ? 'GIF'
    : message.mediaUrl
    ? 'Photo'
    : '');

const DateDivider = memo(function DateDivider({label}: {label: string}) {
  return (
    <View style={styles.dateRow}>
      <View style={styles.datePill}>
        <Text style={styles.dateText}>{label}</Text>
      </View>
    </View>
  );
});

const rowKey = (row: Row) => (row.kind === 'date' ? row.key : row.message.id);

export function ChatDetailScreen({
  route,
  navigation,
}: NativeStackScreenProps<ChatStackParamList, 'ChatDetail'>) {
  const {threadId} = route.params;
  const thread = useThread(threadId);
  const myUserId = useAuthStore(state => state.user?.id ?? '');
  const lastSentId = useChatStore(state => state.lastSentId);
  const sendMessage = useChatStore(state => state.sendMessage);
  const fetchMessages = useChatStore(state => state.fetchMessages);
  const reactToMessage = useChatStore(state => state.reactToMessage);
  const markRead = useChatStore(state => state.markRead);
  const insets = useSafeAreaInsets();

  const [draft, setDraft] = useState('');
  const [showJump, setShowJump] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const [replyingTo, setReplyingTo] = useState<Message | null>(null);
  const [pickerForId, setPickerForId] = useState<string | null>(null);

  const listRef = useRef<FlashList<Row>>(null);
  const atBottom = useRef(true);
  const previousNewest = useRef<string | null>(null);

  // Let the push animation finish before touching the store or the network.
  useEffect(() => {
    const task = InteractionManager.runAfterInteractions(() => {
      markRead(threadId);
      fetchMessages(threadId);
    });
    return () => task.cancel();
  }, [fetchMessages, markRead, threadId]);

  // A different conversation should never inherit reply/picker state.
  useEffect(() => {
    setReplyingTo(null);
    setPickerForId(null);
  }, [threadId]);

  // The safe-area inset is already covered by the keyboard, so drop it while
  // the keyboard is up instead of leaving a gap above it.
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () =>
      setKeyboardOpen(true),
    );
    const hide = Keyboard.addListener('keyboardDidHide', () =>
      setKeyboardOpen(false),
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  // Oldest -> newest while building, then reversed for the inverted list so
  // each date divider sits above its own day.
  const rows = useMemo<Row[]>(() => {
    if (!thread) {
      return [];
    }

    const byId = new Map(thread.messages.map(message => [message.id, message]));
    const chronological: Row[] = [];
    let currentDay = '';

    thread.messages.forEach((message, index) => {
      const key = dayKey(message.timestamp);
      if (key !== currentDay) {
        chronological.push({
          kind: 'date',
          key: `date-${key}`,
          label: formatDateDivider(message.timestamp),
        });
        currentDay = key;
      }

      const previous = thread.messages[index - 1];
      const next = thread.messages[index + 1];
      const sameDayPrevious = previous && dayKey(previous.timestamp) === key;
      const sameDayNext = next && dayKey(next.timestamp) === key;

      const groupTop = Boolean(
        previous &&
          sameDayPrevious &&
          previous.senderId === message.senderId &&
          message.timestamp - previous.timestamp <= GROUP_WINDOW,
      );
      const groupBottom = Boolean(
        next &&
          sameDayNext &&
          next.senderId === message.senderId &&
          next.timestamp - message.timestamp <= GROUP_WINDOW,
      );

      const mine = message.senderId === myUserId;
      const showSender = thread.isGroup && !mine && !groupTop;

      const quoted = message.replyToId
        ? byId.get(message.replyToId)
        : undefined;
      const replyTo: ReplyPreview | null = quoted
        ? {
            name:
              quoted.senderId === myUserId
                ? 'You'
                : thread.members[quoted.senderId] ?? 'Member',
            text: previewOf(quoted),
          }
        : null;

      chronological.push({
        kind: 'message',
        message,
        senderName: showSender
          ? thread.members[message.senderId] ?? 'Member'
          : null,
        groupTop,
        groupBottom,
        replyTo,
      });
    });

    return chronological.reverse();
  }, [myUserId, thread]);

  const newestId = thread?.messages[thread.messages.length - 1]?.id ?? null;

  // Follow the conversation only when the reader is already at the bottom.
  useEffect(() => {
    if (!newestId) {
      return;
    }
    if (previousNewest.current === null) {
      previousNewest.current = newestId;
      return;
    }
    if (previousNewest.current === newestId) {
      return;
    }

    previousNewest.current = newestId;
    if (atBottom.current) {
      listRef.current?.scrollToOffset({offset: 0, animated: true});
    } else {
      setShowJump(true);
    }
  }, [newestId]);

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const bottom =
        Math.abs(event.nativeEvent.contentOffset.y) <= AT_BOTTOM_THRESHOLD;
      if (bottom !== atBottom.current) {
        atBottom.current = bottom;
        if (bottom) {
          setShowJump(false);
        }
      }
    },
    [],
  );

  const jumpToBottom = useCallback(() => {
    listRef.current?.scrollToOffset({offset: 0, animated: true});
    atBottom.current = true;
    setShowJump(false);
  }, []);

  const handleReply = useCallback((message: Message) => {
    setReplyingTo(message);
  }, []);

  const togglePicker = useCallback((messageId: string) => {
    setPickerForId(current => (current === messageId ? null : messageId));
  }, []);

  const handleReact = useCallback(
    (messageId: string, emoji: string) => {
      reactToMessage(threadId, messageId, emoji);
      setPickerForId(null);
    },
    [reactToMessage, threadId],
  );

  const renderItem = useCallback(
    ({item}: {item: Row}) =>
      item.kind === 'date' ? (
        <DateDivider label={item.label} />
      ) : (
        <ChatMessageBubble
          message={item.message}
          mine={item.message.senderId === myUserId}
          senderName={item.senderName}
          groupTop={item.groupTop}
          groupBottom={item.groupBottom}
          replyTo={item.replyTo}
          animateIn={item.message.id === lastSentId}
          pickerOpen={item.message.id === pickerForId}
          onReply={handleReply}
          onTogglePicker={togglePicker}
          onReact={handleReact}
        />
      ),
    [handleReact, handleReply, lastSentId, myUserId, pickerForId, togglePicker],
  );

  const handleSend = useCallback(async () => {
    const body = draft.trim();
    if (!body) {
      return;
    }
    const replyToId = replyingTo?.id;
    setDraft('');
    setReplyingTo(null);
    const sent = await sendMessage(threadId, body, replyToId);
    if (!sent) {
      // Keep the user's text so a failed send never loses it.
      setDraft(body);
      setReplyingTo(replyingTo ?? null);
    }
  }, [draft, replyingTo, sendMessage, threadId]);

  const sendAttachment = useCallback(
    async (attachment: MessageAttachment) => {
      const replyToId = replyingTo?.id;
      setReplyingTo(null);
      const sent = await sendMessage(threadId, '', replyToId, attachment);
      if (!sent) {
        toast('Could not send that. Check your connection.');
      }
    },
    [replyingTo, sendMessage, threadId],
  );

  const handleSendGif = useCallback(
    (url: string) => sendAttachment({type: 'gif', mediaUrl: url}),
    [sendAttachment],
  );

  const handleSendAudio = useCallback(
    async (uri: string, durationMs: number) => {
      try {
        const mediaUrl = await uploadMedia(
          uri,
          `voice-${Date.now()}.m4a`,
          'audio/m4a',
        );
        await sendAttachment({type: 'audio', mediaUrl, durationMs});
      } catch (error) {
        toast(
          error instanceof Error
            ? error.message
            : 'Could not upload voice note.',
        );
      }
    },
    [sendAttachment],
  );

  if (!thread) {
    return <View style={styles.root} />;
  }

  const subtitle = thread.isGroup ? `${thread.membersCount} members` : 'online';
  const replyName = replyingTo
    ? replyingTo.senderId === myUserId
      ? 'You'
      : thread.members[replyingTo.senderId] ?? 'Member'
    : '';
  const replyText = replyingTo ? previewOf(replyingTo) : '';

  return (
    <View style={styles.root}>
      {/* Faint brand texture so the conversation does not sit on flat white. */}
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <View style={styles.textureBand} />
        <Text style={styles.textureMark}>P</Text>
        <Text style={styles.textureWord}>PRABODH · BUILD IN PUBLIC</Text>
      </View>

      <View style={[styles.header, {paddingTop: insets.top + spacing.sm}]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back to chats"
          onPress={() => navigation.goBack()}
          hitSlop={spacing.md}
          style={({pressed}) => pressed && styles.pressed}>
          <Ionicons name="chevron-back" size={26} color={colors.textPrimary} />
        </Pressable>

        <View style={styles.headerAvatar}>
          {thread.isGroup ? (
            <AvatarStack names={Object.values(thread.members)} size={26} />
          ) : (
            <Avatar name={thread.name} url={thread.avatarUrl} size={40} />
          )}
        </View>

        <View style={styles.headerText}>
          <Text numberOfLines={1} style={styles.headerName}>
            {thread.name}
          </Text>
          <Text
            numberOfLines={1}
            style={[
              styles.headerStatus,
              !thread.isGroup && styles.headerStatusOnline,
            ]}>
            {subtitle}
          </Text>
        </View>

        <Ionicons
          name="videocam-outline"
          size={22}
          color={colors.textPrimary}
        />
        <Ionicons name="call-outline" size={20} color={colors.textPrimary} />
      </View>

      <KeyboardAvoidingView
        style={layout.fill}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View style={styles.listWrap}>
          <FlashList
            ref={listRef}
            data={rows}
            renderItem={renderItem}
            keyExtractor={rowKey}
            inverted
            estimatedItemSize={64}
            drawDistance={600}
            onScroll={handleScroll}
            scrollEventThrottle={32}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          />

          {showJump ? (
            <Animated.View
              entering={FadeIn.duration(160)}
              pointerEvents="box-none"
              style={styles.jumpWrap}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Jump to newest message"
                onPress={jumpToBottom}
                style={({pressed}) => [styles.jump, pressed && styles.pressed]}>
                <Text style={styles.jumpText}>New Message</Text>
                <Ionicons
                  name="arrow-down"
                  size={14}
                  color={colors.accentPrimary}
                />
              </Pressable>
            </Animated.View>
          ) : null}
        </View>

        {replyingTo ? (
          <Animated.View
            entering={FadeInUp.duration(160)}
            exiting={FadeOut.duration(120)}
            style={styles.replyBanner}>
            <View style={styles.replyBannerBody}>
              <Text numberOfLines={1} style={styles.replyBannerTitle}>
                Replying to {replyName}
              </Text>
              <Text numberOfLines={1} style={styles.replyBannerText}>
                {replyText}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Cancel reply"
              hitSlop={spacing.sm}
              onPress={() => setReplyingTo(null)}
              style={({pressed}) => pressed && styles.pressed}>
              <Ionicons name="close" size={18} color={colors.textSecondary} />
            </Pressable>
          </Animated.View>
        ) : null}

        <ChatComposer
          value={draft}
          onChangeText={setDraft}
          onSend={handleSend}
          onSendAudio={handleSendAudio}
          onSendGif={handleSendGif}
          bottomInset={keyboardOpen ? 0 : insets.bottom}
        />
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...layout.fill,
    backgroundColor: colors.background,
  },
  pressed: {
    opacity: 0.5,
  },
  textureBand: {
    position: 'absolute',
    top: 180,
    left: -120,
    width: 520,
    height: 220,
    borderRadius: 220,
    backgroundColor: colors.surfaceHighlight,
    opacity: 0.45,
    transform: [{rotate: '-14deg'}],
  },
  textureMark: {
    position: 'absolute',
    top: 110,
    right: -34,
    fontSize: 280,
    lineHeight: 300,
    fontWeight: '900',
    color: colors.accentLight,
    opacity: 0.18,
  },
  textureWord: {
    position: 'absolute',
    bottom: 190,
    left: -30,
    fontSize: 34,
    fontWeight: '900',
    letterSpacing: 6,
    color: colors.textPrimary,
    opacity: 0.035,
    transform: [{rotate: '-16deg'}],
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: layout.screenPadding,
    paddingBottom: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerAvatar: {
    width: 44,
  },
  headerText: {
    flex: 1,
  },
  headerName: {
    fontSize: fontSizes.md,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  headerStatus: {
    fontSize: fontSizes.xs,
    marginTop: 1,
    color: colors.textSecondary,
  },
  headerStatusOnline: {
    color: colors.accentPrimary,
    fontWeight: '600',
  },
  listWrap: {
    ...layout.fill,
    paddingBottom: spacing.sm,
  },
  dateRow: {
    alignItems: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: layout.screenPadding,
  },
  datePill: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceHighlight,
  },
  dateText: {
    fontSize: fontSizes.xs,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  jumpWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: spacing.md,
    alignItems: 'center',
  },
  jump: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    ...shadow.card,
  },
  jumpText: {
    fontSize: fontSizes.xs,
    fontWeight: '700',
    color: colors.accentPrimary,
  },
  replyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    borderLeftWidth: 3,
    borderLeftColor: colors.accentPrimary,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    ...shadow.card,
  },
  replyBannerBody: {
    flex: 1,
  },
  replyBannerTitle: {
    fontSize: fontSizes.xs,
    fontWeight: '700',
    color: colors.accentPrimary,
  },
  replyBannerText: {
    fontSize: fontSizes.sm,
    marginTop: 1,
    color: colors.textSecondary,
  },
});
