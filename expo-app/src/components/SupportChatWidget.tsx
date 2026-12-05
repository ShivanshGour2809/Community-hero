import React, { ComponentRef, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { MessageSquare, Send, X } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useResponsiveWidth } from '../hooks/useResponsiveWidth';
import { civicService } from '../services/civicService';
import { useTheme } from '../theme/ThemeContext';
import { fontFamilies, radius, spacing } from '../theme/tokens';
import { BrandLogo } from './BrandLogo';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  n8nTriggered?: boolean;
}

export function SupportChatWidget() {
  const { t, i18n } = useTranslation();
  const { colors, typography } = useTheme();
  const width = useResponsiveWidth(1200);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const sessionId = useMemo(
    () => `ch-support-${Math.random().toString(36).slice(2, 10)}`,
    []
  );

  const panelWidth = Math.min(368, Math.max(290, width - 24));
  const bottomOffset = Platform.OS === 'web' ? 20 : 76;

  const quickPrompts = [
    t('supportChat.qReport'),
    t('supportChat.qTrack'),
    t('supportChat.qRti'),
    t('supportChat.qContact'),
  ];

  const handleSend = async (customText?: string) => {
    const clean = (customText ?? input).trim();
    if (!clean || sending) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: clean,
    };
    setMessages((prev) => [...prev, userMsg]);
    if (!customText) setInput('');
    setSending(true);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 40);

    try {
      const res = await civicService.sendSupportChat({
        message: clean,
        sessionId,
        language: i18n.language,
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: res.reply,
          n8nTriggered: res.n8nTriggered,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          text: t('supportChat.errorReply'),
        },
      ]);
    } finally {
      setSending(false);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80);
    }
  };

  return (
    <View style={[styles.anchor, { bottom: bottomOffset }]} pointerEvents="box-none">
      {open ? (
        <View
          style={[
            styles.panel,
            {
              width: panelWidth,
              backgroundColor: colors.bgSurface,
              borderColor: colors.borderStrong,
            },
          ]}
        >
          {/* Deep Civic Navy Header */}
          <View style={[styles.header, { backgroundColor: colors.brandSecondary }]}>
            <View style={styles.headerLeft}>
              <BrandLogo variant="dark" size={28} showWordmark={false} />
              <View style={{ flex: 1 }}>
                <Text
                  style={[typography.label, { color: '#FFFDF9', fontFamily: fontFamilies.sans }]}
                  numberOfLines={1}
                >
                  {t('supportChat.title')}
                </Text>
                <Text
                  style={[typography.caption, { color: '#CBD7E6', fontSize: 11, fontFamily: fontFamilies.sans }]}
                  numberOfLines={1}
                >
                  {t('supportChat.subtitle')}
                </Text>
              </View>
            </View>
            <Pressable
              onPress={() => setOpen(false)}
              accessibilityRole="button"
              accessibilityLabel={t('app.close')}
              style={styles.closeBtn}
            >
              <X size={18} color="#FFFDF9" />
            </Pressable>
          </View>

          {/* Messages */}
          <ScrollView
            ref={scrollRef}
            style={[styles.bodyScroll, { backgroundColor: colors.bgCanvas }]}
            contentContainerStyle={styles.bodyContent}
            keyboardShouldPersistTaps="handled"
          >
            <View
              style={[
                styles.botBubble,
                { backgroundColor: colors.bgSurfaceMuted, borderColor: colors.borderHairline },
              ]}
            >
              <Text style={[typography.bodyCompact, { color: colors.textPrimary, fontFamily: fontFamilies.sans }]}>
                {t('supportChat.welcome')}
              </Text>
            </View>

            {messages.length === 0 ? (
              <View style={styles.quickGrid}>
                {quickPrompts.map((q) => (
                  <Pressable
                    key={q}
                    onPress={() => handleSend(q)}
                    style={[
                      styles.quickChip,
                      { backgroundColor: colors.bgSurface, borderColor: colors.borderStrong },
                    ]}
                  >
                    <Text style={[typography.caption, { color: colors.brandPrimary, fontWeight: '600', fontFamily: fontFamilies.sans }]}>
                      {q}
                    </Text>
                  </Pressable>
                ))}
              </View>
            ) : null}

            {messages.map((m) => {
              const isUser = m.role === 'user';
              return (
                <View
                  key={m.id}
                  style={[
                    isUser ? styles.userBubble : styles.botBubble,
                    isUser
                      ? { backgroundColor: colors.brandPrimary }
                      : { backgroundColor: colors.bgSurface, borderColor: colors.borderHairline },
                  ]}
                >
                  <Text
                    style={[
                      typography.bodyCompact,
                      {
                        color: isUser ? colors.brandPrimaryText : colors.textPrimary,
                        fontFamily: fontFamilies.sans,
                      },
                    ]}
                  >
                    {m.text}
                  </Text>
                  {m.n8nTriggered ? (
                    <Text
                      style={[
                        typography.caption,
                        { color: colors.brandPrimary, fontSize: 11, marginTop: 4, fontFamily: fontFamilies.sans },
                      ]}
                    >
                      {t('supportChat.n8nBadge')}
                    </Text>
                  ) : null}
                </View>
              );
            })}

            {sending ? (
              <View
                style={[
                  styles.botBubble,
                  styles.typingRow,
                  { backgroundColor: colors.bgSurfaceMuted, borderColor: colors.borderHairline },
                ]}
              >
                <ActivityIndicator size="small" color={colors.brandPrimary} />
                <Text style={[typography.caption, { color: colors.textSecondary, fontFamily: fontFamilies.sans }]}>
                  {t('supportChat.sending')}
                </Text>
              </View>
            ) : null}
          </ScrollView>

          {/* Input Bar */}
          <View
            style={[
              styles.inputBar,
              { backgroundColor: colors.bgSurface, borderTopColor: colors.borderHairline },
            ]}
          >
            <TextInput
              nativeID="support-chat-input"
              value={input}
              onChangeText={setInput}
              onSubmitEditing={() => handleSend()}
              placeholder={t('supportChat.placeholder')}
              placeholderTextColor={colors.textMuted}
              style={[
                styles.textInput,
                {
                  backgroundColor: colors.bgCanvas,
                  borderColor: colors.borderStrong,
                  color: colors.textPrimary,
                },
              ]}
            />
            <Pressable
              onPress={() => handleSend()}
              disabled={sending || !input.trim()}
              accessibilityRole="button"
              accessibilityLabel={t('supportChat.send')}
              style={[
                styles.sendBtn,
                {
                  backgroundColor:
                    sending || !input.trim() ? colors.borderStrong : colors.brandPrimary,
                },
              ]}
            >
              <Send size={16} color="#FFFDF9" />
            </Pressable>
          </View>
        </View>
      ) : (
        <Pressable
          onPress={() => setOpen(true)}
          accessibilityRole="button"
          accessibilityLabel={t('supportChat.launcher')}
          style={({ pressed }) => [
            styles.launcherBtn,
            {
              backgroundColor: pressed ? colors.brandPrimaryPressed : colors.brandPrimary,
              borderColor: colors.bgSurface,
            },
          ]}
        >
          <MessageSquare size={18} color="#FFFDF9" />
          <Text style={[typography.label, { color: '#FFFDF9', fontFamily: fontFamilies.sans }]}>
            {t('supportChat.launcher')}
          </Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  anchor: {
    position: 'absolute',
    right: 16,
    zIndex: 999,
    alignItems: 'flex-end',
  },
  launcherBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 48,
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    borderWidth: 2,
    shadowColor: '#000',
    shadowOpacity: 0.16,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  panel: {
    height: 460,
    maxHeight: '78%',
    borderRadius: radius.xl,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    gap: 8,
  },
  headerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  closeBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
  },
  bodyScroll: {
    flex: 1,
  },
  bodyContent: {
    padding: spacing.md,
    gap: 10,
  },
  botBubble: {
    alignSelf: 'flex-start',
    maxWidth: '88%',
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.md,
  },
  userBubble: {
    alignSelf: 'flex-end',
    maxWidth: '84%',
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  typingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
  quickChip: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: spacing.sm,
    borderTopWidth: 1,
  },
  textInput: {
    flex: 1,
    minHeight: 42,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    fontSize: 14,
    fontFamily: fontFamilies.sans,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
