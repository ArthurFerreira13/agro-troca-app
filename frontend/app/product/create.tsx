import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
  Image
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/contexts/AuthContext';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import Constants from 'expo-constants';

const API_URL = Constants.expoConfig?.extra?.backendUrl || process.env.EXPO_PUBLIC_BACKEND_URL;

const CATEGORIES = [
  { id: 'graos', label: 'Grãos' },
  { id: 'hortifruti', label: 'Hortifruti' },
  { id: 'gado', label: 'Gado' },
  { id: 'insumos', label: 'Insumos' }
];

const UNITS = ['kg', 'g', 'ton', 'saca', 'arroba', 'unidade', 'litro'];

export default function CreateProductScreen() {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'graos',
    price: '',
    unit: 'kg',
    quantity: '',
    available_for_exchange: false
  });
  const [images, setImages] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const { token, user } = useAuth();
  const router = useRouter();

  const pickImage = async () => {
    if (images.length >= 5) {
      Alert.alert('Limite atingido', 'Você pode adicionar no máximo 5 imagens');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.5,
      base64: true
    });

    if (!result.canceled && result.assets[0].base64) {
      const base64Image = `data:image/jpeg;base64,${result.assets[0].base64}`;
      setImages([...images, base64Image]);
    }
  };

  const removeImage = (index: number) => {
    setImages(images.filter((_, i) => i !== index));
  };

  const handleCreate = async () => {
    if (!formData.title || !formData.description || !formData.price || !formData.quantity) {
      Alert.alert('Erro', 'Preencha todos os campos obrigatórios');
      return;
    }

    if (images.length === 0) {
      Alert.alert('Atenção', 'Adicione pelo menos uma imagem do produto');
      return;
    }

    setLoading(true);
    try {
      // Get location
      const { status } = await Location.requestForegroundPermissionsAsync();
      let location = null;
      
      if (status === 'granted') {
        const loc = await Location.getCurrentPositionAsync({});
        const address = await Location.reverseGeocodeAsync({
          latitude: loc.coords.latitude,
          longitude: loc.coords.longitude
        });
        
        location = {
          lat: loc.coords.latitude,
          lng: loc.coords.longitude,
          address: address[0] ? `${address[0].city}, ${address[0].region}` : 'Unknown'
        };
      } else {
        location = user?.location || null;
      }

      const response = await fetch(`${API_URL}/api/products`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          ...formData,
          price: parseFloat(formData.price),
          quantity: parseFloat(formData.quantity),
          images,
          location
        })
      });

      if (response.ok) {
        Alert.alert('Sucesso', 'Produto criado com sucesso!', [
          { text: 'OK', onPress: () => router.back() }
        ]);
      } else {
        const data = await response.json();
        Alert.alert('Erro', data.detail || 'Erro ao criar produto');
      }
    } catch (error: any) {
      Alert.alert('Erro', error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Novo Anúncio</Text>
        <View style={{ width: 24 }} />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView style={styles.content}>
          {/* Images */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Fotos do Produto *</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {images.map((img, index) => (
                <View key={index} style={styles.imagePreviewContainer}>
                  <Image source={{ uri: img }} style={styles.imagePreview} />
                  <TouchableOpacity
                    style={styles.removeImageButton}
                    onPress={() => removeImage(index)}
                  >
                    <Ionicons name="close-circle" size={24} color="#D32F2F" />
                  </TouchableOpacity>
                </View>
              ))}
              {images.length < 5 && (
                <TouchableOpacity style={styles.addImageButton} onPress={pickImage}>
                  <Ionicons name="camera" size={32} color="#1B5E20" />
                  <Text style={styles.addImageText}>Adicionar</Text>
                </TouchableOpacity>
              )}
            </ScrollView>
          </View>

          {/* Title */}
          <View style={styles.section}>
            <Text style={styles.label}>Título *</Text>
            <TextInput
              style={styles.input}
              placeholder="Ex: Soja de alta qualidade"
              value={formData.title}
              onChangeText={(text) => setFormData({ ...formData, title: text })}
            />
          </View>

          {/* Category */}
          <View style={styles.section}>
            <Text style={styles.label}>Categoria *</Text>
            <View style={styles.categoryGrid}>
              {CATEGORIES.map(cat => (
                <TouchableOpacity
                  key={cat.id}
                  style={[
                    styles.categoryButton,
                    formData.category === cat.id && styles.categoryButtonActive
                  ]}
                  onPress={() => setFormData({ ...formData, category: cat.id })}
                >
                  <Text
                    style={[
                      styles.categoryButtonText,
                      formData.category === cat.id && styles.categoryButtonTextActive
                    ]}
                  >
                    {cat.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Price & Unit */}
          <View style={styles.row}>
            <View style={[styles.section, { flex: 1, marginRight: 8 }]}>
              <Text style={styles.label}>Preço *</Text>
              <TextInput
                style={styles.input}
                placeholder="0.00"
                keyboardType="decimal-pad"
                value={formData.price}
                onChangeText={(text) => setFormData({ ...formData, price: text })}
              />
            </View>
            <View style={[styles.section, { flex: 1, marginLeft: 8 }]}>
              <Text style={styles.label}>Unidade *</Text>
              <View style={styles.unitPicker}>
                <TouchableOpacity
                  style={styles.unitButton}
                  onPress={() => {
                    Alert.alert(
                      'Selecionar Unidade',
                      '',
                      UNITS.map(unit => ({
                        text: unit,
                        onPress: () => setFormData({ ...formData, unit })
                      }))
                    );
                  }}
                >
                  <Text style={styles.unitButtonText}>{formData.unit}</Text>
                  <Ionicons name="chevron-down" size={20} color="#666" />
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {/* Quantity */}
          <View style={styles.section}>
            <Text style={styles.label}>Quantidade Disponível *</Text>
            <TextInput
              style={styles.input}
              placeholder="Ex: 100"
              keyboardType="decimal-pad"
              value={formData.quantity}
              onChangeText={(text) => setFormData({ ...formData, quantity: text })}
            />
          </View>

          {/* Description */}
          <View style={styles.section}>
            <Text style={styles.label}>Descrição *</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Descreva o produto, características, qualidade..."
              multiline
              numberOfLines={4}
              value={formData.description}
              onChangeText={(text) => setFormData({ ...formData, description: text })}
            />
          </View>

          {/* Exchange Toggle */}
          <TouchableOpacity
            style={styles.exchangeToggle}
            onPress={() =>
              setFormData({
                ...formData,
                available_for_exchange: !formData.available_for_exchange
              })
            }
          >
            <View style={styles.exchangeToggleLeft}>
              <Ionicons name="swap-horizontal" size={24} color="#1B5E20" />
              <View style={styles.exchangeToggleText}>
                <Text style={styles.exchangeToggleTitle}>Aceitar Trocas (Escambo)</Text>
                <Text style={styles.exchangeToggleSubtitle}>
                  Permita que outros produtores proponham trocas
                </Text>
              </View>
            </View>
            <View
              style={[
                styles.switch,
                formData.available_for_exchange && styles.switchActive
              ]}
            >
              <View
                style={[
                  styles.switchThumb,
                  formData.available_for_exchange && styles.switchThumbActive
                ]}
              />
            </View>
          </TouchableOpacity>

          {/* Create Button */}
          <TouchableOpacity
            style={styles.createButton}
            onPress={handleCreate}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFF" />
            ) : (
              <>
                <Ionicons name="checkmark-circle" size={24} color="#FFF" />
                <Text style={styles.createButtonText}>Criar Anúncio</Text>
              </>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5'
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
  keyboardView: {
    flex: 1
  },
  content: {
    flex: 1,
    padding: 16
  },
  section: {
    marginBottom: 24
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
    marginBottom: 8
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
    height: 120,
    textAlignVertical: 'top'
  },
  row: {
    flexDirection: 'row'
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8
  },
  categoryButton: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 20,
    backgroundColor: '#FFF',
    borderWidth: 2,
    borderColor: '#E0E0E0'
  },
  categoryButtonActive: {
    backgroundColor: '#1B5E20',
    borderColor: '#1B5E20'
  },
  categoryButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666'
  },
  categoryButtonTextActive: {
    color: '#FFF'
  },
  unitPicker: {
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 12
  },
  unitButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16
  },
  unitButtonText: {
    fontSize: 16,
    color: '#333'
  },
  imagePreviewContainer: {
    position: 'relative',
    marginRight: 12
  },
  imagePreview: {
    width: 120,
    height: 120,
    borderRadius: 12
  },
  removeImageButton: {
    position: 'absolute',
    top: -8,
    right: -8
  },
  addImageButton: {
    width: 120,
    height: 120,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#1B5E20',
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#E8F5E9'
  },
  addImageText: {
    fontSize: 12,
    color: '#1B5E20',
    marginTop: 8,
    fontWeight: '600'
  },
  exchangeToggle: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 24
  },
  exchangeToggleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1
  },
  exchangeToggleText: {
    marginLeft: 12,
    flex: 1
  },
  exchangeToggleTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4
  },
  exchangeToggleSubtitle: {
    fontSize: 12,
    color: '#666'
  },
  switch: {
    width: 52,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#E0E0E0',
    padding: 2,
    justifyContent: 'center'
  },
  switchActive: {
    backgroundColor: '#1B5E20'
  },
  switchThumb: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FFF'
  },
  switchThumbActive: {
    alignSelf: 'flex-end'
  },
  createButton: {
    flexDirection: 'row',
    backgroundColor: '#1B5E20',
    height: 56,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24
  },
  createButtonText: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 8
  }
});
