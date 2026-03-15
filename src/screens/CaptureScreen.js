import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  Image,
  StatusBar,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import TextRecognition from '@react-native-ml-kit/text-recognition';
import { COLORS, SPACING, RADIUS } from '../constants/theme';
import { parseBusinessCardText } from '../utils/ocrParser';

const STEPS = {
  FRONT: 'front',
  BACK: 'back',
};

export default function CaptureScreen({ navigation }) {
  const [permission, requestPermission] = useCameraPermissions();
  const [step, setStep] = useState(STEPS.FRONT);
  const [frontPhoto, setFrontPhoto] = useState(null);
  const [backPhoto, setBackPhoto] = useState(null);
  const [processing, setProcessing] = useState(false);
  const cameraRef = useRef(null);

  // Auto-request camera permission
  useEffect(() => {
    if (permission && !permission.granted) {
      requestPermission();
    }
  }, [permission]);

  const takePicture = async () => {
    if (!cameraRef.current || processing) return;

    try {
      setProcessing(true);

      // Capture photo
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.85,
        base64: false,
        skipProcessing: false,
      });

      // Optimize image for OCR: resize to reasonable width, convert to JPEG
      const optimized = await manipulateAsync(
        photo.uri,
        [{ resize: { width: 1600 } }],
        { compress: 0.9, format: SaveFormat.JPEG }
      );

      if (step === STEPS.FRONT) {
        setFrontPhoto(optimized);
        setStep(STEPS.BACK);
      } else {
        setBackPhoto(optimized);
        await processAndNavigate(frontPhoto, optimized);
      }
    } catch (err) {
      console.error('Camera error:', err);
      Alert.alert('Error', 'Could not capture photo. Please try again.');
    } finally {
      setProcessing(false);
    }
  };

  const processAndNavigate = async (front, back) => {
    setProcessing(true);
    try {
      // Run OCR on both sides in parallel
      const [frontResult, backResult] = await Promise.all([
        TextRecognition.recognize(front.uri),
        TextRecognition.recognize(back.uri),
      ]);

      const frontText = frontResult.text || '';
      const backText = backResult.text || '';
      const combinedText = `${frontText}\n${backText}`;

      // Parse the raw OCR text into structured fields
      const parsedInfo = parseBusinessCardText(combinedText);

      navigation.replace('Review', {
        frontPhotoUri: front.uri,
        backPhotoUri: back.uri,
        parsedInfo,
        rawText: combinedText,
      });
    } catch (err) {
      console.error('OCR error:', err);
      // Still navigate to Review with empty parsed data so user can fill manually
      navigation.replace('Review', {
        frontPhotoUri: front.uri,
        backPhotoUri: back.uri,
        parsedInfo: {},
        rawText: '',
      });
    } finally {
      setProcessing(false);
    }
  };

  const retakeFront = () => {
    setFrontPhoto(null);
    setBackPhoto(null);
    setStep(STEPS.FRONT);
  };

  const skipBack = async () => {
    if (!frontPhoto) return;
    setProcessing(true);
    try {
      const frontResult = await TextRecognition.recognize(frontPhoto.uri);
      const frontText = frontResult.text || '';
      const parsedInfo = parseBusinessCardText(frontText);

      navigation.replace('Review', {
        frontPhotoUri: frontPhoto.uri,
        backPhotoUri: null,
        parsedInfo,
        rawText: frontText,
      });
    } catch (err) {
      navigation.replace('Review', {
        frontPhotoUri: frontPhoto.uri,
        backPhotoUri: null,
        parsedInfo: {},
        rawText: '',
      });
    } finally {
      setProcessing(false);
    }
  };

  // Loading / processing overlay
  if (processing) {
    return (
      <View style={styles.loadingContainer}>
        <StatusBar barStyle="light-content" backgroundColor="#000" />
        <ActivityIndicator size="large" color={COLORS.highlight} />
        <Text style={styles.loadingText}>
          {step === STEPS.BACK
            ? 'Analyzing business card...'
            : 'Processing photo...'}
        </Text>
      </View>
    );
  }

  // Permission not yet determined
  if (!permission) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.highlight} />
      </View>
    );
  }

  // Permission denied
  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.permissionContainer}>
        <Ionicons name="camera-outline" size={72} color={COLORS.textLight} />
        <Text style={styles.permissionTitle}>Camera Access Needed</Text>
        <Text style={styles.permissionText}>
          Please allow camera access to scan business cards.
        </Text>
        <TouchableOpacity style={styles.permissionBtn} onPress={requestPermission}>
          <Text style={styles.permissionBtnText}>Grant Permission</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  // Preview captured front photo, ready to take back
  if (step === STEPS.BACK && frontPhoto) {
    return (
      <View style={styles.previewContainer}>
        <StatusBar barStyle="light-content" backgroundColor="#000" />

        {/* Camera viewfinder for back side */}
        <CameraView ref={cameraRef} style={styles.camera} facing="back">
          {/* Overlay guide frame */}
          <View style={styles.overlay}>
            <View style={styles.topBar}>
              <TouchableOpacity onPress={retakeFront} style={styles.topBtn}>
                <Ionicons name="arrow-back" size={22} color="#fff" />
                <Text style={styles.topBtnText}>Retake Front</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.guideArea}>
              <View style={styles.guideFrame} />
              <Text style={styles.guideLabel}>
                📷 Now scan the BACK of the card
              </Text>
              <Text style={styles.guideSubLabel}>
                Position the card within the frame
              </Text>
            </View>

            {/* Thumbnail of front */}
            <View style={styles.bottomBar}>
              <View style={styles.thumbnailContainer}>
                <Image source={{ uri: frontPhoto.uri }} style={styles.thumbnail} />
                <View style={styles.thumbnailBadge}>
                  <Ionicons name="checkmark" size={12} color="#fff" />
                </View>
                <Text style={styles.thumbnailLabel}>Front ✓</Text>
              </View>

              <TouchableOpacity
                style={styles.captureBtn}
                onPress={takePicture}
                activeOpacity={0.85}
              >
                <View style={styles.captureBtnInner} />
              </TouchableOpacity>

              <TouchableOpacity style={styles.skipBtn} onPress={skipBack}>
                <Text style={styles.skipBtnText}>Skip Back</Text>
                <Ionicons name="chevron-forward" size={16} color={COLORS.highlight} />
              </TouchableOpacity>
            </View>
          </View>
        </CameraView>
      </View>
    );
  }

  // Default: capture front side
  return (
    <View style={styles.cameraContainer}>
      <StatusBar barStyle="light-content" backgroundColor="#000" />
      <CameraView ref={cameraRef} style={styles.camera} facing="back">
        <View style={styles.overlay}>
          {/* Top bar */}
          <View style={styles.topBar}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.topBtn}>
              <Ionicons name="close" size={26} color="#fff" />
            </TouchableOpacity>
            <Text style={styles.stepLabel}>Step 1 of 2</Text>
            <View style={{ width: 40 }} />
          </View>

          {/* Guide frame */}
          <View style={styles.guideArea}>
            <View style={styles.guideFrame} />
            <Text style={styles.guideLabel}>📷 Scan the FRONT of the card</Text>
            <Text style={styles.guideSubLabel}>
              Position the card flat within the frame
            </Text>
          </View>

          {/* Capture button */}
          <View style={styles.bottomBar}>
            <View style={{ width: 80 }} />
            <TouchableOpacity
              style={styles.captureBtn}
              onPress={takePicture}
              activeOpacity={0.85}
            >
              <View style={styles.captureBtnInner} />
            </TouchableOpacity>
            <View style={{ width: 80 }} />
          </View>
        </View>
      </CameraView>
    </View>
  );
}

const styles = StyleSheet.create({
  cameraContainer: {
    flex: 1,
    backgroundColor: '#000',
  },
  previewContainer: {
    flex: 1,
    backgroundColor: '#000',
  },
  camera: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'transparent',
    justifyContent: 'space-between',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 50,
    paddingHorizontal: SPACING.md,
  },
  topBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.45)',
    borderRadius: RADIUS.full,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  topBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 4,
  },
  stepLabel: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 14,
    fontWeight: '600',
    backgroundColor: 'rgba(0,0,0,0.4)',
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  guideArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
  },
  guideFrame: {
    width: '95%',
    aspectRatio: 1.75,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.8)',
    borderRadius: RADIUS.md,
    borderStyle: 'dashed',
    marginBottom: SPACING.md,
  },
  guideLabel: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  guideSubLabel: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 4,
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 50,
    paddingHorizontal: SPACING.xl,
  },
  captureBtn: {
    width: 74,
    height: 74,
    borderRadius: 37,
    borderWidth: 4,
    borderColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  captureBtnInner: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#fff',
  },
  thumbnailContainer: {
    alignItems: 'center',
    width: 80,
  },
  thumbnail: {
    width: 56,
    height: 38,
    borderRadius: RADIUS.sm,
    borderWidth: 2,
    borderColor: COLORS.success,
  },
  thumbnailBadge: {
    position: 'absolute',
    top: -4,
    right: 8,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: COLORS.success,
    justifyContent: 'center',
    alignItems: 'center',
  },
  thumbnailLabel: {
    color: COLORS.success,
    fontSize: 11,
    fontWeight: '600',
    marginTop: 4,
  },
  skipBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.45)',
    borderRadius: RADIUS.full,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.sm,
    width: 80,
    justifyContent: 'center',
  },
  skipBtnText: {
    color: COLORS.highlight,
    fontSize: 12,
    fontWeight: '600',
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#fff',
    fontSize: 16,
    marginTop: SPACING.md,
    fontWeight: '500',
  },
  permissionContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
  },
  permissionTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: SPACING.md,
  },
  permissionText: {
    fontSize: 15,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: SPACING.sm,
    lineHeight: 22,
  },
  permissionBtn: {
    marginTop: SPACING.lg,
    backgroundColor: COLORS.highlight,
    borderRadius: RADIUS.full,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
  },
  permissionBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
});
