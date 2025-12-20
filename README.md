# Quick Reference Guide

## 🚀 Getting Started

### Installation
```bash
cd /Users/p0c02n8/my-app/mypage
npm install
```

### Running Tests
```bash
# Run all tests
npm test

# Run with UI debug mode
npm run test:debug

# Run with visible browser
npm run test:headed
```

---

## 📊 Test Data Format

### Excel File Location
`data/api-access-data.xlsx`

### Excel Columns
| Column | Type | Purpose |
|--------|------|---------|
| solutionProviderName | String | Provider name |
| tokenUrl | String | OAuth2 token endpoint |
| clientId | String | OAuth2 client ID |
| clientSecret | String | OAuth2 client secret |
| scope | String | OAuth2 scopes |
| apis | JSON String | Array of API configurations |

### API Configuration JSON
```json
[
  {
    "name": "GetAccounts",
    "url": "https://api.example.com/v1/accounts",
    "methods": ["GET"],
    "permission": "View Access"
  },
  {
    "name": "CreateAccount",
    "url": "https://api.example.com/v1/accounts",
    "methods": ["POST"],
    "permission": "Full Access"
  }
]
```

---

## 🔐 Permission Levels

### No Access
- All methods return **403 Forbidden**
- Use for resources user shouldn't access

### View Access
- **GET** → 200 OK
- **POST, PUT, PATCH, DELETE** → 403 Forbidden
- Read-only access

### Full Access
- **GET** → 200 OK
- **POST** → 201 Created
- **PUT, PATCH** → 200 OK
- **DELETE** → 200 OK
- Full CRUD access

---

## 📝 Sample Providers Included

### 1. Salesforce CRM
**Token URL**: https://login.salesforce.com/services/oauth2/token  
**APIs**: GetAccounts (View), CreateAccount (Full), DeleteAccount (Full), GetContacts (No Access)

### 2. SAP SuccessFactors
**Token URL**: https://api.sap.com/oauth2/authorize  
**APIs**: GetEmployees (View), UpdateEmployee (Full), GetPerformanceReview (View), DeleteEmployee (No Access)

### 3. Microsoft Dynamics 365
**Token URL**: https://login.microsoftonline.com/common/oauth2/v2.0/token  
**APIs**: GetContacts (View), CreateContact (Full), UpdateContact (Full), GetLeads (No Access)

### 4. Oracle Cloud ERP
**Token URL**: https://identity.oraclecloud.com/oauth2/v1/token  
**APIs**: GetPurchaseOrders (View), CreatePurchaseOrder (Full), ApprovePurchaseOrder (Full), GetSuppliers (No Access)

### 5. Workday HCM
**Token URL**: https://wd2-impl-services1.workday.com/ccx/oauth2/token  
**APIs**: GetWorkers (View), CreateWorker (Full), UpdateWorker (Full), GetPayroll (No Access)

---

## 🛠️ File Structure

```
mypage/
├── data/
│   └── api-access-data.xlsx          ← Test data file
├── tests/
│   └── api-access.spec.js            ← Main test file
├── utils/
│   ├── authHelper.js                 ← OAuth2 token generation
│   ├── apiExecutor.js                ← API request execution
│   └── excelReader.js                ← Excel file reader
├── scripts/
│   └── populateTestData.js           ← Data population script
├── package.json                      ← Dependencies
├── PROJECT_REVIEW.md                 ← Detailed review
└── IMPLEMENTATION_GUIDE.md           ← Deep dive guide
```

---

## 🔄 Test Flow

```
1. Load Excel data
   ↓
2. For each provider:
   ├─ Get OAuth2 token
   ├─ For each API:
   │  ├─ Determine expected status
   │  ├─ Execute API request
   │  └─ Validate status code
   └─ Test complete
   ↓
3. Report results
```

---

## 🎯 Adding New Test Data

### Option 1: Using Script
```bash
# Edit scripts/populateTestData.js
# Add provider object to testData array
# Run: npm run populate-data
node scripts/populateTestData.js
```

### Option 2: Manual Excel Edit
1. Open `data/api-access-data.xlsx`
2. Add new row
3. Fill in columns
4. Save file

### New Row Template
```
solutionProviderName: "Provider Name"
tokenUrl: "https://auth.provider.com/token"
clientId: "YOUR_CLIENT_ID"
clientSecret: "YOUR_CLIENT_SECRET"
scope: "required_scopes"
apis: '[{"name":"API1","url":"https://api.provider.com/v1/resource","methods":["GET"],"permission":"View Access"}]'
```

---

## 🔧 Customization

### Add Permission Level
Edit `utils/apiExecutor.js`:
```javascript
function getExpectedStatus(permission, method) {
  // Add new condition
  if (permission === 'Edit Access') {
    return ['GET', 'PUT', 'PATCH'].includes(method) ? 200 : 403;
  }
  // ... existing conditions
}
```

### Change Expected Status Codes
Edit `utils/apiExecutor.js` → `getExpectedStatus()` function

### Add API Methods
In Excel `apis` column, add to methods array:
```json
"methods": ["GET", "POST", "PUT", "PATCH", "DELETE"]
```

---

## 🧪 Expected Test Output

```
Generic API Access Validation - OAuth2

  ✓ Validate APIs for Salesforce CRM (4 APIs, 4 methods)
  ✓ Validate APIs for SAP SuccessFactors (4 APIs, 4 methods)
  ✓ Validate APIs for Microsoft Dynamics 365 (4 APIs, 4 methods)
  ✓ Validate APIs for Oracle Cloud ERP (4 APIs, 4 methods)
  ✓ Validate APIs for Workday HCM (4 APIs, 4 methods)

5 passed (2.3s)
```

---

## ⚠️ Important Notes

### Security
- ❌ Never commit real credentials to git
- ❌ Don't use production keys in Excel
- ✅ Use test/sandbox credentials
- ✅ Store Excel file in `.gitignore`
- ✅ Use environment variables for production

### Performance
- Large test data sets may take time
- Tests run sequentially by default
- Can parallelize providers for faster execution

### Common Issues

**Issue**: Token generation fails
- **Solution**: Check tokenUrl, clientId, clientSecret are correct

**Issue**: API returns 404
- **Solution**: Verify API URL is correct and API exists

**Issue**: Permission mismatch assertion fails
- **Solution**: Check permission level matches expected status code

---

## 📚 Documentation Files

- **PROJECT_REVIEW.md** - Complete project overview and features
- **IMPLEMENTATION_GUIDE.md** - Detailed architecture and implementation
- **README.md** - Quick start guide (this file)

---

## 🚀 Next Steps

1. ✅ Review project files
2. ✅ Sample data populated in Excel
3. ✅ Run tests: `npm test`
4. ✅ Customize as needed
5. ✅ Add your own providers and APIs

---

## 📞 Support Resources

- **Playwright Docs**: https://playwright.dev
- **OAuth2 Guide**: https://oauth.net/2/
- **XLSX Library**: https://github.com/SheetJS/sheetjs
- **HTTP Status Codes**: https://httpwg.org/specs/rfc7231.html#status.codes

---

**Last Updated**: December 20, 2025  
**Framework**: Playwright + Node.js  
**Status**: Production Ready ✅
