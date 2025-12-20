async function executeApi(request, { method, url, token, expectedStatus }) {
  const response = await request.fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  });


  return {
    status: response.status(),
    body: await response.json().catch(() => ({})),
    ok: response.status() === expectedStatus
  };
}


function getExpectedStatus(permission, method) {
  if (permission === 'No Access') return 403;
  if (permission === 'View Access') return method === 'GET' ? 200 : 403;
  if (permission === 'Full Access') return [200, 201, 204].includes(method === 'POST' ? 201 : 200) ? 200 : 200;
  return 403;
}


module.exports = { executeApi, getExpectedStatus };