const API_BASE = `${import.meta.env.VITE_API_BASE_URL}/api`;
const AUTH_API_BASE = `${API_BASE}/auth`;
const CUSTOMER_REGISTRATION_API_BASE = `${API_BASE}/customer-registration`;

async function parseResponse(response) {
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(data?.message || data?.error || 'Error en la petición');
    error.status = response.status;
    error.code = data?.code || null;
    error.data = data;
    throw error;
  }

  return data;
}

export async function requestPasswordReset(data) {
  const res = await fetch(`${API_BASE}/auth/forgot-password`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
    body: JSON.stringify(data),
  });

  if (!res.ok) {
    throw new Error("Error al solicitar recuperación de contraseña");
  }

  return res.json();
}

export async function resetPassword(data) {
  const res = await fetch(`${API_BASE}/auth/reset-password`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
    body: JSON.stringify(data),
  });

  if (!res.ok) {
    throw new Error("Error al cambiar la contraseña");
  }

  return res.json();
}

export async function registerRequest(payload) {
  const response = await fetch(`${CUSTOMER_REGISTRATION_API_BASE}/register-request`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify(payload),
  });

  return parseResponse(response);
}

export async function verifyEmail(token) {
  const response = await fetch(
    `${CUSTOMER_REGISTRATION_API_BASE}/verify-email?token=${encodeURIComponent(token)}`,
    {
      credentials: 'include',
      headers: { Accept: 'application/json' },
    }
  );

  return parseResponse(response);
}

export async function login(payload) {
  const response = await fetch(`${AUTH_API_BASE}/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify(payload),
  });

  return parseResponse(response);
}

export async function logout() {
  const response = await fetch(`${AUTH_API_BASE}/logout`, {
    method: 'POST',
    credentials: 'include',
  });

  return parseResponse(response);
}

export async function getMe() {
  const response = await fetch(`${AUTH_API_BASE}/me`, {
    credentials: 'include',
  });

  return parseResponse(response);
}

export async function getAdminRequests({ status = 'pending', limit = 50, offset = 0, signal } = {}) {
  const params = new URLSearchParams();

  if (status) {
    params.set('status', status);
  }

  params.set('limit', String(limit));
  params.set('offset', String(offset));

  const response = await fetch(
    `${CUSTOMER_REGISTRATION_API_BASE}/admin/requests?${params.toString()}`,
    {
      credentials: 'include',
      signal,
    }
  );

  return parseResponse(response);
}

export async function getAdminRequest(requestId, signal) {
  const response = await fetch(
    CUSTOMER_REGISTRATION_API_BASE + '/admin/requests/' + encodeURIComponent(requestId),
    { credentials: 'include', signal }
  );
  return parseResponse(response);
}

export async function retryAdminRegistrationEmail(requestId, kind) {
  const response = await fetch(
    CUSTOMER_REGISTRATION_API_BASE + '/admin/requests/' + encodeURIComponent(requestId)
      + '/email/' + encodeURIComponent(kind) + '/retry',
    { method: 'POST', credentials: 'include' }
  );
  return parseResponse(response);
}

export async function approveAdminRequest(requestId) {
  const response = await fetch(
    `${CUSTOMER_REGISTRATION_API_BASE}/admin/requests/${requestId}/approve`,
    {
      method: 'POST',
      credentials: 'include',
    }
  );

  return parseResponse(response);
}

export async function denyAdminRequest(requestId, payload = {}) {
  const response = await fetch(
    `${CUSTOMER_REGISTRATION_API_BASE}/admin/requests/${requestId}/deny`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify(payload),
    }
  );

  return parseResponse(response);
}

export const authClient = {
  registerRequest,
  verifyEmail,
  login,
  logout,
  getMe,
  getAdminRequests,
  getAdminRequest,
  retryAdminRegistrationEmail,
  approveAdminRequest,
  denyAdminRequest,
};