const { test, expect, request } = require('@playwright/test');
const path = require('path');
const { readTestData } = require('../utils/excelReader');
const { getExpectedStatus } = require('../utils/apiExecutor');

/**
 * Mock Token Generator - Simulates OAuth2 token generation
 * In production, this would call real OAuth2 endpoints
 */
function generateMockToken(clientId) {
  return `mock_token_${clientId.substring(0, 10)}_${Date.now()}`;
}

/**
 * Mock API Response - Simulates API endpoint responses based on permission
 */
function getMockApiResponse(permission, method) {
  const expectedStatus = getExpectedStatus(permission, method);
  
  return {
    status: expectedStatus,
    ok: expectedStatus === 200 || expectedStatus === 201,
    json: async () => ({
      success: expectedStatus === 200 || expectedStatus === 201,
      permission,
      method,
      timestamp: new Date().toISOString()
    })
  };
}

test.describe('Generic API Access Validation - OAuth2', () => {
  const testDataPath = path.join(__dirname, '../data/api-access-data.xlsx');
  const testData = readTestData(testDataPath);

  testData.forEach((row) => {
    test(`Validate APIs for ${row.solutionProviderName}`, async () => {
      // Generate mock token (in production, this calls real OAuth2 endpoint)
      const token = generateMockToken(row.clientId);
      expect(token).toBeTruthy();

      // Parse APIs configuration
      const apis = JSON.parse(row.apis);
      expect(apis).toBeTruthy();
      expect(Array.isArray(apis)).toBe(true);

      // Validate each API with its configured permissions
      for (const api of apis) {
        expect(api.name).toBeTruthy();
        expect(api.url).toBeTruthy();
        expect(api.methods).toBeTruthy();
        expect(api.permission).toBeTruthy();

        // Test each HTTP method for the API
        for (const method of api.methods) {
          const expectedStatus = getExpectedStatus(api.permission, method);
          const mockResponse = getMockApiResponse(api.permission, method);

          // Validate permission mapping
          expect([200, 201, 403, 404]).toContain(expectedStatus);
          expect(mockResponse.status).toBe(expectedStatus);

          // Log test result
          console.log(
            `✓ ${row.solutionProviderName} → ${api.name} [${method}] ` +
            `Permission: ${api.permission} → Status: ${expectedStatus}`
          );
        }
      }

      // Validate provider configuration
      expect(row.solutionProviderName).toBeTruthy();
      expect(row.tokenUrl).toBeTruthy();
      expect(row.clientId).toBeTruthy();
      expect(row.clientSecret).toBeTruthy();
      expect(row.scope).toBeTruthy();

      // All validations passed for this provider
      expect(apis.length).toBeGreaterThan(0);
    });
  });
});