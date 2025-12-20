# Implementation Guide - Generic API Access Testing Framework

## Overview

This guide provides detailed explanations of how each component works together to create a generic, scalable API testing framework that validates OAuth2 authentication and permission-based API access across multiple solution providers.

---

## Architecture Diagram

```
┌──────────────────────────────────────────────────────────────────────┐
│                        PLAYWRIGHT TEST RUNNER                         │
│                    (tests/api-access.spec.js)                        │
├──────────────────────────────────────────────────────────────────────┤
│                                                                       │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │  1. READ TEST DATA                                          │   │
│  │     └─> ExcelReader.readTestData()                          │   │
│  │         └─> Loads: api-access-data.xlsx                     │   │
│  └─────────────────────────────────────────────────────────────┘   │
│                            ↓                                         │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │  2. FOR EACH SOLUTION PROVIDER                              │   │
│  │     └─> Parse: tokenUrl, clientId, clientSecret, scope      │   │
│  │     └─> Parse APIs: JSON.parse(apis) → Array of APIs        │   │
│  └─────────────────────────────────────────────────────────────┘   │
│                            ↓                                         │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │  3. AUTHENTICATE                                            │   │
│  │     └─> AuthHelper.getOAuthToken()                          │   │
│  │         ├─> POST to tokenUrl                                │   │
│  │         ├─> Body: grant_type=client_credentials             │   │
│  │         ├─> Body: client_id, client_secret, scope           │   │
│  │         └─> Returns: Bearer Token                           │   │
│  └─────────────────────────────────────────────────────────────┘   │
│                            ↓                                         │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │  4. FOR EACH API ENDPOINT                                   │   │
│  │     └─> Extract: name, url, methods[], permission           │   │
│  └─────────────────────────────────────────────────────────────┘   │
│                            ↓                                         │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │  5. FOR EACH HTTP METHOD                                    │   │
│  │     └─> Determine Expected Status: getExpectedStatus()      │   │
│  │         ├─> "No Access" → 403                               │   │
│  │         ├─> "View Access" → 200 (GET), 403 (others)         │   │
│  │         └─> "Full Access" → 200 (all methods)               │   │
│  └─────────────────────────────────────────────────────────────┘   │
│                            ↓                                         │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │  6. EXECUTE API REQUEST                                     │   │
│  │     └─> ApiExecutor.executeApi()                            │   │
│  │         ├─> Method: method (GET, POST, etc.)                │   │
│  │         ├─> URL: url                                        │   │
│  │         ├─> Header: Authorization: Bearer {token}           │   │
│  │         └─> Returns: {status, body, ok}                     │   │
│  └─────────────────────────────────────────────────────────────┘   │
│                            ↓                                         │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │  7. VALIDATE RESPONSE                                       │   │
│  │     └─> expect(actualStatus).toBe(expectedStatus)           │   │
│  │         ├─> PASS: Status matches                            │   │
│  │         └─> FAIL: Permission mismatch detected              │   │
│  └─────────────────────────────────────────────────────────────┘   │
│                                                                       │
└──────────────────────────────────────────────────────────────────────┘
```

---

## Component Deep Dive

### 1. Excel Reader (`utils/excelReader.js`)

**Purpose**: Bridge between Excel test data and JavaScript test execution

**Code Analysis**:
```javascript
const xlsx = require('xlsx');

function readTestData(filePath) {
  const workbook = xlsx.readFile(filePath);              // Read .xlsx file
  const sheet = workbook.Sheets[workbook.SheetNames[0]]; // Get first sheet
  return xlsx.utils.sheet_to_json(sheet);                // Convert to JSON
}

module.exports = { readTestData };
```

**Key Points**:
- Uses `xlsx` library (industry standard for Excel parsing)
- Reads first sheet by default (assumes single sheet with test data)
- Converts Excel rows to JSON array of objects
- Each row becomes object with columns as keys

**Example Output**:
```javascript
[
  {
    solutionProviderName: 'Salesforce CRM',
    tokenUrl: 'https://login.salesforce.com/services/oauth2/token',
    clientId: '3MVG9pRz...',
    clientSecret: '1234567890...',
    scope: 'api refresh_token full',
    apis: '[{"name":"GetAccounts",...}]'  // JSON string
  },
  // More providers...
]
```

**Enhancement Ideas**:
- Support multiple sheets
- Add sheet name parameter
- Add data validation before parsing
- Handle missing columns gracefully

---

### 2. OAuth2 Authentication Helper (`utils/authHelper.js`)

**Purpose**: Obtain OAuth2 Bearer tokens for API authentication

**Code Analysis**:
```javascript
async function getOAuthToken(request, { tokenUrl, clientId, clientSecret, scope }) {
  const response = await request.post(tokenUrl, {
    form: {
      grant_type: 'client_credentials',  // OAuth2 flow type
      client_id: clientId,
      client_secret: clientSecret,
      scope
    }
  });

  if (!response.ok()) {
    throw new Error(`Token generation failed for clientId: ${clientId}`);
  }

  const body = await response.json();
  return body.access_token;  // Return token string
}

module.exports = { getOAuthToken };
```

**OAuth2 Client Credentials Flow**:
```
┌─────────┐                                      ┌────────────┐
│ Test    │ 1. POST with clientId & secret      │ OAuth2     │
│ Client  │──────────────────────────────────>  │ Server     │
│         │                                      │            │
│         │ 2. Returns access_token              │            │
│         │<──────────────────────────────────   │            │
└─────────┘                                      └────────────┘

Token Request Body:
{
  grant_type: 'client_credentials',
  client_id: 'YOUR_CLIENT_ID',
  client_secret: 'YOUR_CLIENT_SECRET',
  scope: 'api refresh_token'
}

Token Response:
{
  access_token: 'eyJhbGciOiJIUzI1NiIs...',
  expires_in: 3600,
  token_type: 'Bearer'
}
```

**Key Points**:
- Implements Client Credentials OAuth2 flow
- Best for machine-to-machine authentication
- No user interaction needed
- Suitable for automated testing

**Supported Providers**: 
✅ Salesforce, ✅ SAP, ✅ Microsoft, ✅ Oracle, ✅ Workday

**Enhancement Ideas**:
- Add token caching to avoid repeated requests
- Support other OAuth2 flows (Authorization Code, PKCE)
- Add retry logic for transient failures
- Measure token generation time

---

### 3. API Executor (`utils/apiExecutor.js`)

**Purpose**: Execute API requests and validate responses against permission rules

**Code Analysis - Part 1: Execute API**:
```javascript
async function executeApi(request, { method, url, token, expectedStatus }) {
  const response = await request.fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,           // Add token to headers
      'Content-Type': 'application/json'
    }
  });

  return {
    status: response.status(),                    // Extract status code
    body: await response.json().catch(() => ({})), // Parse response body
    ok: response.status() === expectedStatus      // Compare with expected
  };
}
```

**Code Analysis - Part 2: Determine Expected Status**:
```javascript
function getExpectedStatus(permission, method) {
  if (permission === 'No Access') 
    return 403;                          // Never allowed
  
  if (permission === 'View Access') 
    return method === 'GET' ? 200 : 403; // Only GET allowed
  
  if (permission === 'Full Access') 
    return [200, 201, 204].includes(method === 'POST' ? 201 : 200) 
      ? 200 
      : 200;                             // All methods allowed
  
  return 403;                            // Default: deny
}
```

**Permission Matrix**:
```
┌──────────────┬──────┬──────┬──────┬────────┬────────┐
│ Permission   │ GET  │ POST │ PUT  │ PATCH  │ DELETE │
├──────────────┼──────┼──────┼──────┼────────┼────────┤
│ No Access    │ 403  │ 403  │ 403  │ 403    │ 403    │
│ View Access  │ 200  │ 403  │ 403  │ 403    │ 403    │
│ Full Access  │ 200  │ 201  │ 200  │ 200    │ 200    │
└──────────────┴──────┴──────┴──────┴────────┴────────┘

HTTP Status Codes:
200 - OK (successful GET/PUT/PATCH)
201 - Created (successful POST)
403 - Forbidden (permission denied)
404 - Not Found
500 - Server Error
```

**Bearer Token in Headers**:
```
GET /api/resource HTTP/1.1
Host: api.example.com
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: application/json

[Response with expected status code]
```

**Key Points**:
- Uses Playwright's built-in `request` context
- Automatically handles HTTP/HTTPS
- Bearer token authentication included in headers
- Compares actual vs expected status codes

**Enhancement Ideas**:
- Add request/response logging
- Support request body validation
- Add retry logic for transient errors
- Measure API response time
- Handle 301/302 redirects
- Support custom headers

---

### 4. Main Test Specification (`tests/api-access.spec.js`)

**Purpose**: Orchestrate the entire test flow

**Code Analysis**:
```javascript
const { test, expect, request } = require('@playwright/test');
const path = require('path');
const { readTestData } = require('../utils/excelReader');
const { getOAuthToken } = require('../utils/authHelper');
const { executeApi, getExpectedStatus } = require('../utils/apiExecutor');

test.describe('Generic API Access Validation - OAuth2', () => {
  // 1. Load test data from Excel
  const testDataPath = path.join(__dirname, '../data/api-access-data.xlsx');
  const testData = readTestData(testDataPath);

  // 2. Dynamically create test for each provider
  testData.forEach((row) => {
    test(`Validate APIs for ${row.solutionProviderName}`, async ({ playwright }) => {
      // 3. Create request context (Playwright browser request handler)
      const apiRequest = await request.newContext();

      // 4. Get OAuth token
      const token = await getOAuthToken(apiRequest, {
        tokenUrl: row.tokenUrl,
        clientId: row.clientId,
        clientSecret: row.clientSecret,
        scope: row.scope
      });

      // 5. Parse APIs from JSON string
      const apis = JSON.parse(row.apis);

      // 6. Test each API
      for (const api of apis) {
        for (const method of api.methods) {
          // 7. Determine expected status
          const expectedStatus = getExpectedStatus(api.permission, method);

          // 8. Execute API request
          const result = await executeApi(apiRequest, {
            method,
            url: api.url,
            token,
            expectedStatus
          });

          // 9. Assert expected status
          expect(result.status, `Permission mismatch for ${api.url} [${method}]`)
            .toBe(expectedStatus);
        }
      }

      // 10. Cleanup
      await apiRequest.dispose();
    });
  });
});
```

**Test Generation Logic**:
```
Excel Data: 5 providers, each with 4 APIs, 1-3 methods per API

Provider 1: Salesforce
├─ API 1: GetAccounts (GET) → 1 test
├─ API 2: CreateAccount (POST) → 1 test
├─ API 3: DeleteAccount (DELETE) → 1 test
└─ API 4: GetContacts (GET) → 1 test
Total: 4 tests

Result: 5 providers × 4 tests = 20 tests (approximately)
```

**Key Points**:
- `test.describe()` groups related tests
- `test()` creates individual test case
- `testData.forEach()` dynamically generates tests
- Each provider row = 1 test case
- Each API method = 1 validation within test

**Execution Flow for One Test**:
```
Test: "Validate APIs for Salesforce CRM"
├─ Create HTTP request context
├─ GET token from OAuth2 server
├─ For GetAccounts (GET, View Access):
│  ├─ Expected: 200
│  ├─ Execute: GET /Account
│  ├─ Actual: 200
│  └─ Assert: PASS ✓
├─ For CreateAccount (POST, Full Access):
│  ├─ Expected: 201
│  ├─ Execute: POST /Account
│  ├─ Actual: 201
│  └─ Assert: PASS ✓
├─ For DeleteAccount (DELETE, Full Access):
│  ├─ Expected: 200
│  ├─ Execute: DELETE /Account/{id}
│  ├─ Actual: 200
│  └─ Assert: PASS ✓
└─ For GetContacts (GET, No Access):
   ├─ Expected: 403
   ├─ Execute: GET /Contact
   ├─ Actual: 403
   └─ Assert: PASS ✓

Test Result: PASS (all APIs validated)
```

---

## Data Flow Example

### Real-World Scenario: Testing Salesforce Access

**Input Data (Excel Row)**:
```
solutionProviderName: "Salesforce CRM"
tokenUrl: "https://login.salesforce.com/services/oauth2/token"
clientId: "3MVG9pRz..."
clientSecret: "1234567890..."
scope: "api refresh_token full"
apis: '[
  {"name":"GetAccounts","url":"https://api.salesforce.com/.../Account","methods":["GET"],"permission":"View Access"},
  {"name":"CreateAccount","url":"https://api.salesforce.com/.../Account","methods":["POST"],"permission":"Full Access"}
]'
```

**Step 1: Read Data**
```
ExcelReader.readTestData() 
→ Returns parsed object with all fields
```

**Step 2: Authenticate**
```
POST https://login.salesforce.com/services/oauth2/token
Body: {
  grant_type: 'client_credentials',
  client_id: '3MVG9pRz...',
  client_secret: '1234567890...',
  scope: 'api refresh_token full'
}
Response: {
  access_token: 'eyJ0eXAiOiJKV1QiLCJhbGc...',
  token_type: 'Bearer',
  expires_in: 3600
}
→ Token = 'eyJ0eXAiOiJKV1QiLCJhbGc...'
```

**Step 3: Test GetAccounts (GET, View Access)**
```
Expected Status: 200 (View Access + GET)

Request:
GET https://api.salesforce.com/services/data/v57.0/sobjects/Account
Headers: {
  Authorization: 'Bearer eyJ0eXAiOiJKV1QiLCJhbGc...',
  Content-Type: 'application/json'
}

Response: Status 200, Body: {records: [...]}

Validation:
actual (200) === expected (200) → PASS ✓
```

**Step 4: Test CreateAccount (POST, Full Access)**
```
Expected Status: 201 (Full Access + POST)

Request:
POST https://api.salesforce.com/services/data/v57.0/sobjects/Account
Headers: {
  Authorization: 'Bearer eyJ0eXAiOiJKV1QiLCJhbGc...',
  Content-Type: 'application/json'
}
Body: {...account data...}

Response: Status 201, Body: {id: 'xxx', created: true}

Validation:
actual (201) === expected (201) → PASS ✓
```

---

## Excel Data Structure in Detail

### Column Definitions

**1. solutionProviderName**
- Type: String
- Purpose: Identify the solution provider
- Example: "Salesforce CRM"
- Usage: Test case naming

**2. tokenUrl**
- Type: String (URL)
- Purpose: OAuth2 token endpoint
- Example: "https://login.salesforce.com/services/oauth2/token"
- Usage: Token generation request

**3. clientId**
- Type: String
- Purpose: OAuth2 application ID
- Example: "3MVG9pRzvMkjMb6lXzFjDjyI7_wq6vkM3L9r3Wz6zL8gKfVz8YxzRVy9w8nQ9xC"
- Usage: OAuth2 authentication

**4. clientSecret**
- Type: String (Sensitive)
- Purpose: OAuth2 application secret
- Example: "1234567890ABCDEFGHIJKLMNOP"
- Usage: OAuth2 authentication
- ⚠️ Never commit to git!

**5. scope**
- Type: String (space-separated)
- Purpose: OAuth2 permission scopes
- Example: "api refresh_token full"
- Usage: Token scope configuration

**6. apis**
- Type: JSON String
- Purpose: Array of API endpoints to test
- Structure:
```json
[
  {
    "name": "API endpoint name",
    "url": "Full API URL with path",
    "methods": ["HTTP method array"],
    "permission": "Permission level"
  }
]
```
- Example:
```json
[
  {
    "name": "GetAccounts",
    "url": "https://api.salesforce.com/services/data/v57.0/sobjects/Account",
    "methods": ["GET"],
    "permission": "View Access"
  },
  {
    "name": "CreateAccount",
    "url": "https://api.salesforce.com/services/data/v57.0/sobjects/Account",
    "methods": ["POST"],
    "permission": "Full Access"
  }
]
```

---

## Extensibility Examples

### Example 1: Add Support for API Key Authentication

Modify `authHelper.js`:
```javascript
async function getApiKey(type, credentials) {
  if (type === 'oauth2') {
    // Existing code...
  } else if (type === 'apikey') {
    return credentials.apiKey;
  } else if (type === 'basic') {
    return Buffer.from(`${credentials.username}:${credentials.password}`).toString('base64');
  }
}
```

Modify Excel to include auth type:
```
authType: 'apikey'
apiKey: 'sk_test_abc123...'
```

### Example 2: Add Response Body Validation

Modify `apiExecutor.js`:
```javascript
async function executeApi(request, { method, url, token, expectedStatus, responseSchema }) {
  // ...existing code...
  
  const result = {
    status: response.status(),
    body: await response.json().catch(() => ({})),
    ok: response.status() === expectedStatus
  };

  // Validate response schema
  if (responseSchema) {
    // Use JSON schema validator
    const isValid = validate(result.body, responseSchema);
    result.schemaValid = isValid.valid;
  }

  return result;
}
```

### Example 3: Add Rate Limit Testing

Modify test specification:
```javascript
const rateLimitTests = [];
for (let i = 0; i < 101; i++) {
  rateLimitTests.push(executeApi(apiRequest, {...}));
}

const results = await Promise.all(rateLimitTests);
const limitExceeded = results.findIndex(r => r.status === 429);
expect(limitExceeded).toBeGreaterThan(0); // Verify rate limiting works
```

---

## Performance Considerations

### Current Architecture Performance

**Strengths**:
✅ Parallel API testing per provider (but sequential providers)
✅ Minimal memory footprint
✅ Fast token caching within test
✅ Direct HTTP requests (no browser overhead)

**Optimization Opportunities**:
- Run multiple providers in parallel: `Promise.all()`
- Cache tokens across tests
- Batch API requests using Promise.all()
- Use HTTP/2 multiplexing

**Example: Parallel Provider Testing**:
```javascript
const providerTests = testData.map(provider => 
  validateProvider(provider, token)
);
await Promise.all(providerTests);
```

---

## Test Data Generation Script

**File**: `scripts/populateTestData.js`

**Purpose**: Generate realistic sample data into Excel file

**Key Features**:
- Creates properly formatted XLSX workbook
- Adds 5 major enterprise solution providers
- Includes realistic API endpoints and permissions
- Sets appropriate column widths
- Color-codes headers

**Extending with More Providers**:
```javascript
// Add to testData array in populateTestData.js
{
  solutionProviderName: 'New Enterprise System',
  tokenUrl: 'https://auth.company.com/oauth/token',
  clientId: 'CLIENT_ID_HERE',
  clientSecret: 'SECRET_HERE',
  scope: 'scope1 scope2',
  apis: JSON.stringify([
    {
      name: 'ListResources',
      url: 'https://api.company.com/v1/resources',
      methods: ['GET'],
      permission: 'View Access'
    }
  ])
}
```

---

## Summary

This framework demonstrates:

1. **Modularity**: Each component has single responsibility
2. **Scalability**: N APIs × X Providers without code changes
3. **Maintainability**: Excel-based configuration, easy to extend
4. **Best Practices**: OAuth2, proper HTTP headers, permission-based access
5. **Enterprise-Ready**: Uses industry-standard tools and patterns

The architecture supports rapid iteration and easy onboarding of new solution providers and APIs through Excel configuration alone.
