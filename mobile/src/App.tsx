import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StatusBar } from 'expo-status-bar';
import AuthNavigator from './navigation/AuthNavigator';
import CustomerNavigator from './navigation/CustomerNavigator';
import { useAuthStore } from './store/authStore';
import Loading from './components/Loading';

export default function App() {
  const { isAuthenticated, isLoading, loadUser, user } = useAuthStore();
  const [initialLoading, setInitialLoading] = useState(true);

  useEffect(() => {
    const init = async () => {
      await loadUser();
      setInitialLoading(false);
    };
    init();
  }, []);

  if (initialLoading || isLoading) {
    return <Loading visible={true} />;
  }

  const getNavigator = () => {
    if (!isAuthenticated) {
      return <AuthNavigator />;
    }

    // Rediriger selon le rôle
    switch (user?.role) {
      case 'customer':
        return <CustomerNavigator />;
      case 'vendor':
        // return <VendorNavigator />;
        return <CustomerNavigator />; // Temporaire
      case 'delivery':
        // return <DeliveryNavigator />;
        return <CustomerNavigator />; // Temporaire
      default:
        return <CustomerNavigator />;
    }
  };

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <NavigationContainer>
          <StatusBar style="auto" />
          {getNavigator()}
        </NavigationContainer>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}