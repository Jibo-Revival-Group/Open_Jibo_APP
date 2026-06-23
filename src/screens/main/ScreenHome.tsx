import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Image,
  ImageSourcePropType,
  Linking,
  Modal,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {
  Camera,
  Check,
  MessageSquareText,
  Pencil,
  Plus,
  Settings as SettingsIcon,
  Sparkles,
  UsersRound,
  LifeBuoy,
} from 'lucide-react-native';
import {useApp} from '../../context/AppContext';
import {LoopRecord, getLoops, updateLoop} from '../../api/jiboApi';
import {
  RobotCustomizationMap,
  loadCustomizations,
  saveCustomization,
} from '../../storage/robotCustomization';
import {MainStackParamList} from '../../MainApp';
import {colors, radius} from '../../theme';

const DISCORD_URL = 'https://discord.gg/jibo';

// 12 avatar options shipped in assets/media/avatar_big_01..12.png
const AVATARS: ImageSourcePropType[] = [
  require('../../assets/media/avatar_big_01.png'),
  require('../../assets/media/avatar_big_02.png'),
  require('../../assets/media/avatar_big_03.png'),
  require('../../assets/media/avatar_big_04.png'),
  require('../../assets/media/avatar_big_05.png'),
  require('../../assets/media/avatar_big_06.png'),
  require('../../assets/media/avatar_big_07.png'),
  require('../../assets/media/avatar_big_08.png'),
  require('../../assets/media/avatar_big_09.png'),
  require('../../assets/media/avatar_big_10.png'),
  require('../../assets/media/avatar_big_11.png'),
  require('../../assets/media/avatar_big_12.png'),
];

// ── carousel geometry ─────────────────────────────────────────────────────────
const SCREEN_W = Dimensions.get('window').width;
const ITEM_W = 132; // snap interval — one robot slot
const SIDE_PAD = (SCREEN_W - ITEM_W) / 2; // pads so first/last can center
const CENTER_AVATAR = 116;
const SIDE_SCALE = 0.6;
const SIDE_OPACITY = 0.4;

function defaultAvatarIndex(loop: LoopRecord, fallback: number): number {
  const key = loop.robot ?? loop.id ?? String(fallback);
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return h % AVATARS.length;
}

function avatarIndexFor(
  loop: LoopRecord,
  index: number,
  custom: RobotCustomizationMap,
): number {
  const saved = custom[loop.id]?.avatarIndex;
  return saved != null ? saved : defaultAvatarIndex(loop, index);
}

function robotLabel(loop: LoopRecord, custom: RobotCustomizationMap): string {
  return (
    custom[loop.id]?.name?.trim() ||
    loop.name ||
    loop.robotFriendlyId ||
    loop.robot ||
    'Jibo'
  );
}

type Nav = NativeStackNavigationProp<MainStackParamList, 'Home'>;

export function ScreenHome() {
  const {account, serverUrl, onAddJibo} = useApp();
  const navigation = useNavigation<Nav>();
  const [loops, setLoops] = useState<LoopRecord[]>([]);
  const [custom, setCustom] = useState<RobotCustomizationMap>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editing, setEditing] = useState<LoopRecord | null>(null);

  const load = useCallback(
    async (isRefresh = false) => {
      try {
        if (isRefresh) setRefreshing(true);
        else setLoading(true);
        setError(null);
        const [data, saved] = await Promise.all([
          getLoops(serverUrl),
          loadCustomizations(),
        ]);
        setLoops(data);
        setCustom(saved);
        setSelectedId(prev => prev ?? data[0]?.id ?? null);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Could not load your Jibos.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [serverUrl],
  );

  useEffect(() => {
    load();
  }, [load]);

  // Refresh customizations when returning to this screen.
  useFocusEffect(
    useCallback(() => {
      loadCustomizations().then(setCustom);
    }, []),
  );

  const selected = loops.find(l => l.id === selectedId) ?? loops[0] ?? null;

  const handleSaveEdit = async (
    loopId: string,
    name: string,
    avatarIndex: number,
  ) => {
    const trimmed = name.trim();
    const next = await saveCustomization(loopId, {
      name: trimmed || undefined,
      avatarIndex,
    });
    setCustom(next);
    setEditing(null);
    // Best-effort: propagate the name to the server so the robot learns it too.
    if (trimmed) {
      updateLoop(serverUrl, loopId, {name: trimmed}).catch(() => {});
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" color={colors.jiboCyan} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => load(true)}
            tintColor={colors.jiboCyan}
          />
        }
        showsVerticalScrollIndicator={false}>
        <Text style={styles.greeting}>
          Hi{account.firstName ? `, ${account.firstName}` : ''}
        </Text>
        <Text style={styles.subGreeting}>
          Choose a Jibo
        </Text>

        {error && (
          <View style={styles.errorBanner}>
            <Text style={styles.errorBannerText}>{error}</Text>
          </View>
        )}

        {/* Robot carousel */}
        <RobotCarousel
          loops={loops}
          custom={custom}
          selectedId={selected?.id ?? null}
          onSelect={setSelectedId}
          onEdit={loop => {
            setSelectedId(loop.id);
            setEditing(loop);
          }}
          onAdd={onAddJibo}
        />

        {/* Selected robot name */}
        {selected && (
          <View style={styles.selectedBanner}>
            <View style={styles.selectedNameRow}>
              <Text style={styles.selectedName}>{robotLabel(selected, custom)}</Text>
              <Pressable
                accessibilityLabel="Edit Jibo"
                onPress={() => setEditing(selected)}
                hitSlop={10}
                style={styles.editBtn}>
                <Pencil color={colors.ink4} size={16} strokeWidth={2.2} />
              </Pressable>
            </View>
          </View>
        )}

        {/* Navigation buttons */}
        <View style={styles.grid}>
          <NavTile
            icon={<UsersRound color={colors.jiboCyanDeep} size={26} strokeWidth={2.1} />}
            label="Loop"
            sub="Family members"
            onPress={() => navigation.navigate('Loop', {loopId: selected?.id})}
          />
          <NavTile
            icon={<Camera color={colors.jiboCyanDeep} size={26} strokeWidth={2.1} />}
            label="Photos"
            sub="Captured memories"
            onPress={() => navigation.navigate('Photos')}
          />
          <NavTile
            icon={<MessageSquareText color={colors.jiboCyanDeep} size={26} strokeWidth={2.1} />}
            label="Jot"
            sub="Leave a note"
            onPress={() => navigation.navigate('Jot')}
          />
          <NavTile
            icon={<Sparkles color={colors.ink4} size={26} strokeWidth={2.1} />}
            label="Skills"
            sub="Coming soon"
            disabled
          />
          <NavTile
            icon={<LifeBuoy color={colors.jiboCyanDeep} size={26} strokeWidth={2.1} />}
            label="Support"
            sub="Join our Discord"
            onPress={() => Linking.openURL(DISCORD_URL)}
          />
          <NavTile
            icon={<SettingsIcon color={colors.jiboCyanDeep} size={26} strokeWidth={2.1} />}
            label="Settings"
            sub="Account & app settings"
            onPress={() => navigation.navigate('Settings')}
          />
        </View>
      </ScrollView>

      <EditRobotModal
        loop={editing}
        initialName={editing ? robotLabel(editing, custom) : ''}
        initialAvatar={
          editing ? avatarIndexFor(editing, loops.indexOf(editing), custom) : 0
        }
        onClose={() => setEditing(null)}
        onSave={handleSaveEdit}
      />
    </SafeAreaView>
  );
}

function RobotCarousel({
  loops,
  custom,
  selectedId,
  onSelect,
  onEdit,
  onAdd,
}: {
  loops: LoopRecord[];
  custom: RobotCustomizationMap;
  selectedId: string | null;
  onSelect: (loopId: string) => void;
  onEdit: (loop: LoopRecord) => void;
  onAdd: () => void;
}) {
  const scrollRef = useRef<ScrollView>(null);
  const scrollX = useRef(new Animated.Value(0)).current;
  const lastIndex = useRef<number>(-1);
  const addIndex = loops.length;

  const selectedIndex = Math.max(
    0,
    loops.findIndex(l => l.id === selectedId),
  );

  // Center the initially-selected robot once we know its index.
  const didInit = useRef(false);
  const initToIndex = (index: number) => {
    if (didInit.current) return;
    didInit.current = true;
    lastIndex.current = index;
    if (index > 0) {
      scrollRef.current?.scrollTo({x: index * ITEM_W, animated: false});
    }
  };

  // Live feedback: fire a selection tick + update the active robot as each
  // item snaps under the center line while dragging or settling.
  useEffect(() => {
    const id = scrollX.addListener(({value}) => {
      const index = Math.round(value / ITEM_W);
      if (index === lastIndex.current) return;
      lastIndex.current = index;
      Haptics.selectionAsync().catch(() => {});
      if (index >= 0 && index < loops.length) {
        onSelect(loops[index].id);
      }
    });
    return () => scrollX.removeListener(id);
  }, [scrollX, loops, onSelect]);

  const handleSettle = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = Math.round(e.nativeEvent.contentOffset.x / ITEM_W);
    if (index >= 0 && index < loops.length) onSelect(loops[index].id);
  };

  const scrollToIndex = (index: number) => {
    scrollRef.current?.scrollTo({x: index * ITEM_W, animated: true});
  };

  return (
    <View
      style={styles.carouselWrap}
      onLayout={() => initToIndex(selectedIndex)}>
      <Animated.ScrollView
        ref={scrollRef as never}
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={ITEM_W}
        decelerationRate="fast"
        disableIntervalMomentum
        contentContainerStyle={styles.carouselContent}
        scrollEventThrottle={16}
        onScroll={Animated.event(
          [{nativeEvent: {contentOffset: {x: scrollX}}}],
          {useNativeDriver: true},
        )}
        onMomentumScrollEnd={handleSettle}
        onScrollEndDrag={handleSettle}>
        {loops.map((loop, i) => {
          const inputRange = [(i - 1) * ITEM_W, i * ITEM_W, (i + 1) * ITEM_W];
          const scale = scrollX.interpolate({
            inputRange,
            outputRange: [SIDE_SCALE, 1, SIDE_SCALE],
            extrapolate: 'clamp',
          });
          const opacity = scrollX.interpolate({
            inputRange,
            outputRange: [SIDE_OPACITY, 1, SIDE_OPACITY],
            extrapolate: 'clamp',
          });
          return (
            <Pressable
              key={loop.id}
              onPress={() => scrollToIndex(i)}
              onLongPress={() => onEdit(loop)}
              delayLongPress={280}
              style={styles.carouselItem}>
              <Animated.View
                style={[styles.avatarRing, {opacity, transform: [{scale}]}]}>
                <Image
                  source={AVATARS[avatarIndexFor(loop, i, custom)]}
                  style={styles.avatarImg}
                />
              </Animated.View>
            </Pressable>
          );
        })}

        {/* Add robot */}
        <Pressable
          accessibilityLabel="Add Jibo"
          accessibilityRole="button"
          onPress={onAdd}
          style={styles.carouselItem}>
          <Animated.View
            style={[
              styles.avatarRing,
              styles.addRing,
              {
                opacity: scrollX.interpolate({
                  inputRange: [
                    (addIndex - 1) * ITEM_W,
                    addIndex * ITEM_W,
                    (addIndex + 1) * ITEM_W,
                  ],
                  outputRange: [SIDE_OPACITY, 1, SIDE_OPACITY],
                  extrapolate: 'clamp',
                }),
                transform: [
                  {
                    scale: scrollX.interpolate({
                      inputRange: [
                        (addIndex - 1) * ITEM_W,
                        addIndex * ITEM_W,
                        (addIndex + 1) * ITEM_W,
                      ],
                      outputRange: [SIDE_SCALE, 1, SIDE_SCALE],
                      extrapolate: 'clamp',
                    }),
                  },
                ],
              },
            ]}>
            <Plus color={colors.jiboCyanDeep} size={36} strokeWidth={2.4} />
          </Animated.View>
        </Pressable>
      </Animated.ScrollView>
    </View>
  );
}

function NavTile({
  icon,
  label,
  sub,
  onPress,
  disabled,
}: {
  icon: React.ReactNode;
  label: string;
  sub: string;
  onPress?: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({pressed}) => [
        styles.tile,
        disabled && styles.tileDisabled,
        pressed && !disabled && styles.tilePressed,
      ]}>
      <View style={[styles.tileIcon, disabled && styles.tileIconDisabled]}>{icon}</View>
      <Text style={[styles.tileLabel, disabled && styles.tileTextDisabled]}>{label}</Text>
      <Text style={[styles.tileSub, disabled && styles.tileTextDisabled]}>{sub}</Text>
    </Pressable>
  );
}

function EditRobotModal({
  loop,
  initialName,
  initialAvatar,
  onClose,
  onSave,
}: {
  loop: LoopRecord | null;
  initialName: string;
  initialAvatar: number;
  onClose: () => void;
  onSave: (loopId: string, name: string, avatarIndex: number) => Promise<void>;
}) {
  const [name, setName] = useState(initialName);
  const [avatar, setAvatar] = useState(initialAvatar);
  const [saving, setSaving] = useState(false);

  // Re-seed local state whenever a different robot is opened.
  useEffect(() => {
    setName(initialName);
    setAvatar(initialAvatar);
    setSaving(false);
  }, [loop, initialName, initialAvatar]);

  const handleSave = async () => {
    if (!loop) return;
    setSaving(true);
    await onSave(loop.id, name, avatar);
  };

  return (
    <Modal
      visible={!!loop}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}>
      <SafeAreaView style={styles.modalSafe}>
        <View style={styles.modalHeader}>
          <Pressable onPress={onClose} hitSlop={8}>
            <Text style={styles.modalCancel}>Cancel</Text>
          </Pressable>
          <Text style={styles.modalTitle}>Edit Jibo</Text>
          <Pressable onPress={handleSave} disabled={saving} hitSlop={8}>
            {saving ? (
              <ActivityIndicator color={colors.jiboCyan} size="small" />
            ) : (
              <Text style={styles.modalDone}>Save</Text>
            )}
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={styles.modalContent}
          keyboardShouldPersistTaps="handled">
          <View style={styles.previewWrap}>
            <View style={styles.previewRing}>
              <Image source={AVATARS[avatar]} style={styles.previewImg} />
            </View>
          </View>

          <Text style={styles.fieldLabel}>Name</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="Jibo"
            placeholderTextColor={colors.ink4}
            autoCapitalize="words"
            autoCorrect={false}
            maxLength={24}
          />

          <Text style={[styles.fieldLabel, {marginTop: 24}]}>Avatar</Text>
          <View style={styles.avatarGrid}>
            {AVATARS.map((src, i) => {
              const active = i === avatar;
              return (
                <Pressable
                  key={i}
                  onPress={() => setAvatar(i)}
                  style={[styles.avatarChoice, active && styles.avatarChoiceActive]}>
                  <Image source={src} style={styles.avatarChoiceImg} />
                  {active && (
                    <View style={styles.avatarCheck}>
                      <Check color={colors.white} size={14} strokeWidth={3} />
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const TILE_GAP = 12;

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: colors.bg},
  center: {flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg},
  content: {paddingHorizontal: 20, paddingTop: 12, paddingBottom: 40},

  greeting: {fontSize: 26, fontWeight: '800', color: colors.ink},
  subGreeting: {fontSize: 14, color: colors.ink3, marginTop: 2, marginBottom: 20},

  errorBanner: {
    backgroundColor: '#FFF0F0',
    borderColor: colors.danger,
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
  },
  errorBannerText: {color: colors.danger, fontSize: 13},

  // robot carousel
  carouselWrap: {
    height: CENTER_AVATAR + 24,
    marginHorizontal: -20, // bleed past the screen padding so items can center
    marginBottom: 4,
    justifyContent: 'center',
  },
  carouselContent: {
    paddingHorizontal: SIDE_PAD,
    alignItems: 'center',
  },
  carouselItem: {
    width: ITEM_W,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarRing: {
    width: CENTER_AVATAR,
    height: CENTER_AVATAR,
    borderRadius: CENTER_AVATAR / 2,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
    overflow: 'hidden',
    shadowColor: colors.ink,
    shadowOffset: {width: 0, height: 6},
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 5,
  },
  avatarImg: {width: CENTER_AVATAR, height: CENTER_AVATAR, resizeMode: 'cover'},
  addRing: {
    backgroundColor: colors.jiboCyanWash,
    borderColor: colors.jiboCyanSoft,
    borderStyle: 'dashed',
  },

  // selected banner
  selectedBanner: {
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 20,
  },
  selectedNameRow: {flexDirection: 'row', alignItems: 'center', gap: 8},
  selectedName: {fontSize: 22, fontWeight: '800', color: colors.ink},
  editBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.surface2,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // nav grid
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: TILE_GAP,
  },
  tile: {
    flexGrow: 1,
    flexBasis: '46%',
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: 18,
    shadowColor: colors.ink,
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  tilePressed: {opacity: 0.7},
  tileDisabled: {backgroundColor: colors.surface2, shadowOpacity: 0, elevation: 0},
  tileIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.jiboCyanWash,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  tileIconDisabled: {backgroundColor: colors.line2},
  tileLabel: {fontSize: 16, fontWeight: '700', color: colors.ink},
  tileSub: {fontSize: 12, color: colors.ink4, marginTop: 2},
  tileTextDisabled: {color: colors.ink4},

  // edit modal
  modalSafe: {flex: 1, backgroundColor: colors.bg},
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomColor: colors.line,
    borderBottomWidth: StyleSheet.hairlineWidth,
    backgroundColor: colors.surface,
  },
  modalTitle: {fontSize: 16, fontWeight: '700', color: colors.ink},
  modalCancel: {fontSize: 15, color: colors.ink3},
  modalDone: {fontSize: 15, fontWeight: '700', color: colors.jiboCyanDeep},
  modalContent: {padding: 20, paddingBottom: 40},
  previewWrap: {alignItems: 'center', marginBottom: 24},
  previewRing: {
    width: 96,
    height: 96,
    borderRadius: 48,
    overflow: 'hidden',
    borderWidth: 3,
    borderColor: colors.jiboCyan,
    backgroundColor: colors.surface,
  },
  previewImg: {width: 90, height: 90, resizeMode: 'cover'},
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.ink3,
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  input: {
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: colors.ink,
  },
  avatarGrid: {flexDirection: 'row', flexWrap: 'wrap', gap: 12},
  avatarChoice: {
    width: 64,
    height: 64,
    borderRadius: 32,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'transparent',
    position: 'relative',
  },
  avatarChoiceActive: {borderColor: colors.jiboCyan},
  avatarChoiceImg: {width: 60, height: 60, resizeMode: 'cover'},
  avatarCheck: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.jiboCyan,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.surface,
  },
});
