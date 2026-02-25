import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  Alert,
  ActivityIndicator
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/contexts/AuthContext';
import Constants from 'expo-constants';

const API_URL = Constants.expoConfig?.extra?.backendUrl || process.env.EXPO_PUBLIC_BACKEND_URL;

export default function ProposeExchangeScreen() {
  const { requestedProductId } = useLocalSearchParams();
  const [requestedProduct, setRequestedProduct] = useState<any>(null);
  const [myProducts, setMyProducts] = useState([]);
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [complementAmount, setComplementAmount] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const { token, user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      // Fetch requested product
      const productRes = await fetch(`${API_URL}/api/products/${requestedProductId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const productData = await productRes.json();
      setRequestedProduct(productData);

      // Fetch my products
      const myProductsRes = await fetch(`${API_URL}/api/products?user_id=${user?.id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const myProductsData = await myProductsRes.json();
      setMyProducts(myProductsData.products || []);
    } catch (error) {
      console.error('Error fetching data:', error);
      Alert.alert('Erro', 'Não foi possível carregar os dados');
    } finally {
      setLoading(false);
    }
  };

  const calculateDifference = () => {
    if (!selectedProductId || !requestedProduct) return 0;
    
    const selectedProduct = myProducts.find((p: any) => p.id === selectedProductId);
    if (!selectedProduct) return 0;

    return requestedProduct.price - selectedProduct.price;
  };

  const handlePropose = async () => {
    if (!selectedProductId) {
      Alert.alert('Erro', 'Selecione um produto para oferecer');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(`${API_URL}/api/exchanges`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          offered_product_id: selectedProductId,
          requested_product_id: requestedProductId,
          complement_amount: complementAmount ? parseFloat(complementAmount) : 0,
          message
        })
      });

      if (response.ok) {
        Alert.alert(
          'Sucesso',
          'Proposta de troca enviada!',
          [{ text: 'OK', onPress: () => router.back() }]
        );
      } else {
        const data = await response.json();
        Alert.alert('Erro', data.detail || 'Erro ao enviar proposta');
      }
    } catch (error: any) {
      Alert.alert('Erro', error.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#1B5E20" />
      </View>
    );
  }

  const selectedProduct = myProducts.find((p: any) => p.id === selectedProductId);
  const difference = calculateDifference();

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Propor Troca</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.content}>
        {/* Requested Product */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Produto Desejado</Text>
          <View style={styles.productCard}>
            {requestedProduct?.images?.[0] ? (
              <Image
                source={{ uri: requestedProduct.images[0] }}
                style={styles.productImage}
              />
            ) : (
              <View style={[styles.productImage, styles.imagePlaceholder]}>
                <Ionicons name="image" size={32} color="#CCC" />
              </View>
            )}
            <View style={styles.productInfo}>
              <Text style={styles.productTitle}>{requestedProduct?.title}</Text>
              <Text style={styles.productPrice}>
                R$ {requestedProduct?.price.toFixed(2)}
              </Text>
              <Text style={styles.productOwner}>
                De: {requestedProduct?.user_name}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.divider}>
          <View style={styles.dividerLine} />
          <Ionicons name="swap-horizontal" size={32} color="#1B5E20" />
          <View style={styles.dividerLine} />
        </View>

        {/* My Products */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Selecione Seu Produto</Text>
          {myProducts.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>
                Você ainda não tem produtos cadastrados
              </Text>
              <TouchableOpacity
                style={styles.createButton}
                onPress={() => router.push('/product/create')}
              >
                <Text style={styles.createButtonText}>Criar Anúncio</Text>
              </TouchableOpacity>
            </View>
          ) : (
            myProducts.map((product: any) => (
              <TouchableOpacity
                key={product.id}
                style={[
                  styles.productCard,
                  selectedProductId === product.id && styles.productCardSelected
                ]}
                onPress={() => setSelectedProductId(product.id)}
              >
                {product.images?.[0] ? (
                  <Image
                    source={{ uri: product.images[0] }}
                    style={styles.productImage}
                  />
                ) : (
                  <View style={[styles.productImage, styles.imagePlaceholder]}>
                    <Ionicons name="image" size={32} color="#CCC" />
                  </View>
                )}
                <View style={styles.productInfo}>
                  <Text style={styles.productTitle}>{product.title}</Text>
                  <Text style={styles.productPrice}>
                    R$ {product.price.toFixed(2)}
                  </Text>
                </View>
                {selectedProductId === product.id && (
                  <Ionicons name="checkmark-circle" size={32} color="#1B5E20" />
                )}
              </TouchableOpacity>
            ))
          )}
        </View>

        {/* Price Analysis */}
        {selectedProduct && (
          <View style={styles.analysisCard}>
            <Text style={styles.analysisTitle}>Análise da Troca</Text>
            <View style={styles.analysisRow}>
              <Text style={styles.analysisLabel}>Seu produto:</Text>
              <Text style={styles.analysisValue}>
                R$ {selectedProduct.price.toFixed(2)}
              </Text>
            </View>
            <View style={styles.analysisRow}>
              <Text style={styles.analysisLabel}>Produto desejado:</Text>
              <Text style={styles.analysisValue}>
                R$ {requestedProduct.price.toFixed(2)}
              </Text>
            </View>
            <View style={styles.analysisDivider} />
            <View style={styles.analysisRow}>
              <Text style={[styles.analysisLabel, { fontWeight: 'bold' }]}>
                Diferença:
              </Text>
              <Text
                style={[
                  styles.analysisValue,
                  { fontWeight: 'bold', color: difference > 0 ? '#D32F2F' : '#1B5E20' }
                ]}
              >
                {difference > 0 ? '+' : ''}R$ {Math.abs(difference).toFixed(2)}
              </Text>
            </View>

            {difference > 0 && (
              <View style={styles.complementContainer}>
                <Text style={styles.complementLabel}>
                  Complementar com dinheiro (opcional):
                </Text>
                <TextInput
                  style={styles.complementInput}
                  placeholder="0.00"
                  keyboardType="decimal-pad"
                  value={complementAmount}
                  onChangeText={setComplementAmount}
                />
              </View>
            )}
          </View>
        )}

        {/* Message */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Mensagem (opcional)</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Adicione uma mensagem para o vendedor..."
            multiline
            numberOfLines={4}
            value={message}
            onChangeText={setMessage}
          />
        </View>

        {/* Propose Button */}
        <TouchableOpacity
          style={[
            styles.proposeButton,
            !selectedProductId && styles.proposeButtonDisabled
          ]}
          onPress={handlePropose}
          disabled={!selectedProductId || submitting}
        >
          {submitting ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <>
              <Ionicons name="swap-horizontal" size={24} color="#FFF" />
              <Text style={styles.proposeButtonText}>Enviar Proposta</Text>
            </>
          )}
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5'
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center'
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#FFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0'
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333'
  },
  content: {
    flex: 1,
    padding: 16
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
  productCard: {
    flexDirection: 'row',
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent'
  },
  productCardSelected: {
    borderColor: '#1B5E20',
    backgroundColor: '#E8F5E9'
  },
  productImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
    marginRight: 12
  },
  imagePlaceholder: {
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center'
  },
  productInfo: {
    flex: 1
  },
  productTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4
  },
  productPrice: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1B5E20',
    marginBottom: 4
  },
  productOwner: {
    fontSize: 12,
    color: '#666'
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 16
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E0E0E0'
  },
  analysisCard: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24
  },
  analysisTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12
  },
  analysisRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8
  },
  analysisLabel: {
    fontSize: 14,
    color: '#666'
  },
  analysisValue: {
    fontSize: 14,
    color: '#333',
    fontWeight: '600'
  },
  analysisDivider: {
    height: 1,
    backgroundColor: '#E0E0E0',
    marginVertical: 12
  },
  complementContainer: {
    marginTop: 12,
    padding: 12,
    backgroundColor: '#FFF9E6',
    borderRadius: 8
  },
  complementLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8
  },
  complementInput: {
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    padding: 12,
    fontSize: 16
  },
  input: {
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#333'
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top'
  },
  proposeButton: {
    flexDirection: 'row',
    backgroundColor: '#F57F17',
    height: 56,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24
  },
  proposeButtonDisabled: {
    backgroundColor: '#CCC'
  },
  proposeButtonText: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 8
  },
  emptyState: {
    alignItems: 'center',
    padding: 32
  },
  emptyText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 16
  },
  createButton: {
    backgroundColor: '#1B5E20',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8
  },
  createButtonText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: 'bold'
  }
});
