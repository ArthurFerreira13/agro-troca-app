# 🌱 AgroTroca - Agricultural Marketplace with Barter System

AgroTroca is a mobile-first agricultural marketplace connecting Brazilian farmers, suppliers, and buyers. The platform facilitates direct negotiations, product exchanges (escambo), and rural services.

## 🎯 MVP Features Implemented

### ✅ Core Features
- **User Authentication**: JWT-based email/password authentication with CPF validation
- **User Profiles**: Photo uploads, location tracking, property information, and ratings
- **Product Marketplace**: Browse, search, and filter agricultural products
- **Escambo (Barter) System**: Propose and manage product exchanges with automatic price calculations
- **Messaging System**: In-app conversations between users
- **Geolocation**: Location-based product discovery
- **Offline Support**: Ready for offline-first implementation with AsyncStorage

### 📦 Product Categories
- Grãos (Grains): soja, milho, café
- Hortifruti (Produce)
- Gado (Livestock)
- Insumos (Agricultural inputs)

## 🛠️ Tech Stack

### Frontend (Mobile)
- **Framework**: Expo (React Native)
- **Navigation**: expo-router (file-based routing)
- **State Management**: React Context API
- **Storage**: AsyncStorage
- **UI Components**: React Native core components
- **Icons**: @expo/vector-icons
- **Image Handling**: expo-image-picker (base64 format)
- **Location**: expo-location

### Backend
- **Framework**: FastAPI (Python)
- **Database**: MongoDB
- **Authentication**: JWT with bcrypt password hashing
- **Validation**: Pydantic models
- **API Design**: RESTful

### Infrastructure
- **Container**: Docker with Kubernetes
- **Services**: Supervisor for process management
- **Proxy**: Nginx routing

## 📁 Project Structure

```
app/
├── backend/
│   ├── server.py          # Main FastAPI application
│   ├── requirements.txt   # Python dependencies
│   └── .env              # Environment variables
│
├── frontend/
│   ├── app/              # Expo Router app directory
│   │   ├── (auth)/       # Authentication screens
│   │   │   ├── login.tsx
│   │   │   └── register.tsx
│   │   ├── (tabs)/       # Main app tabs
│   │   │   ├── index.tsx      # Marketplace home
│   │   │   ├── exchanges.tsx  # Escambo proposals
│   │   │   ├── messages.tsx   # Conversations
│   │   │   └── profile.tsx    # User profile
│   │   ├── product/      # Product screens
│   │   │   ├── [id].tsx           # Product details
│   │   │   ├── create.tsx         # Create product
│   │   │   └── propose-exchange.tsx  # Propose barter
│   │   └── index.tsx     # App entry point
│   │
│   ├── src/
│   │   └── contexts/
│   │       └── AuthContext.tsx  # Auth state management
│   │
│   ├── package.json
│   └── app.json
│
└── README.md
```

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ and yarn
- Python 3.10+
- MongoDB
- Expo Go app (for mobile testing)

### Installation

1. **Backend Setup**
```bash
cd backend
pip install -r requirements.txt
python server.py
```

2. **Frontend Setup**
```bash
cd frontend
yarn install
yarn start
```

3. **Access the App**
- Scan the QR code with Expo Go app
- Or access via web browser (development only)

## 🔑 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user

### Products
- `GET /api/products` - List products (with filters)
- `POST /api/products` - Create product
- `GET /api/products/{id}` - Get product details
- `PUT /api/products/{id}` - Update product
- `DELETE /api/products/{id}` - Delete product

### Exchanges (Escambo)
- `POST /api/exchanges` - Propose exchange
- `GET /api/exchanges` - List user's exchanges
- `PUT /api/exchanges/{id}/respond` - Accept/reject exchange

### Messages
- `GET /api/messages/conversations` - List conversations
- `GET /api/messages/{user_id}` - Get messages with user
- `POST /api/messages` - Send message

### Mock Data
- `GET /api/mock/pricing` - Get CEPEA pricing data (mock)

## 💾 Database Models

### User
```javascript
{
  email: string,
  password_hash: string,
  name: string,
  cpf: string (unique),
  phone: string,
  property_name: string?,
  location: { lat, lng, address }?,
  profile_photo: string (base64)?,
  rating: number,
  total_ratings: number
}
```

### Product
```javascript
{
  user_id: string,
  title: string,
  description: string,
  category: string,
  price: number,
  unit: string,
  quantity: number,
  images: string[] (base64),
  available_for_exchange: boolean,
  location: { lat, lng, address }?,
  status: "active" | "deleted"
}
```

### Exchange
```javascript
{
  from_user_id: string,
  to_user_id: string,
  offered_product_id: string,
  requested_product_id: string,
  complement_amount: number,
  message: string?,
  status: "pending" | "accepted" | "rejected"
}
```

### Message
```javascript
{
  from_user_id: string,
  to_user_id: string,
  content: string,
  product_id: string?,
  read: boolean
}
```

## 🎨 Design System

### Colors
- **Primary Green**: #1B5E20
- **Secondary Yellow**: #F57F17
- **Background**: #F5F5F5
- **White**: #FFFFFF
- **Text**: #333333
- **Gray**: #666666

### Typography
- Large titles: 24-32px, bold
- Body text: 14-16px
- Labels: 12-14px

### Components
- **Touch Targets**: Minimum 44x44 points (iOS) / 48x48 (Android)
- **Border Radius**: 8-12px for cards, 20-24px for buttons
- **Spacing**: 8pt grid (8, 16, 24, 32px)

## 🔒 Security Features

- CPF validation on registration
- Password hashing with bcrypt
- JWT token authentication
- Secure image storage (base64)
- Input validation with Pydantic

## 📱 Mobile Features

- **Responsive Design**: Works on all screen sizes
- **Touch-Friendly**: Large touch targets for rural users
- **Image Upload**: Camera and gallery access
- **Location Services**: GPS integration
- **Offline Ready**: AsyncStorage for local data
- **Brazilian Localization**: Portuguese language, CPF format, phone format

## 🚧 Future Enhancements

### Phase 2
- Machinery rental marketplace
- Services marketplace (planting, harvesting, consulting)
- Real-time chat with WebSockets
- Push notifications

### Phase 3
- PIX payment integration
- Real CEPEA/CONAB API integration
- Weather data integration (INMET)
- Advanced search and filters

### Phase 4
- Cooperative features
- Analytics dashboard
- Rating and review system
- Multi-language support

## 📊 Mock Data

Currently using mock data for:
- **CEPEA Pricing**: Soja, Milho, Café, Boi Gordo, Frango
- All market prices are simulated for development

## 🤝 Contributing

This is an MVP project. Future contributions welcome for:
- Real API integrations
- Payment gateway integration
- Advanced offline sync
- Performance optimizations
- Accessibility improvements

## 📄 License

This project is proprietary software.

## 📞 Support

For questions or issues, please contact the development team.

---

**Built with ❤️ for Brazilian farmers** 🇧🇷
