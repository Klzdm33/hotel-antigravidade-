import requests
import sys
from datetime import datetime, timezone
import json

class HotelFlowAPITester:
    def __init__(self, base_url="https://roomporter.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.manager_token = None
        self.receptionist_token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.created_resources = {
            'guests': [],
            'rooms': [],
            'products': [],
            'bookings': [],
            'sales': [],
            'cleaning': []
        }

    def run_test(self, name, method, endpoint, expected_status, data=None, token=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        if token:
            headers['Authorization'] = f'Bearer {token}'

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=10)
            elif method == 'PATCH':
                response = requests.patch(url, json=data, headers=headers, timeout=10)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=10)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return success, response.json() if response.content else {}
                except:
                    return success, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_detail = response.json()
                    print(f"   Error: {error_detail}")
                except:
                    print(f"   Response: {response.text[:200]}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_authentication(self):
        """Test login functionality for both roles"""
        print("\n" + "="*50)
        print("TESTING AUTHENTICATION")
        print("="*50)
        
        # Test manager login
        success, response = self.run_test(
            "Manager Login",
            "POST",
            "auth/login",
            200,
            data={"email": "admin@hotel.com", "password": "admin123"}
        )
        if success and 'token' in response:
            self.manager_token = response['token']
            print(f"   Manager user: {response.get('user', {}).get('name', 'Unknown')}")
        
        # Test receptionist login
        success, response = self.run_test(
            "Receptionist Login",
            "POST",
            "auth/login",
            200,
            data={"email": "recepcao@hotel.com", "password": "recepcao123"}
        )
        if success and 'token' in response:
            self.receptionist_token = response['token']
            print(f"   Receptionist user: {response.get('user', {}).get('name', 'Unknown')}")
        
        # Test invalid login
        self.run_test(
            "Invalid Login",
            "POST",
            "auth/login",
            401,
            data={"email": "invalid@hotel.com", "password": "wrong"}
        )
        
        # Test token validation
        if self.manager_token:
            self.run_test(
                "Token Validation",
                "GET",
                "auth/me",
                200,
                token=self.manager_token
            )

    def test_dashboard_stats(self):
        """Test dashboard statistics"""
        print("\n" + "="*50)
        print("TESTING DASHBOARD")
        print("="*50)
        
        success, response = self.run_test(
            "Dashboard Stats",
            "GET",
            "dashboard/stats",
            200,
            token=self.manager_token
        )
        
        if success:
            required_fields = ['total_rooms', 'occupied_rooms', 'available_rooms', 
                             'cleaning_rooms', 'maintenance_rooms', 'today_sales', 
                             'today_bookings', 'upcoming_checkouts']
            for field in required_fields:
                if field in response:
                    print(f"   {field}: {response[field]}")
                else:
                    print(f"   ❌ Missing field: {field}")

    def test_rooms_management(self):
        """Test room management functionality"""
        print("\n" + "="*50)
        print("TESTING ROOMS MANAGEMENT")
        print("="*50)
        
        # Get existing rooms
        success, response = self.run_test(
            "Get Rooms",
            "GET",
            "rooms",
            200,
            token=self.manager_token
        )
        
        existing_rooms = response if success else []
        print(f"   Found {len(existing_rooms)} existing rooms")
        
        # Test room creation (manager only)
        new_room_data = {
            "number": "104",
            "type": "SOLTEIRO",
            "has_ac": True,
            "beds": 1,
            "has_fridge": False,
            "price": 130.0
        }
        
        success, response = self.run_test(
            "Create Room (Manager)",
            "POST",
            "rooms",
            200,
            data=new_room_data,
            token=self.manager_token
        )
        
        if success and 'id' in response:
            self.created_resources['rooms'].append(response['id'])
            room_id = response['id']
            
            # Test room status update
            self.run_test(
                "Update Room Status",
                "PATCH",
                f"rooms/{room_id}/status",
                200,
                data={"status": "MANUTENÇÃO"},
                token=self.manager_token
            )
        
        # Test receptionist cannot create rooms
        self.run_test(
            "Create Room (Receptionist - Should Fail)",
            "POST",
            "rooms",
            403,
            data=new_room_data,
            token=self.receptionist_token
        )

    def test_guests_management(self):
        """Test guest management functionality"""
        print("\n" + "="*50)
        print("TESTING GUESTS MANAGEMENT")
        print("="*50)
        
        # Create a new guest
        guest_data = {
            "name": "João da Silva",
            "phone": "(11) 99999-9999",
            "cpf": "123.456.789-00",
            "email": "joao@email.com"
        }
        
        success, response = self.run_test(
            "Create Guest",
            "POST",
            "guests",
            200,
            data=guest_data,
            token=self.manager_token
        )
        
        if success and 'id' in response:
            guest_id = response['id']
            self.created_resources['guests'].append(guest_id)
            
            # Test get specific guest
            self.run_test(
                "Get Specific Guest",
                "GET",
                f"guests/{guest_id}",
                200,
                token=self.manager_token
            )
        
        # Test get all guests
        self.run_test(
            "Get All Guests",
            "GET",
            "guests",
            200,
            token=self.manager_token
        )

    def test_checkin_checkout(self):
        """Test check-in and check-out processes"""
        print("\n" + "="*50)
        print("TESTING CHECK-IN/CHECK-OUT")
        print("="*50)
        
        # First, get available rooms and guests
        rooms_success, rooms_response = self.run_test(
            "Get Rooms for Check-in",
            "GET",
            "rooms",
            200,
            token=self.manager_token
        )
        
        guests_success, guests_response = self.run_test(
            "Get Guests for Check-in",
            "GET",
            "guests",
            200,
            token=self.manager_token
        )
        
        if rooms_success and guests_success and rooms_response and guests_response:
            available_room = None
            for room in rooms_response:
                if room['status'] == 'DISPONÍVEL':
                    available_room = room
                    break
            
            if available_room and guests_response:
                guest = guests_response[0]  # Use first guest
                
                # Test check-in
                checkin_data = {
                    "guest_id": guest['id'],
                    "room_id": available_room['id'],
                    "payment_method": "DINHEIRO"
                }
                
                success, response = self.run_test(
                    "Perform Check-in",
                    "POST",
                    "bookings/checkin",
                    200,
                    data=checkin_data,
                    token=self.manager_token
                )
                
                if success and 'id' in response:
                    booking_id = response['id']
                    self.created_resources['bookings'].append(booking_id)
                    
                    # Test check-out
                    self.run_test(
                        "Perform Check-out",
                        "POST",
                        "bookings/checkout",
                        200,
                        data={"booking_id": booking_id},
                        token=self.manager_token
                    )
        
        # Test get all bookings
        self.run_test(
            "Get All Bookings",
            "GET",
            "bookings",
            200,
            token=self.manager_token
        )

    def test_products_and_sales(self):
        """Test product management and sales"""
        print("\n" + "="*50)
        print("TESTING PRODUCTS & SALES")
        print("="*50)
        
        # Get existing products
        success, response = self.run_test(
            "Get Products",
            "GET",
            "products",
            200,
            token=self.manager_token
        )
        
        existing_products = response if success else []
        print(f"   Found {len(existing_products)} existing products")
        
        # Test product creation (manager only)
        product_data = {
            "name": "Água Gelada 500ml",
            "price": 2.50,
            "category": "Bebidas",
            "stock": 25
        }
        
        success, response = self.run_test(
            "Create Product (Manager)",
            "POST",
            "products",
            200,
            data=product_data,
            token=self.manager_token
        )
        
        if success and 'id' in response:
            product_id = response['id']
            self.created_resources['products'].append(product_id)
            
            # Test product update
            self.run_test(
                "Update Product",
                "PATCH",
                f"products/{product_id}",
                200,
                data={"price": 3.00, "stock": 30},
                token=self.manager_token
            )
            
            # Test sale creation
            sale_data = {
                "product_id": product_id,
                "quantity": 2
            }
            
            success, sale_response = self.run_test(
                "Create Sale",
                "POST",
                "sales",
                200,
                data=sale_data,
                token=self.manager_token
            )
            
            if success and 'id' in sale_response:
                self.created_resources['sales'].append(sale_response['id'])
        
        # Test receptionist cannot create products
        self.run_test(
            "Create Product (Receptionist - Should Fail)",
            "POST",
            "products",
            403,
            data=product_data,
            token=self.receptionist_token
        )
        
        # Test get all sales
        self.run_test(
            "Get All Sales",
            "GET",
            "sales",
            200,
            token=self.manager_token
        )

    def test_cleaning_schedule(self):
        """Test cleaning schedule management"""
        print("\n" + "="*50)
        print("TESTING CLEANING SCHEDULE")
        print("="*50)
        
        # Get rooms for scheduling
        success, response = self.run_test(
            "Get Rooms for Cleaning",
            "GET",
            "rooms",
            200,
            token=self.manager_token
        )
        
        if success and response:
            room = response[0]  # Use first room
            
            # Create cleaning schedule
            schedule_data = {
                "room_id": room['id'],
                "scheduled_date": datetime.now(timezone.utc).isoformat(),
                "assigned_to": "Maria Silva"
            }
            
            success, response = self.run_test(
                "Create Cleaning Schedule",
                "POST",
                "cleaning",
                200,
                data=schedule_data,
                token=self.manager_token
            )
            
            if success and 'id' in response:
                schedule_id = response['id']
                self.created_resources['cleaning'].append(schedule_id)
                
                # Test update cleaning status
                self.run_test(
                    "Update Cleaning Status",
                    "PATCH",
                    f"cleaning/{schedule_id}",
                    200,
                    data={"status": "CONCLUÍDO"},
                    token=self.manager_token
                )
        
        # Test get all cleaning schedules
        self.run_test(
            "Get All Cleaning Schedules",
            "GET",
            "cleaning",
            200,
            token=self.manager_token
        )

    def test_reports(self):
        """Test reporting functionality"""
        print("\n" + "="*50)
        print("TESTING REPORTS")
        print("="*50)
        
        # Test daily report
        success, response = self.run_test(
            "Get Daily Report",
            "GET",
            "reports/daily",
            200,
            token=self.manager_token
        )
        
        if success:
            print(f"   Daily report data: {json.dumps(response, indent=2)}")
        
        # Test monthly report
        current_date = datetime.now()
        success, response = self.run_test(
            "Get Monthly Report",
            "GET",
            f"reports/monthly?year={current_date.year}&month={current_date.month}",
            200,
            token=self.manager_token
        )
        
        if success:
            print(f"   Monthly report data: {json.dumps(response, indent=2)}")
        
        # Test CSV export for bookings
        self.run_test(
            "Export Bookings CSV",
            "GET",
            "reports/export?report_type=bookings",
            200,
            token=self.manager_token
        )
        
        # Test CSV export for sales
        self.run_test(
            "Export Sales CSV",
            "GET",
            "reports/export?report_type=sales",
            200,
            token=self.manager_token
        )

    def test_permissions(self):
        """Test role-based permissions"""
        print("\n" + "="*50)
        print("TESTING ROLE PERMISSIONS")
        print("="*50)
        
        # Test receptionist access to allowed endpoints
        allowed_endpoints = [
            ("dashboard/stats", "GET"),
            ("rooms", "GET"),
            ("guests", "GET"),
            ("bookings", "GET"),
            ("sales", "GET"),
            ("cleaning", "GET"),
            ("reports/daily", "GET")
        ]
        
        for endpoint, method in allowed_endpoints:
            self.run_test(
                f"Receptionist Access: {method} {endpoint}",
                method,
                endpoint,
                200,
                token=self.receptionist_token
            )
        
        # Test receptionist blocked from manager-only actions
        blocked_actions = [
            ("rooms", "POST", {"number": "999", "type": "SOLTEIRO", "has_ac": False, "beds": 1, "has_fridge": False, "price": 100}),
            ("products", "POST", {"name": "Test", "price": 1.0, "category": "Test", "stock": 1})
        ]
        
        for endpoint, method, data in blocked_actions:
            self.run_test(
                f"Receptionist Blocked: {method} {endpoint}",
                method,
                endpoint,
                403,
                data=data,
                token=self.receptionist_token
            )

    def run_all_tests(self):
        """Run all test suites"""
        print("🏨 HOTELFLOW PRO - API TESTING SUITE")
        print("="*60)
        
        # Check if API is accessible
        try:
            response = requests.get(f"{self.base_url.replace('/api', '')}", timeout=5)
            print(f"✅ API endpoint accessible: {self.base_url}")
        except Exception as e:
            print(f"❌ API endpoint not accessible: {e}")
            return 1
        
        # Run test suites
        self.test_authentication()
        
        if not self.manager_token:
            print("❌ Cannot proceed without manager authentication")
            return 1
        
        self.test_dashboard_stats()
        self.test_rooms_management()
        self.test_guests_management()
        self.test_checkin_checkout()
        self.test_products_and_sales()
        self.test_cleaning_schedule()
        self.test_reports()
        self.test_permissions()
        
        # Print final results
        print("\n" + "="*60)
        print("📊 FINAL RESULTS")
        print("="*60)
        print(f"Tests run: {self.tests_run}")
        print(f"Tests passed: {self.tests_passed}")
        print(f"Tests failed: {self.tests_run - self.tests_passed}")
        print(f"Success rate: {(self.tests_passed/self.tests_run*100):.1f}%")
        
        if self.created_resources:
            print(f"\n📝 Created test resources:")
            for resource_type, ids in self.created_resources.items():
                if ids:
                    print(f"   {resource_type}: {len(ids)} items")
        
        return 0 if self.tests_passed == self.tests_run else 1

def main():
    tester = HotelFlowAPITester()
    return tester.run_all_tests()

if __name__ == "__main__":
    sys.exit(main())