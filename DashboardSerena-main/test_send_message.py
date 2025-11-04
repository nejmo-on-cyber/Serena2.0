import requests
import json

# Test sending a message through the backend API
url = "http://localhost:8001/api/send-message"
data = {
    "phone": "971502315098@c.us",  # joyce's number
    "message": "Test message from API - this should work now!"
}

response = requests.post(url, json=data)
print(f"Status Code: {response.status_code}")
print(f"Response: {json.dumps(response.json(), indent=2)}")