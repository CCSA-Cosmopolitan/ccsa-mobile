import React from 'react';
import { View } from 'react-native';
import SearchableSelect from './SearchableSelect';

// Keep the existing value/onValueChange contract; share the searchable modal presentation.
/** @param {any} props */
export default function CustomSelect({ style = null, ...props }) {
  return <View style={style}><SearchableSelect {...props} options={Array.isArray(props.options) ? props.options : []} /></View>;
}
