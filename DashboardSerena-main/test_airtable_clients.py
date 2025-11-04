import requests
import os
from dotenv import load_dotenv

# Load environment variables from backend directory
load_dotenv('backend/.env')

# Airtable configuration
AIRTABLE_API_KEY = os.getenv('AIRTABLE_API_KEY')
AIRTABLE_BASE_ID = os.getenv('AIRTABLE_BASE_ID')

# Headers for Airtable API
headers = {
    'Authorization': f'Bearer {AIRTABLE_API_KEY}',
    'Content-Type': 'application/json'
}

# Fetch first 10 records from Clients table
url = f"https://api.airtable.com/v0/{AIRTABLE_BASE_ID}/Clients?maxRecords=10"

try:
    response = requests.get(url, headers=headers)
    response.raise_for_status()
    
    data = response.json()
    records = data.get('records', [])
    
    print(f"Found {len(records)} client records")
    print("\n" + "="*80 + "\n")
    
    for i, record in enumerate(records):
        print(f"Record {i+1}:")
        print(f"ID: {record.get('id')}")
        print(f"Fields: {record.get('fields')}")
        print("\n" + "-"*40 + "\n")
        
except requests.exceptions.RequestException as e:
    print(f"Error fetching data from Airtable: {e}")
    if hasattr(e, 'response') and e.response is not None:
        print(f"Response: {e.response.text}")