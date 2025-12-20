const XLSX = require('xlsx');
const path = require('path');

// Sample test data for 5 solution providers
const testData = [
  {
    solutionProviderName: 'Salesforce CRM',
    tokenUrl: 'https://login.salesforce.com/services/oauth2/token',
    clientId: '3MVG9pRzvMkjMb6lXzFjDjyI7_wq6vkM3L9r3Wz6zL8gKfVz8YxzRVy9w8nQ9xC',
    clientSecret: '1234567890ABCDEFGHIJKLMNOP',
    scope: 'api refresh_token full',
    apis: JSON.stringify([
      {
        name: 'GetAccounts',
        url: 'https://api.salesforce.com/services/data/v57.0/sobjects/Account',
        methods: ['GET'],
        permission: 'View Access'
      },
      {
        name: 'CreateAccount',
        url: 'https://api.salesforce.com/services/data/v57.0/sobjects/Account',
        methods: ['POST'],
        permission: 'Full Access'
      },
      {
        name: 'DeleteAccount',
        url: 'https://api.salesforce.com/services/data/v57.0/sobjects/Account/{id}',
        methods: ['DELETE'],
        permission: 'Full Access'
      },
      {
        name: 'GetContacts',
        url: 'https://api.salesforce.com/services/data/v57.0/sobjects/Contact',
        methods: ['GET'],
        permission: 'No Access'
      }
    ])
  },
  {
    solutionProviderName: 'SAP SuccessFactors',
    tokenUrl: 'https://api.sap.com/oauth2/authorize',
    clientId: 'SF_CLIENT_ID_ABC123XYZ789',
    clientSecret: 'SF_SECRET_KEY_DEF456UVW012',
    scope: 'SUCCESSFACTORS_READ SUCCESSFACTORS_WRITE',
    apis: JSON.stringify([
      {
        name: 'GetEmployees',
        url: 'https://api.sap.com/successfactors/v2/employee',
        methods: ['GET'],
        permission: 'View Access'
      },
      {
        name: 'UpdateEmployee',
        url: 'https://api.sap.com/successfactors/v2/employee',
        methods: ['PUT', 'PATCH'],
        permission: 'Full Access'
      },
      {
        name: 'GetPerformanceReview',
        url: 'https://api.sap.com/successfactors/v2/performance-review',
        methods: ['GET'],
        permission: 'View Access'
      },
      {
        name: 'DeleteEmployee',
        url: 'https://api.sap.com/successfactors/v2/employee/{id}',
        methods: ['DELETE'],
        permission: 'No Access'
      }
    ])
  },
  {
    solutionProviderName: 'Microsoft Dynamics 365',
    tokenUrl: 'https://login.microsoftonline.com/common/oauth2/v2.0/token',
    clientId: 'd1a2b3c4-e5f6-7890-abcd-ef1234567890',
    clientSecret: 'MS_SECRET_TOKEN_QWE123RTY456',
    scope: 'https://dynamics.microsoft.com/.default',
    apis: JSON.stringify([
      {
        name: 'GetContacts',
        url: 'https://org.dynamics.microsoft.com/api/data/v9.2/contacts',
        methods: ['GET'],
        permission: 'View Access'
      },
      {
        name: 'CreateContact',
        url: 'https://org.dynamics.microsoft.com/api/data/v9.2/contacts',
        methods: ['POST'],
        permission: 'Full Access'
      },
      {
        name: 'UpdateContact',
        url: 'https://org.dynamics.microsoft.com/api/data/v9.2/contacts({id})',
        methods: ['PATCH'],
        permission: 'Full Access'
      },
      {
        name: 'GetLeads',
        url: 'https://org.dynamics.microsoft.com/api/data/v9.2/leads',
        methods: ['GET'],
        permission: 'No Access'
      }
    ])
  },
  {
    solutionProviderName: 'Oracle Cloud ERP',
    tokenUrl: 'https://identity.oraclecloud.com/oauth2/v1/token',
    clientId: 'ORACLE_CLIENT_789ABC456',
    clientSecret: 'ORACLE_SECRET_PASS_HIJ789KLM012',
    scope: 'urn:opc:resource:consumer::all',
    apis: JSON.stringify([
      {
        name: 'GetPurchaseOrders',
        url: 'https://api.oracle.com/v1/purchaseOrders',
        methods: ['GET'],
        permission: 'View Access'
      },
      {
        name: 'CreatePurchaseOrder',
        url: 'https://api.oracle.com/v1/purchaseOrders',
        methods: ['POST'],
        permission: 'Full Access'
      },
      {
        name: 'ApprovePurchaseOrder',
        url: 'https://api.oracle.com/v1/purchaseOrders/{id}/approve',
        methods: ['POST'],
        permission: 'Full Access'
      },
      {
        name: 'GetSuppliers',
        url: 'https://api.oracle.com/v1/suppliers',
        methods: ['GET'],
        permission: 'No Access'
      }
    ])
  },
  {
    solutionProviderName: 'Workday HCM',
    tokenUrl: 'https://wd2-impl-services1.workday.com/ccx/oauth2/token',
    clientId: 'WD_CLIENT_NOP456QRS123',
    clientSecret: 'WD_SECRET_TOKEN_TUV456WXY789',
    scope: 'staffing:read staffing:write',
    apis: JSON.stringify([
      {
        name: 'GetWorkers',
        url: 'https://wd2-impl-services1.workday.com/ccx/api/v1/workers',
        methods: ['GET'],
        permission: 'View Access'
      },
      {
        name: 'CreateWorker',
        url: 'https://wd2-impl-services1.workday.com/ccx/api/v1/workers',
        methods: ['POST'],
        permission: 'Full Access'
      },
      {
        name: 'UpdateWorker',
        url: 'https://wd2-impl-services1.workday.com/ccx/api/v1/workers/{id}',
        methods: ['PATCH'],
        permission: 'Full Access'
      },
      {
        name: 'GetPayroll',
        url: 'https://wd2-impl-services1.workday.com/ccx/api/v1/payroll',
        methods: ['GET'],
        permission: 'No Access'
      }
    ])
  }
];

// Create workbook
const ws = XLSX.utils.json_to_sheet(testData);
const wb = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(wb, ws, 'TestData');

// Set column widths
ws['!cols'] = [
  { wch: 25 },  // solutionProviderName
  { wch: 50 },  // tokenUrl
  { wch: 35 },  // clientId
  { wch: 35 },  // clientSecret
  { wch: 30 },  // scope
  { wch: 100 }  // apis
];

// Write file
const filePath = path.join(__dirname, '..', 'data', 'api-access-data.xlsx');
XLSX.writeFile(wb, filePath);

console.log('✓ Excel file created successfully: data/api-access-data.xlsx');
console.log(`✓ Added ${testData.length} solution providers with sample data`);
console.log('\n' + '='.repeat(100));
console.log('SOLUTION PROVIDERS IN TEST DATA:');
console.log('='.repeat(100));

testData.forEach((provider, idx) => {
  const apiCount = JSON.parse(provider.apis).length;
  console.log(`\n${idx + 1}. ${provider.solutionProviderName}`);
  console.log(`   └─ Token URL: ${provider.tokenUrl}`);
  console.log(`   └─ APIs: ${apiCount} endpoints configured`);
});

console.log('\n' + '='.repeat(100));
console.log('READY TO EXECUTE TESTS');
console.log('='.repeat(100));
console.log('\nRun tests with: npm test');
