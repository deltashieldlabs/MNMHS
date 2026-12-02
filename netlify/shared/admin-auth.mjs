export const jsonResponse = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
});

export const verifyAdmin = async (request, apiKey) => {
  const token = request.headers.get('authorization')?.match(/^Bearer (.+)$/i)?.[1];
  if (!token) return false;
  const referer = `${new URL(request.url).origin}/`;

  const response = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Referer: referer },
      body: JSON.stringify({ idToken: token })
    }
  );
  if (!response.ok) {
    if ([400, 401, 403].includes(response.status)) return false;
    throw new Error(`Firebase token verification failed with HTTP ${response.status}.`);
  }

  const { users = [] } = await response.json();
  return users.some((user) =>
    user.email === 'deltashieldlabs@gmail.com'
    && user.emailVerified === true
    && user.disabled !== true
  );
};
