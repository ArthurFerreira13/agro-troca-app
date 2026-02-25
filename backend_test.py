#!/usr/bin/env python3
"""
AgriTroca Backend API Testing Suite
Tests all backend endpoints with realistic Brazilian agricultural data
"""

import requests
import json
import sys
from typing import Dict, Any, Optional

# Backend URL from environment
BASE_URL = "https://agri-connect-86.preview.emergentagent.com"

class TestColors:
    GREEN = '\033[92m'
    RED = '\033[91m'
    BLUE = '\033[94m'
    YELLOW = '\033[93m'
    END = '\033[0m'

class AgriTrocaAPITest:
    def __init__(self):
        self.base_url = BASE_URL
        self.auth_token = None
        self.user_data = None
        self.product_ids = []
        self.exchange_id = None
        
    def log(self, message: str, color: str = TestColors.BLUE):
        print(f"{color}{message}{TestColors.END}")
        
    def log_success(self, message: str):
        print(f"{TestColors.GREEN}✅ {message}{TestColors.END}")
        
    def log_error(self, message: str):
        print(f"{TestColors.RED}❌ {message}{TestColors.END}")
        
    def log_warning(self, message: str):
        print(f"{TestColors.YELLOW}⚠️  {message}{TestColors.END}")
    
    def make_request(self, method: str, endpoint: str, data: Optional[Dict] = None, 
                    headers: Optional[Dict] = None) -> tuple[bool, Any]:
        """Make HTTP request and return (success, response_data)"""
        url = f"{self.base_url}{endpoint}"
        
        # Add auth header if token exists
        if self.auth_token and headers is None:
            headers = {"Authorization": f"Bearer {self.auth_token}"}
        elif self.auth_token and headers:
            headers["Authorization"] = f"Bearer {self.auth_token}"
        
        try:
            if method.upper() == "GET":
                response = requests.get(url, headers=headers, timeout=30)
            elif method.upper() == "POST":
                response = requests.post(url, json=data, headers=headers, timeout=30)
            elif method.upper() == "PUT":
                response = requests.put(url, json=data, headers=headers, timeout=30)
            elif method.upper() == "DELETE":
                response = requests.delete(url, headers=headers, timeout=30)
            else:
                return False, f"Unsupported method: {method}"
                
            if response.status_code >= 400:
                return False, {"status_code": response.status_code, "error": response.text}
                
            return True, response.json() if response.text else {}
            
        except requests.exceptions.RequestException as e:
            return False, f"Request failed: {str(e)}"
        except json.JSONDecodeError as e:
            return False, f"JSON decode error: {str(e)}"
    
    def test_health_check(self) -> bool:
        """Test API health check endpoint"""
        self.log("Testing API Health Check...")
        
        success, response = self.make_request("GET", "/api")
        
        if not success:
            self.log_error(f"Health check failed: {response}")
            return False
            
        if "message" not in response or "version" not in response:
            self.log_error(f"Health check missing required fields: {response}")
            return False
            
        self.log_success(f"Health check passed: {response['message']} v{response['version']}")
        return True
    
    def test_user_registration(self) -> bool:
        """Test user registration with realistic Brazilian data"""
        self.log("Testing User Registration...")
        
        registration_data = {
            "email": "joao@fazenda.com",
            "password": "senha123",
            "name": "João Silva",
            "cpf": "12345678901",
            "phone": "(11) 98765-4321",
            "property_name": "Fazenda São João"
        }
        
        success, response = self.make_request("POST", "/api/auth/register", registration_data)
        
        if not success:
            self.log_error(f"Registration failed: {response}")
            return False
        
        # Verify response structure
        required_fields = ["token", "user"]
        for field in required_fields:
            if field not in response:
                self.log_error(f"Registration response missing {field}")
                return False
        
        # Store auth token and user data
        self.auth_token = response["token"]
        self.user_data = response["user"]
        
        self.log_success(f"User registered successfully: {self.user_data['name']}")
        return True
    
    def test_user_login(self) -> bool:
        """Test user login"""
        self.log("Testing User Login...")
        
        login_data = {
            "email": "joao@fazenda.com",
            "password": "senha123"
        }
        
        success, response = self.make_request("POST", "/api/auth/login", login_data)
        
        if not success:
            self.log_error(f"Login failed: {response}")
            return False
        
        # Verify response structure
        if "token" not in response or "user" not in response:
            self.log_error(f"Login response missing required fields: {response}")
            return False
        
        self.log_success(f"User login successful: {response['user']['name']}")
        return True
    
    def test_get_current_user(self) -> bool:
        """Test getting current user details"""
        self.log("Testing Get Current User...")
        
        if not self.auth_token:
            self.log_error("No auth token available for user test")
            return False
        
        success, response = self.make_request("GET", "/api/auth/me")
        
        if not success:
            self.log_error(f"Get current user failed: {response}")
            return False
        
        # Verify user data
        required_fields = ["id", "email", "name", "cpf", "phone"]
        for field in required_fields:
            if field not in response:
                self.log_error(f"User response missing {field}")
                return False
        
        self.log_success(f"Current user retrieved: {response['name']}")
        return True
    
    def test_create_products(self) -> bool:
        """Create 2 products for testing exchanges"""
        self.log("Testing Product Creation...")
        
        if not self.auth_token:
            self.log_error("No auth token available for product creation")
            return False
        
        # Product 1: Soja Premium
        product1_data = {
            "title": "Soja Premium",
            "description": "Soja de alta qualidade",
            "category": "graos",
            "price": 150.00,
            "unit": "saca",
            "quantity": 100,
            "available_for_exchange": True,
            "images": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="]
        }
        
        success1, response1 = self.make_request("POST", "/api/products", product1_data)
        
        if not success1:
            self.log_error(f"Product 1 creation failed: {response1}")
            return False
        
        if "id" not in response1:
            self.log_error(f"Product 1 response missing ID: {response1}")
            return False
            
        self.product_ids.append(response1["id"])
        self.log_success(f"Product 1 created: {response1['title']} (ID: {response1['id']})")
        
        # Product 2: Milho Amarelo
        product2_data = {
            "title": "Milho Amarelo",
            "description": "Milho fresco da colheita",
            "category": "graos",
            "price": 80.00,
            "unit": "saca",
            "quantity": 200,
            "available_for_exchange": True,
            "images": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="]
        }
        
        success2, response2 = self.make_request("POST", "/api/products", product2_data)
        
        if not success2:
            self.log_error(f"Product 2 creation failed: {response2}")
            return False
        
        if "id" not in response2:
            self.log_error(f"Product 2 response missing ID: {response2}")
            return False
            
        self.product_ids.append(response2["id"])
        self.log_success(f"Product 2 created: {response2['title']} (ID: {response2['id']})")
        
        return True
    
    def test_list_products(self) -> bool:
        """Test various product listing scenarios"""
        self.log("Testing Product Listing...")
        
        # Test 1: List all products
        success1, response1 = self.make_request("GET", "/api/products")
        
        if not success1:
            self.log_error(f"List all products failed: {response1}")
            return False
        
        if "products" not in response1:
            self.log_error(f"Products list response missing 'products' field: {response1}")
            return False
        
        self.log_success(f"All products listed: {len(response1['products'])} products found")
        
        # Test 2: Filter by category
        success2, response2 = self.make_request("GET", "/api/products?category=graos")
        
        if not success2:
            self.log_error(f"Filter by category failed: {response2}")
            return False
        
        self.log_success(f"Products filtered by category 'graos': {len(response2['products'])} products")
        
        # Test 3: Filter by available_for_exchange
        success3, response3 = self.make_request("GET", "/api/products?available_for_exchange=true")
        
        if not success3:
            self.log_error(f"Filter by exchange availability failed: {response3}")
            return False
        
        self.log_success(f"Products available for exchange: {len(response3['products'])} products")
        
        return True
    
    def test_get_product_details(self) -> bool:
        """Test getting specific product details"""
        self.log("Testing Product Details...")
        
        if not self.product_ids:
            self.log_error("No product IDs available for detail testing")
            return False
        
        product_id = self.product_ids[0]
        success, response = self.make_request("GET", f"/api/products/{product_id}")
        
        if not success:
            self.log_error(f"Get product details failed: {response}")
            return False
        
        # Verify response structure
        required_fields = ["id", "title", "description", "category", "price", "user_name"]
        for field in required_fields:
            if field not in response:
                self.log_error(f"Product details missing {field}")
                return False
        
        self.log_success(f"Product details retrieved: {response['title']} by {response['user_name']}")
        return True
    
    def test_create_exchange_proposal(self) -> bool:
        """Test creating an exchange proposal"""
        self.log("Testing Exchange Proposal Creation...")
        
        if len(self.product_ids) < 2:
            self.log_error("Need at least 2 products to create exchange proposal")
            return False
        
        if not self.auth_token:
            self.log_error("No auth token available for exchange creation")
            return False
        
        exchange_data = {
            "offered_product_id": self.product_ids[1],  # Milho
            "requested_product_id": self.product_ids[0],  # Soja
            "complement_amount": 70.00,
            "message": "Tenho interesse em trocar!"
        }
        
        success, response = self.make_request("POST", "/api/exchanges", exchange_data)
        
        if not success:
            self.log_error(f"Exchange proposal creation failed: {response}")
            return False
        
        if "id" not in response:
            self.log_error(f"Exchange response missing ID: {response}")
            return False
        
        self.exchange_id = response["id"]
        self.log_success(f"Exchange proposal created: {response['message']} (ID: {self.exchange_id})")
        return True
    
    def test_list_exchanges(self) -> bool:
        """Test listing user exchanges"""
        self.log("Testing Exchange Listing...")
        
        if not self.auth_token:
            self.log_error("No auth token available for exchange listing")
            return False
        
        success, response = self.make_request("GET", "/api/exchanges")
        
        if not success:
            self.log_error(f"List exchanges failed: {response}")
            return False
        
        if "exchanges" not in response:
            self.log_error(f"Exchange list response missing 'exchanges' field: {response}")
            return False
        
        self.log_success(f"Exchanges listed: {len(response['exchanges'])} exchanges found")
        
        # Verify exchange structure if exchanges exist
        if response['exchanges']:
            exchange = response['exchanges'][0]
            required_fields = ["id", "offered_product", "requested_product", "status"]
            for field in required_fields:
                if field not in exchange:
                    self.log_error(f"Exchange missing {field}")
                    return False
        
        return True
    
    def test_mock_pricing(self) -> bool:
        """Test mock CEPEA pricing data"""
        self.log("Testing Mock Pricing Data...")
        
        success, response = self.make_request("GET", "/api/mock/pricing")
        
        if not success:
            self.log_error(f"Mock pricing failed: {response}")
            return False
        
        # Verify pricing data structure
        expected_commodities = ["soja", "milho", "cafe", "boi_gordo", "frango"]
        for commodity in expected_commodities:
            if commodity not in response:
                self.log_error(f"Mock pricing missing {commodity}")
                return False
            
            # Verify price structure
            price_data = response[commodity]
            required_fields = ["price", "unit", "currency", "updated"]
            for field in required_fields:
                if field not in price_data:
                    self.log_error(f"Pricing data for {commodity} missing {field}")
                    return False
        
        self.log_success(f"Mock pricing data retrieved: {len(response)} commodities")
        return True
    
    def run_all_tests(self) -> Dict[str, bool]:
        """Run all tests and return results"""
        self.log("=" * 60)
        self.log("Starting AgriTroca Backend API Tests", TestColors.BLUE)
        self.log("=" * 60)
        
        tests = {
            "Health Check": self.test_health_check,
            "User Registration": self.test_user_registration,
            "User Login": self.test_user_login,
            "Get Current User": self.test_get_current_user,
            "Create Products": self.test_create_products,
            "List Products": self.test_list_products,
            "Get Product Details": self.test_get_product_details,
            "Create Exchange Proposal": self.test_create_exchange_proposal,
            "List Exchanges": self.test_list_exchanges,
            "Mock Pricing Data": self.test_mock_pricing
        }
        
        results = {}
        
        for test_name, test_func in tests.items():
            try:
                results[test_name] = test_func()
            except Exception as e:
                self.log_error(f"Test '{test_name}' crashed: {str(e)}")
                results[test_name] = False
            
            print()  # Add spacing between tests
        
        return results
    
    def print_summary(self, results: Dict[str, bool]):
        """Print test summary"""
        self.log("=" * 60)
        self.log("Test Summary", TestColors.BLUE)
        self.log("=" * 60)
        
        passed = sum(1 for result in results.values() if result)
        total = len(results)
        
        for test_name, result in results.items():
            if result:
                self.log_success(f"{test_name}")
            else:
                self.log_error(f"{test_name}")
        
        self.log("-" * 60)
        if passed == total:
            self.log_success(f"All tests passed! ({passed}/{total})")
        else:
            self.log_error(f"Tests failed: {total - passed}/{total} failed, {passed}/{total} passed")
        
        return passed == total

def main():
    """Main test execution"""
    tester = AgriTrocaAPITest()
    results = tester.run_all_tests()
    all_passed = tester.print_summary(results)
    
    # Return appropriate exit code
    sys.exit(0 if all_passed else 1)

if __name__ == "__main__":
    main()