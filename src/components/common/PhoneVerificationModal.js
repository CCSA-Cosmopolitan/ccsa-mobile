import brand from '../../theme/brand';
import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import PhoneVerificationService from '../../services/phoneVerificationService';

// Create an instance of the phone verification service
const phoneVerificationService = new PhoneVerificationService();

export default function PhoneVerificationModal({ 
  visible, 
  phoneNumber, 
  onVerificationComplete, 
  onCancel,
  onSkip,
}) {
  const [step, setStep] = useState('send'); // 'send' or 'verify'
  const [verificationCode, setVerificationCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [verificationId, setVerificationId] = useState(null);
  const [otpAttempts, setOtpAttempts] = useState(0);
  const canSkip = Boolean(onSkip) && otpAttempts >= 3;
  
  const codeInputs = useRef([]);
  const countdownInterval = useRef(null);

  useEffect(() => {
    if (countdown > 0) {
      countdownInterval.current = setInterval(() => {
        setCountdown(prev => prev - 1);
      }, 1000);
    } else if (countdownInterval.current) {
      clearInterval(countdownInterval.current);
    }

    return () => {
      if (countdownInterval.current) {
        clearInterval(countdownInterval.current);
      }
    };
  }, [countdown]);

  useEffect(() => {
    setOtpAttempts(0);
  }, [phoneNumber]);

  useEffect(() => {
    // Reset state when modal opens
    if (visible) {
      setStep('send');
      setVerificationCode('');
      setCountdown(0);
      setVerificationId(null);
    }
  }, [visible]);

  const handleSendCode = async () => {
    if (!phoneNumber) {
      Alert.alert('Error', 'Phone number is required');
      return;
    }

    // Validate phone number format
    if (!phoneVerificationService.isValidNigerianPhoneNumber(phoneNumber)) {
      Alert.alert(
        'Invalid Phone Number', 
        'Please enter a valid Nigerian phone number (e.g., 08012345678)'
      );
      return;
    }

    const nextAttempts = otpAttempts + 1;
    setOtpAttempts(nextAttempts);
    try {
      setLoading(true);
      
      const id = await phoneVerificationService.sendVerificationCode(phoneNumber);
      setVerificationId(id);
      setStep('verify');
      setCountdown(60); // 60 second countdown
      
      Alert.alert(
        'Code Sent', 
        `A verification code has been sent to ${phoneVerificationService.formatPhoneNumber(phoneNumber)}`
      );
    } catch (error) {
      console.error('Send code error:', error);
      if (onSkip && nextAttempts >= 3) {
        Alert.alert(
          'Failed to Send Code',
          (error.message || 'Failed to send verification code') + '\n\n3 OTP attempts reached. You may now skip phone verification for this record.',
          [
            { text: 'Retry', onPress: handleSendCode },
            { 
              text: 'Skip Verification', 
              onPress: () => {
                phoneVerificationService.clearVerification();
                onSkip();
              }
            },
            { text: 'Cancel', style: 'cancel' }
          ]
        );
      } else {
        Alert.alert(
          'Failed to Send Code',
          (error.message || 'Failed to send verification code') + `\n\nAttempt ${nextAttempts} of 3. Please retry.`,
          [
            { text: 'Retry', onPress: handleSendCode },
            { text: 'Cancel', style: 'cancel' }
          ]
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyCode = async () => {
    if (verificationCode.length !== 6) {
      Alert.alert('Error', 'Please enter the complete 6-digit code');
      return;
    }

    try {
      setLoading(true);
      
      const isValid = await phoneVerificationService.verifyCode(verificationCode);
      
      if (isValid) {
        Alert.alert(
          'Verification Successful', 
          'Your phone number has been verified!',
          [
            {
              text: 'OK',
              onPress: () => {
                phoneVerificationService.clearVerification();
                onVerificationComplete(phoneNumber);
              }
            }
          ]
        );
      }
    } catch (error) {
      console.error('Verify code error:', error);
      if (canSkip) {
        Alert.alert(
          'Verification Failed',
          (error.message || 'Invalid verification code') + '\n\nYou can try again or skip phone verification.',
          [
            { text: 'Try Again', style: 'cancel' },
            { 
              text: 'Skip Verification', 
              onPress: () => {
                phoneVerificationService.clearVerification();
                onSkip();
              }
            }
          ]
        );
      } else {
        Alert.alert('Verification Failed', error.message || 'Invalid verification code');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    if (countdown > 0) return;
    
    setVerificationCode('');
    // Clear the input fields
    codeInputs.current.forEach(input => input?.clear());
    
    await handleSendCode();
  };

  const handleCodeChange = (text, index) => {
    const newCode = verificationCode.split('');
    newCode[index] = text;
    const updatedCode = newCode.join('');
    
    setVerificationCode(updatedCode);
    
    // Auto-focus next input
    if (text && index < 5) {
      codeInputs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (key, index) => {
    // Handle backspace
    if (key === 'Backspace' && !verificationCode[index] && index > 0) {
      codeInputs.current[index - 1]?.focus();
    }
  };

  const renderSendStep = () => (
    <View style={styles.stepContainer}>
      <View style={styles.iconContainer}>
        <Ionicons name="phone-portrait-outline" size={48} color={brand.colors.primary} />
      </View>
      
      <Text style={styles.title}>Verify Phone Number</Text>
      <Text style={styles.description}>
        We'll send a verification code to confirm this phone number
      </Text>
      
      <View style={styles.phoneDisplay}>
        <Ionicons name="call-outline" size={20} color={brand.colors.darkGray} />
        <Text style={styles.phoneNumber}>
          {phoneVerificationService.formatPhoneNumber(phoneNumber)}
        </Text>
      </View>
      
      <View style={styles.buttonContainer}>
        <TouchableOpacity accessibilityRole="button" hitSlop={12}
          style={styles.primaryButton}
          onPress={handleSendCode}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color={brand.colors.white} />
          ) : (
            <>
              <Ionicons name="paper-plane-outline" size={20} color={brand.colors.white} />
              <Text style={styles.primaryButtonText}>Send Code</Text>
            </>
          )}
        </TouchableOpacity>
        
        <TouchableOpacity accessibilityRole="button" hitSlop={12} style={styles.secondaryButton} onPress={onCancel}>
          <Text style={styles.secondaryButtonText}>Cancel</Text>
        </TouchableOpacity>

        {canSkip ? (
          <TouchableOpacity accessibilityRole="button" hitSlop={12}
            style={styles.skipButton}
            onPress={() => {
              phoneVerificationService.clearVerification();
              onSkip();
            }}
          >
            <Text style={styles.skipButtonText}>Skip Verification for Now</Text>
          </TouchableOpacity>
        ) : onSkip ? (
          <Text style={{ textAlign: 'center', fontSize: 12, color: brand.colors.gray, marginTop: 8 }}>
            OTP attempts: {otpAttempts}/3 (Skip unlocks after 3 attempts without OTP)
          </Text>
        ) : null}
      </View>
    </View>
  );

  const renderVerifyStep = () => (
    <View style={styles.stepContainer}>
      <View style={styles.iconContainer}>
        <Ionicons name="shield-checkmark-outline" size={48} color={brand.colors.success} />
      </View>
      
      <Text style={styles.title}>Enter Verification Code</Text>
      <Text style={styles.description}>
        Enter the 6-digit code sent to{'\n'}
        {phoneVerificationService.formatPhoneNumber(phoneNumber)}
      </Text>
      
      <View style={styles.codeInputContainer}>
        {[0, 1, 2, 3, 4, 5].map((index) => (
          <TextInput
            key={index}
            ref={(ref) => (codeInputs.current[index] = ref)}
            style={styles.codeInput}
            value={verificationCode[index] || ''}
            onChangeText={(text) => handleCodeChange(text, index)}
            onKeyPress={({ nativeEvent }) => handleKeyPress(nativeEvent.key, index)}
            keyboardType="numeric"
            maxLength={1}
            textAlign="center"
          />
        ))}
      </View>
      
      <View style={styles.resendContainer}>
        {countdown > 0 ? (
          <Text style={styles.countdownText}>
            Resend code in {countdown}s
          </Text>
        ) : (
          <TouchableOpacity accessibilityRole="button" hitSlop={12} onPress={handleResendCode}>
            <Text style={styles.resendText}>Resend Code</Text>
          </TouchableOpacity>
        )}
      </View>
      
      <View style={styles.buttonContainer}>
        <TouchableOpacity accessibilityRole="button" hitSlop={12}
          style={[
            styles.primaryButton,
            verificationCode.length !== 6 && styles.disabledButton
          ]}
          onPress={handleVerifyCode}
          disabled={loading || verificationCode.length !== 6}
        >
          {loading ? (
            <ActivityIndicator color={brand.colors.white} />
          ) : (
            <>
              <Ionicons name="checkmark-circle-outline" size={20} color={brand.colors.white} />
              <Text style={styles.primaryButtonText}>Verify</Text>
            </>
          )}
        </TouchableOpacity>
        
        <TouchableOpacity accessibilityRole="button" hitSlop={12}
          style={styles.secondaryButton} 
          onPress={() => setStep('send')}
        >
          <Text style={styles.secondaryButtonText}>Change Number</Text>
        </TouchableOpacity>

        {canSkip ? (
          <TouchableOpacity accessibilityRole="button" hitSlop={12}
            style={styles.skipButton}
            onPress={() => {
              phoneVerificationService.clearVerification();
              onSkip();
            }}
          >
            <Text style={styles.skipButtonText}>Skip Verification</Text>
          </TouchableOpacity>
        ) : onSkip ? (
          <Text style={{ textAlign: 'center', fontSize: 12, color: brand.colors.gray, marginTop: 8 }}>
            OTP attempts: {otpAttempts}/3 (Resend up to 3 times if code is not received)
          </Text>
        ) : null}
      </View>
    </View>
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onCancel}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity accessibilityRole="button" hitSlop={12} accessibilityLabel="Close" style={styles.closeButton} onPress={onCancel}>
            <Ionicons name="close" size={24} color={brand.colors.darkGray} />
          </TouchableOpacity>
        </View>
        
        {step === 'send' ? renderSendStep() : renderVerifyStep()}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: brand.colors.white,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    padding: 20,
    paddingTop: 60,
  },
  closeButton: {
    padding: 8,
  },
  stepContainer: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: brand.colors.infoSoft,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: brand.colors.text,
    textAlign: 'center',
    marginBottom: 16,
  },
  description: {
    fontSize: 16,
    color: brand.colors.darkGray,
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 22,
  },
  phoneDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    marginBottom: 32,
  },
  phoneNumber: {
    fontSize: 16,
    fontWeight: '600',
    color: brand.colors.text,
    marginLeft: 8,
    letterSpacing: 1,
  },
  codeInputContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 24,
    gap: 12,
  },
  codeInput: {
    width: 48,
    height: 56,
    borderWidth: 2,
    borderColor: brand.colors.lightGray,
    borderRadius: 12,
    fontSize: 20,
    fontWeight: 'bold',
    color: brand.colors.text,
    backgroundColor: brand.colors.offWhite,
  },
  resendContainer: {
    marginBottom: 32,
  },
  countdownText: {
    fontSize: 14,
    color: brand.colors.darkGray,
    textAlign: 'center',
  },
  resendText: {
    fontSize: 16,
    color: brand.colors.primary,
    fontWeight: '600',
    textAlign: 'center',
  },
  buttonContainer: {
    width: '100%',
    gap: 12,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: brand.colors.primary,
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  disabledButton: {
    backgroundColor: brand.colors.gray,
  },
  primaryButtonText: {
    color: brand.colors.white,
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryButton: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: brand.colors.darkGray,
    fontSize: 16,
    fontWeight: '500',
  },
  skipButton: {
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  skipButtonText: {
    fontSize: 14,
    color: brand.colors.warning,
    fontWeight: '600',
  },
});
