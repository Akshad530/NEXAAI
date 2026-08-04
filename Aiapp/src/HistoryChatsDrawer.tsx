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

function confirmAsync(title: string, message: string): Promise<boolean> {
  if (Platform.OS === 'web') {
    return Promise.resolve(window.confirm(`${title}\n\n${message}`));
  }
  return new Promise(resolve => {
    const { Alert } = require('react-native');
    Alert.alert(title, message, [
      { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
      { text: 'Delete', style: 'destructive', onPress: () => resolve(true) },
    ]);
  });
}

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
                <View style={styles.info}>
                  <Text style={styles.infoTitle} numberOfLines={1}>{chat.title}</Text>
                  <View style={styles.infoRow}>
                    <View style={styles.codeIcon}>
                      <Text style={styles.codeIconText}>4.5</Text>
                    </View>
                    <Text style={styles.infoMeta}>{getFileSize(chat)} • {new Date(chat.updatedAt).toLocaleDateString()}</Text>
                  </View>
                </View>

                {/* Right pin indicator */}
                <View style={styles.rightSide}>
                  <View style={styles.codeIconSmall}>
                    <Text style={styles.codeIconTextSmall}>AI</Text>
                  </View>
                  {chat.pinned && <View style={styles.blueDot} />}
                </View>
              </TouchableOpacity>
            ))
          )}
        </View>
      </ScrollView>

      {/* ═════ BOTTOM SEARCH BAR ═════ */}
      <Animated.View style={[
        styles.bottomBar,
        {
          opacity: searchBarOpacity,
          transform: [{ translateY: searchBarY }],
          bottom: keyboardHeight > 0 ? keyboardHeight : 0,
        }
      ]}>
        <View style={[styles.searchBox, isSearchFocused && styles.searchBoxFocused]}>
          <Feather name="search" size={18} color={isSearchFocused ? "#007AFF" : "#8E8E93"} />
          <TextInput
            ref={searchInputRef}
            style={styles.searchInput}
            placeholder="Search chats..."
            placeholderTextColor="#8E8E93"
            value={searchQuery}
            onChangeText={setSearchQuery}
            onFocus={handleSearchFocus}
            onBlur={() => setIsSearchFocused(false)}
            returnKeyType="search"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Feather name="x-circle" size={16} color="#8E8E93" />
            </TouchableOpacity>
          )}
        </View>

        <TouchableOpacity style={styles.filterBtn} activeOpacity={0.7}>
          <View style={styles.filterIconBox}>
            <Feather name="sliders" size={18} color="#1D1D1D" />
          </View>
        </TouchableOpacity>
      </Animated.View>

      {/* ═════ MODALS ═════ */}
      <SettingsSidebar visible={settingsOpen} onClose={() => setSettingsOpen(false)} />

      {/* ═════ CONTEXT MENU MODAL ═════ */}
      <Modal visible={!!menuChat} transparent animationType="fade" onRequestClose={() => setMenuChat(null)}>
        <Pressable style={styles.overlay} onPress={() => setMenuChat(null)}>
          <Pressable style={styles.menuCard} onPress={() => { }}>
            <TouchableOpacity style={styles.menuItem} onPress={() => menuChat && handlePin(menuChat)} activeOpacity={0.7}>
              <Feather name={menuChat?.pinned ? "bookmark" : "bookmark"} size={20} color="#1D1D1D" />
              <Text style={styles.menuItemText}>{menuChat?.pinned ? 'Unpin chat' : 'Pin chat'}</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.menuItem} onPress={() => menuChat && openRename(menuChat)} activeOpacity={0.7}>
              <Feather name="edit-2" size={20} color="#1D1D1D" />
              <Text style={styles.menuItemText}>Rename</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.menuItem} onPress={() => menuChat && handleShare(menuChat)} activeOpacity={0.7}>
              <Feather name="share" size={20} color="#1D1D1D" />
              <Text style={styles.menuItemText}>Share</Text>
            </TouchableOpacity>

            <View style={styles.menuDivider} />

            <TouchableOpacity style={styles.menuItem} onPress={() => menuChat && handleDelete(menuChat)} activeOpacity={0.7}>
              <Feather name="trash-2" size={20} color="#C0392B" />
              <Text style={[styles.menuItemText, styles.menuItemDanger]}>Delete</Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>

      {/* ═════ RENAME MODAL ═════ */}
      <Modal visible={!!renameTarget} transparent animationType="fade" onRequestClose={() => setRenameTarget(null)}>
        <Pressable style={styles.overlay} onPress={() => setRenameTarget(null)}>
          <Pressable style={styles.renameCard} onPress={() => { }}>
            <Text style={styles.renameTitle}>Rename chat</Text>
            <TextInput
              style={styles.renameInput}
              value={renameValue}
              onChangeText={setRenameValue}
              autoFocus
              onSubmitEditing={submitRename}
              placeholder="Chat name"
              placeholderTextColor="#B0A99A"
            />
            <View style={styles.renameActions}>
              <TouchableOpacity style={styles.renameCancelBtn} onPress={() => setRenameTarget(null)} activeOpacity={0.7}>
                <Text style={styles.renameCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.renameSaveBtn} onPress={submitRename} activeOpacity={0.7}>
                <Text style={styles.renameSaveText}>Save</Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F2F2F7',
  },
  scroll: {
    paddingHorizontal: 20,
  },

  /* ═══ HEADER ═══ */
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
    marginTop: 4,
  },
  profile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#E5E5EA',
  },
  avatarFallback: {
    backgroundColor: '#D97757',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  name: {
    fontSize: 19,
    fontWeight: '700',
    color: '#1D1D1D',
    letterSpacing: -0.4,
  },
  plusBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  plusIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#E5E5EA',
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* ═══ MENU ═══ */
  menu: {
    marginBottom: 22,
    gap: 2,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 11,
    paddingHorizontal: 2,
  },
  menuIconWrap: {
    width: 28,
    alignItems: 'center',
  },
  menuText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1D1D1D',
    letterSpacing: -0.3,
  },

  /* ═══ CHAT HISTORY ═══ */
  historySection: {
    gap: 8,
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#8E8E93',
    marginBottom: 8,
    marginLeft: 2,
    letterSpacing: -0.2,
  },

  /* ═══ History Card ═══ */
  historyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    marginBottom: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 0.5 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  thumb: {
    width: 60,
    height: 60,
    borderRadius: 14,
    backgroundColor: '#F2F2F7',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    overflow: 'hidden',
    borderWidth: 0.5,
    borderColor: '#E5E5EA',
  },
  thumbContent: {
    width: '100%',
    height: '100%',
    padding: 6,
    justifyContent: 'space-between',
  },
  thumbBar: {
    height: 3,
    width: '60%',
    backgroundColor: '#007AFF',
    borderRadius: 2,
    marginTop: 2,
  },
  thumbDots: {
    flexDirection: 'row',
    gap: 3,
    marginTop: 2,
  },
  thumbDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  thumbTextMini: {
    fontSize: 7,
    fontWeight: '500',
    color: '#8E8E93',
    lineHeight: 9,
    marginTop: 2,
  },
  info: {
    flex: 1,
    justifyContent: 'center',
  },
  infoTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1D1D1D',
    letterSpacing: -0.3,
    marginBottom: 6,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  codeIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#F2F2F7',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  codeIconText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#8E8E93',
  },
  infoMeta: {
    fontSize: 12,
    fontWeight: '500',
    color: '#8E8E93',
    letterSpacing: -0.2,
  },
  rightSide: {
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 8,
    position: 'relative',
  },
  codeIconSmall: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#F2F2F7',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  codeIconTextSmall: {
    fontSize: 10,
    fontWeight: '700',
    color: '#8E8E93',
  },
  blueDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#007AFF',
    position: 'absolute',
    top: -2,
    right: -2,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },

  /* ═══ Empty State ═══ */
  emptyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    gap: 14,
  },
  emptyThumb: {
    width: 60,
    height: 60,
    borderRadius: 14,
    backgroundColor: '#F2F2F7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyInfo: {
    flex: 1,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1D1D1D',
    marginBottom: 2,
  },
  emptySub: {
    fontSize: 13,
    fontWeight: '500',
    color: '#8E8E93',
  },

  /* ═══ BOTTOM SEARCH BAR ═══ */
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 16,
    backgroundColor: '#F2F2F7',
    borderTopWidth: 0.5,
    borderTopColor: '#E5E5EA',
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  searchBoxFocused: {
    borderColor: '#007AFF',
    shadowColor: '#007AFF',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
    color: '#1D1D1D',
    padding: 0,
    letterSpacing: -0.2,
  },
  filterBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  filterIconBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#E5E5EA',
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* ═══ MODALS ═══ */
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  menuCard: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 8,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
    paddingHorizontal: 20,
  },
  menuItemText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#1D1D1D',
  },
  menuItemDanger: {
    color: '#C0392B',
  },
  menuDivider: {
    height: 1,
    backgroundColor: '#E5E5EA',
    marginVertical: 4,
    marginHorizontal: 12,
  },
  renameCard: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 8,
  },
  renameTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1D1D1D',
    marginBottom: 12,
  },
  renameInput: {
    borderWidth: 1,
    borderColor: '#E5E5EA',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
    color: '#1D1D1D',
    backgroundColor: '#F9F9FB',
  },
  renameActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 16,
  },
  renameCancelBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
  },
  renameCancelText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#8E8E93',
  },
  renameSaveBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: '#D97757',
  },
  renameSaveText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
