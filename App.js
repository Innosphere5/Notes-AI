import React from 'react';
import { ActivityIndicator, Image, StyleSheet, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { ASSETS } from './src/data/mockNotes';
import {
  useFonts,
  PublicSans_400Regular,
  PublicSans_500Medium,
  PublicSans_600SemiBold,
  PublicSans_700Bold,
} from '@expo-google-fonts/public-sans';
import {
  Kalam_400Regular,
  Kalam_700Bold,
} from '@expo-google-fonts/kalam';
import { PatrickHand_400Regular } from '@expo-google-fonts/patrick-hand';
import { Caveat_600SemiBold } from '@expo-google-fonts/caveat';
import { NotesProvider } from './src/context/NotesContext';
import RootNavigator from './src/navigation/RootNavigator';
import { COLORS } from './src/theme/tokens';

export default function App() {
  const [fontsLoaded] = useFonts({
    PublicSans_400Regular,
    PublicSans_500Medium,
    PublicSans_600SemiBold,
    PublicSans_700Bold,
    Kalam_400Regular,
    Kalam_700Bold,
    PatrickHand_400Regular,
    Caveat_600SemiBold,
  });

  if (!fontsLoaded) {
    return (
      <View style={styles.loader}>
        <Image
          source={ASSETS.logoSource}
          style={{ width: 84, height: 84, marginBottom: 16 }}
          resizeMode="contain"
        />
        <ActivityIndicator size="large" color={COLORS.primaryContainer} />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <NotesProvider>
        <NavigationContainer>
          <StatusBar style="dark" />
          <RootNavigator />
        </NavigationContainer>
      </NotesProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loader: {
    flex: 1,
    backgroundColor: COLORS.canvasBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
