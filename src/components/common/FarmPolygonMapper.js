import brand from '../../theme/brand';
import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert, Modal, ScrollView, Animated, Platform, StatusBar } from 'react-native';
import { SafeAreaView } from '../ui/SafeArea';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import PolygonMapMobile from '../FarmSatellitePreview';
import { calculatePolygonArea } from '../../utils/farmCalculations';

/** @param {{onPolygonUpdate:(points:any[])=>void,initialPolygon?:any[]}} props */
export default function FarmPolygonMapper({ onPolygonUpdate, initialPolygon = [] }) {
  const [isMapping, setIsMapping] = useState(false);
  const [polygonPoints, setPolygonPoints] = useState(initialPolygon);
  const [currentLocation, setCurrentLocation] = useState(null);
  const [pointFeedback, setPointFeedback] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [locationWatcher, setLocationWatcher] = useState(null);
  const [pulseAnim] = useState(new Animated.Value(1));

  useEffect(() => {
    onPolygonUpdate(polygonPoints);
  }, [polygonPoints]);

  useEffect(() => {
    return () => {
      if (locationWatcher) locationWatcher.remove();
    };
  }, [locationWatcher]);

  useEffect(() => {
    // Start pulse animation when mapping
    if (isMapping) {
      const pulse = () => {
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.2,
            duration: 1000,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
          }),
        ]).start(() => {
          if (isMapping) pulse();
        });
      };
      pulse();
    }
  }, [isMapping]);

  const requestLocationPermission = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Denied', 'Location permission is required for farm mapping');
      return false;
    }
    return true;
  };

  const startMapping = async () => {
    const hasPermission = await requestLocationPermission();
    if (!hasPermission) return;

    setIsMapping(true);
    setModalVisible(true);
    setPolygonPoints([]);
    
    // Start location tracking
    watchLocation();
  };

  const watchLocation = async () => {
    try {
      if (locationWatcher) {
        locationWatcher.remove();
        setLocationWatcher(null);
      }
      // Start continuous high-precision GPS tracking
      const watcher = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.BestForNavigation,
          timeInterval: 800,
          distanceInterval: 0,
        },
        (location) => {
          setCurrentLocation({
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
            accuracy: location.coords.accuracy,
          });
        }
      );
      
      setLocationWatcher(watcher);
    } catch (error) {
      console.error('Error setting up location watcher:', error);
      Alert.alert('Error', 'Failed to start location tracking');
    }
  };

  const stopLocationWatching = () => {
    if (locationWatcher) {
      locationWatcher.remove();
      setLocationWatcher(null);
    }
  };

  const commitPoint = (loc) => {
    const newPoint = {
      latitude: loc.latitude,
      longitude: loc.longitude,
      timestamp: new Date().toISOString(),
      accuracy: loc.accuracy,
    };
    setPolygonPoints(prev => [...prev, newPoint]);
    setPointFeedback(`Point ${polygonPoints.length + 1} added. GPS accuracy: ${Number.isFinite(loc.accuracy) ? loc.accuracy.toFixed(1) + ' m' : 'not available'}.`);
  };

  const addPoint = async () => {
    if (!currentLocation) {
      Alert.alert('Location not available', 'Please wait for GPS to get your location');
      return;
    }
    if (Number.isFinite(currentLocation.accuracy) && currentLocation.accuracy > 25) {
      Alert.alert(
        'Low GPS Accuracy',
        `Current GPS accuracy is ±${currentLocation.accuracy.toFixed(1)}m. Wait a few seconds outdoors for ≤ 15m accuracy, or record this point anyway?`,
        [
          { text: 'Wait for Better Fix', style: 'cancel' },
          { text: 'Record Anyway', onPress: () => commitPoint(currentLocation) },
        ]
      );
      return;
    }
    commitPoint(currentLocation);
  };

  const removeLastPoint = () => {
    if (polygonPoints.length > 0) {
      setPolygonPoints(prev => prev.slice(0, -1));
      setPointFeedback('Last point removed.');
    }
  };

  const finishMapping = () => {
    if (polygonPoints.length < 3) {
      Alert.alert(
        'Insufficient Points',
        'Please add at least 3 points to create a farm boundary',
        [{ text: 'OK' }]
      );
      return;
    }

    Alert.alert(
      'Complete Farm Mapping',
      `You have marked ${polygonPoints.length} boundary points. Do you want to finish mapping?`,
      [
        { text: 'Add More Points', style: 'cancel' },
        {
          text: 'Finish',
          onPress: () => {
            setIsMapping(false);
            setModalVisible(false);
            stopLocationWatching();
            Alert.alert('Success', 'Farm boundary mapping completed!');
          }
        }
      ]
    );
  };

  const cancelMapping = () => {
    Alert.alert(
      'Cancel Mapping',
      'Are you sure you want to cancel? All marked points will be lost.',
      [
        { text: 'Continue Mapping', style: 'cancel' },
        {
          text: 'Cancel',
          onPress: () => {
            setPolygonPoints([]);
            setIsMapping(false);
            setModalVisible(false);
            stopLocationWatching();
          }
        }
      ]
    );
  };

  const calculateArea = () => calculatePolygonArea(polygonPoints);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Farm boundary</Text>
        {pointFeedback ? <Text accessibilityLiveRegion="polite" style={styles.subtitle}>{pointFeedback}</Text> : null}
        <Text style={styles.subtitle}>
          {polygonPoints.length > 0 
            ? `${polygonPoints.length} points marked${polygonPoints.length >= 3 ? ` • Est. ${(calculateArea() / 10000).toFixed(2)} hectares` : ''}`
            : 'No boundary points marked'
          }
        </Text>
      </View>

      <TouchableOpacity accessibilityRole="button" hitSlop={12}
        style={styles.mapButton}
        onPress={startMapping}
      >
        <Ionicons name="map-outline" size={24} color={brand.colors.white} />
        <Text style={styles.mapButtonText}>
          {polygonPoints.length > 0 ? 'Update Farm Boundary' : 'Map Farm Boundary'}
        </Text>
      </TouchableOpacity>

      {polygonPoints.length > 0 && (
        <View style={styles.pointsList}>
          <Text style={styles.pointsTitle}>Boundary Points:</Text>
          {polygonPoints.slice(0, 3).map((point, index) => (
            <View key={index} style={styles.pointItem}>
              <Ionicons name="location" size={16} color={brand.colors.success} />
              <Text style={styles.pointText}>
                Point {index + 1}: {point.latitude.toFixed(6)}, {point.longitude.toFixed(6)}
              </Text>
            </View>
          ))}
          {polygonPoints.length > 3 && (
            <Text style={styles.morePoints}>
              +{polygonPoints.length - 3} more points
            </Text>
          )}
        </View>
      )}

      {/* Polygon Preview */}
      {polygonPoints.length >= 3 && (
        <View style={styles.polygonPreview}>
          <Text style={styles.previewTitle}>Farm Boundary Preview:</Text>
          <View style={styles.polygonMapContainer}>
            <PolygonMapMobile 
              polygonData={polygonPoints}
              height={260}
              showCoordinates={false}
            />
          </View>
        </View>
      )}

      {/* Mapping Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={cancelMapping}
      >
        <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity accessibilityRole="button" hitSlop={12} accessibilityLabel="Close" onPress={cancelMapping} style={styles.cancelButton}>
              <Ionicons name="close" size={24} color={brand.colors.error} />
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Farm Boundary Mapping</Text>
            <TouchableOpacity accessibilityRole="button" hitSlop={12} onPress={finishMapping} style={styles.finishButton}>
              <Text style={styles.finishText}>Finish</Text>
              <Ionicons name="checkmark" size={24} color={brand.colors.success} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            <View style={styles.instructionsCard}>
              <Ionicons name="information-circle" size={24} color={brand.colors.primary} />
              <View style={styles.instructionsText}>
                <Text style={styles.instructionsTitle}>How to map your farm:</Text>
                <Text style={styles.instructionsStep}>1. Walk to each corner of your farm</Text>
                <Text style={styles.instructionsStep}>2. Tap "Add Point" at each corner</Text>
                <Text style={styles.instructionsStep}>3. Add at least 3 points to create a boundary</Text>
                <Text style={styles.instructionsStep}>4. Tap "Finish" when done</Text>
              </View>
            </View>

            <View style={styles.statusCard}>
              <View style={styles.statusRow}>
                <Text style={styles.statusLabel}>Current Location:</Text>
                {currentLocation ? (
                  <View>
                    <Text style={styles.statusValue}>
                      {currentLocation.latitude.toFixed(6)}, {currentLocation.longitude.toFixed(6)}
                    </Text>
                    <Text style={styles.accuracyText}>
                      Accuracy: {currentLocation.accuracy?.toFixed(1)}m
                    </Text>
                  </View>
                ) : (
                  <Text style={styles.statusValue}>Getting location...</Text>
                )}
              </View>
              
              <View style={styles.statusRow}>
                <Text style={styles.statusLabel}>Points Marked:</Text>
                <Text style={styles.statusValue}>{polygonPoints.length}</Text>
              </View>
              
              {polygonPoints.length >= 3 && (
                <View style={styles.statusRow}>
                  <Text style={styles.statusLabel}>Estimated Area:</Text>
                  <Text style={styles.statusValue}>
                    {(calculateArea() / 10000).toFixed(2)} hectares
                  </Text>
                </View>
              )}
            </View>

            <View style={styles.actionButtons}>
              <Animated.View style={{ transform: [{ scale: isMapping ? pulseAnim : 1 }] }}>
                <TouchableOpacity accessibilityRole="button" hitSlop={12}
                  style={[styles.actionButton, styles.addPointButton]}
                  onPress={addPoint}
                  disabled={!currentLocation}
                >
                  <Ionicons name="add-circle" size={24} color={brand.colors.white} />
                  <Text style={styles.actionButtonText}>Add Point</Text>
                </TouchableOpacity>
              </Animated.View>

              <TouchableOpacity accessibilityRole="button" hitSlop={12}
                style={[styles.actionButton, styles.removePointButton]}
                onPress={removeLastPoint}
                disabled={polygonPoints.length === 0}
              >
                <Ionicons name="remove-circle" size={24} color={brand.colors.white} />
                <Text style={styles.actionButtonText}>Remove Last</Text>
              </TouchableOpacity>

              <TouchableOpacity accessibilityRole="button" hitSlop={12}
                style={[styles.actionButton, styles.refreshButton]}
                onPress={watchLocation}
              >
                <Ionicons name="refresh" size={24} color={brand.colors.white} />
                <Text style={styles.actionButtonText}>Refresh GPS</Text>
              </TouchableOpacity>
            </View>

            {polygonPoints.length >= 3 && (
              <View style={{ width: '100%', marginBottom: 16 }}>
                <Text style={styles.pointsListTitle}>Live Boundary Preview:</Text>
                <PolygonMapMobile polygonData={polygonPoints} height={240} showCoordinates={false} />
              </View>
            )}

            {polygonPoints.length > 0 && (
              <View style={styles.pointsListModal}>
                <Text style={styles.pointsListTitle}>Marked Points:</Text>
                {polygonPoints.map((point, index) => (
                  <View key={index} style={styles.pointItemModal}>
                    <Text style={styles.pointNumber}>{index + 1}</Text>
                    <View style={styles.pointDetails}>
                      <Text style={styles.pointCoords}>
                        {point.latitude.toFixed(6)}, {point.longitude.toFixed(6)}
                      </Text>
                      <Text style={styles.pointTime}>
                        {new Date(point.timestamp).toLocaleTimeString()}
                      </Text>
                    </View>
                    <Text style={styles.pointAccuracy}>
                      ±{point.accuracy?.toFixed(1)}m
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: 8,
    width: '100%',
    alignSelf: 'stretch',
  },
  header: {
    marginBottom: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: brand.colors.text,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: brand.colors.darkGray,
  },
  mapButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: brand.colors.primary,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginBottom: 12,
  },
  mapButtonText: {
    color: brand.colors.white,
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  pointsList: {
    backgroundColor: '#f3f4f6',
    padding: 12,
    borderRadius: 8,
  },
  pointsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: brand.colors.text,
    marginBottom: 8,
  },
  pointItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  pointText: {
    fontSize: 13,
    color: brand.colors.darkGray,
    marginLeft: 4,
    fontFamily: 'monospace',
  },
  morePoints: {
    fontSize: 13,
    color: brand.colors.gray,
    fontStyle: 'italic',
    marginTop: 4,
  },
  polygonPreview: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: brand.colors.lightGray,
  },
  previewTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: brand.colors.text,
    marginBottom: 12,
  },
  polygonMapContainer: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: brand.colors.white,
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    marginTop: 8,
    borderBottomWidth: 1,
    borderBottomColor: brand.colors.lightGray,
    backgroundColor: brand.colors.white,
  },
  cancelButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 4,
    minWidth: 80,
  },
  cancelText: {
    color: brand.colors.error,
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 4,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: brand.colors.text,
  },
  finishButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 4,
    minWidth: 80,
    justifyContent: 'flex-end',
  },
  finishText: {
    color: brand.colors.success,
    fontSize: 16,
    fontWeight: '600',
    marginRight: 4,
  },
  modalContent: {
    flex: 1,
    padding: 20,
  },
  instructionsCard: {
    flexDirection: 'row',
    backgroundColor: brand.colors.infoSoft,
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
  },
  instructionsText: {
    flex: 1,
    marginLeft: 12,
  },
  instructionsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e40af',
    marginBottom: 8,
  },
  instructionsStep: {
    fontSize: 14,
    color: '#1e40af',
    marginBottom: 4,
  },
  statusCard: {
    backgroundColor: brand.colors.offWhite,
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  statusLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: brand.colors.text,
    flex: 1,
  },
  statusValue: {
    fontSize: 14,
    color: brand.colors.text,
    fontFamily: 'monospace',
    textAlign: 'right',
    flex: 1,
  },
  accuracyText: {
    fontSize: 13,
    color: brand.colors.darkGray,
    textAlign: 'right',
    marginTop: 2,
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    flex: 1,
    marginHorizontal: 4,
    justifyContent: 'center',
  },
  addPointButton: {
    backgroundColor: brand.colors.success,
  },
  removePointButton: {
    backgroundColor: brand.colors.error,
  },
  refreshButton: {
    backgroundColor: brand.colors.darkGray,
  },
  actionButtonText: {
    color: brand.colors.white,
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 4,
  },
  pointsListModal: {
    backgroundColor: brand.colors.offWhite,
    padding: 16,
    borderRadius: 12,
  },
  pointsListTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: brand.colors.text,
    marginBottom: 12,
  },
  pointItemModal: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: brand.colors.white,
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  pointNumber: {
    fontSize: 16,
    fontWeight: 'bold',
    color: brand.colors.primary,
    width: 24,
  },
  pointDetails: {
    flex: 1,
    marginLeft: 12,
  },
  pointCoords: {
    fontSize: 14,
    color: brand.colors.text,
    fontFamily: 'monospace',
  },
  pointTime: {
    fontSize: 13,
    color: brand.colors.darkGray,
    marginTop: 2,
  },
  pointAccuracy: {
    fontSize: 13,
    color: brand.colors.gray,
  },
});
