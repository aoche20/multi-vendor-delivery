import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import HomeScreen from '../screens/customer/HomeScreen';
import VendorDetailScreen from '../screens/customer/VendorDetailScreen';

const Stack = createStackNavigator();

const CustomerNavigator = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: {
          backgroundColor: '#fff',
        },
        headerTitleStyle: {
          fontWeight: '600',
        },
        headerBackTitle: 'Retour',
      }}
    >
      <Stack.Screen
        name="Home"
        component={HomeScreen}
        options={{ title: 'Accueil', headerShown: false }}
      />
      <Stack.Screen
        name="VendorDetail"
        component={VendorDetailScreen}
        options={{ 
          title: '',
          headerTransparent: true,
          headerBackTitleVisible: false,
          headerTintColor: '#fff',
        }}
      />
    </Stack.Navigator>
  );
};

export default CustomerNavigator;