from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
import os
from dotenv import load_dotenv
import requests
from airtable import Airtable
import json
import pusher
from datetime import datetime, timedelta, timezone
import time

# Load environment variables
load_dotenv()

# Cache for client insights data
client_insights_cache = {
    "data": None,
    "timestamp": 0,
    "ttl": 300  # 5 minutes TTL
}

# Global cache for all Airtable data
global_airtable_cache = {
    "appointments": {
        "data": None,
        "timestamp": 0,
        "ttl": 300  # 5 minutes TTL
    },
    "clients": {
        "data": None,
        "timestamp": 0,
        "ttl": 300  # 5 minutes TTL
    },
    "services": {
        "data": None,
        "timestamp": 0,
        "ttl": 300  # 5 minutes TTL
    },
    "employees": {
        "data": None,
        "timestamp": 0,
        "ttl": 300  # 5 minutes TTL
    }
}

def is_cache_valid(cache_entry):
    """Check if cache entry is still valid"""
    if cache_entry["data"] is None:
        return False
    current_time = time.time()
    return (current_time - cache_entry["timestamp"]) < cache_entry["ttl"]

def get_cached_data(cache_key):
    """Get data from cache if valid, otherwise return None"""
    cache_entry = global_airtable_cache.get(cache_key)
    if cache_entry and is_cache_valid(cache_entry):
        print(f"[DEBUG] Using cached data for {cache_key}")
        return cache_entry["data"]
    return None

def set_cached_data(cache_key, data):
    """Set data in cache with current timestamp"""
    global_airtable_cache[cache_key] = {
        "data": data,
        "timestamp": time.time(),
        "ttl": 300  # 5 minutes TTL
    }
    print(f"[DEBUG] Cached data for {cache_key}")

def refresh_all_caches():
    """Refresh all Airtable caches"""
    try:
        # Refresh appointments
        if airtable:
            appointments = airtable.get_all()
            set_cached_data("appointments", appointments)
        
        # Refresh clients
        if airtable_clients:
            clients = airtable_clients.get_all()
            set_cached_data("clients", clients)
        
        # Refresh services
        if airtable_services:
            services = airtable_services.get_all()
            set_cached_data("services", services)
        
        # Refresh employees
        if airtable_employees:
            employees = airtable_employees.get_all()
            set_cached_data("employees", employees)
        
        print("[DEBUG] All caches refreshed successfully")
        return True
    except Exception as e:
        print(f"[ERROR] Failed to refresh caches: {str(e)}")
        return False

# Configuration management - prioritize user settings over ENV variables
def get_config_value(key: str, default: str = None):
    """Get configuration value, prioritizing user settings over environment variables"""
    # Try to load from user settings first
    try:
        import json
        user_settings_file = os.path.join(os.path.dirname(__file__), 'user_settings.json')
        if os.path.exists(user_settings_file):
            with open(user_settings_file, 'r') as f:
                user_settings = json.load(f)
                if key in user_settings and user_settings[key]:
                    return user_settings[key]
    except Exception as e:
        print(f"[DEBUG] Could not load user settings: {e}")
    
    # Fallback to environment variables
    return os.getenv(key, default)

# Initialize Wassenger and Pusher with priority system
WASSENGER_API_KEY = get_config_value("WASSENGER_API_KEY")
WASSENGER_BASE_URL = get_config_value("WASSENGER_BASE_URL", "https://api.wassenger.com/v1")

# Initialize Pusher
PUSHER_APP_ID = get_config_value("PUSHER_APP_ID")
PUSHER_APP_KEY = get_config_value("PUSHER_APP_KEY")
PUSHER_SECRET = get_config_value("PUSHER_SECRET")
PUSHER_CLUSTER = get_config_value("PUSHER_CLUSTER")

if PUSHER_APP_ID and PUSHER_APP_KEY and PUSHER_SECRET and PUSHER_CLUSTER:
    pusher_client = pusher.Pusher(
        app_id=PUSHER_APP_ID,
        key=PUSHER_APP_KEY,
        secret=PUSHER_SECRET,
        cluster=PUSHER_CLUSTER,
        ssl=True
    )
else:
    print("[WARNING] Pusher credentials not fully configured. Real-time updates will not work.")
    pusher_client = None

app = FastAPI(title="Airtable Dashboard API", version="1.0.0")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",  # Local development
        "https://serenadashboard.com",  # Production domain
        "https://www.serenadashboard.com",  # www subdomain
    ],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)

@app.on_event("startup")
async def startup_event():
    """Pre-populate caches on startup"""
    print("[INFO] Starting up - pre-populating caches...")
    refresh_all_caches()
    print("[INFO] Startup complete - caches populated")

@app.post("/api/refresh-cache")
async def refresh_cache():
    """Manually refresh all Airtable caches"""
    success = refresh_all_caches()
    if success:
        return {"status": "success", "message": "All caches refreshed successfully"}
    else:
        raise HTTPException(status_code=500, detail="Failed to refresh caches")

@app.get("/api/global-data")
async def get_global_data():
    """Get all cached data in one call for maximum efficiency"""
    try:
        # Ensure all data is cached
        data_refreshed = False
        
        # Check and refresh appointments if needed
        appointments = get_cached_data("appointments")
        if appointments is None and airtable:
            appointments = airtable.get_all()
            set_cached_data("appointments", appointments)
            data_refreshed = True
        
        # Check and refresh clients if needed
        clients = get_cached_data("clients")
        if clients is None and airtable_clients:
            clients = airtable_clients.get_all()
            set_cached_data("clients", clients)
            data_refreshed = True
        
        # Check and refresh services if needed
        services = get_cached_data("services")
        if services is None and airtable_services:
            services = airtable_services.get_all()
            set_cached_data("services", services)
            data_refreshed = True
        
        # Check and refresh employees if needed
        employees = get_cached_data("employees")
        if employees is None and airtable_employees:
            employees = airtable_employees.get_all()
            set_cached_data("employees", employees)
            data_refreshed = True
        
        # Process the data for frontend consumption
        processed_data = {
            "appointments": [map_airtable_record(record) for record in (appointments or [])],
            "clients": [{
                "id": client['id'],
                "name": client['fields'].get('Client Name', 'Unnamed Client'),
                "fields": client['fields']
            } for client in (clients or [])],
            "services": [{
                "id": service['id'],
                "name": service['fields'].get('Service Name') or service['fields'].get('Name', 'Unnamed Service'),
                "fields": service['fields']
            } for service in (services or [])],
            "employees": [{
                "id": emp['id'],
                "name": emp['fields'].get('Full Name', '') or f"{emp['fields'].get('First Name', '')} {emp['fields'].get('Last Name', '')}".strip() or 'Unnamed Therapist',
                "fields": emp['fields']
            } for emp in (employees or [])],
            "cache_info": {
                "appointments_cached": appointments is not None,
                "clients_cached": clients is not None,
                "services_cached": services is not None,
                "employees_cached": employees is not None,
                "data_refreshed": data_refreshed,
                "cache_ttl_seconds": 300
            }
        }
        
        return processed_data
    except Exception as e:
        print(f"[ERROR] Failed to get global data: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to get global data: {str(e)}")

def map_service_to_expertise(service_name: str) -> str:
    """Map service names to valid Airtable expertise categories"""
    service_upper = service_name.upper()
    
    # Massage-related services
    if any(keyword in service_upper for keyword in ['MASSAGE', 'LYMPHATIC', 'COMPRESSION']):
        return 'Massage'
    
    # Facial/skincare services
    if any(keyword in service_upper for keyword in ['FACIAL', 'FACE', 'SKIN', 'MICROCURRENT', 'LIGHT THERAPY']):
        return 'Facials'
    
    # Hair services (prioritize styling over haircut for styling keywords)
    if 'STYLING' in service_upper:
        return 'Styling'
    elif any(keyword in service_upper for keyword in ['HAIR', 'CUT']):
        return 'Haircut'
    
    # Coloring services
    if any(keyword in service_upper for keyword in ['COLOR', 'DYE', 'HIGHLIGHT']):
        return 'Coloring'
    
    # Nail services
    if any(keyword in service_upper for keyword in ['MANI', 'NAIL']):
        return 'Manicure'
    
    if any(keyword in service_upper for keyword in ['PEDI', 'FOOT']):
        return 'Pedicure'
    
    # Styling services (removed from hair services above)
    # This is now handled in the hair services section
    
    # Default to Massage for spa/therapy services
    if any(keyword in service_upper for keyword in ['THERAPY', 'TREATMENT', 'SPA']):
        return 'Massage'
    
    # If no mapping found, return original (will likely fail, but at least we try)
    return service_name


# Airtable configuration with priority system
AIRTABLE_API_KEY = get_config_value("AIRTABLE_API_KEY")
AIRTABLE_BASE_ID = get_config_value("AIRTABLE_BASE_ID")
TABLE_NAME = get_config_value("TABLE_NAME", "Table 1")

# Initialize Airtable connections
airtable = None
airtable_clients = None
airtable_services = None
airtable_employees = None

if AIRTABLE_API_KEY and AIRTABLE_BASE_ID and AIRTABLE_API_KEY != "your_airtable_api_key_here" and AIRTABLE_BASE_ID != "your_airtable_base_id_here":
    airtable = Airtable(AIRTABLE_BASE_ID, TABLE_NAME, api_key=AIRTABLE_API_KEY)
    # Also connect to related tables
    try:
        airtable_clients = Airtable(AIRTABLE_BASE_ID, "Clients", api_key=AIRTABLE_API_KEY)
        airtable_services = Airtable(AIRTABLE_BASE_ID, "Services", api_key=AIRTABLE_API_KEY)  # Back to Services table
        airtable_employees = Airtable(AIRTABLE_BASE_ID, "tbloZHCP8cTVDBFmK", api_key=AIRTABLE_API_KEY)  # Use table ID from URL for Employees
    except Exception as e:
        print(f"Warning: Could not connect to related tables: {e}")

# Cache for names to avoid repeated API calls (unified with global cache system)
client_name_cache = {}
service_name_cache = {}
employee_name_cache = {}

# Pydantic models
class Record(BaseModel):
    id: Optional[str] = None
    name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    lastVisit: Optional[str] = None
    nextAppointment: Optional[str] = None
    preferredService: Optional[str] = None
    preferredStylist: Optional[str] = None
    totalVisits: Optional[int] = 0
    totalSpent: Optional[float] = 0.0
    tags: Optional[List[str]] = []
    notes: Optional[str] = None
    createdAt: Optional[str] = None

class RecordCreate(BaseModel):
    name: str
    email: Optional[str] = None
    phone: Optional[str] = None
    lastVisit: Optional[str] = None
    nextAppointment: Optional[str] = None
    preferredService: Optional[str] = None
    totalVisits: Optional[int] = 0
    totalSpent: Optional[float] = 0.0
    tags: Optional[List[str]] = []
    notes: Optional[str] = None

class RecordUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    lastVisit: Optional[str] = None
    nextAppointment: Optional[str] = None
    preferredService: Optional[str] = None
    totalVisits: Optional[int] = None
    totalSpent: Optional[float] = None
    tags: Optional[List[str]] = None
    notes: Optional[str] = None


class UpdateEmployeeRequest(BaseModel):
    full_name: Optional[str] = None
    employee_number: Optional[str] = None
    email: Optional[str] = None
    contact_number: Optional[str] = None
    availability_days: Optional[List[str]] = None
    expertise: Optional[List[str]] = None
    services: Optional[List[str]] = None
    profile_picture: Optional[str] = None
    start_date: Optional[str] = None
    status: Optional[str] = None


# Wassenger/Conversation Models
class SendMessageRequest(BaseModel):
    phone: str
    message: str

class ConversationMessage(BaseModel):
    id: str
    sender: str  # 'client' or 'ai'
    text: str
    time: str
    phone: Optional[str] = None

class Conversation(BaseModel):
    id: str
    client: str
    phone: str
    lastMessage: str
    time: str
    status: str
    unread: int
    tag: str
    messages: List[ConversationMessage]
@app.get("/")
async def root():
    return {"message": "Airtable Dashboard API is running!"}

@app.get("/api/health")
async def health_check():
    """Health check endpoint"""
    airtable_status = "connected" if airtable else "not configured"
    return {
        "status": "healthy",
        "airtable": airtable_status,
        "api_key_configured": bool(AIRTABLE_API_KEY),
        "base_id_configured": bool(AIRTABLE_BASE_ID),
        "table_name": TABLE_NAME
    }


def get_client_name(client_id):
    """Fetch real client name from Clients table using cached data"""
    if not client_id:
        return None
        
    if client_id in client_name_cache:
        return client_name_cache[client_id]
    
    try:
        # First try to get from global cache
        cached_clients = get_cached_data("clients")
        if cached_clients:
            print(f"[DEBUG] Using cached clients data to lookup client {client_id}")
            for client_record in cached_clients:
                if client_record.get('id') == client_id:
                    client_name = client_record['fields'].get('Client Name', '')
                    client_name_cache[client_id] = client_name
                    print(f"[DEBUG] Found client name in cache: {client_name}")
                    return client_name
        
        # Fallback to direct API call if not in cache
        if airtable_clients:
            client_record = airtable_clients.get(client_id)
            client_name = client_record['fields'].get('Client Name', '')
            client_name_cache[client_id] = client_name
            return client_name
    except Exception as e:
        print(f"Error fetching client {client_id}: {e}")
        return None

def get_service_name(service_id: str) -> str:
    """Fetch real service name from Services table using cached data"""
    if not service_id:
        return "Unknown Service"
        
    if service_id in service_name_cache:
        return service_name_cache[service_id]
    
    try:
        # First try to get from global cache
        cached_services = get_cached_data("services")
        if cached_services:
            print(f"[DEBUG] Using cached services data to lookup service {service_id}")
            for service_record in cached_services:
                if service_record.get('id') == service_id:
                    service_name = service_record['fields'].get('Service Name') or service_record['fields'].get('Name', 'Unknown Service')
                    service_name_cache[service_id] = service_name
                    print(f"[DEBUG] Found service name in cache: {service_name}")
                    return service_name
        
        # Fallback to direct API call if not in cache
        if airtable_services:
            service_record = airtable_services.get(service_id)
            if service_record and 'fields' in service_record:
                service_name = service_record['fields'].get('Service Name') or service_record['fields'].get('Name', 'Unknown Service')
                service_name_cache[service_id] = service_name
                return service_name
    except Exception as e:
        print(f"Error fetching service name for {service_id}: {e}")
    
    return f"Service {service_id[-4:]}"

def get_employee_details(employee_id: str) -> dict:
    """Fetch employee details from Employees table using cached data"""
    if not employee_id:
        return None
        
    try:
        # First try to get from global cache
        cached_employees = get_cached_data("employees")
        if cached_employees:
            for employee_record in cached_employees:
                if employee_record.get('id') == employee_id:
                    fields = employee_record.get('fields', {})
                    
                    # Extract availability days
                    availability_days = []
                    if fields.get('Availability'):
                        if isinstance(fields['Availability'], list):
                            availability_days = fields['Availability']
                        elif isinstance(fields['Availability'], str):
                            availability_days = [fields['Availability']]
                    
                    return {
                        "id": employee_record['id'],
                        "full_name": fields.get('Full Name', ''),
                        "employee_number": fields.get('Employee ID', ''),
                        "availability_days": availability_days,
                        "expertise": fields.get('Expertise', []),
                        "contact_number": fields.get('Contact Number', ''),
                        "email": fields.get('Email Address', ''),
                        "status": fields.get('Status', 'Active'),
                        "profile_picture": extract_airtable_image_url(fields)
                    }
        
        # Fallback to direct API call if not in cache
        if airtable_employees:
            employee_record = airtable_employees.get(employee_id)
            if employee_record and 'fields' in employee_record:
                fields = employee_record['fields']
                
                # Extract availability days
                availability_days = []
                if fields.get('Availability'):
                    if isinstance(fields['Availability'], list):
                        availability_days = fields['Availability']
                    elif isinstance(fields['Availability'], str):
                        availability_days = [fields['Availability']]
                
                return {
                    "id": employee_record['id'],
                    "full_name": fields.get('Full Name', ''),
                    "employee_number": fields.get('Employee ID', ''),
                    "availability_days": availability_days,
                    "expertise": fields.get('Expertise', []),
                    "contact_number": fields.get('Contact Number', ''),
                    "email": fields.get('Email Address', ''),
                    "status": fields.get('Status', 'Active'),
                    "profile_picture": extract_airtable_image_url(fields)
                }
    except Exception as e:
        print(f"Error fetching employee details for {employee_id}: {e}")
    
    return None

def get_employee_name(employee_id: str) -> str:
    """Fetch real employee name from Employees table using cached data"""
    if not employee_id:
        return "Unknown Therapist"
        
    if employee_id in employee_name_cache:
        return employee_name_cache[employee_id]
    
    try:
        # First try to get from global cache
        cached_employees = get_cached_data("employees")
        if cached_employees:
            print(f"[DEBUG] Using cached employees data to lookup employee {employee_id}")
            for employee_record in cached_employees:
                if employee_record.get('id') == employee_id:
                    fields = employee_record['fields']
                    full_name = fields.get('Full Name', '')
                    first_name = fields.get('First Name', '')
                    last_name = fields.get('Last Name', '')
                    employee_name = full_name or f'{first_name} {last_name}'.strip() or 'Unknown Therapist'
                    employee_name_cache[employee_id] = employee_name
                    print(f"[DEBUG] Found employee name in cache: {employee_name}")
                    return employee_name
        
        # Fallback to direct API call if not in cache
        if airtable_employees:
            employee_record = airtable_employees.get(employee_id)
            fields = employee_record['fields']
            full_name = fields.get('Full Name', '')
            first_name = fields.get('First Name', '')
            last_name = fields.get('Last Name', '')
            employee_name = full_name or f'{first_name} {last_name}'.strip() or 'Unknown Therapist'
            employee_name_cache[employee_id] = employee_name
            return employee_name
    except Exception as e:
        print(f"Error fetching employee {employee_id}: {e}")
        return "Unknown Therapist"

def map_airtable_record(record):
    """Map Airtable record to our Record model"""
    fields = record.get('fields', {})
    
    # Handle linked records and get real names
    client_name = "Unknown Client"
    client_ids = fields.get('Client Name')
    if isinstance(client_ids, list) and len(client_ids) > 0:
        real_client_name = get_client_name(client_ids[0])
        if real_client_name:
            client_name = real_client_name
        else:
            client_name = fields.get('Appointment ID', f"Client {record.get('id', '')[-4:]}")
    else:
        client_name = fields.get('Appointment ID', f"Client {record.get('id', '')[-4:]}")
    
    # Handle services linked field
    service_name = "Service"
    service_ids = fields.get('Services')
    if isinstance(service_ids, list) and len(service_ids) > 0:
        real_service_name = get_service_name(service_ids[0])
        if real_service_name:
            service_name = real_service_name
    
    # Handle employee/therapist linked field  
    therapist_name = "Therapist"
    employee_ids = fields.get('Stylist')
    if isinstance(employee_ids, list) and len(employee_ids) > 0:
        real_employee_name = get_employee_name(employee_ids[0])
        if real_employee_name:
            therapist_name = real_employee_name
    
    return Record(
        id=record.get('id'),
        name=client_name,
        email=therapist_name,  # Using email field to store therapist name
        phone=fields.get('Appointment Time', ''),  # Using phone field to store time
        lastVisit=fields.get('Appointment Date'),
        nextAppointment='',  # Not available
        preferredService=service_name,
        totalVisits=1,  # Each record is one appointment
        totalSpent=fields.get('Total Price', 0),
        tags=[fields.get('Appointment Status', '')] if fields.get('Appointment Status') else [],
        notes=fields.get('Notes', ''),
        createdAt=fields.get('Appointment Date', '')
    )

def group_appointments_by_client(appointment_records):
    """Group appointment records by client and aggregate data"""
    client_groups = {}
    
    for record in appointment_records:
        fields = record.get('fields', {})
        
        # Get client information
        client_name = "Unknown Client"
        client_ids = fields.get('Client Name')
        if isinstance(client_ids, list) and len(client_ids) > 0:
            real_client_name = get_client_name(client_ids[0])
            if real_client_name:
                client_name = real_client_name
            else:
                client_name = fields.get('Appointment ID', f"Client {record.get('id', '')[-4:]}")
        else:
            client_name = fields.get('Appointment ID', f"Client {record.get('id', '')[-4:]}")
        
        # Get client contact info and status from the Clients table
        client_email = ""
        client_phone = ""
        client_contact_info = ""
        client_status = ""
        if isinstance(client_ids, list) and len(client_ids) > 0:
            # Try to get client contact info from the client record
            try:
                client_record = get_client_contact_info(client_ids[0])
                if client_record:
                    client_email = client_record.get('email', '')
                    client_phone = client_record.get('phone', '')
                    client_contact_info = client_record.get('contact_info', '')
                    client_status = client_record.get('client_status', '')
            except:
                pass
        
        # Get service information
        service_name = "Service"
        service_ids = fields.get('Services')
        if isinstance(service_ids, list) and len(service_ids) > 0:
            real_service_name = get_service_name(service_ids[0])
            if real_service_name:
                service_name = real_service_name
        
        # Get stylist information
        stylist_name = "Therapist"
        employee_ids = fields.get('Stylist')
        if isinstance(employee_ids, list) and len(employee_ids) > 0:
            real_employee_name = get_employee_name(employee_ids[0])
            if real_employee_name:
                stylist_name = real_employee_name
        
        # Group by client name
        if client_name not in client_groups:
            client_groups[client_name] = {
                'id': client_ids[0] if isinstance(client_ids, list) and len(client_ids) > 0 else record.get('id'),
                'name': client_name,
                'email': client_email,
                'phone': client_phone,
                'contact_info': client_contact_info,
                'client_status': client_status,
                'appointments': [],
                'services': set(),
                'stylists': set(),
                'total_spent': 0.0,
                'appointment_dates': [],
                'notes': []
            }
        
        # Add appointment data to the group
        client_group = client_groups[client_name]
        client_group['appointments'].append(record)
        client_group['services'].add(service_name)
        client_group['stylists'].add(stylist_name)
        client_group['total_spent'] += fields.get('Total Price', 0) or 0
        
        if fields.get('Appointment Date'):
            client_group['appointment_dates'].append(fields.get('Appointment Date'))
        
        # We no longer need appointment status history since we're using client status from Clients table
        # Just store notes if available
        
        if fields.get('Notes'):
            client_group['notes'].append(fields.get('Notes'))
    
    # Convert grouped data to Record objects
    records = []
    for client_name, group in client_groups.items():
        # Get most recent appointment date
        last_visit = max(group['appointment_dates']) if group['appointment_dates'] else None
        
        # Get most frequent service
        services_list = list(group['services'])
        preferred_service = services_list[0] if services_list else "Service"
        
        # Get most frequent stylist
        stylists_list = list(group['stylists'])
        preferred_stylist = stylists_list[0] if stylists_list else "Therapist"
        
        # Use client status from Clients table (multiselect field)
        client_status_tags = []
        if group['client_status']:
            # Handle multiselect field - client_status could be a list or a single value
            if isinstance(group['client_status'], list):
                client_status_tags = group['client_status']
            else:
                client_status_tags = [group['client_status']]
        
        # Combine notes
        combined_notes = "; ".join(group['notes']) if group['notes'] else ""
        
        # Determine primary contact method - prioritize phone numbers over emails
        primary_email = group['email'] if group['email'] else None
        primary_phone = group['phone'] if group['phone'] else None
        primary_contact_info = group.get('contact_info', '')
        
        # Priority: 1) Phone number, 2) Email, 3) Contact Info field, 4) Nothing
        if primary_phone:
            # Use phone as primary contact (preferred)
            contact_email = ""
            contact_phone = primary_phone
        elif primary_email:
            # Use email as secondary option
            contact_email = primary_email
            contact_phone = ""
        elif primary_contact_info:
            # Use contact info field as fallback
            # Check if it looks like a phone number or email
            if '@' in primary_contact_info:
                contact_email = primary_contact_info
                contact_phone = ""
            else:
                # Assume it's a phone number
                contact_email = ""
                contact_phone = primary_contact_info
        else:
            # No contact info available - don't generate fake data
            contact_email = ""
            contact_phone = ""
        
        record = Record(
            id=group['id'],
            name=client_name,
            email=contact_email,
            phone=contact_phone,
            lastVisit=last_visit,
            nextAppointment='',  # Not available
            preferredService=preferred_service,
            preferredStylist=preferred_stylist,
            totalVisits=len(group['appointments']),
            totalSpent=group['total_spent'],
            tags=client_status_tags,
            notes=combined_notes,
            createdAt=min(group['appointment_dates']) if group['appointment_dates'] else ''
        )
        records.append(record)
    
    return records

def get_client_contact_info(client_id):
    """Get client contact information from Airtable clients table"""
    try:
        if not airtable_clients:
            return None
        client_record = airtable_clients.get(client_id)
        if client_record:
            fields = client_record.get('fields', {})
            return {
                'email': fields.get('Email', ''),
                'phone': fields.get('Phone', ''),
                'contact_info': fields.get('Contact Information', ''),
                'client_status': fields.get('Client Status', '')
            }
    except:
        pass
    return None

@app.get("/api/records", response_model=List[Record])
async def get_records():
    """Fetch all records from Airtable"""
    if not airtable:
        # Return mock data if Airtable is not configured
        return [
            Record(
                id="mock1",
                name="Sarah Johnson",
                email="sarah@example.com",
                phone="+1 (555) 123-4567",
                lastVisit="2024-01-15",
                preferredService="Hair Cut & Color",
                preferredStylist="Jessica",
                totalVisits=12,
                totalSpent=1450.0,
                tags=["VIP", "New Client"],
                notes="Prefers Jessica as stylist",
                createdAt="2024-01-01T00:00:00Z"
            ),
            Record(
                id="mock2",
                name="Mike Chen",
                email="mike@example.com",
                phone="+1 (555) 987-6543",
                lastVisit="2024-01-10",
                preferredService="Beard Trim",
                preferredStylist="Alex",
                totalVisits=8,
                totalSpent=320.0,
                tags=["No Show"],
                notes="Usually books on weekends",
                createdAt="2024-01-02T00:00:00Z"
            )
        ]
    
    try:
        # Try to get from cache first
        records = get_cached_data("appointments")
        
        # If not in cache, fetch from Airtable and cache it
        if records is None:
            records = airtable.get_all()
            set_cached_data("appointments", records)
        
        return group_appointments_by_client(records)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching records: {str(e)}")

@app.post("/api/records", response_model=Record)
async def create_record(record: RecordCreate):
    """Create a new record in Airtable"""
    if not airtable:
        raise HTTPException(status_code=503, detail="Airtable not configured")
    
    try:
        # Map to Airtable field names based on your table structure
        # Only include fields that are not computed
        airtable_fields = {
            "Appointment ID": record.name,
            "Appointment Date": record.lastVisit,
            "Appointment Status": record.tags[0] if record.tags else "Scheduled",
            "Notes": record.notes
        }
        
        # Remove None values
        airtable_fields = {k: v for k, v in airtable_fields.items() if v is not None}
        
        created_record = airtable.insert(airtable_fields)
        return map_airtable_record(created_record)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error creating record: {str(e)}")

@app.put("/api/records/{record_id}", response_model=Record)
async def update_record(record_id: str, record: RecordUpdate):
    """Update a record in Airtable"""
    if not airtable:
        raise HTTPException(status_code=503, detail="Airtable not configured")
    
    try:
        # Map to Airtable field names
        airtable_fields = {}
        if record.name is not None:
            airtable_fields["Name"] = record.name
        if record.email is not None:
            airtable_fields["Email"] = record.email
        if record.phone is not None:
            airtable_fields["Phone"] = record.phone
        if record.lastVisit is not None:
            airtable_fields["Last Visit"] = record.lastVisit
        if record.nextAppointment is not None:
            airtable_fields["Next Appointment"] = record.nextAppointment
        if record.preferredService is not None:
            airtable_fields["Preferred Service"] = record.preferredService
        if record.totalVisits is not None:
            airtable_fields["Total Visits"] = record.totalVisits
        if record.totalSpent is not None:
            airtable_fields["Total Spent"] = record.totalSpent
        if record.tags is not None:
            airtable_fields["Tags"] = record.tags
        if record.notes is not None:
            airtable_fields["Notes"] = record.notes
        
        updated_record = airtable.update(record_id, airtable_fields)
        return map_airtable_record(updated_record)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error updating record: {str(e)}")

@app.delete("/api/records/{record_id}")
async def delete_record(record_id: str):
    """Delete a record from Airtable"""
    if not airtable:
        raise HTTPException(status_code=503, detail="Airtable not configured")
    
    try:
        airtable.delete(record_id)
        return {"message": "Record deleted successfully"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error deleting record: {str(e)}")

@app.get("/api/clients")
async def get_clients():
    """Get list of available clients for dropdown"""
    if not airtable_clients:
        return []
    
    try:
        # Try to get from cache first
        clients = get_cached_data("clients")
        
        # If not in cache, fetch from Airtable and cache it
        if clients is None:
            clients = airtable_clients.get_all()
            set_cached_data("clients", clients)
        
        client_list = []
        for client in clients:
            name = client['fields'].get('Client Name', 'Unnamed Client')
            client_list.append({
                "id": client['id'],
                "name": name
            })
        return client_list
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching clients: {str(e)}")

@app.get("/api/services")
async def get_services():
    """Get list of available services for dropdown"""
    if not airtable_services:
        return []
    
    try:
        # Try to get from cache first
        services = get_cached_data("services")
        
        # If not in cache, fetch from Airtable and cache it
        if services is None:
            services = airtable_services.get_all()
            set_cached_data("services", services)
        
        service_list = []
        for service in services:
            name = service['fields'].get('Service Name') or service['fields'].get('Name', 'Unnamed Service')
            service_list.append({
                "id": service['id'],
                "name": name
            })
        return service_list
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching services: {str(e)}")

@app.get("/api/employees")
async def get_employees():
    """Get list of available therapists/employees for dropdown"""
    if not airtable_employees:
        return []
    
    try:
        # Try to get from cache first
        employees = get_cached_data("employees")
        
        # If not in cache, fetch from Airtable and cache it
        if employees is None:
            employees = airtable_employees.get_all()
            set_cached_data("employees", employees)
        
        employee_list = []
        for emp in employees:
            full_name = emp['fields'].get('Full Name', '')
            first_name = emp['fields'].get('First Name', '')
            last_name = emp['fields'].get('Last Name', '')
            name = full_name or f'{first_name} {last_name}'.strip() or 'Unnamed Therapist'
            employee_list.append({
                "id": emp['id'],
                "name": name
            })
        return employee_list
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching employees: {str(e)}")

@app.get("/api/appointments")
async def get_appointments():
    """Get all appointments from Airtable"""
    if not airtable:
        raise HTTPException(status_code=503, detail="Airtable not configured")
    
    try:
        # Try to get from cache first
        cached_appointments = get_cached_data("appointments")
        if cached_appointments:
            print(f"[DEBUG] Returning {len(cached_appointments)} cached appointments")
            return cached_appointments
        
        # If not in cache, fetch from Airtable
        appointments = airtable.get_all()
        set_cached_data("appointments", appointments)
        
        print(f"[DEBUG] Fetched {len(appointments)} appointments from Airtable")
        return appointments
        
    except Exception as e:
        print(f"[ERROR] Failed to fetch appointments: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error fetching appointments: {str(e)}")

@app.post("/api/appointments")
async def create_appointment(appointment_data: dict):
    """Create a new appointment in Airtable"""
    if not airtable:
        raise HTTPException(status_code=503, detail="Airtable not configured")
    
    try:
        # Generate next appointment ID
        # Try to get from cache first
        existing_appointments = get_cached_data("appointments")
        
        # If not in cache, fetch from Airtable and cache it
        if existing_appointments is None:
            existing_appointments = airtable.get_all()
            set_cached_data("appointments", existing_appointments)
        
        appointment_ids = [apt['fields'].get('Appointment ID', '') for apt in existing_appointments if apt['fields'].get('Appointment ID')]
        
        # Find highest number and increment
        max_num = 0
        for apt_id in appointment_ids:
            if apt_id.startswith('A') and apt_id[1:].isdigit():
                max_num = max(max_num, int(apt_id[1:]))
        
        new_appointment_id = f"A{max_num + 1:03d}"
        
        # Map to Airtable field names with linked records
        airtable_fields = {
            "Appointment ID": new_appointment_id,
            "Client Name": [appointment_data["client_id"]],  # Linked record
            "Services": [appointment_data["service_id"]],     # Linked record
            "Stylist": [appointment_data["employee_id"]],     # Linked record
            "Appointment Date": appointment_data["date"],
            "Appointment Time": appointment_data.get("time", "10:00 AM"),
            "Appointment Status": "Scheduled",
            "Notes": appointment_data.get("notes", "")
        }
        
        created_record = airtable.insert(airtable_fields)
        return {
            "success": True,
            "appointment_id": new_appointment_id,
            "record_id": created_record['id']
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error creating appointment: {str(e)}")

@app.put("/api/appointments/{appointment_id}")
async def update_appointment(appointment_id: str, update_data: dict):
    """Update or cancel an appointment in Airtable"""
    if not airtable:
        raise HTTPException(status_code=503, detail="Airtable not configured")
    
    try:
        action = update_data.get('action', 'update')
        
        if action == 'cancel':
            # Delete the appointment completely from Airtable
            airtable.delete(appointment_id)
            return {
                "success": True,
                "action": "deleted",
                "message": "Appointment cancelled and removed from calendar"
            }
        else:
            # Update appointment details
            airtable_fields = {}
            
            if update_data.get('date'):
                airtable_fields["Appointment Date"] = update_data["date"]
            if update_data.get('time'):
                airtable_fields["Appointment Time"] = update_data["time"]
            if update_data.get('status'):
                airtable_fields["Appointment Status"] = update_data["status"]
            if update_data.get('notes'):
                airtable_fields["Notes"] = update_data["notes"]
            if update_data.get('client_id'):
                airtable_fields["Client Name"] = [update_data["client_id"]]
            if update_data.get('service_id'):
                airtable_fields["Services"] = [update_data["service_id"]]
            if update_data.get('employee_id'):
                airtable_fields["Stylist"] = [update_data["employee_id"]]
        
            updated_record = airtable.update(appointment_id, airtable_fields)
            return {
                "success": True,
                "action": "updated",
                "record_id": updated_record['id']
            }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error updating appointment: {str(e)}")

@app.delete("/api/appointments/{appointment_id}")
async def delete_appointment(appointment_id: str):
    """Delete an appointment completely from Airtable"""
    if not airtable:
        raise HTTPException(status_code=503, detail="Airtable not configured")
    
    try:
        airtable.delete(appointment_id)
        return {
            "success": True,
            "message": "Appointment deleted successfully"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error deleting appointment: {str(e)}")

@app.post("/api/employees")
async def create_employee(employee_data: dict):
    """Create a new employee in Airtable"""
    if not airtable_employees:
        raise HTTPException(status_code=503, detail="Airtable not configured")
    
    try:
        # Map employee data to Airtable fields - FIXED FIELD MAPPING
        expertise_data = employee_data.get("expertise", [])
        mapped_expertise = []
        
        for expertise in expertise_data:
            # If it's already a valid expertise category, use it directly
            if expertise in ['Haircut', 'Coloring', 'Styling', 'Massage', 'Facials', 'Manicure', 'Pedicure']:
                mapped_expertise.append(expertise)
            else:
                # Otherwise, map service name to expertise category
                mapped_expertise.append(map_service_to_expertise(expertise))
        
        airtable_fields = {
            "Full Name": employee_data.get("full_name", ""),
            "Employee ID": employee_data.get("employee_number", ""),  # Fixed: Employee ID not Employee Number
            "Email Address": employee_data.get("email", ""),  # Fixed: Email Address not Email
            "Contact Number": employee_data.get("contact_number", ""),
            "Availability": employee_data.get("availability_days", []),
            "Expertise": mapped_expertise,  # Use mapped expertise
            "Services": employee_data.get("services", []),  # NEW field
            "Photo": employee_data.get("profile_picture", ""),  # Fixed: Photo not Profile Picture
            "Start Date": employee_data.get("start_date", ""),
            "Status": employee_data.get("status", "Active")
        }
        
        # Remove None values
        airtable_fields = {k: v for k, v in airtable_fields.items() if v is not None and v != ""}
        
        created_employee = airtable_employees.insert(airtable_fields)
        return {
            "success": True,
            "employee_id": created_employee['id'],
            "message": "Employee created successfully"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error creating employee: {str(e)}")

@app.put("/api/employees/{employee_id}")
async def update_employee(employee_id: str, employee_data: dict):
    """Update an employee in Airtable"""
    if not airtable_employees:
        raise HTTPException(status_code=503, detail="Airtable not configured")
    
    try:
        # Map employee data to Airtable fields - FIXED FIELD MAPPING
        # Skip computed fields and problematic fields
        airtable_fields = {}
        
        # Basic fields - using correct Airtable field names
        # Note: Skip "Full Name" and "Employee ID" as they're computed in Airtable
        if employee_data.get("email"):
            airtable_fields["Email Address"] = employee_data["email"]  # Fixed: Email Address not Email
        if employee_data.get("contact_number"):
            airtable_fields["Contact Number"] = employee_data["contact_number"]
        if employee_data.get("availability_days"):
            airtable_fields["Availability"] = employee_data["availability_days"]
        if employee_data.get("expertise"):
            # Map service names to expertise categories if needed
            expertise_list = employee_data["expertise"]
            mapped_expertise = []
            
            for expertise in expertise_list:
                # If it's already a valid expertise category, use it directly
                if expertise in ['Haircut', 'Coloring', 'Styling', 'Massage', 'Facials', 'Manicure', 'Pedicure']:
                    mapped_expertise.append(expertise)
                else:
                    # Otherwise, map service name to expertise category
                    mapped_expertise.append(map_service_to_expertise(expertise))
            
            airtable_fields["Expertise"] = mapped_expertise
        if employee_data.get("services"):
            services = employee_data["services"]
            print(f"Services received from frontend: {services}")
            
            # Handle services - convert names to record IDs for Airtable
            service_record_ids = []
            
            # Extended mapping of service names to record IDs
            known_services = {
                "FACE CAMP (BLUE/RED LIGHT THERAPY)": "rec28tEwSMeL1ROBK",
                "INFRARED SAUNA BLANKET THERAPY": "rec2osGFa8ZY4ur55",
                "RENATA FRANCA METHOD": "rec2tlQFCAry7BM4W",
                "SHIATSU MASSAGE": "rec5fmhmlvUA6eoQE",
                "SIGNATURE MASSAGE": "rec6DPw7AjavYAvso",
                "NEUROACOUSTIC THERAPY": "rec8VApYl1okCwzUc",
                "COMPRESSION BOOT THERAPY": "recLZ9tZN2wFmOhAA",
                "LYMPHATIC MASSAGE": "recySXNcKQRHlpeHV",
                "LYMPHATIC SLIMMING": "recQNq059EbedQMrE",
                "DEEP TISSUE MASSAGE": "recFL1qrxvobWyjlX",
                "RELAXATION MASSAGE": "recO1ScDosXjV4Cpw",
                "HOT LAVA SHELL MASSAGE": "recEziObQElRw8eqf",
                "COUPLES MASSAGE": "recYAknaHiLKVtyVo",
                "MADEROTHERAPY": "recFx6pjD8FQEoOhn",
                "PRE/POST NATAL": "receTjPoVq2zCGpPG",
                "CYAN SLIMMING": "recErvr8iYpfpNFLh",
                "Face Camp (Microcurrent)": "rectsBGqBzxjNJYnB"
            }
            
            for service in services:
                if isinstance(service, str):
                    if service.startswith("rec") and len(service) > 10:
                        # Already a record ID
                        if service not in service_record_ids:  # Avoid duplicates
                            service_record_ids.append(service)
                            print(f"Using service ID directly: {service}")
                    else:
                        # Service name - convert to record ID
                        service_clean = service.strip()
                        service_id = known_services.get(service_clean)
                        if service_id and service_id not in service_record_ids:  # Avoid duplicates
                            service_record_ids.append(service_id)
                            print(f"Mapped service '{service_clean}' to ID {service_id}")
                        elif service_id in service_record_ids:
                            print(f"Skipping duplicate service '{service_clean}' (ID: {service_id})")
                        else:
                            print(f"Warning: Service '{service_clean}' not found in known services")
                            print(f"Available services: {list(known_services.keys())}")
            
            # Remove duplicates and ensure unique service IDs
            service_record_ids = list(set(service_record_ids))
            
            if service_record_ids:
                airtable_fields["Services"] = service_record_ids
                print(f"Final unique services to update: {service_record_ids}")
            else:
                print("No valid service IDs found")
        if employee_data.get("profile_picture"):
            profile_picture = employee_data["profile_picture"]
            # Handle different types of profile picture data
            if isinstance(profile_picture, str):
                if profile_picture.startswith("http"):
                    # URL - Airtable can handle URLs directly
                    airtable_fields["Photo"] = profile_picture
                elif profile_picture.startswith("data:image"):
                    # Base64 image - for now, store as text or skip
                    # Airtable Photo field doesn't directly support base64
                    # We'll store the base64 string in a text field for now
                    print("Warning: Base64 images not fully supported in Airtable Photo field")
                    # Skip for now to avoid errors
                    pass
                else:
                    # Assume it's a URL
                    airtable_fields["Photo"] = profile_picture
            else:
                # Handle other formats if needed
                print(f"Warning: Unsupported profile picture format: {type(profile_picture)}")
        if employee_data.get("start_date"):
            airtable_fields["Start Date"] = employee_data["start_date"]
        if employee_data.get("status"):
            airtable_fields["Status"] = employee_data["status"]
        
        # Only update if we have fields to update
        if not airtable_fields:
            return {
                "success": True,
                "employee_id": employee_id,
                "message": "No valid fields to update, but request processed"
            }
        
        updated_employee = airtable_employees.update(employee_id, airtable_fields)
        return {
            "success": True,
            "employee_id": updated_employee['id'],
            "message": "Employee updated successfully"
        }
    except Exception as e:
        # More detailed error message
        error_msg = str(e)
        if "INVALID_VALUE_FOR_COLUMN" in error_msg:
            raise HTTPException(status_code=400, detail=f"Invalid field value: {error_msg}")
        elif "UNKNOWN_FIELD_NAME" in error_msg:
            raise HTTPException(status_code=400, detail=f"Unknown field name: {error_msg}")
        elif "NOT_FOUND" in error_msg:
            raise HTTPException(status_code=404, detail=f"Employee not found: {employee_id}")
        else:
            raise HTTPException(status_code=500, detail=f"Error updating employee: {error_msg}")

@app.delete("/api/employees/{employee_id}")
async def delete_employee(employee_id: str):
    """Delete an employee from Airtable"""
    if not airtable_employees:
        raise HTTPException(status_code=503, detail="Airtable not configured")
    
    try:
        airtable_employees.delete(employee_id)
        return {
            "success": True,
            "message": "Employee deleted successfully"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error deleting employee: {str(e)}")

@app.get("/api/employees/availability")
async def get_employee_availability():
    """Get employee availability for today"""
    try:
        print("[DEBUG] Employee availability endpoint called")
        
        if not airtable:
            raise HTTPException(status_code=500, detail="Airtable not configured")
        
        # Get current time in Gulf Standard Time (UTC+4)
        try:
            import pytz
            gulf_tz = pytz.timezone('Asia/Dubai')  # Gulf Standard Time
            now = datetime.now(gulf_tz)
            today = now.date()
        except ImportError:
            print("[DEBUG] pytz not installed, using UTC+4 offset for Gulf Standard Time")
            # Fallback: Use UTC and add 4 hours for Gulf Standard Time
            utc_now = datetime.utcnow()
            now = utc_now + timedelta(hours=4)
            today = now.date()
            gulf_tz = None
        
        print(f"[DEBUG] Current time: {now}")
        print(f"[DEBUG] Today's date: {today}")
        
        # Get all appointments for today
        # Try to get from cache first
        all_appointments = get_cached_data("appointments")
        
        # If not in cache, fetch from Airtable and cache it
        if all_appointments is None:
            all_appointments = airtable.get_all()
            set_cached_data("appointments", all_appointments)
        
        todays_appointments = []
        
        for appointment in all_appointments:
            fields = appointment.get('fields', {})
            date_str = fields.get('Date')
            
            if not date_str:
                continue
                
            try:
                # Parse appointment date
                appointment_date = datetime.strptime(date_str, '%Y-%m-%d').date()
                
                if appointment_date == today:
                    # Get appointment details
                    employee = fields.get('Employee') or fields.get('Staff')
                    start_time = fields.get('Start Time') or fields.get('Time')
                    duration = fields.get('Total Duration') or fields.get('Duration') or 60  # Default 60 minutes
                    status = fields.get('Appointment Status') or fields.get('Status')
                    
                    if employee and start_time:
                        todays_appointments.append({
                            'employee': employee,
                            'start_time': start_time,
                            'duration': int(duration) if isinstance(duration, (int, float, str)) and str(duration).isdigit() else 60,
                            'status': status
                        })
                        print(f"[DEBUG] Found appointment: {employee} at {start_time} for {duration} minutes")
                        
            except ValueError as e:
                print(f"[DEBUG] Error parsing date {date_str}: {e}")
                continue
        
        # Get unique employees working today
        employees_today = list(set(apt['employee'] for apt in todays_appointments))
        print(f"[DEBUG] Employees working today: {employees_today}")
        
        # Calculate availability for each employee
        employee_availability = []
        
        for employee in employees_today:
            # Get all appointments for this employee today
            employee_appointments = [apt for apt in todays_appointments if apt['employee'] == employee]
            
            # Sort by start time
            employee_appointments.sort(key=lambda x: x['start_time'])
            
            # Check current status
            is_busy = False
            free_at = None
            next_appointment = None
            
            for apt in employee_appointments:
                try:
                    # Parse start time (format: "HH:MM" or "H:MM AM/PM")
                    time_str = apt['start_time']
                    
                    # Try different time formats
                    appointment_time = None
                    for fmt in ['%H:%M', '%I:%M %p', '%H:%M:%S']:
                        try:
                            appointment_time = datetime.strptime(time_str, fmt).time()
                            break
                        except ValueError:
                            continue
                    
                    if not appointment_time:
                        print(f"[DEBUG] Could not parse time: {time_str}")
                        continue
                    
                    # Combine with today's date
                    appointment_datetime = datetime.combine(today, appointment_time)
                    if gulf_tz:
                        appointment_datetime = gulf_tz.localize(appointment_datetime)
                    
                    # Calculate end time
                    end_datetime = appointment_datetime + timedelta(minutes=apt['duration'])
                    
                    # Check if currently in this appointment
                    if appointment_datetime <= now < end_datetime and apt['status'] != 'no show':
                        is_busy = True
                        free_at = end_datetime.strftime('%I:%M %p')
                        print(f"[DEBUG] {employee} is busy until {free_at}")
                    
                    # Check if this is a future appointment
                    elif appointment_datetime > now and not next_appointment and apt['status'] != 'no show':
                        next_appointment = appointment_datetime.strftime('%I:%M %p')
                        print(f"[DEBUG] {employee} has next appointment at {next_appointment}")
                        
                except Exception as e:
                    print(f"[DEBUG] Error processing appointment time: {e}")
                    continue
            
            employee_availability.append({
                'name': employee,
                'is_busy': is_busy,
                'free_at': free_at,
                'next_appointment': next_appointment
            })
        
        print(f"[DEBUG] Employee availability: {employee_availability}")
        
        return {
            "employees": employee_availability,
            "current_time": now.strftime('%I:%M %p'),
            "business_hours": {
                "start": "9:30 AM",
                "end": "5:30 PM"
            }
        }
        
    except Exception as e:
        print(f"Error getting employee availability: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/employees/{employee_id}")
async def get_employee(employee_id: str):
    """Get a specific employee by ID"""
    if not airtable_employees:
        raise HTTPException(status_code=503, detail="Airtable not configured")
    
    try:
        employee = airtable_employees.get(employee_id)
        fields = employee.get('fields', {})
        
        return {
            "id": employee['id'],
            "full_name": fields.get('Full Name', ''),
            "employee_number": fields.get('Employee Number', ''),
            "email": fields.get('Email', ''),
            "contact_number": fields.get('Contact Number', ''),
            "availability_days": fields.get('Availability', []),
            "expertise": fields.get('Expertise', []),
            "profile_picture": fields.get('Profile Picture', ''),
            "start_date": fields.get('Start Date', ''),
            "status": fields.get('Status', 'Active')
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching employee: {str(e)}")

def extract_airtable_image_url(fields):
    """Extract image URL from Airtable attachment field with multiple fallback options"""
    # Try different possible field names for images
    possible_fields = ['Photo', 'Profile Picture', 'Image', 'Avatar', 'Picture']
    
    for field_name in possible_fields:
        if field_name in fields:
            field_value = fields[field_name]
            print(f"[DEBUG] Found {field_name} field: {field_value}")
            
            # Handle different Airtable attachment formats
            if isinstance(field_value, list) and len(field_value) > 0:
                # Airtable attachment format: [{"url": "...", "filename": "..."}]
                attachment = field_value[0]
                if isinstance(attachment, dict) and 'url' in attachment:
                    print(f"[DEBUG] Extracted URL from attachment: {attachment['url']}")
                    return attachment['url']
            elif isinstance(field_value, str) and field_value.strip():
                # Direct URL string
                print(f"[DEBUG] Using direct URL: {field_value}")
                return field_value
    
    print("[DEBUG] No image found in any field")
    return ''

@app.get("/api/employee-availability")
async def get_employee_availability():
    """Get employee availability and expertise data"""
    if not airtable_employees:
        return []
    
    try:
        employees = airtable_employees.get_all()
        availability_data = []
        
        for emp in employees:
            fields = emp.get('fields', {})
            
            # Extract availability days
            availability_days = []
            if fields.get('Availability'):
                if isinstance(fields['Availability'], list):
                    availability_days = fields['Availability']
                elif isinstance(fields['Availability'], str):
                    availability_days = [fields['Availability']]
            
            # Extract expertise/specialties
            expertise = []
            if fields.get('Expertise'):
                if isinstance(fields['Expertise'], list):
                    expertise = fields['Expertise']
                elif isinstance(fields['Expertise'], str):
                    expertise = [fields['Expertise']]
            
            # Extract services (Direct field with record IDs, convert to names)
            services = []
            service_ids = []
            if fields.get('Services'):
                raw_service_ids = fields['Services'] if isinstance(fields['Services'], list) else [fields['Services']]
                for service_id in raw_service_ids:
                    service_name = get_service_name(service_id)
                    if service_name:
                        # Clean up the service name (remove line breaks)
                        cleaned_name = service_name.strip().replace('\n', ' ').replace('  ', ' ')
                        services.append(cleaned_name)
                        service_ids.append(service_id)  # Keep the original ID for matching
            
            availability_data.append({
                "id": emp['id'],
                "full_name": fields.get('Full Name', ''),
                "employee_number": fields.get('Employee ID', ''),  # Fixed: Employee ID not Employee Number
                "availability_days": availability_days,
                "expertise": expertise,
                "services": services,  # Service names for display
                "service_ids": service_ids,  # Service IDs for precise matching
                "contact_number": fields.get('Contact Number', ''),
                "email": fields.get('Email Address', ''),  # Fixed: Email Address not Email
                "status": fields.get('Status', 'Active'),  # Use correct field name
                "profile_picture": extract_airtable_image_url(fields),  # Fixed: Handle Airtable attachment format
                "start_date": fields.get('Start Date', '')
            })
        
        return availability_data
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching employee availability: {str(e)}")

@app.get("/api/conversations")
async def get_conversations():
    """Get all conversations from Wassenger"""
    print("[DEBUG] /api/conversations endpoint called")
    try:
        # DIAGNOSTIC: Check if API key is configured
        if not WASSENGER_API_KEY:
            print("[ERROR] WASSENGER_API_KEY is not configured")
            raise HTTPException(status_code=500, detail="Wassenger API key not configured")
        
        print(f"[DEBUG] Using Wassenger API key: {WASSENGER_API_KEY[:10]}...")
        print(f"[DEBUG] Wassenger base URL: {WASSENGER_BASE_URL}")
        
        # Use the specific chat endpoint you mentioned
        chat_id = "6853c8f841a41c534c82538d"
        chats_url = f"{WASSENGER_BASE_URL}/chat/{chat_id}/chats"
        print(f"[DEBUG] Fetching chats from: {chats_url}")
        
        # Get chats directly
        # Fix Wassenger API authentication - handle Unicode properly
        headers = {
            "Content-Type": "application/json"
        }
        
        params = {
            "size": 20,
            "page": 0
        }
        
        # Try different authentication methods for Wassenger API
        try:
            # Method 1: Clean the API key for HTTP headers
            api_key_clean = WASSENGER_API_KEY.encode('ascii', errors='ignore').decode('ascii')
            headers["Authorization"] = f"Bearer {api_key_clean}"
            print(f"[DEBUG] Using Authorization Bearer header with cleaned key")
        except UnicodeEncodeError:
            try:
                # Method 2: Use Token header instead
                api_key_clean = WASSENGER_API_KEY.encode('ascii', errors='ignore').decode('ascii')
                headers["Token"] = api_key_clean
                print(f"[DEBUG] Using Token header with cleaned encoding")
            except:
                # Method 3: URL parameter fallback (safest for Unicode)
                params["token"] = WASSENGER_API_KEY
                print(f"[DEBUG] Using URL parameter fallback for Unicode API key")
        
        chats_response = requests.get(
            chats_url,
            params=params,
            headers=headers
        )
        
        print(f"[DEBUG] Chats response status: {chats_response.status_code}")
        
        if chats_response.status_code != 200:
            print(f"[ERROR] Failed to get chats: {chats_response.text}")
            raise HTTPException(status_code=chats_response.status_code,
                              detail=f"Failed to get chats: {chats_response.text}")
        
        chats_data = chats_response.json()
        print(f"[DEBUG] Got {len(chats_data)} chats")
        
        # Transform chats into conversation format
        conversations = []
        
        for chat in chats_data:
            # Extract contact information
            contact = chat.get("contact", {})
            phone = contact.get("phone", "")
            name = contact.get("displayName") or contact.get("name") or f"Contact {phone}"
            
            # Determine status based on chat status
            chat_status = chat.get("status", "pending")
            if chat_status == "active":
                status = "new"
            elif chat_status == "resolved":
                status = "replied"
            else:
                status = "pending"
            
            # Format time
            last_message_time = chat.get("lastMessageAt", "")
            if last_message_time:
                # Convert ISO timestamp to relative time
                from datetime import datetime
                try:
                    msg_time = datetime.fromisoformat(last_message_time.replace('Z', '+00:00'))
                    now = datetime.now(msg_time.tzinfo)
                    diff = now - msg_time
                    
                    if diff.seconds < 60:
                        time_str = f"{diff.seconds} sec ago"
                    elif diff.seconds < 3600:
                        time_str = f"{diff.seconds // 60} min ago"
                    elif diff.seconds < 86400:
                        time_str = f"{diff.seconds // 3600} hour{'s' if diff.seconds // 3600 > 1 else ''} ago"
                    else:
                        time_str = f"{diff.days} day{'s' if diff.days > 1 else ''} ago"
                except:
                    time_str = last_message_time
            else:
                time_str = "Unknown"
            
            # Determine tag based on labels or other criteria
            labels = chat.get("labels", [])
            chat_id = chat.get("id", "")
            
            # Check if it's a group chat (ends with @g.us)
            if chat_id.endswith("@g.us"):
                tag = "Group"
            elif any("vip" in label.lower() for label in labels):
                tag = "VIP"
            elif chat.get("firstMessageAt") == chat.get("lastMessageAt"):
                tag = "New Client"
            else:
                tag = "Regular"
            
            conversation = {
                "id": chat.get("id", ""),
                "client": name,
                "phone": phone,
                "lastMessage": "Click to view conversation",  # We don't have the actual message content from this endpoint
                "time": time_str,
                "status": status,
                "unread": 0,  # This endpoint doesn't provide unread count
                "tag": tag,
                "messages": []
            }
            
            conversations.append(conversation)
        
        print(f"[DEBUG] Returning {len(conversations)} conversations")
        return conversations
    
    except Exception as e:
        print(f"[ERROR] Exception in get_conversations: {str(e)}")
        import traceback
        traceback.print_exc()
        
        # Return mock data as fallback
        print("[DEBUG] Returning mock conversations due to error")
        return [
            {
                "id": "1",
                "client": "Sarah Johnson",
                "phone": "+1234567890",
                "lastMessage": "Hi, I need to reschedule my appointment for tomorrow. Can we move it to Friday afternoon?",
                "time": "2 min ago",
                "status": "new",
                "unread": 2,
                "tag": "VIP",
                "messages": []
            },
            {
                "id": "2",
                "client": "Mike Chen",
                "phone": "+0987654321",
                "lastMessage": "Thank you for the reminder! See you at 3pm. Should I bring anything specific?",
                "time": "15 min ago",
                "status": "replied",
                "unread": 0,
                "tag": "Regular",
                "messages": []
            },
            {
                "id": "3",
                "client": "Emma Davis",
                "phone": "+1122334455",
                "lastMessage": "What services do you offer for hair coloring? I'm looking for highlights.",
                "time": "1 hour ago",
                "status": "pending",
                "unread": 1,
                "tag": "New Client",
                "messages": []
            }
        ]

@app.get("/api/conversations/{chat_id}/messages")
async def get_chat_messages(chat_id: str):
    """Get messages for a specific chat"""
    print(f"[DEBUG] Fetching messages for chat: {chat_id}")
    try:
        if not WASSENGER_API_KEY:
            print("[ERROR] WASSENGER_API_KEY is not configured")
            raise HTTPException(status_code=500, detail="Wassenger API key not configured")
        
        # Fetch messages from Wassenger API
        device_id = "6853c8f841a41c534c82538d"
        messages_url = f"{WASSENGER_BASE_URL}/chat/{device_id}/messages"
        
        print(f"[DEBUG] Fetching from: {messages_url}?chat={chat_id}&size=50")
        
        response = requests.get(
            messages_url,
            params={
                "chat": chat_id,  # Changed from chatId to chat
                "size": 50
            },
            headers={
                "Content-Type": "application/json",
                "Token": WASSENGER_API_KEY
            }
        )
        
        print(f"[DEBUG] Messages response status: {response.status_code}")
        
        if response.status_code != 200:
            print(f"[ERROR] Failed to get messages: {response.text}")
            raise HTTPException(status_code=response.status_code,
                              detail=f"Failed to get messages: {response.text}")
        
        messages_data = response.json()
        print(f"[DEBUG] Got {len(messages_data)} messages")
        
        # Transform messages to match frontend format
        transformed_messages = []
        for msg in messages_data:
            # Skip messages without body text
            body = msg.get("body", "")
            if not body:
                continue
                
            transformed_messages.append({
                "id": msg.get("id", ""),
                "sender": "client" if msg.get("flow") == "inbound" else "ai",
                "text": body,
                "time": format_message_time(msg.get("date", "")),
                "phone": msg.get("fromNumber", "") if msg.get("flow") == "inbound" else msg.get("toNumber", ""),
                "sender_name": msg.get("notifyName") or msg.get("sender_name") or msg.get("senderName") or None
            })
        
        # Reverse to show oldest first
        transformed_messages.reverse()
        
        print(f"[DEBUG] Returning {len(transformed_messages)} transformed messages")
        return transformed_messages
        
    except Exception as e:
        print(f"[ERROR] Exception in get_chat_messages: {str(e)}")
        import traceback
        traceback.print_exc()
        return []

def format_message_time(iso_time):
    """Format ISO timestamp to readable time"""
    try:
        from datetime import datetime
        dt = datetime.fromisoformat(iso_time.replace('Z', '+00:00'))
        return dt.strftime("%I:%M %p")
    except:
        return iso_time

@app.post("/api/send-message")
async def send_message(request: SendMessageRequest):
    """Send a WhatsApp message via Wassenger"""
    try:
        if not WASSENGER_API_KEY:
            raise HTTPException(status_code=500, detail="Wassenger API key not configured")
        
        print(f"[DEBUG] Sending message to {request.phone}: {request.message}")
        
        # Determine if this is a group chat
        is_group = request.phone.endswith('@g.us')
        
        # Prepare payload based on chat type
        if is_group:
            # For group chats, use 'group' parameter
            payload = {
                "group": request.phone,
                "message": request.message,
                "priority": "high",  # Groups often need high priority
                "enqueue": "never"  # Send message immediately
            }
            print(f"[DEBUG] Sending to group chat: {request.phone}")
        else:
            # For individual chats, use 'phone' parameter
            payload = {
                "phone": request.phone,
                "message": request.message,
                "enqueue": "never"  # Send message immediately
            }
            print(f"[DEBUG] Sending to individual chat: {request.phone}")
        
        # Log the payload being sent
        print(f"[DEBUG] Payload being sent: {json.dumps(payload, indent=2)}")
        
        # First try with enqueue: never for immediate delivery
        response = requests.post(
            f"{WASSENGER_BASE_URL}/messages",
            headers={
                "Content-Type": "application/json",
                "Token": WASSENGER_API_KEY
            },
            json=payload
        )
        
        # Accept 200, 201, and 202 as successful responses
        if response.status_code in [200, 201, 202]:
            print(f"[DEBUG] Message sent successfully with enqueue: never")
            return {"status": "success", "message": "Message sent"}
        elif response.status_code == 503:
            # Session not online, retry with enqueue: always
            print(f"[DEBUG] Session not online (503), retrying with enqueue: always")
            
            # Update payload with enqueue: always
            payload["enqueue"] = "always"
            
            response = requests.post(
                f"{WASSENGER_BASE_URL}/messages",
                headers={
                    "Content-Type": "application/json",
                    "Token": WASSENGER_API_KEY
                },
                json=payload
            )
            
            if response.status_code in [200, 201, 202]:
                print(f"[DEBUG] Message queued successfully with enqueue: always")
                return {"status": "success", "message": "Message queued for delivery"}
            else:
                print(f"[ERROR] Failed to send message: {response.text}")
                raise HTTPException(status_code=response.status_code, detail=f"Failed to send message: {response.text}")
        else:
            print(f"[ERROR] Failed to send message: {response.text}")
            raise HTTPException(status_code=response.status_code, detail=f"Failed to send message: {response.text}")
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"[ERROR] Exception in send_message: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/webhook/wassenger")
async def wassenger_webhook(request: dict):
    """Webhook endpoint for receiving messages from Wassenger"""
    try:
        print(f"[DEBUG] Webhook received: {json.dumps(request, indent=2)}")
        
        # Log all fields to understand the structure
        print(f"[DEBUG] Webhook fields: {list(request.keys())}")
        
        # Wassenger webhook structure for message events
        # Check if this is a message event with nested data
        if "event" in request and "data" in request:
            # This is the standard Wassenger webhook structure
            event_type = request.get("event", "")
            data = request.get("data", {})
            
            # Extract message details from data
            message_text = data.get("body", "")
            
            # Determine flow based on event type and data.flow
            if event_type == "message:out:new" or data.get("flow") == "outbound":
                flow = "outbound"
                # For outbound messages, use the recipient's number
                phone = data.get("to", "") or data.get("toNumber", "")
                sender_name = "You"  # Or could use device name
            else:
                flow = "inbound"
                # For inbound messages, use the sender's number
                phone = data.get("from", "") or data.get("fromNumber", "")
                # Extract sender name from chat.contact if available
                chat_info = data.get("chat", {})
                contact_info = chat_info.get("contact", {})
                sender_name = contact_info.get("name", "") or contact_info.get("displayName", "")
            
            # Extract chat ID
            chat_id = data.get("chat", {}).get("id", "") or data.get("to", "") or data.get("from", "")
            
        else:
            # Fallback for direct message structure (older format)
            message_text = request.get("body", "")
            phone = request.get("phone", "") or request.get("from", "")
            sender_name = request.get("senderName", "") or request.get("name", "")
            chat_id = request.get("chatId", "") or request.get("chat", "")
            flow = request.get("flow", "inbound")
        
        # Set sender based on flow
        sender = "client" if flow == "inbound" else "ai"
        
        print(f"[DEBUG] Extracted - Message: {message_text}, Phone: {phone}, Chat: {chat_id}, Flow: {flow}, Sender: {sender}")
        
        if message_text and (phone or chat_id):
            # Format time properly
            time_str = datetime.now().strftime("%I:%M %p")
            
            # Trigger Pusher event for real-time updates
            if pusher_client:
                pusher_client.trigger(
                    'my-channel',
                    'new-message',
                    {
                        'phone': phone or chat_id,
                        'message': message_text,
                        'sender': sender,
                        'sender_name': sender_name or f"Contact {phone}",
                        'time': time_str,
                        'flow': flow  # Include flow to help frontend handle it properly
                    }
                )
                print(f"[DEBUG] Pusher event sent successfully for {flow} message")
            else:
                print(f"[WARNING] Pusher client not configured, skipping real-time update for {flow} message")
        else:
            print(f"[WARNING] No message text or phone/chat found in webhook")
        
        return {"status": "success"}
        
    except Exception as e:
        print(f"[ERROR] Webhook error: {str(e)}")
        import traceback
        traceback.print_exc()
        return {"status": "error", "message": str(e)}
@app.post("/api/test-webhook")
async def test_webhook():
    """Test endpoint to simulate a Wassenger webhook"""
    test_data = {
        "body": "Test message from webhook",
        "phone": "+1234567890",
        "flow": "inbound",
        "chatId": "1234567890@c.us"
    }
    
    # Call the webhook handler
    result = await wassenger_webhook(test_data)
    return {"test_data": test_data, "result": result}

@app.get("/api/debug-services-field")
async def debug_services_field():
    """Debug endpoint to check Services table field names"""
    if not airtable_services:
        return {"error": "Services table not connected"}
    
    try:
        # Get first service record to inspect fields
        services = airtable_services.get_all(max_records=1)
        if services:
            return {
                "fields": list(services[0]['fields'].keys()),
                "sample_record": services[0]['fields']
            }
        else:
            return {"error": "No services found in table"}
    except Exception as e:
        return {"error": str(e)}
        
        # Extract message data (structure depends on Wassenger webhook format)
        phone = request.get("phone", "")
        message = request.get("message", "")
        sender_name = request.get("sender_name", "Unknown")
        
        # Trigger Pusher event for real-time updates
        if pusher_client:
            pusher_client.trigger(
                os.getenv("PUSHER_CHANNEL", "my-channel"),
                "new-message",
                {
                    "phone": phone,
                    "message": message,
                    "sender": "client",
                    "sender_name": sender_name,
                    "time": datetime.now().strftime("%I:%M %p")
                }
            )
        else:
            print("[WARNING] Pusher client not configured, skipping real-time update")
        
        return {"success": True}
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error processing webhook: {str(e)}")

@app.get("/api/debug-services-field")
async def debug_services_field():
    """Debug endpoint to check the exact Services field structure"""
    if not airtable_employees:
        return {"error": "Airtable not configured"}
    
    try:
        employees = airtable_employees.get_all(max_records=3)
        if not employees:
            return {"error": "No employees found"}
        
        field_analysis = []
        for emp in employees:
            fields = emp.get('fields', {})
            services_field = fields.get('Services', 'NOT_FOUND')
            services_from_appointments = fields.get('Services (from Appointments)', 'NOT_FOUND')
            
            field_analysis.append({
                "employee_name": fields.get('Full Name', 'Unknown'),
                "services_field_type": str(type(services_field)),
                "services_field_value": services_field,
                "services_from_appointments_type": str(type(services_from_appointments)),
                "services_from_appointments_value": services_from_appointments
            })
        
        return {"field_analysis": field_analysis}
    except Exception as e:
        return {"error": f"Error analyzing Services field: {str(e)}"}

@app.get("/api/debug-employee-fields")
async def debug_employee_fields():
    """Debug endpoint to check actual field names in Airtable employee records"""
    if not airtable_employees:
        return {"error": "Airtable not configured"}
    
    try:
        employees = airtable_employees.get_all()
        if not employees:
            return {"error": "No employees found"}
        
        # Get first employee to check field names
        first_employee = employees[0]
        fields = first_employee.get('fields', {})
        
        return {
            "employee_id": first_employee.get('id'),
            "available_fields": list(fields.keys()),
            "field_values": fields,
            "total_employees": len(employees)
        }
    except Exception as e:
        return {"error": f"Error fetching employee fields: {str(e)}"}

@app.get("/api/test-analytics")
async def test_analytics():
    """Test analytics endpoint"""
    if not airtable:
        raise HTTPException(status_code=503, detail="Airtable not configured")
    
    try:
        # Fetch all appointments
        # Try to get from cache first
        appointments = get_cached_data("appointments")
        
        # If not in cache, fetch from Airtable and cache it
        if appointments is None:
            appointments = airtable.get_all()
            set_cached_data("appointments", appointments)
        
        return {
            "total_appointments": len(appointments),
            "first_appointment": appointments[0] if appointments else None,
            "status": "success"
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error in test analytics: {str(e)}")


@app.get("/api/analytics")
async def get_analytics(range: str = "month"):
    """Get comprehensive analytics data filtered by time period"""
    if not airtable or not airtable_clients or not airtable_services or not airtable_employees:
        raise HTTPException(status_code=503, detail="Airtable not configured")
    
    try:
        # Fetch all real data from Airtable
        # Try to get from cache first
        appointments = get_cached_data("appointments")
        if appointments is None:
            appointments = airtable.get_all()
            set_cached_data("appointments", appointments)
        
        clients = get_cached_data("clients")
        if clients is None:
            clients = airtable_clients.get_all()
            set_cached_data("clients", clients)
        services = airtable_services.get_all()
        employees = airtable_employees.get_all()
        
        # Calculate date range based on selection
        now = datetime.now()
        today = now.date()
        
        if range == "today":
            start_date = today
            end_date = today
        elif range == "week":
            start_date = today - timedelta(days=7)
            end_date = today
        elif range == "this_month":
            # This month: from 1st of current month to today
            start_date = today.replace(day=1)
            end_date = today
        elif range == "last_month":
            # Last month: from 1st of previous month to last day of previous month
            first_of_this_month = today.replace(day=1)
            last_month_end = first_of_this_month - timedelta(days=1)
            start_date = last_month_end.replace(day=1)
            end_date = last_month_end
        elif range == "month":
            # Keep old "month" logic for backward compatibility (last 30 days)
            start_date = today - timedelta(days=30)
            end_date = today
        elif range == "quarter":
            start_date = today - timedelta(days=90)
            end_date = today
        elif range == "half_year":
            start_date = today - timedelta(days=180)
            end_date = today
        elif range == "year":
            start_date = today - timedelta(days=365)
            end_date = today
        else:
            # Default to this month
            start_date = today.replace(day=1)
            end_date = today
        
        # Filter appointments by date range
        filtered_appointments = []
        for apt in appointments:
            fields = apt.get('fields', {})
            date_str = fields.get('Appointment Date', '')
            if date_str:
                try:
                    appointment_date = datetime.strptime(date_str, '%Y-%m-%d').date()
                    if start_date <= appointment_date <= end_date:
                        filtered_appointments.append(apt)
                except:
                    try:
                        appointment_date = datetime.strptime(date_str[:10], '%Y-%m-%d').date()
                        if start_date <= appointment_date <= end_date:
                            filtered_appointments.append(apt)
                    except:
                        pass  # Skip appointments with invalid dates
        
        # Process filtered appointments
        total_appointments = len(filtered_appointments)
        completed_appointments = 0
        scheduled_appointments = 0
        cancelled_appointments = 0
        total_revenue = 0
        
        # Service and employee tracking
        service_stats = {}
        employee_stats = {}
        
        # Process each filtered appointment
        for apt in filtered_appointments:
            fields = apt.get('fields', {})
            status = fields.get('Appointment Status', '')
            price = fields.get('Total Price', 0)
            
            # Convert price to float if it's a valid number
            if isinstance(price, (int, float)):
                price = float(price)
            else:
                price = 0
            
            # Count by status
            if status == 'Completed':
                completed_appointments += 1
                total_revenue += price
            elif status == 'Scheduled':
                scheduled_appointments += 1
            elif status == 'Cancelled':
                cancelled_appointments += 1
            
            # Process services (real data)
            service_ids = fields.get('Services', [])
            if isinstance(service_ids, list) and len(service_ids) > 0:
                for service_id in service_ids:
                    # Get real service name
                    service_name = "Unknown Service"
                    try:
                        service_record = next((s for s in services if s['id'] == service_id), None)
                        if service_record:
                            service_fields = service_record.get('fields', {})
                            service_name = service_fields.get('Service Name') or service_fields.get('Name', f"Service {service_id[-4:]}")
                    except Exception as e:
                        service_name = f"Service {service_id[-4:]}"
                    
                    if service_name not in service_stats:
                        service_stats[service_name] = {'bookings': 0, 'revenue': 0, 'growth': 0}
                    
                    service_stats[service_name]['bookings'] += 1
                    if status == 'Completed':
                        service_stats[service_name]['revenue'] += price
            
            # Process employees (real data)
            employee_ids = fields.get('Stylist', [])
            if isinstance(employee_ids, list) and len(employee_ids) > 0:
                for employee_id in employee_ids:
                    # Get real employee name
                    employee_name = "Unknown Employee"
                    try:
                        employee_record = next((e for e in employees if e['id'] == employee_id), None)
                        if employee_record:
                            employee_fields = employee_record.get('fields', {})
                            employee_name = (employee_fields.get('Full Name') or 
                                           f"{employee_fields.get('First Name', '')} {employee_fields.get('Last Name', '')}".strip() or
                                           f"Employee {employee_id[-4:]}")
                    except Exception as e:
                        employee_name = f"Employee {employee_id[-4:]}"
                    
                    if employee_name not in employee_stats:
                        employee_stats[employee_name] = {'appointments': 0, 'revenue': 0, 'utilization': 0}
                    
                    employee_stats[employee_name]['appointments'] += 1
                    if status == 'Completed':
                        employee_stats[employee_name]['revenue'] += price
        
        # Calculate utilization for employees
        for employee_name, stats in employee_stats.items():
            stats['utilization'] = min(stats['appointments'] * 15, 100)
        
        # Calculate service growth (simplified)
        for service_name, stats in service_stats.items():
            stats['growth'] = (stats['bookings'] - 2) / 2 * 100 if stats['bookings'] > 2 else 0
        
        # Calculate metrics
        completion_rate = (completed_appointments / total_appointments * 100) if total_appointments > 0 else 0
        cancellation_rate = (cancelled_appointments / total_appointments * 100) if total_appointments > 0 else 0
        avg_appointment_value = total_revenue / completed_appointments if completed_appointments > 0 else 0
        
        # Calculate REAL client metrics based on appointments
        client_appointments = {}  # Track appointments per client (client_name -> list of dates)
        first_appointment_dates = {}  # Track first appointment date per client (client_name -> date)
        
        # Process ALL appointments to build client history
        # Try to get from cache first
        all_appointments = get_cached_data("appointments")
        
        # If not in cache, fetch from Airtable and cache it
        if all_appointments is None:
            all_appointments = airtable.get_all()
            set_cached_data("appointments", all_appointments)
        
        for apt in all_appointments:
            fields = apt.get('fields', {})
            client_ids = fields.get('Client Name', [])
            date_str = fields.get('Appointment Date', '')
            
            if isinstance(client_ids, list) and len(client_ids) > 0 and date_str:
                client_id = client_ids[0]  # Use first client ID
                try:
                    appointment_date = datetime.strptime(date_str, '%Y-%m-%d').date()
                except:
                    try:
                        appointment_date = datetime.strptime(date_str[:10], '%Y-%m-%d').date()
                    except:
                        continue
                
                # Track all appointments per client
                if client_id not in client_appointments:
                    client_appointments[client_id] = []
                client_appointments[client_id].append(appointment_date)
                
                # Track first appointment date
                if client_id not in first_appointment_dates:
                    first_appointment_dates[client_id] = appointment_date
                else:
                    if appointment_date < first_appointment_dates[client_id]:
                        first_appointment_dates[client_id] = appointment_date
        
        # Calculate new clients in the selected period
        new_clients_in_period = 0
        returning_clients_in_period = 0
        
        for client_id, first_date in first_appointment_dates.items():
            if start_date <= first_date <= end_date:
                new_clients_in_period += 1
            elif first_date < start_date:
                # Check if this existing client had appointments in the period
                client_dates = client_appointments.get(client_id, [])
                has_appointment_in_period = any(start_date <= date <= end_date for date in client_dates)
                if has_appointment_in_period:
                    returning_clients_in_period += 1
        
        # Calculate retention rate (returning clients / total clients with appointments in period)
        total_clients_in_period = new_clients_in_period + returning_clients_in_period
        retention_rate = (returning_clients_in_period / total_clients_in_period * 100) if total_clients_in_period > 0 else 0
        
        # Calculate REAL revenue growth by comparing with previous period
        previous_period_start = start_date - (end_date - start_date + timedelta(days=1))
        previous_period_end = start_date - timedelta(days=1)
        
        previous_revenue = 0
        for apt in all_appointments:
            fields = apt.get('fields', {})
            date_str = fields.get('Appointment Date', '')
            status = fields.get('Appointment Status', '')
            
            if status == 'Completed' and date_str:
                try:
                    appointment_date = datetime.strptime(date_str, '%Y-%m-%d').date()
                except:
                    try:
                        appointment_date = datetime.strptime(date_str[:10], '%Y-%m-%d').date()
                    except:
                        continue
                
                if previous_period_start <= appointment_date <= previous_period_end:
                    price = fields.get('Total Price', 0)
                    if isinstance(price, (int, float)):
                        previous_revenue += float(price)
        
        # Calculate real revenue growth
        revenue_growth = 0
        if previous_revenue > 0:
            revenue_growth = ((total_revenue - previous_revenue) / previous_revenue * 100)
        elif total_revenue > 0:
            revenue_growth = 100  # 100% growth from 0
        
        # Format response with filtered data
        analytics_data = {
            "revenue": {
                "total": total_revenue,
                "growth": revenue_growth,
                "avg_appointment_value": avg_appointment_value
            },
            "appointments": {
                "total": total_appointments,
                "completed": completed_appointments,
                "cancelled": cancelled_appointments,
                "scheduled": scheduled_appointments,
                "completion_rate": completion_rate,
                "cancellation_rate": cancellation_rate
            },
            "clients": {
                "total": total_clients_in_period,
                "new_in_period": new_clients_in_period,
                "returning": returning_clients_in_period,
                "retention_rate": retention_rate
            },
            "services": sorted([
                {
                    "name": name,
                    "bookings": stats['bookings'],
                    "revenue": stats['revenue'],
                    "growth": stats['growth']
                }
                for name, stats in service_stats.items()
            ], key=lambda x: x['revenue'], reverse=True)[:10],
            "employees": sorted([
                {
                    "name": name,
                    "appointments": stats['appointments'],
                    "revenue": stats['revenue'],
                    "utilization": stats['utilization']
                }
                for name, stats in employee_stats.items()
            ], key=lambda x: x['revenue'], reverse=True)[:10],
            "trends": []  # Can be populated with daily trends if needed
        }
        
        return analytics_data
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching analytics: {str(e)}")


@app.get("/api/services-with-duration")
async def get_services_with_duration():
    """Get services with duration, pricing, and employee information"""
    if not airtable_services:
        return []
    
    try:
        services = airtable_services.get_all()
        services_data = []
        
        for service in services:
            fields = service.get('fields', {})
            
            # Extract employee IDs from the Employees field (linked records)
            employee_ids = []
            if fields.get('Employees'):
                if isinstance(fields['Employees'], list):
                    employee_ids = fields['Employees']
                elif isinstance(fields['Employees'], str):
                    employee_ids = [fields['Employees']]
            
            # Get employee details for each ID
            qualified_employees = []
            for emp_id in employee_ids:
                employee_data = get_employee_details(emp_id)
                if employee_data:
                    qualified_employees.append(employee_data)
            
            services_data.append({
                "id": service['id'],
                "name": fields.get('Service Name', ''),
                "description": fields.get('Description', ''),
                "duration": fields.get('Duration (minutes)', 60),  # Default to 60 minutes
                "price": fields.get('Price', 0),
                "category": fields.get('Category', ''),
                "qualified_employees": qualified_employees  # Include employee details
            })
        
        return services_data
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching services: {str(e)}")

@app.get("/api/therapists-by-service/{service_name}")
async def get_therapists_by_service(service_name: str):
    """Get therapists who can perform a specific service"""
    if not airtable_employees:
        return []
    
    try:
        employees = airtable_employees.get_all()
        qualified_therapists = []
        
        for emp in employees:
            fields = emp.get('fields', {})
            expertise = fields.get('Expertise', [])
            
            # Check if the service matches any of the therapist's expertise
            if isinstance(expertise, list):
                if any(service_name.lower() in exp.lower() for exp in expertise):
                    qualified_therapists.append({
                        "id": emp['id'],
                        "full_name": fields.get('Full Name', ''),
                        "employee_number": fields.get('Employee Number', ''),
                        "availability_days": fields.get('Availability', []),
                        "expertise": expertise,
                        "contact_number": fields.get('Contact Number', '')
                    })
            elif isinstance(expertise, str):
                if service_name.lower() in expertise.lower():
                    qualified_therapists.append({
                        "id": emp['id'],
                        "full_name": fields.get('Full Name', ''),
                        "employee_number": fields.get('Employee Number', ''),
                        "availability_days": fields.get('Availability', []),
                        "expertise": [expertise],
                        "contact_number": fields.get('Contact Number', '')
                    })
        
        return qualified_therapists
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching therapists for service: {str(e)}")

@app.get("/api/voice-calls")
async def get_voice_calls():
    """Get recent voice calls from Vapi API"""
    try:
        # Get Vapi API credentials from environment variables
        vapi_api_key = os.getenv("VAPI_API_KEY")
        phone_number_id = os.getenv("VAPI_PHONE_NUMBER_ID")
        
        if not vapi_api_key or not phone_number_id:
            print("[ERROR] VAPI_API_KEY or VAPI_PHONE_NUMBER_ID not configured")
            raise HTTPException(status_code=500, detail="Vapi API credentials not configured")
        
        headers = {
            "Authorization": f"Bearer {vapi_api_key}",
            "Content-Type": "application/json"
        }
        
        # Fetch calls from Vapi API with limit of 50
        url = f"https://api.vapi.ai/call?phoneNumberId={phone_number_id}&limit=50"
        print(f"[DEBUG] Fetching voice calls from: {url}")
        
        response = requests.get(url, headers=headers)
        
        if response.status_code != 200:
            print(f"[DEBUG] Vapi API error: {response.status_code} - {response.text}")
            raise HTTPException(status_code=response.status_code, detail="Failed to fetch voice calls")
        
        calls_data = response.json()
        print(f"[DEBUG] Fetched {len(calls_data)} voice calls from Vapi (limit was set to 50)")
        
        # Ensure we only process up to 50 calls even if API returns more
        calls_data = calls_data[:50]
        
        # Transform the data to match our frontend format
        voice_calls = []
        for call in calls_data:
            # Calculate duration from startedAt and endedAt
            duration_str = "0:00"
            if call.get('startedAt') and call.get('endedAt'):
                try:
                    started = datetime.fromisoformat(call['startedAt'].replace('Z', '+00:00'))
                    ended = datetime.fromisoformat(call['endedAt'].replace('Z', '+00:00'))
                    duration_seconds = int((ended - started).total_seconds())
                    minutes = duration_seconds // 60
                    seconds = duration_seconds % 60
                    duration_str = f"{minutes}:{seconds:02d}"
                except Exception as e:
                    print(f"[DEBUG] Error calculating duration: {e}")
            
            # Calculate time ago
            time_ago = "Unknown"
            if call.get('startedAt'):
                try:
                    started = datetime.fromisoformat(call['startedAt'].replace('Z', '+00:00'))
                    now = datetime.now(timezone.utc)
                    time_diff = now - started
                    
                    if time_diff.days > 0:
                        time_ago = f"{time_diff.days} day{'s' if time_diff.days > 1 else ''} ago"
                    elif time_diff.seconds >= 3600:
                        hours = time_diff.seconds // 3600
                        time_ago = f"{hours} hour{'s' if hours > 1 else ''} ago"
                    elif time_diff.seconds >= 60:
                        minutes = time_diff.seconds // 60
                        time_ago = f"{minutes} minute{'s' if minutes > 1 else ''} ago"
                    else:
                        time_ago = "Just now"
                except Exception as e:
                    print(f"[DEBUG] Error calculating time ago: {e}")
            
            # Extract client name from customer number or transcript
            client_name = "Unknown Caller"
            if call.get('customer', {}).get('number'):
                client_name = call['customer']['number']
            
            # Try to extract name from transcript if available
            transcript = call.get('transcript', '')
            if transcript:
                # Look for patterns like "User: My name is X" or "User: I'm X"
                import re
                name_patterns = [
                    r"User:.*?(?:name is|I'm|I am|this is)\s+([A-Z][a-z]+)",
                    r"User:\s*([A-Z][a-z]+)[,\.]",
                ]
                for pattern in name_patterns:
                    match = re.search(pattern, transcript)
                    if match:
                        client_name = match.group(1)
                        break
            
            # Determine sentiment based on summary or endedReason
            sentiment = "neutral"
            summary = call.get('summary', '').lower()
            if any(word in summary for word in ['complaint', 'issue', 'problem', 'unhappy', 'dissatisfied']):
                sentiment = "negative"
            elif any(word in summary for word in ['thank', 'great', 'excellent', 'happy', 'satisfied', 'booking', 'appointment']):
                sentiment = "positive"
            
            # Extract highlights from summary
            highlights = []
            if call.get('summary'):
                # Split summary into sentences and take first 3
                sentences = call['summary'].split('.')
                highlights = [s.strip() for s in sentences[:3] if s.strip()]
            
            # Format the call date/time
            call_datetime = None
            if call.get('startedAt'):
                try:
                    started = datetime.fromisoformat(call['startedAt'].replace('Z', '+00:00'))
                    # Convert to Gulf timezone
                    try:
                        import pytz
                        gulf_tz = pytz.timezone('Asia/Dubai')
                        call_datetime = started.astimezone(gulf_tz).strftime('%B %d, %Y at %I:%M %p')
                    except ImportError:
                        # Fallback without pytz
                        gulf_time = started + timedelta(hours=4)
                        call_datetime = gulf_time.strftime('%B %d, %Y at %I:%M %p')
                except Exception as e:
                    print(f"[DEBUG] Error formatting date: {e}")
                    call_datetime = call.get('startedAt', '')
            
            # Get customer number
            customer_number = None
            if call.get('customer', {}).get('number'):
                customer_number = call['customer']['number']
            
            voice_call = {
                "id": call.get('id'),
                "client": client_name,
                "duration": duration_str,
                "time": time_ago,
                "summary": call.get('summary', 'No summary available'),
                "sentiment": sentiment,
                "highlights": highlights,
                "type": call.get('type', 'unknown'),
                "status": call.get('status', 'unknown'),
                "recordingUrl": call.get('recordingUrl'),
                "transcript": call.get('transcript', ''),
                "messages": call.get('messages', []),
                "callDateTime": call_datetime,
                "startedAt": call.get('startedAt'),
                "successEvaluation": call.get('analysis', {}).get('successEvaluation', 'unknown'),
                "cost": call.get('cost', 0),
                "customerNumber": customer_number
            }
            
            voice_calls.append(voice_call)
        
        # Sort by most recent first
        voice_calls.sort(key=lambda x: x['time'] == 'Just now', reverse=True)
        
        return voice_calls
        
    except requests.exceptions.RequestException as e:
        print(f"[DEBUG] Request error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to connect to Vapi API: {str(e)}")
    except Exception as e:
        print(f"[DEBUG] Unexpected error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error fetching voice calls: {str(e)}")

@app.get("/api/dashboard/statistics")
async def get_dashboard_statistics():
    """Get statistics for dashboard KPI cards"""
    try:
        if not airtable:
            raise HTTPException(status_code=500, detail="Airtable not configured")
        
        # Get all appointments
        # Try to get from cache first
        all_appointments = get_cached_data("appointments")
        
        # If not in cache, fetch from Airtable and cache it
        if all_appointments is None:
            all_appointments = airtable.get_all()
            set_cached_data("appointments", all_appointments)
        
        print(f"[DEBUG] Total appointments found: {len(all_appointments)}")
        
        # Get current date in Gulf Standard Time
        try:
            import pytz
            gulf_tz = pytz.timezone('Asia/Dubai')  # Gulf Standard Time
            now = datetime.now(gulf_tz)
        except ImportError:
            # Fallback: Use UTC and add 4 hours for Gulf Standard Time
            utc_now = datetime.utcnow()
            now = utc_now + timedelta(hours=4)
        
        # Start of current week (Monday)
        start_of_week = now - timedelta(days=now.weekday())
        start_of_week = start_of_week.replace(hour=0, minute=0, second=0, microsecond=0)
        
        # End of current week (Sunday at 23:59:59)
        end_of_week = start_of_week + timedelta(days=6, hours=23, minutes=59, seconds=59)
        
        # Start of current month
        start_of_month = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        
        # End of current month - get first day of next month, then subtract one microsecond
        if now.month == 12:
            end_of_month = now.replace(year=now.year + 1, month=1, day=1, hour=0, minute=0, second=0, microsecond=0)
        else:
            end_of_month = now.replace(month=now.month + 1, day=1, hour=0, minute=0, second=0, microsecond=0)
        
        print(f"[DEBUG] Current date: {now}")
        print(f"[DEBUG] Start of week: {start_of_week}")
        print(f"[DEBUG] End of week: {end_of_week}")
        print(f"[DEBUG] Start of month: {start_of_month}")
        print(f"[DEBUG] End of month: {end_of_month}")
        
        # Initialize counters
        appointments_this_week = 0
        appointments_this_month = 0
        revenue_this_month = 0.0
        no_shows_this_month = 0
        total_appointments_this_month = 0
        
        # Count appointments
        skipped_count = 0
        for idx, appointment in enumerate(all_appointments):
            fields = appointment.get('fields', {})
            
            # Get appointment date - check different possible field names
            date_str = fields.get('Date') or fields.get('date') or fields.get('Appointment Date')
            
            if not date_str:
                # Log appointments without dates
                skipped_count += 1
                print(f"[DEBUG] Appointment {idx+1} has no date. Fields: {list(fields.keys())}")
                if 'Client' in fields:
                    print(f"[DEBUG]   Client: {fields.get('Client')}")
                continue
                
            try:
                # Try different date formats
                appointment_date = None
                for date_format in ['%Y-%m-%d', '%m/%d/%Y', '%d/%m/%Y', '%Y-%m-%dT%H:%M:%S.%fZ']:
                    try:
                        appointment_date = datetime.strptime(date_str.split('T')[0] if 'T' in date_str else date_str, date_format.split('T')[0])
                        break
                    except ValueError:
                        continue
                
                if not appointment_date:
                    print(f"[DEBUG] Could not parse date: {date_str}")
                    continue
                
                # Make appointment_date timezone-aware to match our timezone-aware boundaries
                try:
                    import pytz
                    gulf_tz = pytz.timezone('Asia/Dubai')
                    appointment_date = gulf_tz.localize(appointment_date)
                except ImportError:
                    # If pytz not available, add timezone info manually
                    from datetime import timezone
                    appointment_date = appointment_date.replace(tzinfo=timezone(timedelta(hours=4)))
                
                # Check if appointment is this week (including future dates in the week)
                if appointment_date >= start_of_week and appointment_date <= end_of_week:
                    appointments_this_week += 1
                
                # Check if appointment is this month (including future dates in the month)
                if appointment_date >= start_of_month and appointment_date < end_of_month:
                    appointments_this_month += 1
                    total_appointments_this_month += 1
                    print(f"[DEBUG] Found appointment this month: {date_str} -> {appointment_date}")
                    
                    # Check appointment status for no-shows
                    appointment_status = fields.get('Appointment Status') or fields.get('appointment status') or fields.get('Status')
                    if appointment_status:
                        print(f"[DEBUG] Appointment status: {appointment_status}")
                        # Check if it's a no-show (case-insensitive)
                        if str(appointment_status).lower() in ['no show', 'no-show', 'noshow']:
                            no_shows_this_month += 1
                            print(f"[DEBUG] Found no-show appointment on {date_str}")
                    
                    # Add revenue from Total Price field
                    total_price = fields.get('Total Price') or fields.get('total price') or fields.get('TotalPrice')
                    if total_price:
                        try:
                            # Handle different price formats (e.g., "$100", "100", "100.50")
                            price_str = str(total_price).replace('$', '').replace(',', '').strip()
                            revenue_this_month += float(price_str)
                            print(f"[DEBUG] Added revenue: ${price_str} from appointment on {date_str}")
                        except (ValueError, TypeError) as e:
                            print(f"[DEBUG] Could not parse price: {total_price} - {e}")
                else:
                    # Log appointments outside current month
                    print(f"[DEBUG] Appointment outside current month: {date_str} -> {appointment_date}")
                    
            except Exception as e:
                print(f"[DEBUG] Error parsing date {date_str}: {e}")
                continue
        
        # Calculate no-show rate percentage
        no_show_rate = 0.0
        if total_appointments_this_month > 0:
            no_show_rate = (no_shows_this_month / total_appointments_this_month) * 100
        
        print(f"[DEBUG] Total skipped (no date): {skipped_count}")
        print(f"[DEBUG] Appointments this week: {appointments_this_week}")
        print(f"[DEBUG] Appointments this month: {appointments_this_month}")
        print(f"[DEBUG] Revenue this month: ${revenue_this_month:.2f}")
        print(f"[DEBUG] No-shows this month: {no_shows_this_month}")
        print(f"[DEBUG] No-show rate: {no_show_rate:.1f}%")
        
        return {
            "appointments_this_week": appointments_this_week,
            "appointments_this_month": appointments_this_month,
            "revenue_this_month": revenue_this_month,
            "no_show_rate": no_show_rate
        }
        
    except Exception as e:
        print(f"Error getting dashboard statistics: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/client-insights")
async def get_client_insights():
    """Get detailed client insights for dashboard with caching"""
    global client_insights_cache
    
    # Check cache
    current_time = time.time()
    if client_insights_cache["data"] and (current_time - client_insights_cache["timestamp"]) < client_insights_cache["ttl"]:
        print("[DEBUG] Returning cached client insights")
        return client_insights_cache["data"]
    
    if not airtable_clients:
        return []
    
    try:
        print("[DEBUG] Fetching fresh client insights from Airtable")
        clients = airtable_clients.get_all()
        client_insights = []
        
        # Get current date for calculating days since last visit
        now = datetime.now()
        
        for client in clients[:10]:  # Limit to first 10 clients for dashboard
            fields = client.get('fields', {})
            
            # Skip clients without names
            client_name = fields.get('Client Name', '').strip()
            if not client_name:
                continue
                
            # Get contact information
            contact_info = fields.get('Contact Information', 'Unknown')
            
            # Get last visit date
            last_visit_dates = fields.get('Last visit', [])
            last_visit = None
            days_since_visit = None
            
            if last_visit_dates and isinstance(last_visit_dates, list):
                try:
                    # Parse the most recent visit date
                    last_visit_str = last_visit_dates[0]
                    last_visit_date = datetime.strptime(last_visit_str, '%Y-%m-%d')
                    last_visit = last_visit_date.strftime('%Y-%m-%d')
                    
                    # Calculate days since last visit
                    days_diff = (now - last_visit_date).days
                    if days_diff == 0:
                        days_since_visit = "Today"
                    elif days_diff == 1:
                        days_since_visit = "Yesterday"
                    elif days_diff < 7:
                        days_since_visit = f"{days_diff} days ago"
                    elif days_diff < 30:
                        weeks = days_diff // 7
                        days_since_visit = f"{weeks} week{'s' if weeks > 1 else ''} ago"
                    else:
                        months = days_diff // 30
                        days_since_visit = f"{months} month{'s' if months > 1 else ''} ago"
                except:
                    pass
            
            # Get total spent
            total_spent = fields.get('Total Spent', 0)
            if isinstance(total_spent, dict) and 'specialValue' in total_spent:
                total_spent = 0  # Handle NaN values
            
            # Get VIP status
            vip_status = fields.get('VIP Status', False)
            
            # Get number of bookings
            num_bookings = fields.get('No. of Bookings', 0)
            
            # Get preferred stylist
            preferred_stylist_ids = fields.get('Preferred Stylist', [])
            preferred_stylist = None
            if preferred_stylist_ids and airtable_employees:
                try:
                    # Get the first preferred stylist's name
                    stylist_id = preferred_stylist_ids[0] if isinstance(preferred_stylist_ids, list) else preferred_stylist_ids
                    stylist_record = airtable_employees.get(stylist_id)
                    preferred_stylist = stylist_record.get('fields', {}).get('Full Name', 'Unknown')
                except:
                    pass
            
            # Determine tags
            tags = []
            if vip_status:
                tags.append("VIP")
            if num_bookings == 0:
                tags.append("New Client")
            elif num_bookings >= 5:
                tags.append("Regular")
            
            client_insights.append({
                "id": client['id'],
                "name": client_name,
                "contact": contact_info,
                "lastVisit": last_visit,
                "daysSinceVisit": days_since_visit,
                "totalSpent": total_spent,
                "bookings": num_bookings,
                "preferredStylist": preferred_stylist,
                "tags": tags,
                "vipStatus": vip_status
            })
        
        # Sort by total spent (descending)
        client_insights.sort(key=lambda x: x['totalSpent'], reverse=True)
        
        # Cache the results
        client_insights_cache["data"] = client_insights
        client_insights_cache["timestamp"] = current_time
        
        print(f"[DEBUG] Returning {len(client_insights)} client insights")
        return client_insights
        
    except Exception as e:
        print(f"[ERROR] Error fetching client insights: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Error fetching client insights: {str(e)}")

# Settings Configuration Endpoints

@app.get("/api/current-config")
async def get_current_config():
    """Get current configuration including API keys (masked for security) and all user settings"""
    try:
        def mask_api_key(key: str) -> str:
            """Mask API key for display, showing only first 8 and last 4 characters"""
            if not key or len(key) < 12:
                return "••••••••••••••••••••"
            return key[:8] + "•" * (len(key) - 12) + key[-4:]
        
        # Load user settings from file
        user_settings = {}
        settings_file = "user_settings.json"
        if os.path.exists(settings_file):
            try:
                with open(settings_file, 'r') as f:
                    user_settings = json.load(f)
                print(f"[DEBUG] Loaded user settings: {list(user_settings.keys())}")
            except Exception as e:
                print(f"[WARNING] Failed to load user settings: {e}")
        
        current_config = {
            "apiKeys": {
                "wassenger": mask_api_key(WASSENGER_API_KEY) if WASSENGER_API_KEY else "",
                "airtable": mask_api_key(AIRTABLE_API_KEY) if AIRTABLE_API_KEY else "",
                "airtableBaseId": AIRTABLE_BASE_ID or "",
                "pusherAppId": PUSHER_APP_ID or "",
                "pusherKey": mask_api_key(PUSHER_APP_KEY) if PUSHER_APP_KEY else "",
                "pusherSecret": mask_api_key(PUSHER_SECRET) if PUSHER_SECRET else "",
                "pusherCluster": PUSHER_CLUSTER or ""
            },
            "sources": {
                "wassenger": "user_settings" if get_config_value("WASSENGER_API_KEY") != os.getenv("WASSENGER_API_KEY") else "env",
                "airtable": "user_settings" if get_config_value("AIRTABLE_API_KEY") != os.getenv("AIRTABLE_API_KEY") else "env",
                "airtableBaseId": "user_settings" if get_config_value("AIRTABLE_BASE_ID") != os.getenv("AIRTABLE_BASE_ID") else "env",
                "pusher": "user_settings" if any([
                    get_config_value("PUSHER_APP_ID") != os.getenv("PUSHER_APP_ID"),
                    get_config_value("PUSHER_APP_KEY") != os.getenv("PUSHER_APP_KEY"),
                    get_config_value("PUSHER_SECRET") != os.getenv("PUSHER_SECRET"),
                    get_config_value("PUSHER_CLUSTER") != os.getenv("PUSHER_CLUSTER")
                ]) else "env"
            },
            # Add appearance settings
            "appearance": {
                "darkMode": user_settings.get("darkMode", False),
                "accentColor": user_settings.get("accentColor", "purple")
            },
            # Add branding settings
            "branding": {
                "dashboardTitle": user_settings.get("dashboardTitle", "Serena Dashboard"),
                "logoUrl": user_settings.get("logoUrl", "")
            },
            # Add profile settings
            "profile": {
                "businessName": user_settings.get("businessName", ""),
                "ownerName": user_settings.get("ownerName", ""),
                "phone": user_settings.get("phone", ""),
                "email": user_settings.get("email", ""),
                "address": user_settings.get("address", "")
            },
            # Add notifications settings
            "notifications": {
                "emailNotifications": user_settings.get("emailNotifications", True),
                "pushNotifications": user_settings.get("pushNotifications", True),
                "smsNotifications": user_settings.get("smsNotifications", False)
            }
        }
        
        return current_config
        
    except Exception as e:
        print(f"[ERROR] Failed to get current config: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to get current configuration: {str(e)}")

def save_user_settings(settings: dict):
    """Save user settings to file for persistence"""
    try:
        import json
        user_settings_file = os.path.join(os.path.dirname(__file__), 'user_settings.json')
        
        # Load existing settings
        existing_settings = {}
        if os.path.exists(user_settings_file):
            with open(user_settings_file, 'r') as f:
                existing_settings = json.load(f)
        
        # Update with new settings
        existing_settings.update(settings)
        
        # Save back to file
        with open(user_settings_file, 'w') as f:
            json.dump(existing_settings, f, indent=2)
        
        print(f"[DEBUG] User settings saved to {user_settings_file}")
        return True
    except Exception as e:
        print(f"[ERROR] Failed to save user settings: {e}")
        return False

@app.post("/api/update-config")
async def update_config(config_data: dict):
    """Update configuration settings including API keys and profile data"""
    try:
        print(f"[DEBUG] Received config update: {config_data}")
        
        # Extract data from request
        api_keys = config_data.get('apiKeys', {})
        profile = config_data.get('profile', {})
        notifications = config_data.get('notifications', {})
        
        # Update environment variables if API keys are provided
        if api_keys:
            # Update Wassenger API key
            if 'wassenger' in api_keys and api_keys['wassenger']:
                os.environ['WASSENGER_API_KEY'] = api_keys['wassenger']
                global WASSENGER_API_KEY
                WASSENGER_API_KEY = api_keys['wassenger']
                print(f"[DEBUG] Updated Wassenger API key")
            
            # Update Airtable credentials
            if 'airtable' in api_keys and api_keys['airtable']:
                os.environ['AIRTABLE_API_KEY'] = api_keys['airtable']
                global AIRTABLE_API_KEY
                AIRTABLE_API_KEY = api_keys['airtable']
                print(f"[DEBUG] Updated Airtable API key")
            
            if 'airtableBaseId' in api_keys and api_keys['airtableBaseId']:
                os.environ['AIRTABLE_BASE_ID'] = api_keys['airtableBaseId']
                global AIRTABLE_BASE_ID
                AIRTABLE_BASE_ID = api_keys['airtableBaseId']
                print(f"[DEBUG] Updated Airtable Base ID")
            
            # Update Pusher credentials
            if 'pusherAppId' in api_keys and api_keys['pusherAppId']:
                os.environ['PUSHER_APP_ID'] = api_keys['pusherAppId']
                print(f"[DEBUG] Updated Pusher App ID")
            
            if 'pusherKey' in api_keys and api_keys['pusherKey']:
                os.environ['PUSHER_KEY'] = api_keys['pusherKey']
                print(f"[DEBUG] Updated Pusher Key")
            
            if 'pusherSecret' in api_keys and api_keys['pusherSecret']:
                os.environ['PUSHER_SECRET'] = api_keys['pusherSecret']
                print(f"[DEBUG] Updated Pusher Secret")
            
            if 'pusherCluster' in api_keys and api_keys['pusherCluster']:
                os.environ['PUSHER_CLUSTER'] = api_keys['pusherCluster']
                print(f"[DEBUG] Updated Pusher Cluster")
        
        # Save all settings to user_settings.json file
        settings_to_save = {}
        
        # Add API keys to settings
        if api_keys:
            settings_to_save.update(api_keys)
        
        # Add profile data to settings
        if profile:
            settings_to_save.update(profile)
        
        # Add notifications to settings
        if notifications:
            settings_to_save.update(notifications)
        
        # Add appearance settings (dark mode, accent color, etc.)
        appearance = config_data.get('appearance', {})
        if appearance:
            print(f"[DEBUG] Received appearance data: {appearance}")
            # Convert frontend format to backend format
            if 'theme' in appearance:
                settings_to_save['darkMode'] = appearance['theme'] == 'dark'
                print(f"[DEBUG] Converted theme '{appearance['theme']}' to darkMode: {settings_to_save['darkMode']}")
            if 'accentColor' in appearance:
                settings_to_save['accentColor'] = appearance['accentColor']
                print(f"[DEBUG] Saved accentColor: {appearance['accentColor']}")
            # Also save the raw appearance data for compatibility
            settings_to_save.update(appearance)
        
        # Add branding settings (dashboard title, logo, etc.)
        branding = config_data.get('branding', {})
        if branding:
            settings_to_save.update(branding)
        
        # Save to user_settings.json if we have any settings to save
        if settings_to_save:
            try:
                # Load existing settings
                settings_file = "user_settings.json"
                existing_settings = {}
                if os.path.exists(settings_file):
                    with open(settings_file, 'r') as f:
                        existing_settings = json.load(f)
                
                # Update with new settings
                existing_settings.update(settings_to_save)
                existing_settings['updated_at'] = datetime.now(timezone.utc).isoformat()
                
                # Save back to file
                with open(settings_file, 'w') as f:
                    json.dump(existing_settings, f, indent=2)
                
                print(f"[DEBUG] Saved settings to {settings_file}: {list(settings_to_save.keys())}")
                
            except Exception as settings_error:
                print(f"[WARNING] Failed to save settings to file: {settings_error}")
        
        if notifications:
            print(f"[DEBUG] Notification settings received: {notifications}")
        
        return {
            "success": True,
            "message": "Configuration updated successfully",
            "updated": {
                "apiKeys": bool(api_keys),
                "profile": bool(profile),
                "notifications": bool(notifications)
            }
        }
        
    except Exception as e:
        print(f"[ERROR] Failed to update config: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Failed to update configuration: {str(e)}")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)