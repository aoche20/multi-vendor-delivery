import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

interface VendorCardProps {
  vendor: {
    id: string;
    businessName: string;
    vendorType: string;
    description: string;
    logo: string;
    rating: number;
    deliveryFee: number;
    minOrderAmount: number;
    isOpen: boolean;
  };
}

const VendorCard: React.FC<VendorCardProps> = ({ vendor }) => {
  const navigation = useNavigation();

  const getVendorTypeIcon = () => {
    switch (vendor.vendorType) {
      case 'restaurant':
        return 'restaurant';
      case 'grocery':
        return 'cart';
      case 'pharmacy':
        return 'medical';
      default:
        return 'storefront';
    }
  };

  return (
    <TouchableOpacity
      style={styles.container}
      onPress={() => navigation.navigate('VendorDetail', { id: vendor.id })}
    >
      <View style={styles.imageContainer}>
        {vendor.logo ? (
          <Image source={{ uri: vendor.logo }} style={styles.image} />
        ) : (
          <View style={styles.placeholderImage}>
            <Ionicons name={getVendorTypeIcon()} size={40} color="#FF6B6B" />
          </View>
        )}
        <View style={[styles.statusBadge, vendor.isOpen ? styles.openBadge : styles.closedBadge]}>
          <Text style={styles.statusText}>
            {vendor.isOpen ? 'Ouvert' : 'Fermé'}
          </Text>
        </View>
      </View>

      <View style={styles.info}>
        <Text style={styles.name}>{vendor.businessName}</Text>
        <Text style={styles.description} numberOfLines={2}>
          {vendor.description}
        </Text>

        <View style={styles.row}>
          <View style={styles.ratingContainer}>
            <Ionicons name="star" size={16} color="#FFB800" />
            <Text style={styles.rating}>{vendor.rating.toFixed(1)}</Text>
          </View>
          <Text style={styles.dot}>•</Text>
          <Ionicons name="bicycle" size={14} color="#666" />
          <Text style={styles.deliveryFee}>
            {vendor.deliveryFee === 0 ? 'Livraison gratuite' : `${vendor.deliveryFee}€`}
          </Text>
          <Text style={styles.dot}>•</Text>
          <Text style={styles.minOrder}>
            Min. {vendor.minOrderAmount}€
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: 16,
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  imageContainer: {
    position: 'relative',
  },
  image: {
    width: 80,
    height: 80,
    borderRadius: 10,
  },
  placeholderImage: {
    width: 80,
    height: 80,
    borderRadius: 10,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusBadge: {
    position: 'absolute',
    bottom: -4,
    right: -4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  openBadge: {
    backgroundColor: '#4CAF50',
  },
  closedBadge: {
    backgroundColor: '#999',
  },
  statusText: {
    fontSize: 10,
    color: '#fff',
    fontWeight: '600',
  },
  info: {
    flex: 1,
    marginLeft: 12,
  },
  name: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  description: {
    fontSize: 12,
    color: '#666',
    marginBottom: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rating: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFB800',
    marginLeft: 4,
  },
  dot: {
    fontSize: 12,
    color: '#ccc',
    marginHorizontal: 6,
  },
  deliveryFee: {
    fontSize: 12,
    color: '#666',
    marginLeft: 4,
  },
  minOrder: {
    fontSize: 12,
    color: '#666',
  },
});

export default VendorCard;