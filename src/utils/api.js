import axios from 'axios';

// const API_BASE_URL = 'http://localhost:5000/api';
const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://api.kingcreativestudio.my.id/al-hakim/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  getProfile: () => api.get('/auth/profile'),
  updateProfile: (data) => api.put('/auth/profile', data),
};

export const productAPI = {
  getAll: (params) => api.get('/products', { params }),
  getById: (id) => api.get(`/products/${id}`),
  getByCategory: (category) => api.get(`/products/category/${category}`),
  getPromo: () => api.get('/products/promo'),
  create: (data) => api.post('/products', data, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  update: (id, data) => api.put(`/products/${id}`, data, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  delete: (id) => api.delete(`/products/${id}`),
  
  // Product Images
  getImages: (id) => api.get(`/products/${id}/images`),
  uploadImages: (id, formData) => api.post(`/products/${id}/images`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  deleteImage: (productId, imageId) => api.delete(`/products/${productId}/images/${imageId}`),
  
  // Product Variations
  getVariations: (id) => api.get(`/products/${id}/variations`),
  addVariation: (id, data) => api.post(`/products/${id}/variations`, data),
  updateVariation: (productId, variantId, data) => api.put(`/products/${productId}/variations/${variantId}`, data),
  deleteVariation: (productId, variantId) => api.delete(`/products/${productId}/variations/${variantId}`),
  
  // Product Add-ons
  getAddons: (id) => api.get(`/products/${id}/addons`),
  addAddon: (id, data) => api.post(`/products/${id}/addons`, data),
  updateAddon: (productId, addonId, data) => api.put(`/products/${productId}/addons/${addonId}`, data),
  deleteAddon: (productId, addonId) => api.delete(`/products/${productId}/addons/${addonId}`),
};

export const orderAPI = {
  getAll: (params) => api.get('/orders', { params }),
  getById: (id) => api.get(`/orders/${id}`),
  create: (data) => api.post('/orders', data),
  updateStatus: (id, data) => api.put(`/orders/${id}/status`, data, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  updatePaymentStatus: (id, data) => api.put(`/admin/orders/${id}/payment-status`, data),
  updateNotes: (id, data) => api.put(`/admin/orders/${id}/notes`, data),
  updateMarketingAdminNotes: (id, data) => api.put(`/marketing/orders/${id}/notes`, data),
  getInvoice: (id) => api.get(`/orders/${id}/invoice`),
  pinOrder: (id, is_pinned) => api.put(`/orders/${id}/pin`, { is_pinned }),
  getReview: (id) => api.get(`/orders/${id}/review`),
  addReview: (id, data) => api.post(`/orders/${id}/review`, data, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  addComplaint: (id, data) => api.post(`/orders/${id}/complaint`, data, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  addFeedback: (id, formData) => api.post(`/orders/${id}/feedback`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  uploadProof: (id, formData) => api.post(`/orders/${id}/proof`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  createWithProof: (formData) => api.post('/orders', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  createGuest: (formData) => api.post('/orders/guest', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  // Kitchen Checklist
  getChecklist: (id) => api.get(`/orders/${id}/kitchen-checklist`),
  saveChecklist: (id, data) => api.post(`/orders/${id}/kitchen-checklist`, data),
  // Kurir Checklist
  getKurirChecklist: (id) => api.get(`/orders/${id}/kurir-checklist`),
  saveKurirChecklist: (id, data) => api.post(`/orders/${id}/kurir-checklist`, data),
  // Operasional Checklist
  getOperasionalChecklist: (date) => api.get(`/operasional/checklist/${date}`),
  saveOperasionalChecklist: (date, data) => api.post(`/operasional/checklist/${date}`, data),
  // Reviews
  getReviews: (params) => api.get('/reviews', { params }),
  resolveReview: (id, type) => api.put(`/reviews/${id}/resolve`, { type }),
  deleteReview: (id, type) => api.delete(`/reviews/${id}`, { params: { type } }),
};

export const voucherAPI = {
  getAll: () => api.get('/vouchers'),
  getById: (id) => api.get(`/vouchers/${id}`),
  create: (data) => api.post('/vouchers', data),
  update: (id, data) => api.put(`/vouchers/${id}`, data),
  delete: (id) => api.delete(`/vouchers/${id}`),
  validate: (code) => api.post('/vouchers/validate', { code }),
};

export const bannerAPI = {
  getAll: () => api.get('/banners'),
  create: (formData) => api.post('/banners', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  update: (id, formData) => api.put(`/banners/${id}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  delete: (id) => api.delete(`/banners/${id}`),
};

export const cashbackAPI = {
  getBalance: () => api.get('/cashback/balance'),
  getHistory: () => api.get('/cashback/history'),
  use: (amount) => api.post('/cashback/use', { amount }),
};

export const commissionAPI = {
  getBalance: () => api.get('/commission/balance'),
  getHistory: () => api.get('/commission/history'),
  getOrders: (params) => api.get('/commission/orders', { params }),
  withdraw: (data) => api.post('/commission/withdraw', data),
};

export const adminCommissionAPI = {
  getWithdrawals: (params) => api.get('/admin/commission-withdrawals', { params }),
  updateWithdrawalStatus: (id, formData) =>
    api.put(`/admin/commission-withdrawals/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
};

export const statsAPI = {
  getDashboard: () => api.get('/stats/dashboard'),
  getSales: (params) => api.get('/stats/sales', { params }),
  getProducts: () => api.get('/stats/products'),
  exportSales: (params) =>
    api.get('/stats/export', {
      params,
      responseType: 'blob',
    }),
};

export const userAPI = {
  getAll: (params) => api.get('/users', { params }),
  getById: (id) => api.get(`/users/${id}`),
  create: (data) => api.post('/users', data),
  update: (id, data) => api.put(`/users/${id}`, data),
  delete: (id) => api.delete(`/users/${id}`),
  updateRole: (id, role) => api.put(`/users/${id}/role`, { role }),
  toggleActive: (id, is_active) => api.put(`/users/${id}/toggle-active`, { is_active }),
};

export const cartAPI = {
  get: () => api.get('/cart'),
  add: (data) => api.post('/cart', data),
  update: (id, data) => api.put(`/cart/${id}`, data),
  remove: (id) => api.delete(`/cart/${id}`),
  clear: () => api.delete('/cart/clear'),
};

export const cashFlowAPI = {
  getSummary: (params) => api.get('/cash-flow/summary', { params }),
  getTransactions: (params) => api.get('/cash-flow/transactions', { params }),
  createTransaction: (formData) => api.post('/cash-flow/transactions', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  updateTransaction: (id, formData) => api.put(`/cash-flow/transactions/${id}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  deleteTransaction: (id) => api.delete(`/cash-flow/transactions/${id}`),
  getEditHistory: (id) => api.get(`/cash-flow/transactions/${id}/history`),
  exportExcel: (params) => api.get('/cash-flow/export', {
    params,
    responseType: 'blob',
  }),
};

export const companySettingsAPI = {
  get: () => api.get('/company-settings'),
  update: (formData) => api.put('/company-settings', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
};

export const invoiceAPI = {
  getInvoiceData: (id) => api.get(`/orders/${id}/invoice`),
};

export const adminChecklistAPI = {
  getByDate: (date) => api.get(`/admin/checklist/${date}`),
  save: (date, data) => api.post(`/admin/checklist/${date}`, data),
};

export const neracaAPI = {
  getAccounts: () => api.get('/neraca/accounts'),
  getSummary: (params) => api.get('/neraca/summary', { params }),
  getJournal: (params) => api.get('/neraca/journal', { params }),
  createJournal: (data) => api.post('/neraca/journal', data),
};

export const inventoryAPI = {
  getCategories: () => api.get('/inventory/categories'),
  getItems: (params) => api.get('/inventory/items', { params }),
  createItem: (data) => api.post('/inventory/items', data),
  updateItem: (id, data) => api.put(`/inventory/items/${id}`, data),
  deleteItem: (id) => api.delete(`/inventory/items/${id}`),
  getStockLogs: (params) => api.get('/inventory/stock-logs', { params }),
  adjustStock: (data) => api.post('/inventory/stock-logs/adjust', data),
  getOpname: (params) => api.get('/inventory/opname', { params }),
  createOpname: (data) => api.post('/inventory/opname', data),
};

export const purchaseRequestAPI = {
  getAll: (params) => api.get('/purchase-requests', { params }),
  getById: (id) => api.get(`/purchase-requests/${id}`),
  create: (data) => api.post('/purchase-requests', data),
  update: (id, data) => api.put(`/purchase-requests/${id}`, data),
  updateApproval: (id, data) => api.put(`/purchase-requests/${id}/approval`, data),
  updateReceipt: (id, data) => api.put(`/purchase-requests/${id}/receipt`, data),
  delete: (id) => api.delete(`/purchase-requests/${id}`),
};

export const purchaseAPI = {
  getAll: (params) => api.get('/purchases', { params }),
  getById: (id) => api.get(`/purchases/${id}`),
  create: (formData) => api.post('/purchases', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  update: (id, data) => api.put(`/purchases/${id}`, data),
  payRemaining: (id) => api.post(`/purchases/${id}/pay-remaining`),
  delete: (id) => api.delete(`/purchases/${id}`),
};

export const orderCostsAPI = {
  getCosts: (orderId) => api.get(`/orders/${orderId}/costs`),
  addCost: (orderId, formData) => api.post(`/orders/${orderId}/costs`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  deleteCost: (orderId, costId) => api.delete(`/orders/${orderId}/costs/${costId}`),
  getMaterials: (orderId) => api.get(`/orders/${orderId}/materials`),
  addMaterial: (orderId, data) => api.post(`/orders/${orderId}/materials`, data),
  deleteMaterial: (orderId, materialId) => api.delete(`/orders/${orderId}/materials/${materialId}`),
};

export const labaRugiAPI = {
  getSummary: (params) => api.get('/laba-rugi/summary', { params }),
};

export const packagingStandardsAPI = {
  getAll: () => api.get('/packaging-standards'),
  update: (category, data) => api.put(`/packaging-standards/${category}`, data),
};

export const equipmentAPI = {
  getAll: (params) => api.get('/equipment', { params }),
  create: (data) => api.post('/equipment', data),
  update: (id, data) => api.put(`/equipment/${id}`, data),
  delete: (id) => api.delete(`/equipment/${id}`),
  getRecap: (params) => api.get('/equipment/recap', { params }),
  getByOrder: (orderId) => api.get(`/orders/${orderId}/equipment`),
  saveForOrder: (orderId, data) => api.post(`/orders/${orderId}/equipment`, data),
  markReturned: (orderId, itemId, data) => api.put(`/orders/${orderId}/equipment/${itemId}/return`, data || {}),
};

export const orderIssuesAPI = {
  getAll: (params) => api.get('/order-issues', { params }),
  getByOrder: (orderId) => api.get(`/orders/${orderId}/issues`),
  create: (orderId, data) => {
    if (data instanceof FormData) {
      return api.post(`/orders/${orderId}/issues`, data, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
    }
    return api.post(`/orders/${orderId}/issues`, data);
  },
  resolve: (issueId, data) => api.put(`/order-issues/${issueId}/resolve`, data || {}),
  delete: (issueId) => api.delete(`/order-issues/${issueId}`),
};

export const orderDpAPI = {
  getHistory: (orderId) => api.get(`/orders/${orderId}/dp`),
  addDp: (orderId, data) => {
    if (data instanceof FormData) {
      return api.post(`/orders/${orderId}/dp`, data, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
    }
    return api.post(`/orders/${orderId}/dp`, data);
  },
};

export const checklistTemplateAPI = {
  getAll: () => api.get('/checklist-templates'),
  getByRole: (role) => api.get(`/checklist-templates/${role}`),
  update: (role, template_data) => api.put(`/checklist-templates/${role}`, { template_data }),
};

export const roleChecklistAPI = {
  getByDate: (role, date) => api.get(`/role-checklist/${role}/${date}`),
  save: (role, date, data) => api.post(`/role-checklist/${role}/${date}`, data),
};

export const hrmsAPI = {
  getSettings: () => api.get('/hrms/settings'),
  updateSettings: (data) => api.put('/hrms/settings', data),
  getDashboard: () => api.get('/hrms/dashboard'),
  getEmployees: () => api.get('/hrms/employees'),
  getMyEmployee: () => api.get('/hrms/my-employee'),
  createEmployee: (data) =>
    api.post('/hrms/employees', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  updateEmployee: (id, data) =>
    api.put(`/hrms/employees/${id}`, data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  deleteEmployee: (id) => api.delete(`/hrms/employees/${id}`),
  getEmployeeHistory: (id) => api.get(`/hrms/employees/${id}/history`),
  clockIn: (data) =>
    api.post('/hrms/attendance/clock-in', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  clockOut: (data) =>
    api.post('/hrms/attendance/clock-out', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  getAttendance: (params) => api.get('/hrms/attendance', { params }),
  getLeaves: (params) => api.get('/hrms/leaves', { params }),
  createLeave: (data) =>
    api.post('/hrms/leaves', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  reviewLeave: (id, data) => api.put(`/hrms/leaves/${id}/review`, data),
  getPayroll: (params) => api.get('/hrms/payroll', { params }),
  generatePayroll: (data) => api.post('/hrms/payroll/generate', data),
  payPayroll: (id, phase) => api.put(`/hrms/payroll/${id}/pay`, { phase }),
  getPerformance: (params) => api.get('/hrms/performance', { params }),
  savePerformance: (data) => api.post('/hrms/performance', data),
  approvePerformance: (id) => api.put(`/hrms/performance/${id}/approve`),
  getDisciplinary: (params) => api.get('/hrms/disciplinary', { params }),
  createDisciplinary: (data) =>
    api.post('/hrms/disciplinary', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  getCoupons: () => api.get('/hrms/coupons'),
  getPrizes: () => api.get('/hrms/prizes'),
  createPrize: (data) => api.post('/hrms/prizes', data),
  deletePrize: (id) => api.delete(`/hrms/prizes/${id}`),
  drawLottery: (data) => api.post('/hrms/lottery/draw', data),
  getLotteryLiveState: () => api.get('/hrms/lottery/live-state'),
  resetLottery: () => api.post('/hrms/lottery/reset'),
  getWinners: () => api.get('/hrms/lottery/winners'),
  getLeaderboard: () => api.get('/hrms/leaderboard'),
};

export const orderDesignAPI = {
  getByOrder: (orderId) => api.get(`/orders/${orderId}/design-files`),
  uploadForOrder: (orderId, formData) =>
    api.post(`/orders/${orderId}/design-files`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  deleteFile: (orderId, fileId) => api.delete(`/orders/${orderId}/design-files/${fileId}`),
};

export default api;

