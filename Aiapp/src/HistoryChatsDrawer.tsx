import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  Pressable,
  TextInput,
  Share,
  Platform,
  Alert,
  Image,
  Animated,
  Easing,
  Vibration,
  Dimensions,
  Keyboard,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DrawerContentComponentProps, useDrawerStatus } from '@react-navigation/drawer';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useChat, ChatThread } from '@/state/ChatProvider';
import AsyncStorage from '@react-native-async-storage/async-storage';
import SettingsSidebar from '@/components/app/SettingsSidebar';

const { width: SCREEN_W } = Dimensions.get('window');

/* ─── GSAP-like easing ─── */
const EASE_OUT_EXPO = Easing.bezier(0.16, 1, 0.3, 1);
const EASE_OUT_BACK = Easing.bezier(0.34, 1.56, 0.64, 1);
const EASE_OUT_QUART = Easing.bezier(0.25, 1, 0.5, 1);

/* ─── Haptic trigger (works on iOS & Android) ─── */
const triggerHaptic = () => {
  if (Platform.OS === 'web') return;
  try {
    Vibration.vibrate(15); // short sharp tap
  } catch {
    // fallback silent
  }
};

export default function HistoryChatsDrawer({ navigation }: DrawerContentComponentProps) {
  const { chats, startNewChat, deleteChat, renameChat, togglePinChat } = useChat();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollView>(null);

  /* ─── Animation values ─── */
  const masterFade = useRef(new Animated.Value(0)).current;
  const headerY = useRef(new Animated.Value(-60)).current;
  const headerOpacity = useRef(new Animated.Value(0)).current;
  const menuItemsAnim = useRef([...Array(4)].map(() => new Animated.Value(-30))).current;
  const menuOpacity = useRef([...Array(4)].map(() => new Animated.Value(0))).current;
  const sectionLabelY = useRef(new Animated.Value(-20)).current;
  const sectionLabelOpacity = useRef(new Animated.Value(0)).current;
  const searchBarY = useRef(new Animated.Value(100)).current;
  const searchBarOpacity = useRef(new Animated.Value(0)).current;

  /* ─── Search focus animation ─── */
  const searchFocusAnim = useRef(new Animated.Value(0)).current;

  /* ─── menus / modals ─── */
  const [menuChat, setMenuChat] = useState<ChatThread | null>(null);
  const [renameTarget, setRenameTarget] = useState<ChatThread | null>(null);
  const [renameValue, setRenameValue] = useState('');

  /* ─── user profile ─── */
  const [userName, setUserName] = useState('Your Account');
  const [userAvatar, setUserAvatar] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  /* ─── search ─── */
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const searchInputRef = useRef<TextInput>(null);

  /* ─── keyboard height ─── */
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  /* ─── track if initial animation played ─── */
  const hasAnimated = useRef(false);

  /* ─── load profile ─── */
  useEffect(() => {
    const loadUser = async () => {
      try {
        const [userData, settingsData] = await Promise.all([
          AsyncStorage.getItem('user'),
          AsyncStorage.getItem('userSettings'),
        ]);
        if (userData) {
          const user = JSON.parse(userData);
          setUserName(user.fullName || user.email?.split('@')[0] || 'Your Account');
        }
        if (settingsData) {
          const s = JSON.parse(settingsData);
          if (s.name) setUserName(s.name);
          if (s.avatar) setUserAvatar(s.avatar);
        }
      } catch { }
    };
    loadUser();
  }, [settingsOpen]);

  /* ─── GSAP entrance animation ─── */
  useEffect(() => {
    if (hasAnimated.current) return;
    hasAnimated.current = true;

    triggerHaptic();

    const anims: Animated.CompositeAnimation[] = [];

    anims.push(
      Animated.timing(masterFade, { toValue: 1, duration: 600, easing: EASE_OUT_EXPO, useNativeDriver: true })
    );
    anims.push(
      Animated.timing(headerY, { toValue: 0, duration: 700, delay: 80, easing: EASE_OUT_BACK, useNativeDriver: true })
    );
    anims.push(
      Animated.timing(headerOpacity, { toValue: 1, duration: 500, delay: 80, easing: EASE_OUT_QUART, useNativeDriver: true })
    );

    menuItemsAnim.forEach((anim, i) => {
      anims.push(
        Animated.timing(anim, { toValue: 0, duration: 600, delay: 200 + i * 70, easing: EASE_OUT_EXPO, useNativeDriver: true })
      );
      anims.push(
        Animated.timing(menuOpacity[i], { toValue: 1, duration: 500, delay: 200 + i * 70, easing: EASE_OUT_QUART, useNativeDriver: true })
      );
    });

    anims.push(
      Animated.timing(sectionLabelY, { toValue: 0, duration: 600, delay: 500, easing: EASE_OUT_EXPO, useNativeDriver: true })
    );
    anims.push(
      Animated.timing(sectionLabelOpacity, { toValue: 1, duration: 500, delay: 500, easing: EASE_OUT_QUART, useNativeDriver: true })
    );

    anims.push(
      Animated.timing(searchBarY, { toValue: 0, duration: 700, delay: 700, easing: EASE_OUT_EXPO, useNativeDriver: true })
    );
    anims.push(
      Animated.timing(searchBarOpacity, { toValue: 1, duration: 500, delay: 700, easing: EASE_OUT_QUART, useNativeDriver: true })
    );

    Animated.parallel(anims).start();
  }, []);

  /* ─── Keyboard listeners ─── */
  useEffect(() => {
    const showSub = Keyboard.addListener('keyboardDidShow', (e) => {
      setKeyboardHeight(e.endCoordinates.height);
      Animated.timing(searchFocusAnim, {
        toValue: 1,
        duration: 300,
        easing: EASE_OUT_EXPO,
        useNativeDriver: true,
      }).start();
    });
    const hideSub = Keyboard.addListener('keyboardDidHide', () => {
      setKeyboardHeight(0);
      Animated.timing(searchFocusAnim, {
        toValue: 0,
        duration: 250,
        easing: EASE_OUT_QUART,
        useNativeDriver: true,
      }).start();
    });
    return () => { showSub.remove(); hideSub.remove(); };
  }, []);

  /* ─── sorted & filtered chats ─── */
  const sortedChats = useMemo(() => {
    let list = [...chats].sort((a, b) => {
      if (!!a.pinned !== !!b.pinned) return a.pinned ? -1 : 1;
      return b.updatedAt - a.updatedAt;
    });
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(c => c.title.toLowerCase().includes(q));
    }
    return list;
  }, [chats, searchQuery]);

  /* ─── handlers ─── */
  const handleNewChat = () => {
    startNewChat();
    navigation.closeDrawer();
  };

  const handleSelectChat = (chatId: string) => {
    navigation.navigate('chat/[id]', { id: chatId });
    navigation.closeDrawer();
  };

  const handleShare = async (chat: ChatThread) => {
    setMenuChat(null);
    const transcript = chat.messages
      .map(m => `${m.role === 'user' ? 'You' : 'NEXA AI'}: ${m.content}`)
      .join('\n\n');
    const shareText = `${chat.title}\n\n${transcript}`;
    if (Platform.OS === 'web') {
      const nav = navigator as any;
      if (nav.share) { try { await nav.share({ title: chat.title, text: shareText }); } catch { } }
      else if (nav.clipboard?.writeText) { await nav.clipboard.writeText(shareText); window.alert('Copied'); }
      return;
    }
    try { await Share.share({ message: shareText, title: chat.title }); } catch { }
  };

  const handlePin = (chat: ChatThread) => { togglePinChat(chat.id); setMenuChat(null); };
  const openRename = (chat: ChatThread) => { setRenameValue(chat.title); setRenameTarget(chat); setMenuChat(null); };
  const submitRename = () => { if (renameTarget) renameChat(renameTarget.id, renameValue); setRenameTarget(null); setRenameValue(''); };
  const handleDelete = async (chat: ChatThread) => {
    setMenuChat(null);
    const confirmed = await confirmAsync('Delete chat', `Delete "${chat.title}"? This can't be undone.`);
    if (confirmed) { deleteChat(chat.id); startNewChat(); navigation.closeDrawer(); router.replace('/'); }
  };

  function confirmAsync(title: string, message: string): Promise<boolean> {
    if (Platform.OS === 'web') {
      return Promise.resolve(window.confirm(`${title}\n\n${message}`));
    }
    return new Promise(resolve => {
      Alert.alert(title, message, [
        { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
        { text: 'Delete', style: 'destructive', onPress: () => resolve(true) },
      ]);
    });
  }

  /* ─── Search focus: GLIDE UP chats ─── */
  const handleSearchFocus = useCallback(() => {
    setIsSearchFocused(true);
    triggerHaptic();

    // Smooth scroll to push chats up above keyboard
    setTimeout(() => {
      scrollRef.current?.scrollTo({ y: 300, animated: true });
    }, 100);
  }, []);

  /* ─── menu items ─── */
  const menuItems = [
    {
      icon: 'zap' as const, label: 'Upgrade Plan', onPress: () => {
        if (Platform.OS !== 'web') Alert.alert('Coming Soon', 'Upgrade Plan will be available soon.');
        else window.alert('Coming Soon');
      }
    },
    {
      icon: 'clock' as const, label: 'Scheduled tasks', onPress: () => {
        if (Platform.OS !== 'web') Alert.alert('Coming Soon', 'Scheduled tasks will be available soon.');
        else window.alert('Coming Soon');
      }
    },
    { icon: 'cloud' as const, label: 'NEXA AI', onPress: () => { startNewChat(); navigation.closeDrawer(); } },
    {
      icon: 'heart' as const, label: 'Invite to Earn', onPress: () => {
        if (Platform.OS !== 'web') Alert.alert('Coming Soon', 'Invite to Earn will be available soon.');
        else window.alert('Coming Soon');
      }
    },
  ];

  /* ─── thumbnail color ─── */
  const getThumbColor = (id: string) => {
    const colors = ['#E8F4FD', '#FDF2E9', '#E9F7EF', '#F5EEF8', '#FEF9E7', '#EBF5FB', '#F0E6FF', '#E6F7FF'];
    let hash = 0;
    for (let i = 0; i < id.length; i++) hash = id.charCodeAt(i) + ((hash << 5) - hash);
    return colors[Math.abs(hash) % colors.length];
  };

  /* ─── file size ─── */
  const getFileSize = (chat: ChatThread) => {
    const bytes = JSON.stringify(chat).length;
    if (bytes < 1024) return `${bytes} B`;
    return `${(bytes / 1024).toFixed(2)} KB`;
  };

  return (
    <Animated.View style={[
      styles.container,
      {
        paddingTop: Math.max(insets.top, 16),
        opacity: masterFade,
      }
    ]}>
      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scroll,
          { paddingBottom: keyboardHeight > 0 ? keyboardHeight + 100 : 20 }
        ]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
      >
        {/* ═════ HEADER ═════ */}
        <Animated.View style={[
          styles.header,
          {
            opacity: headerOpacity,
            transform: [{ translateY: headerY }],
          }
        ]}>
          <TouchableOpacity style={styles.profile} onPress={() => setSettingsOpen(true)} activeOpacity={0.8}>
            {userAvatar ? (
              <Image source={{ uri: userAvatar }} style={styles.avatar} />
            ) : (
              <View style={[styles.avatar, styles.avatarFallback]}>
                <Text style={styles.avatarText}>{userName.charAt(0).toUpperCase()}</Text>
              </View>
            )}
            <Text style={styles.name}>{userName}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.plusBtn} onPress={handleNewChat} activeOpacity={0.75}>
            <View style={styles.plusIconCircle}>
              <Feather name="plus" size={20} color="#1D1D1D" />
            </View>
          </TouchableOpacity>
        </Animated.View>

        {/* ═════ MENU ═════ */}
        <View style={styles.menu}>
          {menuItems.map((item, i) => (
            <Animated.View
              key={i}
              style={{
                opacity: menuOpacity[i],
                transform: [{ translateX: menuItemsAnim[i] }],
              }}
            >
              <TouchableOpacity style={styles.menuRow} onPress={item.onPress} activeOpacity={0.6}>
                <View style={styles.menuIconWrap}>
                  <Feather name={item.icon} size={20} color="#1D1D1D" />
                </View>
                <Text style={styles.menuText}>{item.label}</Text>
              </TouchableOpacity>
            </Animated.View>
          ))}
        </View>

        {/* ═════ CHAT HISTORY ═════ */}
        <Animated.View style={{
          opacity: sectionLabelOpacity,
          transform: [{ translateY: sectionLabelY }],
        }}>
          <Text style={styles.sectionLabel}>Chat history</Text>
        </Animated.View>

        <View style={styles.historySection}>
          {sortedChats.length === 0 ? (
            <View style={styles.emptyCard}>
              <View style={styles.emptyThumb}>
                <Feather name="message-square" size={24} color="#C7C7CC" />
              </View>
              <View style={styles.emptyInfo}>
                <Text style={styles.emptyTitle}>No chats yet</Text>
                <Text style={styles.emptySub}>Tap + to start a conversation</Text>
              </View>
            </View>
          ) : (
            sortedChats.map((chat, index) => (
              <TouchableOpacity
                key={chat.id}
                style={styles.historyCard}
                onPress={() => handleSelectChat(chat.id)}
                onLongPress={() => setMenuChat(chat)}
                activeOpacity={0.85}
              >
                {/* Left thumbnail */}
                <View style={[styles.thumb, { backgroundColor: getThumbColor(chat.id) }]}>
                  {chat.messages[0] ? (
                    <View style={styles.thumbContent}>
                      <View style={styles.thumbBar} />
                      <View style={styles.thumbDots}>
                        <View style={[styles.thumbDot, { backgroundColor: '#007AFF' }]} />
                        <View style={[styles.thumbDot, { backgroundColor: '#34C759' }]} />
                      </View>
                      <Text style={styles.thumbTextMini} numberOfLines={2}>
                        {chat.messages[0].content.slice(0, 30)}
                      </Text>
                    </View>
                  ) : (
                    <Feather name="message-circle" size={16} color="#666" />
                  )}
                </View>

                {/* Center info */}
                <View style={styles.cardInfo}>
                  <Text style={styles.cardTitle} numberOfLines={1}>{chat.title}</Text>
                  <Text style={styles.cardSub}>{getFileSize(chat)} • {new Date(chat.updatedAt).toLocaleDateString()}</Text>
                </View>

                {/* Right pin indicator */}
                {chat.pinned && (
                  <View style={styles.pinBadge}>
                    <Feather name="bookmark" size={10} color="#007AFF" />
                  </View>
                )}
              </TouchableOpacity>
            ))
          )}
        </View>
      </ScrollView>

      {/* ═════ MODALS ═════ */}
      <SettingsSidebar visible={settingsOpen} onClose={() => setSettingsOpen(false)} />
      
      {/* Rename Modal */}
      <Modal visible={!!renameTarget} transparent animationType="fade">
        <Pressable style={styles.modalOverlay} onPress={() => setRenameTarget(null)}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Rename Chat</Text>
            <TextInput
              style={styles.modalInput}
              value={renameValue}
              onChangeText={setRenameValue}
              autoFocus
              onSubmitEditing={submitRename}
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity onPress={() => setRenameTarget(null)} style={styles.modalBtn}>
                <Text style={styles.modalBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={submitRename} style={[styles.modalBtn, styles.modalBtnPrimary]}>
                <Text style={styles.modalBtnTextPrimary}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Pressable>
      </Modal>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  scroll: { paddingHorizontal: 20 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 25 },
  profile: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 42, height: 42, borderRadius: 21 },
  avatarFallback: { backgroundColor: '#F2F2F7', justifyContent: 'center', alignItems: 'center' },
  avatarText: { fontSize: 18, fontWeight: '600', color: '#1D1D1D' },
  name: { fontSize: 17, fontWeight: '700', color: '#1D1D1D', letterSpacing: -0.4 },
  plusBtn: { width: 42, height: 42, borderRadius: 21, backgroundColor: '#F2F2F7', justifyContent: 'center', alignItems: 'center' },
  plusIconCircle: { width: 30, height: 30, borderRadius: 15, backgroundColor: '#FFFFFF', justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 2, elevation: 2 },
  menu: { marginBottom: 30 },
  menuRow: { flexDirection: 'row', alignItems: 'center', gap: 15, paddingVertical: 12 },
  menuIconWrap: { width: 36, height: 36, borderRadius: 10, backgroundColor: '#F9F9F9', justifyContent: 'center', alignItems: 'center' },
  menuText: { fontSize: 16, fontWeight: '600', color: '#1D1D1D' },
  sectionLabel: { fontSize: 13, fontWeight: '700', color: '#8E8E93', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 15 },
  historySection: { gap: 12 },
  historyCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F9F9F9', borderRadius: 16, padding: 12, gap: 12 },
  thumb: { width: 50, height: 50, borderRadius: 12, justifyContent: 'center', alignItems: 'center', overflow: 'hidden' },
  thumbContent: { width: '100%', height: '100%', padding: 6 },
  thumbBar: { height: 4, width: '60%', backgroundColor: 'rgba(0,0,0,0.05)', borderRadius: 2, marginBottom: 4 },
  thumbDots: { flexDirection: 'row', gap: 3, marginBottom: 4 },
  thumbDot: { width: 4, height: 4, borderRadius: 2 },
  thumbTextMini: { fontSize: 8, color: '#8E8E93', lineHeight: 10 },
  cardInfo: { flex: 1 },
  cardTitle: { fontSize: 15, fontWeight: '600', color: '#1D1D1D', marginBottom: 2 },
  cardSub: { fontSize: 12, color: '#8E8E93' },
  pinBadge: { position: 'absolute', top: 12, right: 12 },
  emptyCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F9F9F9', borderRadius: 16, padding: 20, gap: 15 },
  emptyThumb: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#FFFFFF', justifyContent: 'center', alignItems: 'center' },
  emptyInfo: { flex: 1 },
  emptyTitle: { fontSize: 15, fontWeight: '600', color: '#1D1D1D' },
  emptySub: { fontSize: 13, color: '#8E8E93' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center' },
  modalContent: { width: SCREEN_W * 0.85, backgroundColor: '#FFF', borderRadius: 20, padding: 20 },
  modalTitle: { fontSize: 18, fontWeight: '700', marginBottom: 15, textAlign: 'center' },
  modalInput: { backgroundColor: '#F2F2F7', borderRadius: 10, padding: 12, fontSize: 16, marginBottom: 20 },
  modalButtons: { flexDirection: 'row', gap: 10 },
  modalBtn: { flex: 1, paddingVertical: 12, borderRadius: 10, alignItems: 'center' },
  modalBtnPrimary: { backgroundColor: '#1D1D1D' },
  modalBtnText: { fontWeight: '600', color: '#8E8E93' },
  modalBtnTextPrimary: { fontWeight: '600', color: '#FFF' },
});
