import React, { useState, useEffect, useRef } from 'react';
import { Modal, View, StyleSheet, TouchableOpacity, Text, Platform, StatusBar, useWindowDimensions, ActivityIndicator } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { ImageZoom, ImageZoomRef, ZOOM_TYPE } from '@likashefqet/react-native-image-zoom';
import { getOptimizedImageUrl } from '../utils/images';
import { Theme } from '../theme';
import { X, ChevronLeft, ChevronRight } from 'lucide-react-native';

interface ImageModalProps {
  visible: boolean;
  onClose: () => void;
  urls: string[];
  initialIndex: number;
  title?: string;
  netWt?: string | number;
  grossWt?: string | number;
}

const ImageModal: React.FC<ImageModalProps> = ({ visible, onClose, urls, initialIndex, title, netWt, grossWt }) => {
  const windowDimensions = useWindowDimensions();
  const screenWidth = Platform.OS === 'web' && typeof window !== 'undefined'
    ? window.innerWidth
    : windowDimensions.width;
  const screenHeight = Platform.OS === 'web' && typeof window !== 'undefined'
    ? window.innerHeight
    : windowDimensions.height;

  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [showUI, setShowUI] = useState(true);
  const [isImageLoading, setIsImageLoading] = useState(true);
  const zoomRef = useRef<ImageZoomRef>(null);

  const urlsKey = (urls || []).join('|');
  const safeIndex = urls && urls.length > 0 ? Math.min(Math.max(0, currentIndex), urls.length - 1) : 0;
  const currentUrl = urls && urls.length > 0 ? urls[safeIndex] : '';
  const fullImageUrl = currentUrl
    ? getOptimizedImageUrl(currentUrl, {
        width: 1200,
        quality: 90,
        format: 'origin',
      })
    : '';

  // Sync index and reset UI on visibility, initialIndex, or gallery change
  useEffect(() => {
    setCurrentIndex(initialIndex);
    setShowUI(true);
    setIsImageLoading(true);
    zoomRef.current?.reset();
  }, [initialIndex, visible, urlsKey]);

  // Reliable image load tracking on web (including cached images) + safety timeout
  useEffect(() => {
    if (!visible || !fullImageUrl) return;
    let cancelled = false;
    setIsImageLoading(true);

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const img = new window.Image();
      img.onload = () => {
        if (!cancelled) setIsImageLoading(false);
      };
      img.onerror = () => {
        if (!cancelled) setIsImageLoading(false);
      };
      img.src = fullImageUrl;
      if (img.complete) {
        setIsImageLoading(false);
      }
    }

    const fallbackTimer = setTimeout(() => {
      if (!cancelled) setIsImageLoading(false);
    }, 5000);

    return () => {
      cancelled = true;
      clearTimeout(fallbackTimer);
    };
  }, [visible, fullImageUrl]);

  // Desktop web keyboard support: Escape to close, Left/Right arrows to navigate
  useEffect(() => {
    if (Platform.OS !== 'web' || !visible || typeof window === 'undefined') return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (safeIndex < urls.length - 1) {
          setIsImageLoading(true);
          setCurrentIndex(safeIndex + 1);
          setShowUI(true);
          zoomRef.current?.reset();
        }
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (safeIndex > 0) {
          setIsImageLoading(true);
          setCurrentIndex(safeIndex - 1);
          setShowUI(true);
          zoomRef.current?.reset();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [visible, safeIndex, urls?.length, onClose]);

  // Desktop web wheel support
  useEffect(() => {
    if (Platform.OS === 'web' && visible) {
      let currentScaleVal = 1;
      const handleWheel = (e: WheelEvent) => {
        if (e.ctrlKey) {
          e.preventDefault();
          const delta = -e.deltaY;
          const zoomStep = 0.02;
          currentScaleVal = Math.max(1, Math.min(5, currentScaleVal + delta * zoomStep));
          zoomRef.current?.zoom({
            scale: currentScaleVal,
            x: e.clientX,
            y: e.clientY,
          });
          setShowUI(currentScaleVal <= 1.1);
        }
      };

      document.addEventListener('wheel', handleWheel, { passive: false });
      return () => {
        document.removeEventListener('wheel', handleWheel);
      };
    }
  }, [visible]);

  if (!visible || !urls || urls.length === 0) return null;

  const handleNext = () => {
    if (safeIndex < urls.length - 1) {
      setIsImageLoading(true);
      setCurrentIndex(safeIndex + 1);
      setShowUI(true);
      zoomRef.current?.reset();
    }
  };

  const handlePrev = () => {
    if (safeIndex > 0) {
      setIsImageLoading(true);
      setCurrentIndex(safeIndex - 1);
      setShowUI(true);
      zoomRef.current?.reset();
    }
  };

  return (
    <Modal
      visible={visible}
      transparent={false}
      animationType="fade"
      onRequestClose={onClose}
    >
      <StatusBar barStyle="light-content" />
      <GestureHandlerRootView style={styles.root}>
        <View style={styles.container}>
          {/* Close Button Overlay */}
          <TouchableOpacity style={styles.closeButtonOverlay} onPress={onClose} activeOpacity={0.8}>
            <X size={26} color="#fff" />
          </TouchableOpacity>

          {/* Counter Overlay */}
          {showUI && (
            <View style={styles.counterOverlay}>
              <Text style={styles.counterText}>{safeIndex + 1} / {urls.length}</Text>
            </View>
          )}

          {/* Main Zoomable Image View */}
          <View style={styles.imageContainer}>
            {/* Previous Photo Button */}
            {urls.length > 1 && showUI && (
              <TouchableOpacity
                style={[styles.navButton, styles.leftButton, safeIndex === 0 && styles.disabledButton]}
                onPress={handlePrev}
                disabled={safeIndex === 0}
                activeOpacity={0.7}
              >
                <ChevronLeft size={32} color={safeIndex === 0 ? '#555' : '#fff'} />
              </TouchableOpacity>
            )}

            {isImageLoading && (
              <View pointerEvents="none" style={{ position: 'absolute', zIndex: 5, alignItems: 'center', justifyContent: 'center' }}>
                <ActivityIndicator size="large" color="#ffffff" />
              </View>
            )}

            <ImageZoom
              key={fullImageUrl}
              ref={zoomRef}
              uri={fullImageUrl}
              minScale={1}
              maxScale={5}
              doubleTapScale={2.5}
              isDoubleTapEnabled={true}
              isSingleTapEnabled={true}
              isPinchEnabled={true}
              isPanEnabled={true}
              onLoadStart={Platform.OS === 'web' ? undefined : () => setIsImageLoading(true)}
              onLoad={() => setIsImageLoading(false)}
              onLoadEnd={() => setIsImageLoading(false)}
              onError={() => setIsImageLoading(false)}
              onDoubleTap={(zoomType) => {
                setShowUI(zoomType === ZOOM_TYPE.ZOOM_OUT);
              }}
              onSingleTap={() => {
                setShowUI((prev) => !prev);
              }}
              style={{ width: screenWidth, height: screenHeight }}
              resizeMode="contain"
            />

            {/* Next Photo Button */}
            {urls.length > 1 && showUI && (
              <TouchableOpacity
                style={[styles.navButton, styles.rightButton, safeIndex === urls.length - 1 && styles.disabledButton]}
                onPress={handleNext}
                disabled={safeIndex === urls.length - 1}
                activeOpacity={0.7}
              >
                <ChevronRight size={32} color={safeIndex === urls.length - 1 ? '#555' : '#fff'} />
              </TouchableOpacity>
            )}
          </View>

          {/* Product Title and Details Overlay */}
          {title && showUI && (
            <View style={styles.titleOverlay}>
              <Text style={styles.titleText}>{title}</Text>
              {(netWt !== undefined || grossWt !== undefined) && (
                <View style={styles.weightRow}>
                  {netWt !== undefined && (
                    <View style={styles.weightBadge}>
                      <Text style={styles.weightLabel}>NET:</Text>
                      <Text style={styles.weightValue}>{netWt}g</Text>
                    </View>
                  )}
                  {grossWt !== undefined && (
                    <View style={styles.weightBadge}>
                      <Text style={styles.weightLabel}>GROSS:</Text>
                      <Text style={styles.weightValue}>{grossWt}g</Text>
                    </View>
                  )}
                </View>
              )}
            </View>
          )}
        </View>
      </GestureHandlerRootView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    width: '100%',
    height: '100%',
    ...Platform.select({
      web: {
        position: 'fixed' as any,
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        width: '100vw' as any,
        height: '100vh' as any,
        zIndex: 99999,
      }
    })
  },
  container: {
    flex: 1,
    width: '100%',
    height: '100%',
    backgroundColor: '#000',
    position: 'relative',
    overflow: 'hidden',
  },
  closeButtonOverlay: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 60 : 30,
    right: 20,
    zIndex: 100,
    padding: 10,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 25,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  counterOverlay: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 65 : 35,
    left: 20,
    zIndex: 100,
    backgroundColor: 'rgba(0,0,0,0.4)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 15,
  },
  counterText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#fff',
  },
  imageContainer: {
    flex: 1,
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  navButton: {
    position: 'absolute',
    zIndex: 50,
    backgroundColor: 'rgba(0,0,0,0.45)',
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  leftButton: {
    left: 14,
  },
  rightButton: {
    right: 14,
  },
  disabledButton: {
    opacity: 0,
  },
  titleOverlay: {
    position: 'absolute',
    bottom: 35,
    alignSelf: 'center',
    backgroundColor: 'rgba(0,0,0,0.75)',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
    maxWidth: '85%',
    alignItems: 'center',
    zIndex: 40,
  },
  titleText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 6,
  },
  weightRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 2,
  },
  weightBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 6,
  },
  weightLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: Theme.colors.primary,
  },
  weightValue: {
    fontSize: 13,
    fontWeight: '800',
    color: '#fff',
  },
});

export default ImageModal;
