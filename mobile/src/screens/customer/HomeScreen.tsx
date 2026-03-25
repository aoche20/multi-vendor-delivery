import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import api from '../../services/api';
import VendorCard from '../../components/VendorCard';

interface Vendor {
  id: string;
  businessName: string;
  vendorType: string;
  description: string;
  logo: string;
  rating: number;
  deliveryFee: number;
  minOrderAmount: number;
  isOpen: boolean;
  addresses: Array<{
    street: string;
    city: string;
    latitude: number;
    longitude: number;
  }>;
}

const HomeScreen = () => {
  const navigation = useNavigation();
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState<string>('all');

  const vendorTypes = [
    { id: 'all', label: 'Tous', icon: 'grid' },
    { id: 'restaurant', label: 'Restaurants', icon: 'restaurant' },
    { id: 'grocery', label: 'Épicerie', icon: 'cart' },
    { id: 'pharmacy', label: 'Pharmacie', icon: 'medical' },
    { id: 'ecommerce', label: 'E-commerce', icon: 'business' },
  ];

  const loadVendors = async () => {
    try {
      const response = await api.get('/vendors', {
        params: {
          search: searchQuery,
          vendorType: selectedType !== 'all' ? selectedType : undefined,
          limit: 20,
        },
      });
      setVendors(response.data.data.vendors);
    } catch (error) {
      console.error('Erreur chargement vendeurs:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadVendors();
  }, [searchQuery, selectedType]);

  const onRefresh = () => {
    setRefreshing(true);
    loadVendors();
  };

  const renderVendorType = ({ item }: { item: typeof vendorTypes[0] }) => (
    <TouchableOpacity
      style={[
        styles.typeButton,
        selectedType === item.id && styles.typeButtonActive,
      ]}
      onPress={() => setSelectedType(item.id)}
    >
      <Ionicons
        name={item.icon as any}
        size={24}
        color={selectedType === item.id ? '#FF6B6B' : '#666'}
      />
      <Text
        style={[
          styles.typeLabel,
          selectedType === item.id && styles.typeLabelActive,
        ]}
      >
        {item.label}
      </Text>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#FF6B6B" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.greeting}>Bonjour 👋</Text>
        <Text style={styles.title}>Que souhaitez-vous commander ?</Text>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color="#999" />
        <TextInput
          style={styles.searchInput}
          placeholder="Rechercher un produit ou un vendeur..."
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      {/* Vendor Types */}
      <FlatList
        horizontal
        showsHorizontalScrollIndicator={false}
        data={vendorTypes}
        renderItem={renderVendorType}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.typesList}
      />

      {/* Vendors List */}
      <FlatList
        data={vendors}
        renderItem={({ item }) => <VendorCard vendor={item} />}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.vendorsList}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="storefront-outline" size={64} color="#ccc" />
            <Text style={styles.emptyText}>Aucun vendeur trouvé</Text>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
    backgroundColor: '#fff',
  },
  greeting: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    marginHorizontal: 20,
    marginVertical: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 16,
  },
  typesList: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  typeButton: {
    alignItems: 'center',
    marginHorizontal: 8,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  typeButtonActive: {
    borderColor: '#FF6B6B',
    backgroundColor: '#FFF5F5',
  },
  typeLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  typeLabelActive: {
    color: '#FF6B6B',
    fontWeight: '600',
  },
  vendorsList: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
    marginTop: 12,
  },
});

export default HomeScreen;