import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  Linking,
  Alert
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/contexts/AuthContext';
import Constants from 'expo-constants';

const API_URL = Constants.expoConfig?.extra?.backendUrl || process.env.EXPO_PUBLIC_BACKEND_URL;

export default function ProductDetailScreen() {
  const { id } = useLocalSearchParams();
  const [product, setProduct] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const { token, user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    fetchProduct();
  }, [id]);

  const fetchProduct = async () => {
    try {
      const response = await fetch(`${API_URL}/api/products/${id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      setProduct(data);
    } catch (error) {
      console.error('Error fetching product:', error);
      Alert.alert('Erro', 'Não foi possível carregar o produto');
    } finally {
      setLoading(false);
    }
  };

  const handleCall = () => {
    if (product?.user_phone) {
      Linking.openURL(`tel:${product.user_phone}`);
    }
  };

  const handleMessage = () => {
    router.push(`/messages/${product.user_id}`);
  };

  const handleProposeExchange = () => {
    router.push({
      pathname: '/product/propose-exchange',
      params: { requestedProductId: id }
    });
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#1B5E20" />
      </View>
    );
  }

  if (!product) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Produto não encontrado</Text>
        </View>
      </SafeAreaView>
    );
  }

  const isOwner = user?.id === product.user_id;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.headerBar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Detalhes do Produto</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView>
        {/* Image Carousel */}
        <ScrollView
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          style={styles.imageCarousel}
        >
          {product.images && product.images.length > 0 ? (
            product.images.map((img: string, index: number) => (
              <Image key={index} source={{ uri: img }} style={styles.productImage} />
            ))
          ) : (
            <View style={[styles.productImage, styles.imagePlaceholder]}>
              <Ionicons name="image" size={64} color="#CCC" />
            </View>
          )}
        </ScrollView>

        <View style={styles.content}>
          {/* Price & Exchange Badge */}
          <View style={styles.priceContainer}>
            <View>
              <Text style={styles.price}>R$ {product.price.toFixed(2)}</Text>
              <Text style={styles.unit}>por {product.unit}</Text>
            </View>
            {product.available_for_exchange && (
              <View style={styles.exchangeTag}>
                <Ionicons name="swap-horizontal" size={16} color="#FFF" />
                <Text style={styles.exchangeTagText}>Aceita troca</Text>
              </View>
            )}
          </View>

          {/* Title & Category */}
          <Text style={styles.title}>{product.title}</Text>
          <View style={styles.categoryBadge}>
            <Text style={styles.categoryText}>{product.category}</Text>
          </View>

          {/* Quantity */}
          <View style={styles.infoRow}>
            <Ionicons name="cube" size={20} color="#666" />
            <Text style={styles.infoText}>Quantidade: {product.quantity} {product.unit}</Text>
          </View>

          {/* Description */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Descrição</Text>
            <Text style={styles.description}>{product.description}</Text>
          </View>

          {/* Location */}
          {product.location && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Localização</Text>
              <View style={styles.locationContainer}>
                <Ionicons name="location" size={20} color="#1B5E20" />
                <Text style={styles.locationText}>{product.location.address}</Text>
              </View>
            </View>
          )}

          {/* Seller Info */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Vendedor</Text>
            <View style={styles.sellerCard}>
              <View style={styles.sellerAvatar}>
                {product.user_photo ? (
                  <Image source={{ uri: product.user_photo }} style={styles.sellerAvatarImage} />
                ) : (
                  <Ionicons name="person-circle" size={48} color="#CCC" />
                )}
              </View>
              <View style={styles.sellerInfo}>
                <Text style={styles.sellerName}>{product.user_name}</Text>
                {product.user_property && (
                  <Text style={styles.sellerProperty}>{product.user_property}</Text>
                )}
                <View style={styles.sellerRating}>
                  <Ionicons name="star" size={16} color="#F57F17" />
                  <Text style={styles.ratingText}>{product.user_rating.toFixed(1)}</Text>
                </View>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Action Buttons */}
      {!isOwner && (
        <View style={styles.footer}>
          <TouchableOpacity style={styles.callButton} onPress={handleCall}>
            <Ionicons name="call" size={24} color="#1B5E20" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.messageButton} onPress={handleMessage}>
            <Ionicons name="chatbubble" size={20} color="#FFF" />
            <Text style={styles.messageButtonText}>Mensagem</Text>
          </TouchableOpacity>
          {product.available_for_exchange && (
            <TouchableOpacity style={styles.exchangeButton} onPress={handleProposeExchange}>
              <Ionicons name="swap-horizontal" size={20} color="#FFF" />
              <Text style={styles.exchangeButtonText}>Propor Troca</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF'
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center'
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center'
  },
  errorText: {
    fontSize: 16,
    color: '#999'
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0'
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center'
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333'
  },
  imageCarousel: {
    height: 300
  },
  productImage: {
    width: 400,
    height: 300,
    backgroundColor: '#F5F5F5'
  },
  imagePlaceholder: {
    justifyContent: 'center',
    alignItems: 'center'
  },
  content: {
    padding: 16
  },
  priceContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16
  },
  price: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#1B5E20'
  },
  unit: {
    fontSize: 14,
    color: '#666',
    marginTop: 4
  },
  exchangeTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F57F17',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20
  },
  exchangeTagText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: 'bold',
    marginLeft: 4
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8
  },
  categoryBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    marginBottom: 16
  },
  categoryText: {
    color: '#1B5E20',
    fontSize: 12,
    fontWeight: '600'
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16
  },
  infoText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 8
  },
  section: {
    marginBottom: 24
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12
  },
  description: {
    fontSize: 16,
    color: '#666',
    lineHeight: 24
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  locationText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 8
  },
  sellerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
    padding: 16,
    borderRadius: 12
  },
  sellerAvatar: {
    marginRight: 12
  },
  sellerAvatarImage: {
    width: 48,
    height: 48,
    borderRadius: 24
  },
  sellerInfo: {
    flex: 1
  },
  sellerName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4
  },
  sellerProperty: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4
  },
  sellerRating: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  ratingText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 4,
    fontWeight: 'bold'
  },
  footer: {
    flexDirection: 'row',
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
    gap: 8
  },
  callButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#E8F5E9',
    justifyContent: 'center',
    alignItems: 'center'
  },
  messageButton: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#1B5E20',
    height: 56,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center'
  },
  messageButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8
  },
  exchangeButton: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#F57F17',
    height: 56,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center'
  },
  exchangeButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8
  }
});