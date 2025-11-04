import requests
import json
from datetime import datetime

# Test webhook endpoint locally
webhook_url = "http://localhost:8001/api/webhook/wassenger"

# Simulate an outbound message webhook
outbound_webhook_data = {
    "id": "test_outbound_123",
    "body": "Test outbound message",
    "type": "chat",
    "fromMe": True,  # This should indicate it's an outbound message
    "from": "971502810801@c.us",  # Your number (sender)
    "to": "971502315098@c.us",  # Recipient
    "chat": "971502315098@c.us",
    "chatId": "971502315098@c.us",
    "phone": "971502315098@c.us",
    "flow": "outbound",
    "date": datetime.now().isoformat(),
    "timestamp": int(datetime.now().timestamp())
}

print("Sending test outbound webhook to local server...")
print(f"Webhook data: {json.dumps(outbound_webhook_data, indent=2)}")

try:
    response = requests.post(webhook_url, json=outbound_webhook_data)
    print(f"\nResponse status: {response.status_code}")
    print(f"Response: {response.text}")
except Exception as e:
    print(f"Error: {e}")

# Also test with alternative structure
print("\n\nTesting alternative webhook structure...")
alternative_webhook = {
    "event": "message:out:new",
    "instance": "6853c8f841a41c534c82538d",
    "data": {
        "id": "test_outbound_456",
        "body": "Alternative test outbound message",
        "fromMe": True,
        "from": "971502810801@c.us",
        "to": "971502315098@c.us",
        "chat": {
            "id": "971502315098@c.us",
            "name": "Test Contact"
        },
        "type": "chat",
        "timestamp": int(datetime.now().timestamp())
    }
}

print(f"Alternative webhook data: {json.dumps(alternative_webhook, indent=2)}")

try:
    response = requests.post(webhook_url, json=alternative_webhook)
    print(f"\nResponse status: {response.status_code}")
    print(f"Response: {response.text}")
except Exception as e:
    print(f"Error: {e}")