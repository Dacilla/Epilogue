import React from 'react';
import { StyleSheet, ActivityIndicator } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PaperProvider, MD3LightTheme as DefaultTheme, adaptNavigationTheme } from 'react-native-paper';
import { LoginScreen } from './src/screens/LoginScreen';
import { LibraryScreen } from './src/screens/LibraryScreen';
import { useAuthStore } from './src/store/authStore';

const Stack = createNativeStackNavigator();

// Define Material 3 Theme
const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: '#e5a00d', // Plex Orange/Gold
    secondary: '#282a2d',
  },
};

export default function App() {
  const { checkLogin, isAuthenticated, isLoading } = useAuthStore();

  React.useEffect(() => {
    checkLogin();
  }, []);

  if (isLoading) {
    return <ActivityIndicator style={{flex:1, alignSelf:'center'}} size="large" color={theme.colors.primary} />; 
  }

  return (
    <SafeAreaProvider>
      <PaperProvider theme={theme}>
        <NavigationContainer>
          <Stack.Navigator>
            {isAuthenticated ? (
              <Stack.Screen 
                name="Library" 
                component={LibraryScreen} 
                options={{ headerShown: false }}
              />
            ) : (
              <Stack.Screen 
                name="Login" 
                component={LoginScreen} 
                options={{ headerShown: false }}
              />
            )}
          </Stack.Navigator>
        </NavigationContainer>
      </PaperProvider>
    </SafeAreaProvider>
  );
}
