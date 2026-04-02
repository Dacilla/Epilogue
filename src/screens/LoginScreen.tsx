import React, { useEffect, useState, useRef } from 'react';
import { View, StyleSheet, Linking, Alert, AppState } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Text, ActivityIndicator, useTheme } from 'react-native-paper';
import { PlexAuthService } from '../services/plexAuth';
import { useAuthStore } from '../store/authStore';
import { PlexPinResponse } from '../types/plex';

export const LoginScreen = ({ navigation }: any) => {
  const [pin, setPin] = useState<PlexPinResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const pollInterval = useRef<NodeJS.Timeout | null>(null);
  const { setAuthToken, setUser } = useAuthStore();
  const theme = useTheme();

  // Initialize Pin on Mount
  useEffect(() => {
    // Add AppState listener to check pin when returning to app
    const subscription = AppState.addEventListener('change', nextAppState => {
      if (nextAppState === 'active' && pin) {
        console.log('App returned to foreground, checking pin...');
        PlexAuthService.checkPin(pin.id).then(result => {
             console.log('Manual check result:', result);
             if (result.authToken) {
                 handleLoginSuccess(result.authToken);
             }
        });
      }
    });

    return () => {
      stopPolling();
      subscription.remove();
    };
  }, [pin]);

  const fetchNewPin = async () => {
    setLoading(true);
    try {
      const newPin = await PlexAuthService.getPin();
      setPin(newPin);
      setLoading(false);
      startPolling(newPin.id);
    } catch (error) {
      console.error('Error fetching PIN:', error);
      setLoading(false);
      Alert.alert('Error', 'Failed to connect to Plex. Please check internet.');
    }
  };

  const startPolling = (pinId: number) => {
    stopPolling();
    pollInterval.current = setInterval(async () => {
      try {
        const result = await PlexAuthService.checkPin(pinId);
        if (result.authToken) {
          stopPolling();
          await handleLoginSuccess(result.authToken);
        }
      } catch (error) {
        // ignore
      }
    }, 2000);
  };

  const stopPolling = () => {
    if (pollInterval.current) {
      clearInterval(pollInterval.current);
      pollInterval.current = null;
    }
  };

  const handleLoginSuccess = async (token: string) => {
    try {
      await setAuthToken(token);
      const user = await PlexAuthService.getUser(token);
      setUser(user);
    } catch (error) {
      Alert.alert('Login Failed', 'Could not fetch user details.');
    }
  };

  const handleSignIn = async () => {
    if (!pin) {
      await fetchNewPin();
      return;
    }
    
    // Construct Auth URL
    const authUrl = `https://app.plex.tv/auth#?clientID=${pin.clientIdentifier}&code=${pin.code}&context%5Bdevice%5D%5Bproduct%5D=Epilogue`;
    
    Linking.openURL(authUrl);
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Text variant="displayMedium" style={{ color: theme.colors.primary, fontWeight: 'bold' }}>Epilogue</Text>
      <Text variant="bodyLarge" style={{ marginBottom: 50, color: theme.colors.onSurfaceVariant }}>
          Sign in with Plex to continue
      </Text>
      
      {loading ? (
        <ActivityIndicator size="large" animating={true} color={theme.colors.primary} />
      ) : (
        !pin ? (
            <Button 
                mode="contained" 
                onPress={fetchNewPin}
                style={styles.button}
            >
                Connect to Plex
            </Button>
        ) : (
            <View style={styles.center}>
                <Text variant="headlineMedium" style={{marginBottom: 20}}>
                    {pin.code}
                </Text>
                <Button 
                    mode="contained" 
                    onPress={handleSignIn}
                    style={styles.button}
                >
                    Authorize in Browser
                </Button>
            </View>
        )
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  center: {
      alignItems: 'center',
      width: '100%',
  },
  button: {
      width: 200,
  }
});
