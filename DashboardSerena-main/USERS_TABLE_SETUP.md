# Users Table Setup Guide

## Overview
This guide explains how to create and configure the Users table in Airtable to store business profile data for the Serena Dashboard.

## Creating the Users Table

### Step 1: Access Your Airtable Base
1. Go to [Airtable](https://airtable.com) and open your Serena Dashboard base
2. Click the "+" button to add a new table
3. Name the table "Users"

### Step 2: Configure Table Fields
Create the following fields in your Users table:

| Field Name | Field Type | Description |
|------------|------------|-------------|
| Business Name | Single line text | The name of the business (e.g., "Serena Spa & Wellness") |
| Owner Name | Single line text | The name of the business owner |
| Phone | Phone number | Business contact phone number |
| Email | Email | Business contact email address |
| Address | Long text | Business address |
| Created At | Date and time | When the profile was created (auto-populated) |
| Updated At | Date and time | When the profile was last updated (auto-populated) |

### Step 3: Field Configuration Details

#### Business Name
- **Type**: Single line text
- **Required**: Yes
- **Description**: This will be displayed in the dashboard sidebar

#### Owner Name
- **Type**: Single line text
- **Required**: Yes
- **Description**: Name of the business owner/manager

#### Phone
- **Type**: Phone number
- **Format**: Choose your preferred phone number format
- **Required**: No

#### Email
- **Type**: Email
- **Required**: No
- **Description**: Business contact email

#### Address
- **Type**: Long text
- **Required**: No
- **Description**: Full business address

#### Created At
- **Type**: Date and time
- **Include time**: Yes
- **Use the same time zone**: Yes
- **Description**: Automatically set when profile is created

#### Updated At
- **Type**: Date and time
- **Include time**: Yes
- **Use the same time zone**: Yes
- **Description**: Automatically updated when profile is modified

## Initial Data Setup

### Option 1: Manual Entry
1. Click "Add a record" in your Users table
2. Fill in the business information:
   - Business Name: "Serena Spa & Wellness" (or your business name)
   - Owner Name: Your name
   - Phone: Your business phone
   - Email: Your business email
   - Address: Your business address
   - Created At: Current date/time
   - Updated At: Current date/time

### Option 2: API Creation
The profile will be automatically created when you first save settings in the dashboard Settings page.

## Backend Integration

The backend server automatically connects to the Users table using:
```python
airtable_users = Airtable(AIRTABLE_BASE_ID, "Users", api_key=AIRTABLE_API_KEY)
```

## API Endpoints

### Get User Profile
- **Endpoint**: `GET /api/user-profile`
- **Description**: Retrieves the business profile data
- **Response**: JSON object with business information

### Create/Update User Profile
- **Endpoint**: `POST /api/user-profile`
- **Description**: Creates or updates the business profile
- **Body**: JSON object with profile data

## Frontend Integration

### Settings Page
- Loads profile data from the Users table on page load
- Saves profile changes to both localStorage and Users table
- Provides fallback to localStorage if API fails

### Sidebar Component
- Fetches business name from Users table
- Displays business name in the sidebar header
- Uses first word of business name for compact display
- Falls back to "Serena" if data unavailable

## Troubleshooting

### Common Issues

1. **"Users table not configured" error**
   - Ensure the Users table exists in your Airtable base
   - Verify the table name is exactly "Users" (case-sensitive)
   - Check your Airtable API key and base ID are correct

2. **Profile data not loading**
   - Check browser console for API errors
   - Verify your Airtable API key has read/write permissions
   - Ensure the Users table has the correct field names

3. **Business name not showing in sidebar**
   - Check that the "Business Name" field exists and has data
   - Verify the API endpoint `/api/user-profile` is working
   - Check browser network tab for failed requests

### Testing the Setup

1. **Backend Test**:
   ```bash
   curl http://localhost:8001/api/user-profile
   ```

2. **Frontend Test**:
   - Go to Settings page
   - Update profile information
   - Click "Save Changes"
   - Check that sidebar shows updated business name
   - Verify data appears in Airtable Users table

## Security Notes

- The Users table should only contain one record (the business owner)
- API endpoints automatically handle create/update logic
- Profile data is cached in localStorage as fallback
- All API calls include proper error handling

## Next Steps

After setting up the Users table:
1. Test the Settings page profile functionality
2. Verify the sidebar displays the correct business name
3. Check that data persists in Airtable
4. Test the fallback to localStorage if needed

The Users table integration provides a centralized way to manage business profile information that's automatically synchronized between the dashboard interface and Airtable database.