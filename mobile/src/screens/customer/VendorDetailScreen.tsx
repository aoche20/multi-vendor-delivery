import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  FlatList,
  Modal,
  TextInput,
  Alert,
  Dimensions,
} from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import api from '../../services/api';
import { useAuthStore } from '../../store/authStore';
import Button from '../../components/Button';

const { width } = Dimensions.get('window');

interface Vendor {
  id: string;
  businessName: string;
  vendorType: string;
  description: string;
  logo: string;
  coverImage: string;
  rating: number;
  totalReviews: number;
  deliveryFee: number;
  minOrderAmount: number;
  isOpen: boolean;
  isApproved: boolean;
  addresses: Array<{
    id: string;
    street: string;
    city: string;
    state: string;
    country: string;
    postalCode: string;
    latitude: number;
    longitude: number;
  }>;
  openingHours: Array<{
    dayOfWeek: number;
    openTime: string;
    closeTime: string;
    isClosed: boolean;
  }>;
  user: {
    firstName: string;
    lastName: string;
    phone: string;
  };
}

interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  compareAtPrice: number;
  stock: number;
  images: string[];
  category: string;
  isAvailable: boolean;
}

const VendorDetailScreen = () => {
  const route = useRoute();
  const navigation = useNavigation();
  const { user } = useAuthStore();
  const { id } = route.params as { id: string };
  
  const [vendor, setVendor] = useState<Vendor | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [showHours, setShowHours] = useState(false);
  const [quantityModal, setQuantityModal] = useState<{
    visible: boolean;
    product: Product | null;
    quantity: number;
  }>({
    visible: false,
    product: null,
    quantity: 1,
  });

  useEffect(() => {
    loadVendorData();
  }, [id]);

  const loadVendorData = async () => {
    try {
      setLoading(true);
      const [vendorRes, productsRes] = await Promise.all([
        api.get(`/vendors/${id}`),
        api.get(`/products/vendor/${id}`),
      ]);
      setVendor(vendorRes.data.data);
      setProducts(productsRes.data.data.products);
    } catch (error) {
      console.error('Erreur chargement vendeur:', error);
      Alert.alert('Erreur', 'Impossible de charger les informations du vendeur');
    } finally {
      setLoading(false);
    }
  };

  const addToCart = async (productId: string, quantity: number) => {
    if (!user) {
      Alert.alert('Connexion requise', 'Veuillez vous connecter pour ajouter au panier', [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Se connecter', onPress: () => navigation.navigate('Login' as never) },
      ]);
      return;
    }

    try {
      await api.post('/cart/add', { productId, quantity });
      Alert.alert('Succès', 'Produit ajouté au panier');
      setQuantityModal({ visible: false, product: null, quantity: 1 });
    } catch (error: any) {
      Alert.alert('Erreur', error.response?.data?.message || 'Impossible d\'ajouter au panier');
    }
  };

  const getDayName = (day: number) => {
    const days = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
    return days[day];
  };

  const isCurrentlyOpen = () => {
    if (!vendor) return false;
    const now = new Date();
    const currentDay = now.getDay();
    const currentHour = now.getHours();
    const currentMinute = now.getMinutes();
    const currentTime = `${currentHour.toString().padStart(2, '0')}:${currentMinute.toString().padStart(2, '0')}`;

    const todayHours = vendor.openingHours.find(h => h.dayOfWeek === currentDay);
    if (!todayHours || todayHours.isClosed) return false;

    return currentTime >= todayHours.openTime && currentTime <= todayHours.closeTime;
  };

  const categories = ['all', ...new Set(products.map(p => p.category).filter(Boolean))];

  const filteredProducts = products.filter(product => 
    selectedCategory === 'all' || product.category === selectedCategory
  );

  const renderProduct = ({ item }: { item: Product }) => (
    <TouchableOpacity
      style={styles.productCard}
      onPress={() => setQuantityModal({ visible: true, product: item, quantity: 1 })}
    >
      <Image
        source={{ uri: item.images?.[0] || 'https://via.placeholder.com/100' }}
        style={styles.productImage}
      />
      <View style={styles.productInfo}>
        <Text style={styles.productName} numberOfLines={2}>
          {item.name}
        </Text>
        <Text style={styles.productDescription} numberOfLines={2}>
          {item.description}
        </Text>
        <View style={styles.productFooter}>
          <Text style={styles.productPrice}>{item.price.toFixed(2)} €</Text>
          {item.compareAtPrice > item.price && (
            <Text style={styles.oldPrice}>{item.compareAtPrice.toFixed(2)} €</Text>
          )}
          {item.stock === 0 && (
            <Text style={styles.outOfStock}>Rupture</Text>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#FF6B6B" />
      </View>
    );
  }

  if (!vendor) {
    return (
      <View style={styles.center}>
        <Ionicons name="storefront-outline" size={64} color="#ccc" />
        <Text style={styles.errorText}>Vendeur non trouvé</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Cover Image */}
      <View style={styles.coverContainer}>
        <Image
          source={{ uri: vendor.coverImage || 'https://via.placeholder.com/1200x400' }}
          style={styles.coverImage}
        />
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Vendor Info */}
      <View style={styles.infoContainer}>
        <View style={styles.logoContainer}>
          <Image
            source={{ uri: vendor.logo || 'https://via.placeholder.com/80' }}
            style={styles.logo}
          />
        </View>

        <Text style={styles.businessName}>{vendor.businessName}</Text>
        
        <View style={styles.ratingContainer}>
          <Ionicons name="star" size={18} color="#FFB800" />
          <Text style={styles.rating}>{vendor.rating.toFixed(1)}</Text>
          <Text style={styles.reviewCount}>({vendor.totalReviews} avis)</Text>
          <View style={[styles.statusBadge, isCurrentlyOpen() ? styles.openBadge : styles.closedBadge]}>
            <Text style={styles.statusText}>
              {isCurrentlyOpen() ? 'Ouvert' : 'Fermé'}
            </Text>
          </View>
        </View>

        <Text style={styles.description}>{vendor.description}</Text>

        {/* Info Row */}
        <View style={styles.infoRow}>
          <View style={styles.infoItem}>
            <Ionicons name="bicycle" size={20} color="#FF6B6B" />
            <Text style={styles.infoText}>
              {vendor.deliveryFee === 0 ? 'Livraison gratuite' : `${vendor.deliveryFee}€ de livraison`}
            </Text>
          </View>
          <View style={styles.infoItem}>
            <Ionicons name="receipt" size={20} color="#FF6B6B" />
            <Text style={styles.infoText}>Min. {vendor.minOrderAmount}€</Text>
          </View>
          <TouchableOpacity style={styles.infoItem} onPress={() => setShowHours(true)}>
            <Ionicons name="time" size={20} color="#FF6B6B" />
            <Text style={styles.infoText}>Horaires</Text>
          </TouchableOpacity>
        </View>

        {/* Address */}
        {vendor.addresses.length > 0 && (
          <View style={styles.addressContainer}>
            <Ionicons name="location" size={20} color="#666" />
            <Text style={styles.address}>
              {vendor.addresses[0].street}, {vendor.addresses[0].city} {vendor.addresses[0].postalCode}
            </Text>
          </View>
        )}
      </View>

      {/* Categories */}
      <View style={styles.categoriesContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {categories.map(cat => (
            <TouchableOpacity
              key={cat}
              style={[
                styles.categoryButton,
                selectedCategory === cat && styles.categoryButtonActive,
              ]}
              onPress={() => setSelectedCategory(cat)}
            >
              <Text
                style={[
                  styles.categoryText,
                  selectedCategory === cat && styles.categoryTextActive,
                ]}
              >
                {cat === 'all' ? 'Tous' : cat}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Products */}
      <View style={styles.productsContainer}>
        <Text style={styles.sectionTitle}>Menu</Text>
        {filteredProducts.length === 0 ? (
          <View style={styles.emptyProducts}>
            <Ionicons name="fast-food-outline" size={48} color="#ccc" />
            <Text style={styles.emptyText}>Aucun produit disponible</Text>
          </View>
        ) : (
          <FlatList
            data={filteredProducts}
            renderItem={renderProduct}
            keyExtractor={(item) => item.id}
            scrollEnabled={false}
            contentContainerStyle={styles.productsList}
          />
        )}
      </View>

      {/* Hours Modal */}
      <Modal visible={showHours} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Horaires d'ouverture</Text>
              <TouchableOpacity onPress={() => setShowHours(false)}>
                <Ionicons name="close" size={24} color="#333" />
              </TouchableOpacity>
            </View>
            {vendor.openingHours.map(hour => (
              <View key={hour.dayOfWeek} style={styles.hourRow}>
                <Text style={styles.dayName}>{getDayName(hour.dayOfWeek)}</Text>
                {hour.isClosed ? (
                  <Text style={styles.closedText}>Fermé</Text>
                ) : (
                  <Text style={styles.hoursText}>
                    {hour.openTime} - {hour.closeTime}
                  </Text>
                )}
              </View>
            ))}
          </View>
        </View>
      </Modal>

      {/* Quantity Modal */}
      <Modal visible={quantityModal.visible} animationType="fade" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.quantityModal}>
            <Text style={styles.quantityTitle}>
              {quantityModal.product?.name}
            </Text>
            <Text style={styles.quantityPrice}>
              {quantityModal.product?.price.toFixed(2)} €
            </Text>
            
            <View style={styles.quantitySelector}>
              <TouchableOpacity
                style={styles.quantityButton}
                onPress={() => setQuantityModal(prev => ({ ...prev, quantity: Math.max(1, prev.quantity - 1) }))}
              >
                <Ionicons name="remove" size={24} color="#FF6B6B" />
              </TouchableOpacity>
              <Text style={styles.quantityValue}>{quantityModal.quantity}</Text>
              <TouchableOpacity
                style={styles.quantityButton}
                onPress={() => setQuantityModal(prev => ({ ...prev, quantity: prev.quantity + 1 }))}
              >
                <Ionicons name="add" size={24} color="#FF6B6B" />
              </TouchableOpacity>
            </View>

            <Button
              title="Ajouter au panier"
              onPress={() => quantityModal.product && addToCart(quantityModal.product.id, quantityModal.quantity)}
              variant="primary"
            />
            
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={() => setQuantityModal({ visible: false, product: null, quantity: 1 })}
            >
              <Text style={styles.cancelText}>Annuler</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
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
  coverContainer: {
    position: 'relative',
    height: 200,
  },
  coverImage: {
    width: '100%',
    height: 200,
    resizeMode: 'cover',
  },
  backButton: {
    position: 'absolute',
    top: 50,
    left: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  infoContainer: {
    backgroundColor: '#fff',
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 16,
    marginTop: -40,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  logoContainer: {
    position: 'absolute',
    top: -40,
    left: 20,
  },
  logo: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 3,
    borderColor: '#fff',
    backgroundColor: '#fff',
  },
  businessName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 8,
    marginBottom: 8,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 4,
  },
  rating: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFB800',
  },
  reviewCount: {
    fontSize: 12,
    color: '#666',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    marginLeft: 8,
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
  description: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
    marginBottom: 16,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 16,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#f0f0f0',
    marginBottom: 16,
  },
  infoItem: {
    alignItems: 'center',
    gap: 4,
  },
  infoText: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  addressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  address: {
    flex: 1,
    fontSize: 14,
    color: '#666',
  },
  categoriesContainer: {
    backgroundColor: '#fff',
    paddingVertical: 12,
    marginTop: 8,
  },
  categoryButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginHorizontal: 4,
    borderRadius: 20,
    backgroundColor: '#f0f0f0',
  },
  categoryButtonActive: {
    backgroundColor: '#FF6B6B',
  },
  categoryText: {
    fontSize: 14,
    color: '#666',
  },
  categoryTextActive: {
    color: '#fff',
    fontWeight: '600',
  },
  productsContainer: {
    backgroundColor: '#fff',
    marginTop: 8,
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
  },
  productsList: {
    paddingBottom: 20,
  },
  productCard: {
    flexDirection: 'row',
    marginBottom: 16,
    padding: 12,
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#f0f0f0',
  },
  productImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
  },
  productInfo: {
    flex: 1,
    marginLeft: 12,
  },
  productName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  productDescription: {
    fontSize: 12,
    color: '#666',
    marginBottom: 8,
  },
  productFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  productPrice: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FF6B6B',
  },
  oldPrice: {
    fontSize: 12,
    color: '#999',
    textDecorationLine: 'line-through',
  },
  outOfStock: {
    fontSize: 12,
    color: '#FF6B6B',
    fontWeight: '600',
  },
  emptyProducts: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 14,
    color: '#999',
    marginTop: 12,
  },
  errorText: {
    fontSize: 16,
    color: '#666',
    marginTop: 12,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    width: width - 40,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  hourRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  dayName: {
    fontSize: 14,
    color: '#333',
  },
  hoursText: {
    fontSize: 14,
    color: '#666',
  },
  closedText: {
    fontSize: 14,
    color: '#FF6B6B',
  },
  quantityModal: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    width: width - 40,
    alignItems: 'center',
  },
  quantityTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
    marginBottom: 8,
  },
  quantityPrice: {
    fontSize: 16,
    color: '#FF6B6B',
    marginBottom: 20,
  },
  quantitySelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
    marginBottom: 20,
  },
  quantityButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  quantityValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    minWidth: 40,
    textAlign: 'center',
  },
  cancelButton: {
    marginTop: 12,
    paddingVertical: 10,
  },
  cancelText: {
    fontSize: 14,
    color: '#999',
  },
});

export default VendorDetailScreen;