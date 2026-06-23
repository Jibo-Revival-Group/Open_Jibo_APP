import React, {useCallback, useEffect, useState} from 'react';
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Camera, Image as ImageIcon, Lock} from 'lucide-react-native';
import {BackButton} from '../../components/BackButton';
import {useApp} from '../../context/AppContext';
import {MediaItem, getLoops, listMedia} from '../../api/jiboApi';
import {Palette} from '../../theme';
import {useTheme, useThemedStyles} from '../../ThemeContext';

const COLS = 3;
const GAP = 2;
const {width} = Dimensions.get('window');
const CELL = (width - GAP * (COLS + 1)) / COLS;

export function ScreenMedia() {
  const {colors} = useTheme();
  const styles = useThemedStyles(makeStyles);
  const {serverUrl} = useApp();
  const [items, setItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (isRefresh = false) => {
      try {
        if (isRefresh) setRefreshing(true);
        else setLoading(true);
        setError(null);
        const loops = await getLoops(serverUrl);
        const loopIds = loops.map(l => l.id);
        const media = await listMedia(serverUrl, loopIds);
        setItems(media.slice().sort((a, b) => b.created - a.created));
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Could not load photos.');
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
        <View style={styles.headerLeft}>
          <BackButton />
          <Text style={styles.headerTitle}>Photos</Text>
        </View>
        {items.length > 0 && (
          <Text style={styles.headerCount}>{items.length} photo{items.length !== 1 ? 's' : ''}</Text>
        )}
      </View>

      {error && (
        <View style={styles.errorBanner}>
          <Text style={styles.errorBannerText}>{error}</Text>
        </View>
      )}

      {items.length === 0 && !error ? (
        <View style={styles.emptyState}>
          <View style={styles.emptyIcon}>
            <Camera color={colors.jiboCyanDeep} size={42} strokeWidth={1.9} />
          </View>
          <Text style={styles.emptyTitle}>No photos yet</Text>
          <Text style={styles.emptyBody}>
            Jibo will automatically capture moments and they'll appear here.
          </Text>
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={item => item.path}
          numColumns={COLS}
          columnWrapperStyle={styles.row}
          contentContainerStyle={styles.grid}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => load(true)}
              tintColor={colors.jiboCyan}
            />
          }
          renderItem={({item}) => <MediaCell item={item} />}
        />
      )}
    </SafeAreaView>
  );
}

function MediaCell({item}: {item: MediaItem}) {
  const {colors} = useTheme();
  const styles = useThemedStyles(makeStyles);
  const [imgError, setImgError] = useState(false);

  if (item.isEncrypted || imgError || !item.url) {
    return (
      <View style={[styles.cell, styles.cellPlaceholder]}>
        {item.isEncrypted ? (
          <Lock color={colors.ink4} size={24} strokeWidth={2} />
        ) : (
          <ImageIcon color={colors.ink4} size={24} strokeWidth={2} />
        )}
      </View>
    );
  }

  return (
    <Pressable style={styles.cell}>
      <Image
        source={{uri: item.url}}
        style={styles.cellImage}
        onError={() => setImgError(true)}
        resizeMode="cover"
      />
    </Pressable>
  );
}

const makeStyles = (colors: Palette) => StyleSheet.create({
  safe: {flex: 1, backgroundColor: colors.bg},
  center: {flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg},
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomColor: colors.line,
    borderBottomWidth: StyleSheet.hairlineWidth,
    backgroundColor: colors.surface,
  },
  headerLeft: {flexDirection: 'row', alignItems: 'center', gap: 8},
  headerTitle: {fontSize: 20, fontWeight: '700', color: colors.ink},
  headerCount: {fontSize: 13, color: colors.ink4},
  errorBanner: {
    backgroundColor: colors.dangerWash,
    borderColor: colors.danger,
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    margin: 16,
  },
  errorBannerText: {color: colors.danger, fontSize: 13},
  grid: {gap: GAP, padding: GAP},
  row: {gap: GAP},
  cell: {width: CELL, height: CELL, borderRadius: 4, overflow: 'hidden'},
  cellImage: {width: '100%', height: '100%'},
  cellPlaceholder: {
    backgroundColor: colors.surface2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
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
  emptyBody: {color: colors.ink3, fontSize: 14, textAlign: 'center', lineHeight: 20},
});
