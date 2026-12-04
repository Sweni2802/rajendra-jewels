const rawApiUrl = import.meta.env?.VITE_API_URL;
const API_BASE = rawApiUrl
  ? (rawApiUrl.endsWith('/api') ? rawApiUrl : `${rawApiUrl.replace(/\/$/, '')}/api`)
  : '/api';
const API_ORIGIN = rawApiUrl
  ? rawApiUrl.replace(/\/api\/?$/, '').replace(/\/$/, '')
  : '';

export function resolveMediaUrl(url) {
  if (!url || typeof url !== 'string') return url;
  if (url.startsWith('/uploads/') && API_ORIGIN) {
    return `${API_ORIGIN}${url}`;
  }
  return url;
}

function resolveMediaInValue(value) {
  if (typeof value === 'string') {
    return resolveMediaUrl(value);
  }
  if (Array.isArray(value)) {
    return value.map(resolveMediaInValue);
  }
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = resolveMediaInValue(v);
    }
    return out;
  }
  return value;
}

export function getSessionId() {
  let id = localStorage.getItem('rdj_session_id');
  if (!id) {
    id = 'guest_' + Math.random().toString(36).substring(2, 12);
    localStorage.setItem('rdj_session_id', id);
  }
  return id;
}

export function getAdminToken() {
  return localStorage.getItem('rdj_admin_token');
}

export function setAdminToken(token) {
  if (token) {
    localStorage.setItem('rdj_admin_token', token);
  } else {
    localStorage.removeItem('rdj_admin_token');
  }
}

// In-flight deduplication and short TTL cache for public GET endpoints
const PUBLIC_CACHE_TTL_MS = {
  '/categories': 30000,
  '/collections': 30000,
  '/company-info': 30000,
  '/products/metal-colours': 30000,
};
const DEFAULT_PUBLIC_GET_TTL_MS = 5000;
const getCache = new Map();
const inFlightGets = new Map();

export function invalidateApiCache() {
  getCache.clear();
  inFlightGets.clear();
}

async function request(url, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const isAdminRoute = url.startsWith('/admin');
  const isPublicGet = method === 'GET' && !isAdminRoute;

  if (isPublicGet) {
    const cached = getCache.get(url);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data;
    }
    if (inFlightGets.has(url)) {
      return inFlightGets.get(url);
    }
  }

  const headers = { ...options.headers };
  const token = getAdminToken();
  if (token && isAdminRoute) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  if (options.body && !(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  const fetchPromise = (async () => {
    const res = await fetch(`${API_BASE}${url}`, {
      cache: isAdminRoute ? 'no-store' : 'default',
      ...options,
      headers,
    });

    if (!res.ok) {
      let errMessage = 'Request failed';
      try {
        const err = await res.json();
        if (typeof err.detail === 'string') {
          errMessage = err.detail;
        } else if (Array.isArray(err.detail)) {
          errMessage = err.detail.map((d) => (d.msg ? `${d.loc?.slice(-1)[0] || 'Field'}: ${d.msg}` : JSON.stringify(d))).join(', ');
        } else if (err.detail && typeof err.detail === 'object') {
          errMessage = JSON.stringify(err.detail);
        } else if (err.message) {
          errMessage = err.message;
        }
      } catch (e) {
        errMessage = res.statusText || `Server returned error (${res.status})`;
      }
      throw new Error(errMessage);
    }

    const raw = await res.json();
    const data = method === 'GET' ? resolveMediaInValue(raw) : raw;

    if (isPublicGet) {
      const ttl = PUBLIC_CACHE_TTL_MS[url] ?? DEFAULT_PUBLIC_GET_TTL_MS;
      getCache.set(url, { data, expiresAt: Date.now() + ttl });
    } else if (method !== 'GET') {
      // Clear cached public catalog data after any create/update/delete
      invalidateApiCache();
    }

    return data;
  })();

  if (isPublicGet) {
    inFlightGets.set(url, fetchPromise);
    try {
      return await fetchPromise;
    } finally {
      inFlightGets.delete(url);
    }
  }

  return fetchPromise;
}

export const api = {
  // Public
  getCategories: () => request('/categories'),
  getCategoryBySlug: (slug) => request(`/categories/${slug}`),
  getCollections: () => request('/collections'),
  getCollectionBySlug: (slug) => request(`/collections/${slug}`),
  getMetalColours: () => request('/products/metal-colours'),
  getProducts: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') {
        query.append(k, v);
      }
    });
    return request(`/products?${query.toString()}`);
  },
  getPriceRange: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') {
        query.append(k, v);
      }
    });
    return request(`/products/price-range?${query.toString()}`);
  },
  getProductBySlug: (slug) => request(`/products/${slug}`),
  getCompanyInfo: () => request('/company-info'),
  sendContact: (data) => request('/contact', {
    method: 'POST',
    body: JSON.stringify(data),
  }),

  // Wishlist
  getWishlist: (sessionId) => request(`/wishlist/${sessionId}`),
  toggleWishlist: (sessionId, productId, variantId) => request('/wishlist', {
    method: 'POST',
    body: JSON.stringify({ session_id: sessionId, product_id: productId, variant_id: variantId }),
  }),
  removeFromWishlist: (sessionId, productId) => request(`/wishlist/${sessionId}/${productId}`, {
    method: 'DELETE',
  }),

  // Admin
  adminLogin: (email, password) => request('/admin/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  }),
  getForgotPasswordInfo: () => request('/admin/forgot-password/info'),
  sendForgotPasswordOtp: () => request('/admin/forgot-password/send-otp', {
    method: 'POST',
  }),
  verifyForgotPasswordOtp: (otp) => request('/admin/forgot-password/verify-otp', {
    method: 'POST',
    body: JSON.stringify({ otp }),
  }),
  resetForgotPassword: (data) => request('/admin/forgot-password/reset', {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  getAdminMe: () => request('/admin/me'),
  getAdminStats: () => request('/admin/stats'),
  getAdminProducts: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') {
        query.append(k, v);
      }
    });
    return request(`/admin/products?${query.toString()}`);
  },
  getAdminProduct: (id) => request(`/admin/products/${id}`),
  createProduct: (data) => request('/admin/products', {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  updateProduct: (id, data) => request(`/admin/products/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  }),
  deleteProduct: (id) => request(`/admin/products/${id}`, {
    method: 'DELETE',
  }),
  getAdminCategories: () => request('/admin/categories'),
  getAdminCategory: (id) => request(`/admin/categories/${id}`),
  createCategory: (data) => request('/admin/categories', {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  updateCategory: (id, data) => request(`/admin/categories/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  }),
  deleteCategory: (id) => request(`/admin/categories/${id}`, {
    method: 'DELETE',
  }),
  getAdminPurities: () => request('/admin/purities'),
  createPurity: (data) => request('/admin/purities', {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  updatePurity: (id, data) => request(`/admin/purities/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  }),
  deletePurity: (id) => request(`/admin/purities/${id}`, {
    method: 'DELETE',
  }),
  getAdminMetalColours: () => request('/admin/metal-colours'),
  createMetalColour: (data) => request('/admin/metal-colours', {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  updateMetalColour: (id, data) => request(`/admin/metal-colours/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  }),
  deleteMetalColour: (id) => request(`/admin/metal-colours/${id}`, {
    method: 'DELETE',
  }),
  getAdminCollections: () => request('/admin/collections'),
  createCollection: (data) => request('/admin/collections', {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  updateCollection: (id, data) => request(`/admin/collections/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  }),
  deleteCollection: (id) => request(`/admin/collections/${id}`, {
    method: 'DELETE',
  }),
  addVariant: (productId, data) => request(`/admin/products/${productId}/variants`, {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  updateVariant: (variantId, data) => request(`/admin/variants/${variantId}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  }),
  deleteVariant: (variantId) => request(`/admin/variants/${variantId}`, {
    method: 'DELETE',
  }),
  addImageToVariant: (variantId, data) => request(`/admin/variants/${variantId}/images`, {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  deleteImage: (imageId) => request(`/admin/images/${imageId}`, {
    method: 'DELETE',
  }),
  makeCoverImage: (variantId, imageId) => request(`/admin/variants/${variantId}/images/${imageId}/make-cover`, {
    method: 'PUT',
  }),
  uploadFile: async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return request('/admin/upload', {
      method: 'POST',
      body: formData,
    });
  },
  updateCompanyInfo: (data) => request('/admin/company-info', {
    method: 'PUT',
    body: JSON.stringify(data),
  }),
  getInquiries: () => request('/admin/inquiries'),
};
