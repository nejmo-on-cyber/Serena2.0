import requests
import json

# Wassenger API configuration
WASSENGER_API_KEY = "261ac43c888cfe98ad8fa834e42cc9e37f0374fd9f9adf29e9e518ef5babc0e5d3cce963ccbc6f9e"
WASSENGER_BASE_URL = "https://api.wassenger.com/v1"

# Get webhook configuration
def get_webhook_config():
    """Get current webhook configuration"""
    headers = {
        "Token": WASSENGER_API_KEY,
        "Content-Type": "application/json"
    }
    
    # Try to get webhook settings
    response = requests.get(
        f"{WASSENGER_BASE_URL}/webhooks",
        headers=headers
    )
    
    print(f"Status: {response.status_code}")
    if response.status_code == 200:
        print("Webhook configuration:")
        print(json.dumps(response.json(), indent=2))
    else:
        print(f"Error: {response.text}")

# Get device info to check webhook settings
def get_device_info():
    """Get device information"""
    headers = {
        "Token": WASSENGER_API_KEY,
        "Content-Type": "application/json"
    }
    
    response = requests.get(
        f"{WASSENGER_BASE_URL}/devices",
        headers=headers
    )
    
    print(f"\nDevice Status: {response.status_code}")
    if response.status_code == 200:
        print("Device information:")
        print(json.dumps(response.json(), indent=2))
    else:
        print(f"Error: {response.text}")

if __name__ == "__main__":
    print("Checking Wassenger webhook configuration...")
    get_webhook_config()
    get_device_info()