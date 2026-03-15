import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, RADIUS } from '../constants/theme';

export default function BusinessCardItem({ card, onPress, onDelete }) {
  const initials = card.name
    ? card.name
        .split(' ')
        .slice(0, 2)
        .map((w) => w.charAt(0).toUpperCase())
        .join('')
    : '?';

  const formatDate = (iso) => {
    if (!iso) return '';
    return new Date(iso).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.82}>
      {/* Avatar / Photo */}
      <View style={styles.avatarWrap}>
        {card.frontPhotoUri ? (
          <Image source={{ uri: card.frontPhotoUri }} style={styles.avatarPhoto} />
        ) : (
          <View style={styles.avatarPlaceholder}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
        )}
      </View>

      {/* Info */}
      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={1}>
          {card.name || 'Unknown'}
        </Text>
        {card.position ? (
          <Text style={styles.position} numberOfLines={1}>
            {card.position}
          </Text>
        ) : null}
        {card.affiliation ? (
          <View style={styles.companyRow}>
            <Ionicons name="business-outline" size={11} color={COLORS.textLight} />
            <Text style={styles.company} numberOfLines={1}>
              {card.affiliation}
            </Text>
          </View>
        ) : null}
        <View style={styles.metaRow}>
          <Ionicons name="time-outline" size={11} color={COLORS.textLight} />
          <Text style={styles.metaText}>{formatDate(card.savedAt)}</Text>
          {card.location?.address && (
            <>
              <Text style={styles.metaDot}>·</Text>
              <Ionicons name="location-outline" size={11} color={COLORS.textLight} />
              <Text style={styles.metaText} numberOfLines={1}>
                {card.location.address.split(',')[0]}
              </Text>
            </>
          )}
        </View>
      </View>

      {/* Delete */}
      <TouchableOpacity style={styles.deleteBtn} onPress={onDelete} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
        <Ionicons name="trash-outline" size={18} color={COLORS.textLight} />
      </TouchableOpacity>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.cardBg,
    borderRadius: RADIUS.md,
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    marginTop: SPACING.sm,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 6,
    elevation: 3,
  },
  avatarWrap: {
    marginRight: SPACING.md,
  },
  avatarPhoto: {
    width: 52,
    height: 36,
    borderRadius: RADIUS.sm,
    resizeMode: 'cover',
  },
  avatarPlaceholder: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  info: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  position: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  companyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 3,
  },
  company: {
    fontSize: 12,
    color: COLORS.textLight,
    marginLeft: 3,
    flex: 1,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  metaText: {
    fontSize: 11,
    color: COLORS.textLight,
    marginLeft: 2,
    flexShrink: 1,
  },
  metaDot: {
    fontSize: 11,
    color: COLORS.textLight,
    marginHorizontal: 3,
  },
  deleteBtn: {
    padding: SPACING.xs,
    marginLeft: SPACING.sm,
  },
});
