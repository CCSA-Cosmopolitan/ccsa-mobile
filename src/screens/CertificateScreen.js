import { registrationDocument, certificateVerificationUrl } from '../utils/registrationDocument';
import brand from '../theme/brand';
import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ScrollView, Platform, Linking } from 'react-native';
import { SafeAreaView } from '../components/ui/SafeArea';
import { Ionicons } from '@expo/vector-icons';
import QRCode from 'react-native-qrcode-svg';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as Print from 'expo-print';
import { useFarmerStore } from '../store/farmerStore';
import LoadingScreen from './LoadingScreen';
import PolygonMapMobile from '../components/FarmSatellitePreview';
import API_CONFIG from '../config/api';

export default function CertificateScreen({ navigation, route }) {
  const [nin, setNin] = useState('');
  const [farmer, setFarmer] = useState(route?.params?.farmer || null);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(!!route?.params?.farmer);
  const { getFarmerByNin } = useFarmerStore();

  // Set NIN if farmer data is passed from navigation
  useEffect(() => {
    if (route?.params?.farmer) {
      setNin(route.params.farmer.nin);
      setFarmer(route.params.farmer);
      setHasSearched(true);
    }
  }, [route?.params?.farmer]);

  const searchFarmerByNin = async () => {
    if (!nin.trim() || nin.trim().length !== 11) {
      Alert.alert('Invalid NIN', 'Please enter a valid 11-digit NIN');
      return;
    }

    try {
      setLoading(true);
      setHasSearched(true);
      const foundFarmer = await getFarmerByNin(nin.trim());
      setFarmer(foundFarmer);
      
      if (!foundFarmer) {
        Alert.alert('Farmer Not Found', 'No farmer found with this NIN');
      }
    } catch (error) {
      Alert.alert('Search Error', 'Failed to search for farmer');
    } finally {
      setLoading(false);
    }
  };

  const generateCertificate = async () => {
    if (!farmer) return;

    try {
      setLoading(true);
      
      // Generate HTML content for the certificate
      const htmlContent = generateCertificateHTML(farmer);
      
      // Use expo-print for both iOS and Android
      await generatePDFWithExpo(htmlContent, farmer.nin);
    } catch (error) {
      console.error('Certificate generation error:', error);
      Alert.alert('Error', 'Failed to generate certificate. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const generatePDFWithExpo = async (htmlContent, nin) => {
    try {
      // Use expo-print for proper PDF generation
      const { uri } = await Print.printToFileAsync({
        html: htmlContent,
        base64: false,
        width: 595,
        height: 842,
        orientation: Print.Orientation.portrait,
        margins: {
          left: 36,   // 0.5 inch margins
          top: 36,
          right: 36,
          bottom: 36,
        },
      });
      
      // Move to a permanent location
      const fileName = `farmer_certificate_${nin}.pdf`;
      const newUri = FileSystem.documentDirectory + fileName;
      await FileSystem.moveAsync({
        from: uri,
        to: newUri,
      });
      
      Alert.alert(
        'Certificate Generated',
        'Registration record PDF has been created. Certificate issuance and validity must be checked in FIMS.',
        [
          {
            text: 'View/Share',
            onPress: () => Sharing.shareAsync(newUri)
          },
          { text: 'OK' }
        ]
      );
    } catch (error) {
      throw error;
    }
  };

  const viewPDF = async (filePath) => {
    try {
      if (Platform.OS === 'android') {
        // On Android, try to open with default PDF viewer
        await Linking.openURL(`file://${filePath}`);
      } else {
        // On iOS, use sharing
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(filePath);
        }
      }
    } catch (error) {
      Alert.alert('Error', 'Unable to open PDF file');
    }
  };

  const sharePDF = async (filePath) => {
    try {
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(filePath);
      } else {
        Alert.alert('Error', 'Sharing is not available on this device');
      }
    } catch (error) {
      Alert.alert('Error', 'Unable to share PDF file');
    }
  };

  // Generate certificate verification URL (matching backend format)
  const generateVerificationUrl = farmer => certificateVerificationUrl(farmer, API_CONFIG.BASE_URL);

  const generatePolygonSVG = (polygonData) => {
    if (!polygonData) return '';
    
    try {
      let coordinates = [];
      
      // Handle different polygon data formats
      if (typeof polygonData === 'string') {
        const parsed = JSON.parse(polygonData);
        coordinates = extractCoordinatesFromData(parsed);
      } else if (typeof polygonData === 'object') {
        coordinates = extractCoordinatesFromData(polygonData);
      }

      if (coordinates.length === 0) return '';

      // Calculate bounds
      const lats = coordinates.map(coord => coord[1]);
      const lngs = coordinates.map(coord => coord[0]);
      
      const minLat = Math.min(...lats);
      const maxLat = Math.max(...lats);
      const minLng = Math.min(...lngs);
      const maxLng = Math.max(...lngs);

      // Convert to SVG coordinates
      const width = 200;
      const height = 150;
      const padding = 10;
      const svgWidth = width - padding * 2;
      const svgHeight = height - padding * 2;
      
      const latRange = maxLat - minLat || 0.001;
      const lngRange = maxLng - minLng || 0.001;
      
      const points = coordinates.map(([lng, lat]) => {
        const x = padding + ((lng - minLng) / lngRange) * svgWidth;
        const y = padding + ((maxLat - lat) / latRange) * svgHeight;
        return `${x},${y}`;
      });

      const polygonPoints = points.join(' ');
      
      return `
        <div style="margin-top: 10px;">
          <div style="font-size: 10px; font-weight: 600; margin-bottom: 5px; color: #1a202c;">Farm Polygon:</div>
          <svg width="${width}" height="${height}" style="border: 1px solid #e2e8f0; border-radius: 4px; background: #f8fafc;">
            <defs>
              <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
                <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#e5e7eb" stroke-width="0.5" opacity="0.5"/>
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid)" />
            <polygon points="${polygonPoints}" fill="rgba(34, 197, 94, 0.2)" stroke="#22c55e" stroke-width="1.5"/>
            ${coordinates.map(([lng, lat], index) => {
              const x = padding + ((lng - minLng) / lngRange) * svgWidth;
              const y = padding + ((maxLat - lat) / latRange) * svgHeight;
              return `<circle cx="${x}" cy="${y}" r="2" fill="#22c55e" stroke="white" stroke-width="1"/>`;
            }).join('')}
            <text x="${width - 30}" y="15" font-size="8" fill="#374151" font-weight="bold">N</text>
            <path d="M ${width - 30} 20 L ${width - 27} 25 L ${width - 30} 30 L ${width - 33} 25 Z" fill="#ef4444"/>
          </svg>
          <div style="font-size: 8px; color: #6b7280; margin-top: 3px;">
            Points: ${coordinates.length} | Bounds: ${minLat.toFixed(4)}°, ${minLng.toFixed(4)}° to ${maxLat.toFixed(4)}°, ${maxLng.toFixed(4)}°
          </div>
        </div>
      `;
    } catch (error) {
      console.error('Error generating polygon SVG:', error);
      return '';
    }
  };

  const extractCoordinatesFromData = (data) => {
    // Handle GeoJSON format
    if (data && data.type === 'Polygon' && data.coordinates) {
      return data.coordinates[0]; // First ring of the polygon
    }
    
    // Handle GeoJSON Feature
    if (data && data.geometry && data.geometry.type === 'Polygon') {
      return data.geometry.coordinates[0];
    }
    
    // Handle array of coordinate arrays
    if (Array.isArray(data) && data.length > 0) {
      if (Array.isArray(data[0]) && data[0].length >= 2) {
        return data;
      }
    }
    
    // Handle coordinates property
    if (data && data.coordinates) {
      return extractCoordinatesFromData(data.coordinates);
    }
    
    return [];
  };

  const generateCertificateHTML = farmer => registrationDocument(farmer, API_CONFIG.BASE_URL, generatePolygonSVG(farmer.farmInfo?.farmPolygon || farmer.farms?.[0]?.farmPolygon));

  const clearSearch = () => {
    setNin('');
    setFarmer(null);
    setHasSearched(false);
  };

  if (loading) {
    return <LoadingScreen message="Processing..." />;
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <View style={styles.header}>
          <Ionicons name="document-text-outline" size={48} color={brand.colors.primary} />
          <Text style={styles.title}>Generate Certificate</Text>
          <Text style={styles.subtitle}>
            {farmer ? 'Certificate ready for generation' : 'Search farmer by NIN to generate certificate'}
          </Text>
        </View>

        {/* Search Section */}
        <View style={styles.searchSection}>
          <Text style={styles.searchLabel}>National Identification Number (NIN)</Text>
          <View style={styles.searchContainer}>
            <View style={styles.searchInputContainer}>
              <Ionicons name="card-outline" size={20} color={brand.colors.gray} style={styles.searchIcon} />
              <TextInput
                style={styles.searchInput}
                placeholder="Enter 11-digit NIN"
                value={nin}
                onChangeText={setNin}
                keyboardType="numeric"
                maxLength={11}
                returnKeyType="search"
                onSubmitEditing={searchFarmerByNin}
              />
              {nin.length > 0 && (
                <TouchableOpacity accessibilityRole="button" hitSlop={12} accessibilityLabel="Clear search"
                  style={styles.clearButton}
                  onPress={clearSearch}
                >
                  <Ionicons name="close-circle" size={20} color={brand.colors.gray} />
                </TouchableOpacity>
              )}
            </View>
            
            <TouchableOpacity accessibilityRole="button" hitSlop={12}
              style={[styles.searchButton, nin.length !== 11 && styles.searchButtonDisabled]}
              onPress={searchFarmerByNin}
              disabled={nin.length !== 11}
            >
              <Ionicons name="search" size={20} color={brand.colors.white} />
              <Text style={styles.searchButtonText}>Search</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Results Section */}
        {hasSearched && (
          <View style={styles.resultsSection}>
            {farmer ? (
              <View style={styles.farmerCard}>
                <View style={styles.cardHeader}>
                  <View style={styles.avatarContainer}>
                    <Text style={styles.avatarText}>
                      {farmer.firstName?.[0] || '?'}{farmer.lastName?.[0] || '?'}
                    </Text>
                  </View>
                  <View style={styles.farmerInfo}>
                    <Text style={styles.farmerName}>
                      {farmer.firstName} {farmer.middleName || ''} {farmer.lastName}
                    </Text>
                    <Text style={styles.farmerDetails}>
                      NIN: {farmer.nin}
                    </Text>
                    <Text style={styles.farmerDetails}>
                      Phone: {farmer.phone}
                    </Text>
                    {farmer.email && (
                      <Text style={styles.farmerDetails}>
                        Email: {farmer.email}
                      </Text>
                    )}
                  </View>
                </View>

                {/* QR Code Section */}
                <View style={styles.qrSection}>
                  <Text style={styles.qrTitle}>Public certificate verification</Text>
                  <View style={styles.qrContainer}>
                    <QRCode
                      value={generateVerificationUrl(farmer)}
                      size={120}
                      color={brand.colors.text}
                      backgroundColor={brand.colors.white}
                    />
                  </View>
                  <Text style={styles.qrDescription}>
                    An issued reference can be checked online. A QR code does not itself verify identity.
                  </Text>
                </View>

                {/* Farmer Details */}
                <View style={styles.detailsSection}>
                  <Text style={styles.sectionTitle}>Personal Information</Text>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Date of Birth:</Text>
                    <Text style={styles.detailValue}>{farmer.dateOfBirth || 'N/A'}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Gender:</Text>
                    <Text style={styles.detailValue}>{farmer.gender || 'N/A'}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Marital Status:</Text>
                    <Text style={styles.detailValue}>{farmer.maritalStatus || 'N/A'}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Employment Status:</Text>
                    <Text style={styles.detailValue}>{farmer.employmentStatus || 'N/A'}</Text>
                  </View>

                  <Text style={styles.sectionTitle}>Contact Information</Text>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Address:</Text>
                    <Text style={styles.detailValue}>{farmer.address || 'N/A'}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>State:</Text>
                    <Text style={styles.detailValue}>{farmer.state || 'N/A'}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>LGA:</Text>
                    <Text style={styles.detailValue}>{farmer.lga || 'N/A'}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Ward:</Text>
                    <Text style={styles.detailValue}>{farmer.ward || 'N/A'}</Text>
                  </View>

                  <Text style={styles.sectionTitle}>Banking Information</Text>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Bank:</Text>
                    <Text style={styles.detailValue}>{farmer.bankName || 'N/A'}</Text>
                  </View>
                  {farmer.accountName && (
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Account Name:</Text>
                      <Text style={styles.detailValue}>{farmer.accountName}</Text>
                    </View>
                  )}
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Account Number:</Text>
                    <Text style={styles.detailValue}>{farmer.accountNumber || 'N/A'}</Text>
                  </View>
                  {farmer.bvn && (
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>BVN:</Text>
                      <Text style={styles.detailValue}>{farmer.bvn}</Text>
                    </View>
                  )}

                  {farmer.farmInfo && (
                    <>
                      <Text style={styles.sectionTitle}>Farm Information</Text>
                      {farmer.farmInfo.farmLocation && (
                        <View style={styles.detailRow}>
                          <Text style={styles.detailLabel}>Farm Location:</Text>
                          <Text style={styles.detailValue}>{farmer.farmInfo.farmLocation}</Text>
                        </View>
                      )}
                      {farmer.farmInfo.farmSize && (
                        <View style={styles.detailRow}>
                          <Text style={styles.detailLabel}>Farm Size:</Text>
                          <Text style={styles.detailValue}>{farmer.farmInfo.farmSize}</Text>
                        </View>
                      )}
                      {farmer.farmInfo.primaryCrop && (
                        <View style={styles.detailRow}>
                          <Text style={styles.detailLabel}>Primary Crop:</Text>
                          <Text style={styles.detailValue}>{farmer.farmInfo.primaryCrop}</Text>
                        </View>
                      )}
                    </>
                  )}

                  {/* Farm Polygon Visualization */}
                  {(farmer.farms && farmer.farms.length > 0 && farmer.farms[0].farmPolygon) && (
                    <>
                      <Text style={styles.sectionTitle}>Farm Polygon</Text>
                      <View style={{ marginVertical: 16 }}>
                        <PolygonMapMobile 
                          polygonData={farmer.farms[0].farmPolygon}
                          height={200}
                          showCoordinates={true}
                        />
                      </View>
                    </>
                  )}

                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Registration Date:</Text>
                    <Text style={styles.detailValue}>
                      {new Date(farmer.createdAt).toLocaleDateString()}
                    </Text>
                  </View>
                </View>

                {/* Generate Certificate Button */}
                <TouchableOpacity accessibilityRole="button" hitSlop={12}
                  style={styles.generateButton}
                  onPress={generateCertificate}
                >
                  <Ionicons name="document-text" size={20} color={brand.colors.white} />
                  <Text style={styles.generateButtonText}>Generate PDF Certificate</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.notFoundCard}>
                <Ionicons name="alert-circle-outline" size={64} color={brand.colors.warning} />
                <Text style={styles.notFoundTitle}>Farmer Not Found</Text>
                <Text style={styles.notFoundDescription}>
                  No farmer registered with NIN: {nin}
                </Text>
                <Text style={styles.notFoundHint}>
                  Please verify the NIN and try again
                </Text>
              </View>
            )}
          </View>
        )}

        {/* Instructions */}
        {!hasSearched && (
          <View style={styles.instructionsSection}>
            <View style={styles.instructionItem}>
              <Ionicons name="search-outline" size={24} color={brand.colors.primary} />
              <Text style={styles.instructionText}>
                Enter the farmer's 11-digit NIN to search for their record
              </Text>
            </View>
            <View style={styles.instructionItem}>
              <Ionicons name="document-text-outline" size={24} color={brand.colors.primary} />
              <Text style={styles.instructionText}>
                Review farmer details and generate PDF certificate
              </Text>
            </View>
            <View style={styles.instructionItem}>
              <Ionicons name="qr-code-outline" size={24} color={brand.colors.primary} />
              <Text style={styles.instructionText}>
                Certificate includes QR code for verification
              </Text>
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: brand.colors.offWhite,
  },
  scrollContent: {
    padding: 24,
    paddingBottom: 100,
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: brand.colors.text,
    marginTop: 16,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: brand.colors.darkGray,
    textAlign: 'center',
  },
  searchSection: {
    backgroundColor: brand.colors.white,
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  searchLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: brand.colors.text,
    marginBottom: 12,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  searchInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
    borderRadius: 12,
    paddingHorizontal: 16,
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 14,
    fontSize: 16,
    color: brand.colors.text,
    letterSpacing: 1,
  },
  clearButton: {
    padding: 4,
  },
  searchButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: brand.colors.primary,
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
  },
  searchButtonDisabled: {
    backgroundColor: brand.colors.gray,
  },
  searchButtonText: {
    color: brand.colors.white,
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  resultsSection: {
    marginBottom: 24,
  },
  farmerCard: {
    backgroundColor: brand.colors.white,
    borderRadius: 16,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  avatarContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: brand.colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  avatarText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: brand.colors.white,
  },
  farmerInfo: {
    flex: 1,
  },
  farmerName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: brand.colors.text,
    marginBottom: 4,
  },
  farmerDetails: {
    fontSize: 14,
    color: brand.colors.darkGray,
    marginBottom: 2,
  },
  qrSection: {
    alignItems: 'center',
    marginBottom: 24,
    paddingVertical: 20,
    backgroundColor: brand.colors.offWhite,
    borderRadius: 12,
  },
  qrTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: brand.colors.text,
    marginBottom: 16,
  },
  qrContainer: {
    padding: 16,
    backgroundColor: brand.colors.white,
    borderRadius: 12,
    marginBottom: 12,
  },
  qrDescription: {
    fontSize: 14,
    color: brand.colors.darkGray,
    textAlign: 'center',
  },
  detailsSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: brand.colors.text,
    marginTop: 20,
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: brand.colors.lightGray,
  },
  detailRow: {
    flexDirection: 'row',
    marginBottom: 8,
    alignItems: 'flex-start',
  },
  detailLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: brand.colors.darkGray,
    width: 120,
    marginRight: 12,
  },
  detailValue: {
    fontSize: 14,
    color: brand.colors.text,
    flex: 1,
  },
  generateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: brand.colors.success,
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
  },
  generateButtonText: {
    color: brand.colors.white,
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 8,
  },
  notFoundCard: {
    backgroundColor: brand.colors.white,
    borderRadius: 16,
    padding: 40,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  notFoundTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: brand.colors.text,
    marginTop: 16,
    marginBottom: 8,
  },
  notFoundDescription: {
    fontSize: 16,
    color: brand.colors.darkGray,
    textAlign: 'center',
    marginBottom: 8,
  },
  notFoundHint: {
    fontSize: 14,
    color: brand.colors.gray,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  instructionsSection: {
    backgroundColor: brand.colors.infoSoft,
    borderRadius: 16,
    padding: 20,
  },
  instructionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  instructionText: {
    fontSize: 16,
    color: '#1e40af',
    marginLeft: 12,
    flex: 1,
    lineHeight: 22,
  },
});
