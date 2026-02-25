import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Image,
  Alert
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/contexts/AuthContext';
import Constants from 'expo-constants';

const API_URL = Constants.expoConfig?.extra?.backendUrl || process.env.EXPO_PUBLIC_BACKEND_URL;

export default function ExchangesScreen() {
  const [exchanges, setExchanges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const { token } = useAuth();

  useEffect(() => {
    fetchExchanges();
  }, []);

  const fetchExchanges = async () => {
    try {
      const response = await fetch(`${API_URL}/api/exchanges`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      setExchanges(data.exchanges || []);
    } catch (error) {
      console.error('Error fetching exchanges:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleResponse = async (exchangeId: string, status: string) => {
    try {
      const response = await fetch(`${API_URL}/api/exchanges/${exchangeId}/respond`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status })
      });

      if (response.ok) {
        Alert.alert('Sucesso', `Troca ${status === 'accepted' ? 'aceita' : 'recusada'}!`);
        fetchExchanges();
      }
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível responder a troca');
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchExchanges();
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#1B5E20" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Minhas Trocas</Text>
        <Text style={styles.subtitle}>Propostas de escambo</Text>
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {exchanges.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="swap-horizontal-outline" size={64} color="#CCC" />
            <Text style={styles.emptyText}>Nenhuma proposta de troca ainda</Text>
            <Text style={styles.emptySubtext}>Procure produtos com o selo "Troca" e faça sua oferta!</Text>
          </View>
        ) : (
          exchanges.map(exchange => (
            <View key={exchange.id} style={styles.exchangeCard}>
              <View style={styles.exchangeHeader}>
                <View style={[styles.statusBadge, {
                  backgroundColor: exchange.status === 'pending' ? '#F57F17' :
                                 exchange.status === 'accepted' ? '#1B5E20' : '#999'
                }]}>
                  <Text style={styles.statusText}>
                    {exchange.status === 'pending' ? 'Pendente' :
                     exchange.status === 'accepted' ? 'Aceita' : 'Recusada'}
                  </Text>
                </View>
                <Text style={styles.exchangeType}>
                  {exchange.is_sender ? 'Você ofereceu' : 'Oferta recebida'}
                </Text>
              </View>

              <View style={styles.productsContainer}>
                {/* Offered Product */}
                <View style={styles.productPreview}>
                  <Text style={styles.productLabel}>Oferece</Text>
                  {exchange.offered_product?.images?.[0] ? (
                    <Image
                      source={{ uri: exchange.offered_product.images[0] }}
                      style={styles.productPreviewImage}
                    />
                  ) : (
                    <View style={[styles.productPreviewImage, styles.imagePlaceholder]}>
                      <Ionicons name="image" size={24} color="#CCC" />
                    </View>
                  )}
                  <Text style={styles.productPreviewTitle} numberOfLines={2}>
                    {exchange.offered_product?.title}
                  </Text>
                  <Text style={styles.productPreviewPrice}>
                    R$ {exchange.offered_product?.price.toFixed(2)}
                  </Text>
                </View>

                <Ionicons name="swap-horizontal" size={32} color="#1B5E20" style={styles.swapIcon} />

                {/* Requested Product */}
                <View style={styles.productPreview}>
                  <Text style={styles.productLabel}>Recebe</Text>
                  {exchange.requested_product?.images?.[0] ? (
                    <Image
                      source={{ uri: exchange.requested_product.images[0] }}
                      style={styles.productPreviewImage}
                    />
                  ) : (
                    <View style={[styles.productPreviewImage, styles.imagePlaceholder]}>
                      <Ionicons name="image" size={24} color="#CCC" />
                    </View>
                  )}
                  <Text style={styles.productPreviewTitle} numberOfLines={2}>
                    {exchange.requested_product?.title}
                  </Text>
                  <Text style={styles.productPreviewPrice}>
                    R$ {exchange.requested_product?.price.toFixed(2)}
                  </Text>
                </View>
              </View>

              {exchange.complement_amount > 0 && (
                <View style={styles.complementContainer}>
                  <Ionicons name="cash" size={16} color="#1B5E20" />
                  <Text style={styles.complementText}>
                    + R$ {exchange.complement_amount.toFixed(2)} em dinheiro
                  </Text>
                </View>
              )}

              {exchange.message && (
                <View style={styles.messageContainer}>
                  <Text style={styles.messageLabel}>Mensagem:</Text>
                  <Text style={styles.messageText}>{exchange.message}</Text>
                </View>
              )}

              <View style={styles.exchangeFooter}>
                <Text style={styles.exchangePartner}>
                  {exchange.is_sender ? `Para: ${exchange.to_user_name}` : `De: ${exchange.from_user_name}`}
                </Text>

                {!exchange.is_sender && exchange.status === 'pending' && (
                  <View style={styles.actionsContainer}>
                    <TouchableOpacity
                      style={[styles.actionButton, styles.rejectButton]}
                      onPress={() => handleResponse(exchange.id, 'rejected')}
                    >
                      <Ionicons name="close" size={20} color="#FFF" />
                      <Text style={styles.actionButtonText}>Recusar</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.actionButton, styles.acceptButton]}
                      onPress={() => handleResponse(exchange.id, 'accepted')}
                    >
                      <Ionicons name="checkmark" size={20} color="#FFF" />
                      <Text style={styles.actionButtonText}>Aceitar</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            </View>
          ))
        )}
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
    padding: 16,
    backgroundColor: '#FFF'
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333'
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    marginTop: 4
  },
  content: {
    flex: 1,
    padding: 16
  },
  exchangeCard: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4
  },
  exchangeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12
  },
  statusText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: 'bold'
  },
  exchangeType: {
    fontSize: 14,
    color: '#666',
    fontWeight: '600'
  },
  productsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16
  },
  productPreview: {
    flex: 1,
    alignItems: 'center'
  },
  productLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 8,
    fontWeight: '600'
  },
  productPreviewImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
    marginBottom: 8
  },
  imagePlaceholder: {
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center'
  },
  productPreviewTitle: {
    fontSize: 12,
    color: '#333',
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 4
  },
  productPreviewPrice: {
    fontSize: 14,
    color: '#1B5E20',
    fontWeight: 'bold'
  },
  swapIcon: {
    marginHorizontal: 8
  },
  complementContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E8F5E9',
    padding: 8,
    borderRadius: 8,
    marginBottom: 12
  },
  complementText: {
    fontSize: 14,
    color: '#1B5E20',
    fontWeight: 'bold',
    marginLeft: 8
  },
  messageContainer: {
    backgroundColor: '#F5F5F5',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12
  },
  messageLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
    fontWeight: '600'
  },
  messageText: {
    fontSize: 14,
    color: '#333'
  },
  exchangeFooter: {
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
    paddingTop: 12
  },
  exchangePartner: {
    fontSize: 14,
    color: '#666',
    marginBottom: 12
  },
  actionsContainer: {
    flexDirection: 'row',
    gap: 8
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 8
  },
  rejectButton: {
    backgroundColor: '#999'
  },
  acceptButton: {
    backgroundColor: '#1B5E20'
  },
  actionButtonText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: 'bold',
    marginLeft: 4
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 64
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
    marginTop: 16,
    fontWeight: 'bold'
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
    marginTop: 8,
    textAlign: 'center',
    paddingHorizontal: 32
  }
});