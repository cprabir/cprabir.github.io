async function getOAuthToken(request, { tokenUrl, clientId, clientSecret, scope }) {
  const response = await request.post(tokenUrl, {
    form: {
      grant_type: 'client_credentials',
      client_id: clientId,
      client_secret: clientSecret,
      scope
    }
  });


  if (!response.ok()) {
    throw new Error(`Token generation failed for clientId: ${clientId}`);
  }


  const body = await response.json();
  return body.access_token;
}


module.exports = { getOAuthToken };