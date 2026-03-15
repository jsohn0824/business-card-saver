import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Image,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { COLORS, SPACING, RADIUS } from '../constants/theme';
import { saveCard } from '../utils/storage';

const FIELDS = [
  { key: 'name',        label: 'Full Name',      icon: 'person-outline',       placeholder: 'e.g. Jane Smith' },
  { key: 'position',    label: 'Job Title',       icon: 'briefcase-outline',    placeholder: 'e.g. Senior Engineer' },
  { key: 'affiliation', label: 'Company',         icon: 'business-outline',     placeholder: 'e.g. Acme Corp' },
  { key: 'department',  label: 'Department',      icon: 'layers-outline',       placeholder: 'e.g. R&D' },
  { key: 'email',       label: 'Email',           icon: 'mail-outline',         placeholder: 'e.g. jane@acme.com' },
  { key: 'phone',       label: 'Phone',           icon: 'call-outline',         placeholder: 'e.g. +1 555 000 1234' },
  { key: 'website',     label: 'Website',         icon: 'globe-outline',        placeholder: 'e.g. acme.com' },
  { key: 'address',     label: 'Address',         icon: 'location-outline',     placeholder: 'e.g. 123 Main St, Seoul' },
];

export default function ReviewScreen({ route, navigation }) {
  const { frontPhotoUri, backPhotoUri, parsedInfo, rawText } = route.params;

  const [fields, setFields] = useState({
    name:        parsedInfo.name        || '',
    position:    parsedInfo.position    || '',
    affiliation: parsedInfo.affiliation || '',
    department:  parsedInfo.department  || '',
    email:       parsedInfo.email       || '',
    phone:       parsedInfo.phone       || '',
    website:     parsedInfo.website     || '',
    address:     parsedInfo.address     || '',
  });
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [locationStatus, setLocationStatus] = useState('idle'); // idle | fetching | ok | denied
  const [locationData, setLocationData] = useState(null);
  const [showRawText, setShowRawText] = useState(false);
  const [activePhoto, setActivePhoto] = useState('front'); // front | back

  // Fetch location on mount
  useEffect(() => {
    fetchLocation();
  }, []);

  const fetchLocation = async () => {
    setLocationStatus('fetching');
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setLocationStatus('denied');
        return;
      }
      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      // Reverse geocode for human-readable address
      const [geo] = await Location.reverseGeocodeAsync({
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
      });
      setLocationData({
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
        address: geo
          ? [geo.name, geo.street, geo.city, geo.region, geo.country]
              .filter(Boolean)
              .join(', ')
          : null,
      });
      setLocationStatus('ok');
    } catch (err) {
      console.error('Location error:', err);
      setLocationStatus('denied');
    }
  };

  const updateField = (key, value) => {
    setFields((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    if (!fields.name.trim() && !fields.affiliation.trim()) {
      Alert.alert(
        'Missing Info',
        'Please fill in at least a name or company before saving.',
        [{ text: 'OK' }]
      );
      return;
    }

    setSaving(true);
    try {
      const card = {
        ...fields,
        notes,
        frontPhotoUri,
        backPhotoUri,
        rawText,
        savedAt: new Date().toISOString(),
        location: locationData,
      };

      const saved = await saveCard(card);
      navigation.replace('CardDetail', { cardId: saved.id, isNew: true });
    } catch (err) {
      console.error('Save error:', err);
      Alert.alert('Error', 'Could not save the card. Please try again.');
      setSaving(false);
    }
  };

  const locationLine = () => {
    if (locationStatus === 'fetching') return '📍 Detecting location...';
    if (locationStatus === 'denied')   return '📍 Location unavailable';
    if (locationStatus === 'ok' && locationData?.address)
      return `📍 ${locationData.address}`;
    return '📍 Location ready';
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* ─── Photo Previews ─── */}
        <View style={styles.photosRow}>
          <TouchableOpacity
            style={[styles.photoCard, activePhoto === 'front' && styles.photoCardActive]}
            onPress={() => setActivePhoto('front')}
          >
            {frontPhotoUri ? (
              <Image source={{ uri: frontPhotoUri }} style={styles.photoThumb} />
            ) : (
              <Ionicons name="image-outline" size={32} color={COLORS.textLight} />
            )}
            <Text style={styles.photoLabel}>Front</Text>
          </TouchableOpacity>

          {backPhotoUri ? (
            <TouchableOpacity
              style={[styles.photoCard, activePhoto === 'back' && styles.photoCardActive]}
              onPress={() => setActivePhoto('back')}
            >
              <Image source={{ uri: backPhotoUri }} style={styles.photoThumb} />
              <Text style={styles.photoLabel}>Back</Text>
            </TouchableOpacity>
          ) : (
            <View style={[styles.photoCard, styles.photoCardEmpty]}>
              <Ionicons name="card-outline" size={28} color={COLORS.textLight} />
              <Text style={styles.photoLabel}>No Back</Text>
            </View>
          )}
        </View>

        {/* ─── Full Preview ─── */}
        {(frontPhotoUri || backPhotoUri) && (
          <Image
            source={{
              uri: activePhoto === 'front' ? frontPhotoUri : backPhotoUri || frontPhotoUri,
            }}
            style={styles.photoFull}
            resizeMode="contain"
          />
        )}

        {/* ─── Extracted Fields ─── */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Extracted Information</Text>
            <Text style={styles.sectionHint}>Tap any field to edit</Text>
          </View>

          {FIELDS.map((field) => (
            <View key={field.key} style={styles.fieldRow}>
              <View style={styles.fieldIconWrap}>
                <Ionicons name={field.icon} size={18} color={COLORS.accent} />
              </View>
              <View style={styles.fieldBody}>
                <Text style={styles.fieldLabel}>{field.label}</Text>
                <TextInput
                  style={[
                    styles.fieldInput,
                    !fields[field.key] && styles.fieldInputEmpty,
                  ]}
                  value={fields[field.key]}
                  onChangeText={(v) => updateField(field.key, v)}
                  placeholder={field.placeholder}
                  placeholderTextColor={COLORS.textLight}
                  autoCapitalize={field.key === 'email' || field.key === 'website' ? 'none' : 'words'}
                  keyboardType={
                    field.key === 'email'
                      ? 'email-address'
                      : field.key === 'phone'
                      ? 'phone-pad'
                      : 'default'
                  }
                  multiline={field.key === 'address'}
                />
              </View>
            </View>
          ))}
        </View>

        {/* ─── Notes ─── */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Notes</Text>
            <Text style={styles.sectionHint}>Where you met, context, follow-ups</Text>
          </View>
          <TextInput
            style={styles.notesInput}
            value={notes}
            onChangeText={setNotes}
            placeholder="Add any notes about this person or your meeting..."
            placeholderTextColor={COLORS.textLight}
            multiline
            textAlignVertical="top"
          />
        </View>

        {/* ─── Save Metadata Preview ─── */}
        <View style={styles.metaCard}>
          <Ionicons name="time-outline" size={16} color={COLORS.textSecondary} />
          <Text style={styles.metaText}>
            🕐 Saved at {new Date().toLocaleString()}
          </Text>
        </View>
        <View style={[styles.metaCard, { marginTop: 6 }]}>
          <Ionicons
            name={locationStatus === 'ok' ? 'location' : 'location-outline'}
            size={16}
            color={locationStatus === 'ok' ? COLORS.highlight : COLORS.textSecondary}
          />
          <Text style={styles.metaText}>{locationLine()}</Text>
          {locationStatus === 'denied' && (
            <TouchableOpacity onPress={fetchLocation} style={styles.retryBtn}>
              <Text style={styles.retryBtnText}>Retry</Text>
            </TouchableOpacity>
          )}
          {locationStatus === 'fetching' && (
            <ActivityIndicator size="small" color={COLORS.highlight} style={{ marginLeft: 8 }} />
          )}
        </View>

        {/* ─── Raw OCR Toggle ─── */}
        {rawText ? (
          <TouchableOpacity
            style={styles.rawToggle}
            onPress={() => setShowRawText(!showRawText)}
          >
            <Ionicons
              name={showRawText ? 'chevron-up' : 'chevron-down'}
              size={16}
              color={COLORS.textSecondary}
            />
            <Text style={styles.rawToggleText}>
              {showRawText ? 'Hide' : 'Show'} raw OCR text
            </Text>
          </TouchableOpacity>
        ) : null}
        {showRawText && rawText ? (
          <View style={styles.rawTextBox}>
            <Text style={styles.rawText}>{rawText}</Text>
          </View>
        ) : null}

        {/* ─── Save Button ─── */}
        <TouchableOpacity
          style={[styles.saveBtn, saving && styles.saveBtnDisabled]}
          onPress={handleSave}
          disabled={saving}
          activeOpacity={0.85}
        >
          {saving ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Ionicons name="save-outline" size={20} color="#fff" />
              <Text style={styles.saveBtnText}>Save Business Card</Text>
            </>
          )}
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    paddingBottom: SPACING.xxl,
  },
  photosRow: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.md,
    gap: SPACING.sm,
  },
  photoCard: {
    flex: 1,
    backgroundColor: COLORS.cardBg,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.sm,
    borderWidth: 2,
    borderColor: 'transparent',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  photoCardActive: {
    borderColor: COLORS.highlight,
  },
  photoCardEmpty: {
    opacity: 0.5,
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
  section: {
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
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  sectionHint: {
    fontSize: 11,
    color: COLORS.textLight,
    fontStyle: 'italic',
  },
  fieldRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingBottom: SPACING.sm,
  },
  fieldIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: `${COLORS.accent}15`,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.sm,
    marginTop: 4,
  },
  fieldBody: {
    flex: 1,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textLight,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  fieldInput: {
    fontSize: 15,
    color: COLORS.text,
    paddingVertical: 4,
    minHeight: 28,
  },
  fieldInputEmpty: {
    color: COLORS.textLight,
    fontStyle: 'italic',
  },
  notesInput: {
    fontSize: 15,
    color: COLORS.text,
    minHeight: 90,
    paddingTop: SPACING.sm,
    lineHeight: 22,
  },
  metaCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.cardBg,
    marginHorizontal: SPACING.md,
    marginTop: SPACING.sm,
    borderRadius: RADIUS.sm,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  metaText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginLeft: SPACING.sm,
    flex: 1,
  },
  retryBtn: {
    backgroundColor: `${COLORS.highlight}20`,
    borderRadius: RADIUS.full,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
  },
  retryBtnText: {
    color: COLORS.highlight,
    fontSize: 12,
    fontWeight: '600',
  },
  rawToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: SPACING.md,
  },
  rawToggleText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginLeft: 4,
  },
  rawTextBox: {
    backgroundColor: '#f0f0f0',
    marginHorizontal: SPACING.md,
    marginTop: SPACING.sm,
    borderRadius: RADIUS.sm,
    padding: SPACING.md,
  },
  rawText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 18,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.highlight,
    marginHorizontal: SPACING.md,
    marginTop: SPACING.lg,
    borderRadius: RADIUS.full,
    paddingVertical: SPACING.md + 2,
    shadowColor: COLORS.highlight,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
  },
  saveBtnDisabled: {
    opacity: 0.6,
  },
  saveBtnText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '700',
    marginLeft: SPACING.sm,
  },
});
