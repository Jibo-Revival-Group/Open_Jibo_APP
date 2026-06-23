import React, {useCallback, useEffect, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {
  useFocusEffect,
  useNavigation,
  useRoute,
  RouteProp,
} from '@react-navigation/native';
import {Check, ChevronLeft, Plus, UsersRound, X} from 'lucide-react-native';
import {MainStackParamList} from '../../MainApp';
import {useApp} from '../../context/AppContext';
import {
  LoopMember,
  LoopRecord,
  getLoops,
  inviteMember,
  removeMember,
} from '../../api/jiboApi';
import {avatarFor, robotLabel} from '../../robotDisplay';
import {
  RobotCustomizationMap,
  loadCustomizations,
} from '../../storage/robotCustomization';
import {Palette, radius} from '../../theme';
import {useTheme, useThemedStyles} from '../../ThemeContext';

// ── avatar helpers ────────────────────────────────────────────────────────────

const AVATAR_COLORS = [
  '#29D9F0', '#0EBED6', '#83DE30', '#FDC657',
  '#FA4617', '#F13675', '#6C5CE7', '#00B894',
];

function avatarColor(name: string): string {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
}

function initials(firstName?: string, lastName?: string): string {
  const f = (firstName ?? '').trim()[0] ?? '';
  const l = (lastName ?? '').trim()[0] ?? '';
  return (f + l).toUpperCase() || '?';
}

function memberDisplayName(m: LoopMember): string {
  const name = [m.account.firstName, m.account.lastName].filter(Boolean).join(' ');
  return name || m.account.email || 'Member';
}

// ── component ─────────────────────────────────────────────────────────────────

export function ScreenLoop() {
  const {colors} = useTheme();
  const styles = useThemedStyles(makeStyles);
  const {account, serverUrl} = useApp();
  const navigation = useNavigation();
  const route = useRoute<RouteProp<MainStackParamList, 'Loop'>>();
  const filterLoopId = route.params?.loopId;
  const [loops, setLoops] = useState<LoopRecord[]>([]);
  const [custom, setCustom] = useState<RobotCustomizationMap>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [inviteVisible, setInviteVisible] = useState(false);
  const [activeLoopId, setActiveLoopId] = useState<string | null>(null);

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
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Could not load loop data.');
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

  // Pick up name/avatar edits made on the Home screen.
  useFocusEffect(
    useCallback(() => {
      loadCustomizations().then(setCustom);
    }, []),
  );

  const visibleLoops = filterLoopId
    ? loops.filter(l => l.id === filterLoopId)
    : loops;
  const primaryLoop = visibleLoops[0] ?? null;

  const handleRemoveMember = (loopId: string, m: LoopMember) => {
    const name = memberDisplayName(m);
    Alert.alert(
      `Remove ${name}?`,
      'They will be removed from your Loop and Jibo will no longer greet them.',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              await removeMember(serverUrl, loopId, m.id);
              await load();
            } catch (e) {
              Alert.alert('Error', e instanceof Error ? e.message : 'Could not remove member.');
            }
          },
        },
      ],
    );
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
      <View style={styles.header}>
        <Pressable
          accessibilityLabel="Back"
          accessibilityRole="button"
          onPress={() => navigation.goBack()}
          hitSlop={8}
          style={styles.backBtn}>
          <ChevronLeft color={colors.ink2} size={24} strokeWidth={2.4} />
        </Pressable>
        <Text style={styles.headerTitle}>Loop</Text>
        <View style={styles.headerActions}>
          {primaryLoop && (
            <Pressable
              onPress={() => {
                setActiveLoopId(primaryLoop.id);
                setInviteVisible(true);
              }}
              style={styles.headerBtn}>
              <Plus color={colors.jiboCyanDeep} size={14} strokeWidth={2.8} />
              <Text style={styles.headerBtnText}>Invite</Text>
            </Pressable>
          )}
        </View>
      </View>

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

        {error && (
          <View style={styles.errorBanner}>
            <Text style={styles.errorBannerText}>{error}</Text>
          </View>
        )}

        {visibleLoops.length === 0 && !error && (
          <EmptyState onInvite={() => setInviteVisible(true)} />
        )}

        {visibleLoops.map(loop => (
          <LoopSection
            key={loop.id}
            loop={loop}
            index={loops.indexOf(loop)}
            custom={custom}
            currentAccountId={account.id}
            onRemoveMember={m => handleRemoveMember(loop.id, m)}
            onInvite={() => {
              setActiveLoopId(loop.id);
              setInviteVisible(true);
            }}
          />
        ))}
      </ScrollView>

      <InviteModal
        visible={inviteVisible}
        loopId={activeLoopId ?? primaryLoop?.id ?? ''}
        serverUrl={serverUrl}
        onClose={() => setInviteVisible(false)}
        onDone={() => {
          setInviteVisible(false);
          load();
        }}
      />
    </SafeAreaView>
  );
}

// ── sub-components ────────────────────────────────────────────────────────────

function LoopSection({
  loop,
  index,
  custom,
  currentAccountId,
  onRemoveMember,
  onInvite,
}: {
  loop: LoopRecord;
  index: number;
  custom: RobotCustomizationMap;
  currentAccountId: string;
  onRemoveMember: (m: LoopMember) => void;
  onInvite: () => void;
}) {
  const {colors} = useTheme();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.section}>
      <RobotCard loop={loop} index={index} custom={custom} />

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Family Members</Text>
        <Pressable onPress={onInvite} hitSlop={8} style={styles.sectionActionBtn}>
          <Plus color={colors.jiboCyanDeep} size={14} strokeWidth={2.8} />
          <Text style={styles.sectionAction}>Add</Text>
        </Pressable>
      </View>

      {loop.members.length === 0 ? (
        <View style={styles.emptyMembers}>
          <Text style={styles.emptyMembersText}>
            No family members yet. Invite someone to join your Loop.
          </Text>
        </View>
      ) : (
        loop.members.map(m => (
          <MemberCard
            key={m.id}
            member={m}
            isMe={m.accountId === currentAccountId}
            onRemove={() => onRemoveMember(m)}
          />
        ))
      )}
    </View>
  );
}

function RobotCard({
  loop,
  index,
  custom,
}: {
  loop: LoopRecord;
  index: number;
  custom: RobotCustomizationMap;
}) {
  const styles = useThemedStyles(makeStyles);
  const title = robotLabel(loop, custom);
  const robotId = loop.robotFriendlyId ?? loop.robot ?? null;
  return (
      <View style={styles.robotCard}>
        <View style={styles.robotLeft}>
          <Image source={avatarFor(loop, index, custom)} style={styles.robotAvatar} />
        <View>
          <Text style={styles.robotName}>{title}</Text>
          <View style={styles.robotStatusRow}>
            <View style={styles.statusDot} />
            <Text style={styles.robotSub}>
              {robotId && robotId !== title ? robotId : 'Active'}
            </Text>
          </View>
        </View>
      </View>
      <View style={styles.robotBadge}>
        <Text style={styles.robotBadgeText}>Active</Text>
      </View>
    </View>
  );
}

function MemberCard({
  member,
  isMe,
  onRemove,
}: {
  member: LoopMember;
  isMe: boolean;
  onRemove: () => void;
}) {
  const {colors} = useTheme();
  const styles = useThemedStyles(makeStyles);
  const name = memberDisplayName(member);
  const bg = avatarColor(name);
  const ini = initials(member.account.firstName, member.account.lastName);
  const role = member.type === 'owner' ? 'Owner' : member.account.isChild ? 'Child' : 'Member';

  return (
    <View style={styles.memberCard}>
      <View style={[styles.memberAvatar, {backgroundColor: bg}]}>
        <Text style={styles.memberAvatarText}>{ini}</Text>
      </View>
      <View style={styles.memberInfo}>
        <Text style={styles.memberName}>
          {name}
          {isMe ? '  (you)' : ''}
        </Text>
        <Text style={styles.memberRole}>{role}</Text>
        <View style={styles.memberBadges}>
          <EnrollBadge label="Face" active={member.enrolled.face} />
          <EnrollBadge label="Voice" active={member.enrolled.voice} />
        </View>
      </View>
      {!isMe && (
        <Pressable
          onPress={onRemove}
          hitSlop={10}
          style={styles.memberRemoveBtn}>
          <X color={colors.ink4} size={16} strokeWidth={2.4} />
        </Pressable>
      )}
    </View>
  );
}

function EnrollBadge({label, active}: {label: string; active: boolean}) {
  const {colors} = useTheme();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={[styles.badge, active ? styles.badgeActive : styles.badgeInactive]}>
      <Text style={[styles.badgeText, active ? styles.badgeTextActive : styles.badgeTextInactive]}>
        {label}
      </Text>
      {active && <Check color={colors.jiboCyanDeep} size={12} strokeWidth={3} />}
    </View>
  );
}

function EmptyState({onInvite}: {onInvite: () => void}) {
  const {colors} = useTheme();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.emptyState}>
      <View style={styles.emptyIcon}>
        <UsersRound color={colors.jiboCyanDeep} size={44} strokeWidth={1.8} />
      </View>
      <Text style={styles.emptyTitle}>Your Loop is empty</Text>
      <Text style={styles.emptyBody}>
        Invite family members so Jibo can greet and remember everyone.
      </Text>
      <Pressable onPress={onInvite} style={styles.emptyBtn}>
        <Text style={styles.emptyBtnText}>Invite a Member</Text>
      </Pressable>
    </View>
  );
}

// ── invite modal ──────────────────────────────────────────────────────────────

function InviteModal({
  visible,
  loopId,
  serverUrl,
  onClose,
  onDone,
}: {
  visible: boolean;
  loopId: string;
  serverUrl: string;
  onClose: () => void;
  onDone: () => void;
}) {
  const {colors} = useTheme();
  const styles = useThemedStyles(makeStyles);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [isChild, setIsChild] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reset = () => {
    setFirstName('');
    setLastName('');
    setEmail('');
    setIsChild(false);
    setError(null);
  };

  const handleInvite = async () => {
    if (!firstName.trim()) {
      setError('First name is required.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await inviteMember(serverUrl, loopId, {
        firstName: firstName.trim(),
        lastName: lastName.trim() || undefined,
        email: email.trim() || undefined,
        isChild,
        type: 'member',
      });
      reset();
      onDone();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not add member.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}>
      <SafeAreaView style={styles.modalSafe}>
        <View style={styles.modalHeader}>
          <Pressable onPress={() => {reset(); onClose();}} hitSlop={8}>
            <Text style={styles.modalCancel}>Cancel</Text>
          </Pressable>
          <Text style={styles.modalTitle}>Invite Member</Text>
          <Pressable onPress={handleInvite} disabled={loading} hitSlop={8}>
            {loading ? (
              <ActivityIndicator color={colors.jiboCyan} size="small" />
            ) : (
              <Text style={styles.modalDone}>Add</Text>
            )}
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.modalContent} keyboardShouldPersistTaps="handled">
          {error && (
            <View style={styles.errorBanner}>
              <Text style={styles.errorBannerText}>{error}</Text>
            </View>
          )}

          <View style={styles.modalRow}>
            <ModalField label="First Name *" value={firstName} onChangeText={setFirstName} placeholder="Ada" autoCapitalize="words" />
            <ModalField label="Last Name" value={lastName} onChangeText={setLastName} placeholder="Lovelace" autoCapitalize="words" />
          </View>
          <ModalField label="Email (optional)" value={email} onChangeText={setEmail} placeholder="member@example.com" keyboardType="email-address" />

          <Pressable
            onPress={() => setIsChild(v => !v)}
            style={[styles.checkRow, isChild && styles.checkRowActive]}>
            <View style={[styles.checkbox, isChild && styles.checkboxActive]}>
              {isChild && <Check color={colors.ink} size={14} strokeWidth={3} />}
            </View>
            <View>
              <Text style={styles.checkLabel}>Child member</Text>
              <Text style={styles.checkSub}>Parental controls and age-appropriate content</Text>
            </View>
          </Pressable>

          <Text style={styles.inviteNote}>
            The member will be added to your Loop immediately. If an email is provided, they can create an account to access the app.
          </Text>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

function ModalField({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  autoCapitalize,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder: string;
  keyboardType?: 'default' | 'email-address';
  autoCapitalize?: 'none' | 'words';
}) {
  const {colors} = useTheme();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.modalFieldWrap}>
      <Text style={styles.modalFieldLabel}>{label}</Text>
      <TextInput
        style={styles.modalInput}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.ink4}
        autoCapitalize={autoCapitalize ?? 'none'}
        autoCorrect={false}
        keyboardType={keyboardType}
      />
    </View>
  );
}

// ── styles ────────────────────────────────────────────────────────────────────

const makeStyles = (colors: Palette) => StyleSheet.create({
  safe: {flex: 1, backgroundColor: colors.bg},
  center: {flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg},
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomColor: colors.line,
    borderBottomWidth: StyleSheet.hairlineWidth,
    backgroundColor: colors.surface,
  },
  headerTitle: {fontSize: 20, fontWeight: '700', color: colors.ink},
  headerActions: {flexDirection: 'row', alignItems: 'center', gap: 8},
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerBtn: {
    alignItems: 'center',
    backgroundColor: colors.jiboCyanWash,
    borderRadius: 20,
    flexDirection: 'row',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  headerBtnText: {color: colors.jiboCyanDeep, fontSize: 13, fontWeight: '700'},
  content: {paddingBottom: 32},
  section: {paddingHorizontal: 20, paddingTop: 20},
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    marginTop: 24,
  },
  sectionTitle: {fontSize: 13, fontWeight: '700', color: colors.ink3, textTransform: 'uppercase', letterSpacing: 0.5},
  sectionActionBtn: {alignItems: 'center', flexDirection: 'row', gap: 3},
  sectionAction: {fontSize: 14, fontWeight: '700', color: colors.jiboCyanDeep},
  errorBanner: {
    backgroundColor: colors.dangerWash,
    borderColor: colors.danger,
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    marginHorizontal: 20,
    marginTop: 16,
  },
  errorBannerText: {color: colors.danger, fontSize: 13},

  // robot card
  robotCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: colors.ink,
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  robotLeft: {flexDirection: 'row', alignItems: 'center', gap: 12},
  robotAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.jiboCyanWash,
    overflow: 'hidden',
  },
  robotName: {fontSize: 16, fontWeight: '700', color: colors.ink},
  robotStatusRow: {flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2},
  statusDot: {width: 8, height: 8, borderRadius: 4, backgroundColor: colors.success},
  robotSub: {fontSize: 12, color: colors.ink3},
  robotBadge: {
    backgroundColor: colors.successWash,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  robotBadgeText: {fontSize: 12, fontWeight: '600', color: colors.success},

  // member card
  memberCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 8,
    shadowColor: colors.ink,
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  memberAvatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  memberAvatarText: {color: colors.surface, fontSize: 16, fontWeight: '800'},
  memberInfo: {flex: 1},
  memberName: {fontSize: 15, fontWeight: '600', color: colors.ink},
  memberRole: {fontSize: 12, color: colors.ink4, marginTop: 1},
  memberBadges: {flexDirection: 'row', gap: 6, marginTop: 6},
  badge: {alignItems: 'center', borderRadius: 8, flexDirection: 'row', gap: 3, paddingHorizontal: 8, paddingVertical: 3},
  badgeActive: {backgroundColor: colors.successWash},
  badgeInactive: {backgroundColor: colors.surface2},
  badgeText: {fontSize: 11, fontWeight: '600'},
  badgeTextActive: {color: colors.success},
  badgeTextInactive: {color: colors.ink4},
  memberRemoveBtn: {padding: 8},

  // empty states
  emptyMembers: {
    backgroundColor: colors.surface2,
    borderRadius: radius.card,
    padding: 16,
    alignItems: 'center',
  },
  emptyMembersText: {color: colors.ink4, fontSize: 13, textAlign: 'center'},
  emptyState: {
    alignItems: 'center',
    paddingHorizontal: 40,
    paddingTop: 60,
  },
  emptyIcon: {
    alignItems: 'center',
    backgroundColor: colors.jiboCyanWash,
    borderRadius: 999,
    height: 72,
    justifyContent: 'center',
    marginBottom: 16,
    width: 72,
  },
  emptyTitle: {fontSize: 20, fontWeight: '700', color: colors.ink, marginBottom: 8},
  emptyBody: {color: colors.ink3, fontSize: 14, textAlign: 'center', lineHeight: 20, marginBottom: 24},
  emptyBtn: {
    backgroundColor: colors.jiboCyan,
    borderRadius: radius.btn,
    paddingHorizontal: 28,
    paddingVertical: 13,
  },
  emptyBtnText: {color: colors.ink, fontWeight: '700', fontSize: 15},

  // invite modal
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
  modalContent: {padding: 20, gap: 4},
  modalRow: {flexDirection: 'row', gap: 12},
  modalFieldWrap: {flex: 1, marginBottom: 16},
  modalFieldLabel: {fontSize: 12, fontWeight: '700', color: colors.ink3, marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.3},
  modalInput: {
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    color: colors.ink,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1.5,
    borderColor: colors.line,
    marginBottom: 16,
  },
  checkRowActive: {borderColor: colors.jiboCyan, backgroundColor: colors.jiboCyanWash},
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxActive: {backgroundColor: colors.jiboCyan, borderColor: colors.jiboCyan},
  checkLabel: {fontSize: 14, fontWeight: '600', color: colors.ink},
  checkSub: {fontSize: 12, color: colors.ink4, marginTop: 1},
  inviteNote: {fontSize: 12, color: colors.ink4, lineHeight: 18, marginTop: 8},
});
