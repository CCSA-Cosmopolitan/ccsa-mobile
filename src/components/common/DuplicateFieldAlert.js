import brand from '../../theme/brand';
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function DuplicateFieldAlert({ 
  visible, 
  fieldName, 
  fieldValue, 
  existingRecord,
  onViewRecord,
  onIgnore,
  onCancel 
}) {
  if (!visible) return null;

  const handleViewRecord = () => {
    Alert.alert(
      'Existing Record Found',
      `A ${fieldName} record already exists with this ${fieldValue}.\n\nDetails:\n- Name: ${existingRecord?.name || 'N/A'}\n- Created: ${existingRecord?.createdAt || 'N/A'}\n- Status: ${existingRecord?.status || 'Active'}`,
      [
        { text: 'Cancel', style: 'cancel', onPress: onCancel },
        { text: 'Continue Anyway', onPress: onIgnore },
        { text: 'View Full Record', onPress: onViewRecord },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.alertBox}>
        <View style={styles.iconContainer}>
          <Ionicons name="warning" size={24} color={brand.colors.warning} />
        </View>
        
        <View style={styles.contentContainer}>
          <Text style={styles.title}>Duplicate {fieldName} Detected</Text>
          <Text style={styles.message}>
            A record with this {fieldName.toLowerCase()} already exists in the system.
          </Text>
          <Text style={styles.fieldValue}>{fieldValue}</Text>
        </View>
        
        <View style={styles.buttonContainer}>
          <TouchableOpacity accessibilityRole="button" hitSlop={12} style={styles.viewButton} onPress={handleViewRecord}>
            <Ionicons name="eye-outline" size={16} color={brand.colors.info} />
            <Text style={styles.viewButtonText}>View Details</Text>
          </TouchableOpacity>
          
          <TouchableOpacity accessibilityRole="button" hitSlop={12} style={styles.ignoreButton} onPress={onIgnore}>
            <Text style={styles.ignoreButtonText}>Continue Anyway</Text>
          </TouchableOpacity>
          
          <TouchableOpacity accessibilityRole="button" hitSlop={12} style={styles.cancelButton} onPress={onCancel}>
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  alertBox: {
    backgroundColor: brand.colors.white,
    borderRadius: 12,
    padding: 20,
    margin: 20,
    maxWidth: 350,
    width: '90%',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  iconContainer: {
    alignItems: 'center',
    marginBottom: 16,
  },
  contentContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: brand.colors.text,
    marginBottom: 8,
    textAlign: 'center',
  },
  message: {
    fontSize: 14,
    color: brand.colors.darkGray,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 8,
  },
  fieldValue: {
    fontSize: 16,
    fontWeight: '600',
    color: brand.colors.warning,
    textAlign: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: brand.colors.warningSoft,
    borderRadius: 6,
  },
  buttonContainer: {
    gap: 8,
  },
  viewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: brand.colors.infoSoft,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: brand.colors.info,
    gap: 6,
  },
  viewButtonText: {
    color: brand.colors.info,
    fontSize: 14,
    fontWeight: '600',
  },
  ignoreButton: {
    backgroundColor: brand.colors.warning,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  ignoreButtonText: {
    color: brand.colors.white,
    fontSize: 14,
    fontWeight: '600',
  },
  cancelButton: {
    backgroundColor: '#f3f4f6',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: brand.colors.lightGray,
  },
  cancelButtonText: {
    color: brand.colors.darkGray,
    fontSize: 14,
    fontWeight: '500',
  },
});
