import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Image,
  TouchableOpacity,
  Alert,
  Linking,
  Platform,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, SPACING, RADIUS } from '../constants/theme';
import { getCard, deleteCard } from '../utils/storage';

const ROW_FIELDS = [
  { key: 'position',    label: 'Job Title',   icon: 'briefcase-outline' },
  { key: 'department',  label: 'Department',  icon: 'layers-outline' },
  { key: 'email',       label: 'Email',       icon: 'mail-outline',       action: 'email' },
  { key: 'phone',       label: 'Phone',       icon: 'call-outline',       action: 'phone' },
  { key: 'website',     label: 'Website',     icon: 'globe-outline',      action: 'url' },
  { key: 'address',     label: 'Address',     icon: 'location-outline',   action: 'map' },
];

export default function CardDetailScreen({ route, navigation }) {
  const { cardId, isNew } = route.params;
  const [card, setCard] = useState(null);
  const [activePhoto, setActivePhoto] = useState('front');

  useFocusEffect(
    useCallback(() => {
      loadCard();
      if (isNew) {
        // Show a brief success banner
        navigation.setOptions({ title: '✅ Card Saved!' });
        setTimeout(() => navigation.setOptions({ title: 'Card Details' }), 2000);
      }
    }, [cardId])
  );

  const loadCard = async () => {
    const c = await getCard(cardId);
    setCard(c);
  };

  const handleAction = (type, value) => {
    if (!value) return;
    switch (type) {
      case 'email':
        Linking.openURL(`mailto:${value}`);
        break;
      case 'phone':
        Linking.openURL(`tel:${value}`);
        break;
      case 'url': {
        const url = value.startsWith('http') ? value : `https://${value}`;
        Linking.openURL(url);
        break;
      }
      case 'map': {
        const q = encodeURIComponent(value);
        const url =
          Platform.OS === 'ios'
            ? `maps://maps.apple.com/?q=${q}`
            : `geo:0,0?q=${q}`;
        Linking.openURL(url);
        break;
      }
    }
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Card',
      `Delete ${card?.name || 'this card'}? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await deleteCard(cardId);
            navigation.popToTop();
          },
        },
      ]
    );
  };

  const formatDate = (iso) => {
    if (!iso) return 'Unknown';
    return new Date(iso).toLocaleString(undefined, {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (!card) {
    return (
      <View style={styles.loadingContainer}>
        <Ionicons name="hourglass-outline" size={40} color={COLORS.textLight} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* ─── Header Card ─── */}
        <View style={styles.heroCard}>
          <View style={styles.heroAvatar}>
            <Text style={styles.heroAvatarText}>
              {card.name ? card.name.charAt(0).toUpperCase() : '?'}
            </Text>
          </View>
          <Text style={styles.heroName}>{card.name || 'Unknown Name'}</Text>
          {card.position ? (
            <Text style={styles.heroPosition}>{card.position}</Text>
          ) : null}
          {card.affiliation ? (
            <View style={styles.heroBadge}>
              <Ionicons name="business-outline" size={13} color={COLORS.accent} />
              <Text style={styles.heroBadgeText}>{card.affiliation}</Text>
            </View>
          ) : null}
        </View>

        {/* ─── Photo Previews ─── */}
        <View style={styles.photosRow}>
          {card.frontPhotoUri && (
            <TouchableOpacity
              style={[styles.photoBtn, activePhoto === 'front' && styles.photoBtnActive]}
              onPress={() => setActivePhoto('front')}
            >
              <Image source={{ uri: card.frontPhotoUri }} style={styles.photoThumb} />
              <Text style={styles.photoLabel}>Front</Text>
            </TouchableOpacity>
          )}
          {card.backPhotoUri && (
            <TouchableOpacity
              style={[styles.photoBtn, activePhoto === 'back' && styles.photoBtnActive]}
              onPress={() => setActivePhoto('back')}
            >
              <Image source={{ uri: card.backPhotoUri }} style={styles.photoThumb} />
              <Text style={styles.photoLabel}>Back</Text>
            </TouchableOpacity>
          )}
        </View>

        {(card.frontPhotoUri || card.backPhotoUri) && (
          <Image
            source={{
              uri:
                activePhoto === 'front'
                  ? card.frontPhotoUri
                  : card.backPhotoUri || card.frontPhotoUri,
            }}
            style={styles.photoFull}
            resizeMode="contain"
          />
        )}

        {/* ─── Contact Fields ─── */}
        <View style={styles.infoCard}>
          <Text style={styles.cardSectionTitle}>Contact Info</Text>
          {ROW_FIELDS.map((field) => {
            const value = card[field.key];
            if (!value) return null;
            return (
              <TouchableOpacity
                key={field.key}
                style={styles.infoRow}
                onPress={() => field.action && handleAction(field.action, value)}
                activeOpacity={field.action ? 0.7 : 1}
              >
                <View style={styles.infoIconWrap}>
                  <Ionicons name={field.icon} size={18} color={COLORS.accent} />
                </View>
                <View style={styles.infoBody}>
                  <Text style={styles.infoLabel}>{field.label}</Text>
                  <Text
                    style={[
                      styles.infoValue,
                      field.action && styles.infoValueLink,
                    ]}
                  >
                    {value}
                  </Text>
                </View>
                {field.action && (
                  <Ionicons
                    name="chevron-forward"
                    size={16}
                    color={COLORS.textLight}
                  />
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        {/* ─── Notes ─── */}
        {card.notes ? (
          <View style={styles.infoCard}>
            <Text style={styles.cardSectionTitle}>Notes</Text>
            <Text style={styles.notesText}>{card.notes}</Text>
          </View>
        ) : null}

        {/* ─── Save Metadata ─── */}
        <View style={styles.infoCard}>
          <Text style={styles.cardSectionTitle}>Saved Info</Text>
          <View style={styles.metaRow}>
            <Ionicons name="time-outline" size={16} color={COLORS.textSecondary} />
            <Text style={styles.metaText}>{formatDate(card.savedAt)}</Text>
          </View>
          {card.location?.address && (
            <View style={styles.metaRow}>
              <Ionicons name="location-outline" size={16} color={COLORS.textSecondary} />
              <Text style={styles.metaText}>{card.location.address}</Text>
            </View>
          )}
          {card.location?.latitude && !card.location?.address && (
            <View style={styles.metaRow}>
              <Ionicons name="location-outline" size={16} color={COLORS.textSecondary} />
              <Text style={styles.metaText}>
                {card.location.latitude.toFixed(5)}, {card.location.longitude.toFixed(5)}
              </Text>
            </View>
          )}
        </View>

        {/* ─── Delete Button ─── */}
        <TouchableOpacity
          style={styles.deleteBtn}
          onPress={handleDelete}
          activeOpacity={0.8}
        >
          <Ionicons name="trash-outline" size={18} color={COLORS.highlight} />
          <Text style={styles.deleteBtnText}>Delete This Card</Text>
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    paddingBottom: SPACING.xl,
  },
  heroCard: {
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    paddingTop: SPACING.xl,
    paddingBottom: SPACING.lg,
    paddingHorizontal: SPACING.md,
  },
  heroAvatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: COLORS.highlight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 4,
  },
  heroAvatarText: {
    fontSize: 30,
    fontWeight: '800',
    color: '#fff',
  },
  heroName: {
    fontSize: 24,
    fontWeight: '800',
    color: '#fff',
    textAlign: 'center',
  },
  heroPosition: {
    fontSize: 15,
    color: 'rgba(255,255,255,0.75)',
    marginTop: 4,
    textAlign: 'center',
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: RADIUS.full,
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
    marginTop: SPACING.sm,
  },
  heroBadgeText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 5,
  },
  photosRow: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.md,
    gap: SPACING.sm,
  },
  photoBtn: {
    flex: 1,
    backgroundColor: COLORS.cardBg,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    borderWidth: 2,
    borderColor: 'transparent',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.07,
    shadowRadius: 3,
    elevation: 2,
  },
  photoBtnActive: {
    borderColor: COLORS.highlight,
  },
  photoThumb: {
    width: '100%',
    height: 70,
    borderRadius: RADIUS.sm,
    resizeMode: 'cover',
  },
  photoLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  photoFull: {
    width: '94%',
    height: 180,
    alignSelf: 'center',
    marginTop: SPACING.sm,
    borderRadius: RADIUS.md,
    backgroundColor: '#000',
  },
  infoCard: {
    backgroundColor: COLORS.cardBg,
    marginHorizontal: SPACING.md,
    marginTop: SPACING.md,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.sm,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  cardSectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textLight,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: SPACING.sm,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  infoIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: `${COLORS.accent}12`,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.sm,
  },
  infoBody: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 11,
    color: COLORS.textLight,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  infoValue: {
    fontSize: 15,
    color: COLORS.text,
    marginTop: 1,
    fontWeight: '500',
  },
  infoValueLink: {
    color: COLORS.accent,
  },
  notesText: {
    fontSize: 15,
    color: COLORS.text,
    lineHeight: 22,
    paddingBottom: SPACING.sm,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: SPACING.sm,
  },
  metaText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginLeft: SPACING.sm,
    flex: 1,
    lineHeight: 19,
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: SPACING.md,
    marginTop: SPACING.lg,
    borderWidth: 1.5,
    borderColor: COLORS.highlight,
    borderRadius: RADIUS.full,
    paddingVertical: SPACING.md,
  },
  deleteBtnText: {
    color: COLORS.highlight,
    fontSize: 15,
    fontWeight: '700',
    marginLeft: SPACING.sm,
  },
});
