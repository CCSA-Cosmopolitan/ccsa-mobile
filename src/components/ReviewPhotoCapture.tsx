import React, { useState } from 'react';
import { View, Text, Image, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import brand from '../theme/brand';

function loadImageManipulator(): any | null {
  try {
    const expoModules = (globalThis as any)?.expo?.modules;
    if (!expoModules?.ExpoImageManipulator) return null;
    return require('expo-image-manipulator');
  } catch {
    return null;
  }
}

export default function ReviewPhotoCapture({ label, value, recorded, onChange }: { label: string; value: unknown; recorded: boolean; onChange: (value: string) => void }) {
  const [busy, setBusy] = useState(false);
  const take = async (camera: boolean) => {
    setBusy(true);
    try {
      const permission = camera ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) throw Error(camera ? 'Enable camera access to capture this photo.' : 'Enable photo access to choose a replacement.');
      const result = camera
        ? await ImagePicker.launchCameraAsync({ quality: 0.4, base64: true, allowsEditing: false })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.4, base64: true, allowsEditing: false });
      if (result.canceled || !result.assets?.[0]) return;
      const asset = result.assets[0];
      let base64 = asset.base64 || null;

      const ImageManipulator = loadImageManipulator();
      if (ImageManipulator?.manipulateAsync) {
        try {
          const resize = Math.max(asset.width || 0, asset.height || 0) > 1280
            ? [{ resize: (asset.width || 0) >= (asset.height || 0) ? { width: 1280 } : { height: 1280 } }]
            : [];
          let prepared = await ImageManipulator.manipulateAsync(asset.uri, resize, { compress: 0.6, format: ImageManipulator.SaveFormat.JPEG, base64: true });
          if (prepared.base64 && prepared.base64.length > 600 * 1024) {
            prepared = await ImageManipulator.manipulateAsync(prepared.uri, [{ resize: (asset.width || 0) >= (asset.height || 0) ? { width: 960 } : { height: 960 } }], { compress: 0.45, format: ImageManipulator.SaveFormat.JPEG, base64: true });
          }
          if (prepared.base64) base64 = prepared.base64;
        } catch {
          // Fall back to ImagePicker base64 if native manipulator is unavailable in this binary
        }
      }

      if (!base64 || base64.length > 600 * 1024) throw Error('The photo is too large. Choose a smaller photo or retake it.');
      const mime = base64.startsWith('/9j/') ? 'jpeg' : base64.startsWith('iVBORw0KGgo') ? 'png' : base64.startsWith('UklGR') ? 'webp' : null;
      if (!mime) throw Error('Choose a JPEG, PNG or WebP photo.');
      onChange(`data:image/${mime};base64,${base64}`);
    } catch (e: any) {
      Alert.alert('Photo capture', e.message || 'Could not prepare the photo.');
    } finally {
      setBusy(false);
    }
  };
 const source=typeof value==='string'&&/^(https:\/\/|data:image\/(jpeg|jpg|png|webp);base64,)/i.test(value)?value:null;
 return <View style={{padding:14,borderWidth:1,borderColor:brand.colors.lightGray,borderRadius:10,gap:12,backgroundColor:brand.colors.white}}><Text style={{fontWeight:'600',color:brand.colors.text}}>{label}</Text>{source?<Image accessibilityLabel={label} source={{uri:source}} style={{height:200,width:'100%',borderRadius:8}} resizeMode="contain"/>:<Text style={{color:brand.colors.darkGray}}>{recorded?'A photo is recorded. Capture a replacement for this request.':'No photo recorded.'}</Text>}{busy?<ActivityIndicator color={brand.colors.primary}/>:<View style={{flexDirection:'row',flexWrap:'wrap',gap:12}}><TouchableOpacity accessibilityRole="button" accessibilityLabel={`Take ${label}`} onPress={()=>void take(true)} style={{padding:12,borderRadius:8,backgroundColor:brand.colors.primary}}><Text style={{fontWeight:'600',color:brand.colors.white}}>Take photo</Text></TouchableOpacity><TouchableOpacity accessibilityRole="button" onPress={()=>void take(false)} style={{padding:12,borderWidth:1,borderColor:brand.colors.lightGray,borderRadius:8}}><Text style={{color:brand.colors.text}}>Choose photo</Text></TouchableOpacity></View>}<Text style={{fontSize:12,color:brand.colors.darkGray}}>Saved in your correction draft. It replaces the original only after management approval.</Text></View>;
}
