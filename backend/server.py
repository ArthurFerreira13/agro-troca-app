from fastapi import FastAPI, HTTPException, Depends, status, Query
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List
from datetime import datetime, timedelta
from pymongo import MongoClient, GEOSPHERE
from bson import ObjectId
import jwt
import bcrypt
import os
from dotenv import load_dotenv
import re

load_dotenv()

app = FastAPI(title="AgroTroca API")

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# MongoDB
MONGO_URL = os.getenv("MONGO_URL", "mongodb://localhost:27017")
client = MongoClient(MONGO_URL)
db = client[os.getenv("DB_NAME", "agrotroca")]

# Collections
users_collection = db["users"]
products_collection = db["products"]
exchanges_collection = db["exchanges"]
messages_collection = db["messages"]

# Create indexes
products_collection.create_index([("location", GEOSPHERE)])
users_collection.create_index("email", unique=True)
users_collection.create_index("cpf", unique=True)

# JWT Config
SECRET_KEY = os.getenv("JWT_SECRET", "agritroca-secret-key-2024")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_DAYS = 30

security = HTTPBearer()

# Helper Functions
def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(days=ACCESS_TOKEN_EXPIRE_DAYS)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

def verify_token(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("user_id")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid token")
        return user_id
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

def validate_cpf(cpf: str) -> bool:
    cpf = re.sub(r'\D', '', cpf)
    if len(cpf) != 11 or cpf == cpf[0] * 11:
        return False
    return True

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

# Models
class LocationModel(BaseModel):
    lat: float
    lng: float
    address: str

class RegisterRequest(BaseModel):
    email: EmailStr
    password: str
    name: str
    cpf: str
    phone: str
    property_name: Optional[str] = None
    location: Optional[LocationModel] = None
    profile_photo: Optional[str] = None

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class UpdateProfileRequest(BaseModel):
    name: Optional[str] = None
    phone: Optional[str] = None
    property_name: Optional[str] = None
    location: Optional[LocationModel] = None
    profile_photo: Optional[str] = None

class ProductRequest(BaseModel):
    title: str
    description: str
    category: str
    price: float
    unit: str = "kg"
    quantity: float
    images: List[str] = []
    available_for_exchange: bool = False
    location: Optional[LocationModel] = None

class ExchangeRequest(BaseModel):
    offered_product_id: str
    requested_product_id: str
    complement_amount: float = 0.0
    message: Optional[str] = None

class ExchangeResponseRequest(BaseModel):
    status: str  # "accepted" or "rejected"

class MessageRequest(BaseModel):
    to_user_id: str
    content: str
    product_id: Optional[str] = None

# Mock CEPEA Pricing Data
MOCK_PRICING = {
    "soja": {"price": 135.50, "unit": "saca_60kg", "currency": "BRL", "updated": "2024-01-15"},
    "milho": {"price": 68.20, "unit": "saca_60kg", "currency": "BRL", "updated": "2024-01-15"},
    "cafe": {"price": 1250.00, "unit": "saca_60kg", "currency": "BRL", "updated": "2024-01-15"},
    "boi_gordo": {"price": 285.00, "unit": "arroba", "currency": "BRL", "updated": "2024-01-15"},
    "frango": {"price": 8.50, "unit": "kg", "currency": "BRL", "updated": "2024-01-15"},
}

# Routes
@app.get("/api")
def read_root():
    return {"message": "AgroTroca API is running", "version": "1.0.0"}

@app.post("/api/auth/register")
def register(req: RegisterRequest):
    # Validate CPF
    if not validate_cpf(req.cpf):
        raise HTTPException(status_code=400, detail="CPF inválido")
    
    # Check if user exists
    if users_collection.find_one({"email": req.email}):
        raise HTTPException(status_code=400, detail="Email já cadastrado")
    
    if users_collection.find_one({"cpf": req.cpf}):
        raise HTTPException(status_code=400, detail="CPF já cadastrado")
    
    # Create user
    user_data = {
        "email": req.email,
        "password_hash": hash_password(req.password),
        "name": req.name,
        "cpf": req.cpf,
        "phone": req.phone,
        "property_name": req.property_name,
        "location": req.location.dict() if req.location else None,
        "profile_photo": req.profile_photo,
        "rating": 5.0,
        "total_ratings": 0,
        "created_at": datetime.utcnow()
    }
    
    result = users_collection.insert_one(user_data)
    user_id = str(result.inserted_id)
    
    token = create_access_token({"user_id": user_id})
    
    return {
        "token": token,
        "user": {
            "id": user_id,
            "email": req.email,
            "name": req.name,
            "cpf": req.cpf,
            "phone": req.phone,
            "property_name": req.property_name,
            "location": req.location.dict() if req.location else None,
            "profile_photo": req.profile_photo,
            "rating": 5.0
        }
    }

@app.post("/api/auth/login")
def login(req: LoginRequest):
    user = users_collection.find_one({"email": req.email})
    if not user or not verify_password(req.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Email ou senha inválidos")
    
    token = create_access_token({"user_id": str(user["_id"])})
    
    return {
        "token": token,
        "user": {
            "id": str(user["_id"]),
            "email": user["email"],
            "name": user["name"],
            "cpf": user["cpf"],
            "phone": user["phone"],
            "property_name": user.get("property_name"),
            "location": user.get("location"),
            "profile_photo": user.get("profile_photo"),
            "rating": user.get("rating", 5.0)
        }
    }

@app.get("/api/auth/me")
def get_current_user(user_id: str = Depends(verify_token)):
    user = users_collection.find_one({"_id": ObjectId(user_id)})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    return {
        "id": str(user["_id"]),
        "email": user["email"],
        "name": user["name"],
        "cpf": user["cpf"],
        "phone": user["phone"],
        "property_name": user.get("property_name"),
        "location": user.get("location"),
        "profile_photo": user.get("profile_photo"),
        "rating": user.get("rating", 5.0)
    }

@app.put("/api/users/profile")
def update_profile(req: UpdateProfileRequest, user_id: str = Depends(verify_token)):
    update_data = {k: v for k, v in req.dict().items() if v is not None}
    if "location" in update_data and update_data["location"]:
        update_data["location"] = update_data["location"]
    
    users_collection.update_one(
        {"_id": ObjectId(user_id)},
        {"$set": update_data}
    )
    
    user = users_collection.find_one({"_id": ObjectId(user_id)})
    return {
        "id": str(user["_id"]),
        "email": user["email"],
        "name": user["name"],
        "cpf": user["cpf"],
        "phone": user["phone"],
        "property_name": user.get("property_name"),
        "location": user.get("location"),
        "profile_photo": user.get("profile_photo"),
        "rating": user.get("rating", 5.0)
    }

@app.post("/api/products")
def create_product(req: ProductRequest, user_id: str = Depends(verify_token)):
    product_data = {
        "user_id": user_id,
        "title": req.title,
        "description": req.description,
        "category": req.category,
        "price": req.price,
        "unit": req.unit,
        "quantity": req.quantity,
        "images": req.images,
        "available_for_exchange": req.available_for_exchange,
        "location": req.location.dict() if req.location else None,
        "status": "active",
        "created_at": datetime.utcnow()
    }
    
    result = products_collection.insert_one(product_data)
    product_id = str(result.inserted_id)
    
    return {"id": product_id, **product_data, "_id": None}

@app.get("/api/products")
def get_products(
    category: Optional[str] = None,
    search: Optional[str] = None,
    available_for_exchange: Optional[bool] = None,
    user_id: Optional[str] = None,
    skip: int = 0,
    limit: int = 50
):
    query = {"status": "active"}
    
    if category:
        query["category"] = category
    if available_for_exchange is not None:
        query["available_for_exchange"] = available_for_exchange
    if user_id:
        query["user_id"] = user_id
    if search:
        query["$or"] = [
            {"title": {"$regex": search, "$options": "i"}},
            {"description": {"$regex": search, "$options": "i"}}
        ]
    
    products = list(products_collection.find(query).sort("created_at", -1).skip(skip).limit(limit))
    
    # Batch fetch users to avoid N+1 queries
    user_ids = list(set([p["user_id"] for p in products]))
    users = {str(u["_id"]): u for u in users_collection.find({"_id": {"$in": [ObjectId(uid) for uid in user_ids]}})}
    
    result = []
    for product in products:
        user = users.get(product["user_id"])
        result.append({
            "id": str(product["_id"]),
            "user_id": product["user_id"],
            "user_name": user["name"] if user else "Unknown",
            "user_photo": user.get("profile_photo") if user else None,
            "user_rating": user.get("rating", 5.0) if user else 5.0,
            "title": product["title"],
            "description": product["description"],
            "category": product["category"],
            "price": product["price"],
            "unit": product["unit"],
            "quantity": product["quantity"],
            "images": product["images"],
            "available_for_exchange": product["available_for_exchange"],
            "location": product.get("location"),
            "status": product["status"],
            "created_at": product["created_at"].isoformat()
        })
    
    return {"products": result, "total": len(result)}

@app.get("/api/products/{product_id}")
def get_product(product_id: str):
    product = products_collection.find_one({"_id": ObjectId(product_id)})
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    user = users_collection.find_one({"_id": ObjectId(product["user_id"])})
    
    return {
        "id": str(product["_id"]),
        "user_id": product["user_id"],
        "user_name": user["name"] if user else "Unknown",
        "user_phone": user["phone"] if user else None,
        "user_photo": user.get("profile_photo") if user else None,
        "user_rating": user.get("rating", 5.0) if user else 5.0,
        "user_property": user.get("property_name") if user else None,
        "title": product["title"],
        "description": product["description"],
        "category": product["category"],
        "price": product["price"],
        "unit": product["unit"],
        "quantity": product["quantity"],
        "images": product["images"],
        "available_for_exchange": product["available_for_exchange"],
        "location": product.get("location"),
        "status": product["status"],
        "created_at": product["created_at"].isoformat()
    }

@app.put("/api/products/{product_id}")
def update_product(product_id: str, req: ProductRequest, user_id: str = Depends(verify_token)):
    product = products_collection.find_one({"_id": ObjectId(product_id)})
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    if product["user_id"] != user_id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    update_data = req.dict()
    if update_data.get("location"):
        update_data["location"] = update_data["location"]
    
    products_collection.update_one(
        {"_id": ObjectId(product_id)},
        {"$set": update_data}
    )
    
    return {"message": "Product updated successfully"}

@app.delete("/api/products/{product_id}")
def delete_product(product_id: str, user_id: str = Depends(verify_token)):
    product = products_collection.find_one({"_id": ObjectId(product_id)})
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    if product["user_id"] != user_id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    products_collection.update_one(
        {"_id": ObjectId(product_id)},
        {"$set": {"status": "deleted"}}
    )
    
    return {"message": "Product deleted successfully"}

@app.post("/api/exchanges")
def create_exchange(req: ExchangeRequest, user_id: str = Depends(verify_token)):
    # Validate products exist
    offered = products_collection.find_one({"_id": ObjectId(req.offered_product_id)})
    requested = products_collection.find_one({"_id": ObjectId(req.requested_product_id)})
    
    if not offered or not requested:
        raise HTTPException(status_code=404, detail="Product not found")
    
    if offered["user_id"] != user_id:
        raise HTTPException(status_code=403, detail="You don't own the offered product")
    
    exchange_data = {
        "from_user_id": user_id,
        "to_user_id": requested["user_id"],
        "offered_product_id": req.offered_product_id,
        "requested_product_id": req.requested_product_id,
        "complement_amount": req.complement_amount,
        "message": req.message,
        "status": "pending",
        "created_at": datetime.utcnow()
    }
    
    result = exchanges_collection.insert_one(exchange_data)
    
    return {"id": str(result.inserted_id), "message": "Exchange proposal sent"}

@app.get("/api/exchanges")
def get_exchanges(user_id: str = Depends(verify_token)):
    # Get exchanges where user is sender or receiver (limited to 100)
    exchanges = list(exchanges_collection.find({
        "$or": [
            {"from_user_id": user_id},
            {"to_user_id": user_id}
        ]
    }).sort("created_at", -1).limit(100))
    
    # Batch fetch all products and users to avoid N+1 queries
    product_ids = []
    user_ids = []
    for exchange in exchanges:
        product_ids.extend([exchange["offered_product_id"], exchange["requested_product_id"]])
        user_ids.extend([exchange["from_user_id"], exchange["to_user_id"]])
    
    products = {str(p["_id"]): p for p in products_collection.find({"_id": {"$in": [ObjectId(pid) for pid in product_ids]}})}
    users = {str(u["_id"]): u for u in users_collection.find({"_id": {"$in": [ObjectId(uid) for uid in user_ids]}})}
    
    result = []
    for exchange in exchanges:
        offered_product = products.get(exchange["offered_product_id"])
        requested_product = products.get(exchange["requested_product_id"])
        from_user = users.get(exchange["from_user_id"])
        to_user = users.get(exchange["to_user_id"])
        
        result.append({
            "id": str(exchange["_id"]),
            "from_user_id": exchange["from_user_id"],
            "from_user_name": from_user["name"] if from_user else "Unknown",
            "to_user_id": exchange["to_user_id"],
            "to_user_name": to_user["name"] if to_user else "Unknown",
            "offered_product": {
                "id": str(offered_product["_id"]),
                "title": offered_product["title"],
                "price": offered_product["price"],
                "images": offered_product["images"]
            } if offered_product else None,
            "requested_product": {
                "id": str(requested_product["_id"]),
                "title": requested_product["title"],
                "price": requested_product["price"],
                "images": requested_product["images"]
            } if requested_product else None,
            "complement_amount": exchange["complement_amount"],
            "message": exchange.get("message"),
            "status": exchange["status"],
            "created_at": exchange["created_at"].isoformat(),
            "is_sender": exchange["from_user_id"] == user_id
        })
    
    return {"exchanges": result}

@app.put("/api/exchanges/{exchange_id}/respond")
def respond_to_exchange(exchange_id: str, req: ExchangeResponseRequest, user_id: str = Depends(verify_token)):
    exchange = exchanges_collection.find_one({"_id": ObjectId(exchange_id)})
    if not exchange:
        raise HTTPException(status_code=404, detail="Exchange not found")
    
    if exchange["to_user_id"] != user_id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    if exchange["status"] != "pending":
        raise HTTPException(status_code=400, detail="Exchange already responded")
    
    exchanges_collection.update_one(
        {"_id": ObjectId(exchange_id)},
        {"$set": {"status": req.status}}
    )
    
    return {"message": f"Exchange {req.status}"}

@app.get("/api/messages/{other_user_id}")
def get_messages(other_user_id: str, user_id: str = Depends(verify_token)):
    messages = list(messages_collection.find({
        "$or": [
            {"from_user_id": user_id, "to_user_id": other_user_id},
            {"from_user_id": other_user_id, "to_user_id": user_id}
        ]
    }).sort("created_at", 1))
    
    result = []
    for msg in messages:
        result.append({
            "id": str(msg["_id"]),
            "from_user_id": msg["from_user_id"],
            "to_user_id": msg["to_user_id"],
            "content": msg["content"],
            "product_id": msg.get("product_id"),
            "read": msg.get("read", False),
            "created_at": msg["created_at"].isoformat(),
            "is_mine": msg["from_user_id"] == user_id
        })
    
    return {"messages": result}

@app.post("/api/messages")
def send_message(req: MessageRequest, user_id: str = Depends(verify_token)):
    message_data = {
        "from_user_id": user_id,
        "to_user_id": req.to_user_id,
        "content": req.content,
        "product_id": req.product_id,
        "read": False,
        "created_at": datetime.utcnow()
    }
    
    result = messages_collection.insert_one(message_data)
    
    return {"id": str(result.inserted_id), "message": "Message sent"}

@app.get("/api/messages/conversations")
def get_conversations(user_id: str = Depends(verify_token)):
    # Get unique conversations
    pipeline = [
        {"$match": {"$or": [{"from_user_id": user_id}, {"to_user_id": user_id}]}},
        {"$sort": {"created_at": -1}},
        {"$group": {
            "_id": {
                "$cond": [
                    {"$eq": ["$from_user_id", user_id]},
                    "$to_user_id",
                    "$from_user_id"
                ]
            },
            "last_message": {"$first": "$$ROOT"}
        }}
    ]
    
    conversations = list(messages_collection.aggregate(pipeline))
    
    # Batch fetch all users
    other_user_ids = [conv["_id"] for conv in conversations]
    users = {str(u["_id"]): u for u in users_collection.find({"_id": {"$in": [ObjectId(uid) for uid in other_user_ids]}})}
    
    # Batch count unread messages
    unread_pipeline = [
        {"$match": {"to_user_id": user_id, "read": False}},
        {"$group": {"_id": "$from_user_id", "count": {"$sum": 1}}}
    ]
    unread_counts = {item["_id"]: item["count"] for item in messages_collection.aggregate(unread_pipeline)}
    
    result = []
    for conv in conversations:
        other_user_id = conv["_id"]
        other_user = users.get(other_user_id)
        last_msg = conv["last_message"]
        
        result.append({
            "user_id": other_user_id,
            "user_name": other_user["name"] if other_user else "Unknown",
            "user_photo": other_user.get("profile_photo") if other_user else None,
            "last_message": last_msg["content"],
            "last_message_time": last_msg["created_at"].isoformat(),
            "unread_count": unread_counts.get(other_user_id, 0)
        })
    
    return {"conversations": result}

@app.get("/api/mock/pricing")
def get_mock_pricing():
    return MOCK_PRICING

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)