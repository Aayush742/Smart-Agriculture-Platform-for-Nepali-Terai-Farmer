import api from './api';

export const getMarketPrices = () => api.get('/api/market/prices');
export const comparePrices = (commodity) => api.get(`/api/market/compare/${commodity}`);
export const submitSaleRequest = (data) => api.post('/api/market/sell', data);
export const getMySaleRequests = () => api.get('/api/market/my-sales');
export const getAllSaleRequests = () => api.get('/api/market/sale-requests');
export const updateSaleRequestStatus = (id, status, notes) => 
  api.put(`/api/market/sale-requests/${id}/status`, { status, admin_notes: notes });
export const getAllPricesForAdmin = () => api.get('/api/market/admin/prices');
export const deleteMarketPrice = (id) => api.delete(`/api/market/prices/${id}`);

export const getIrrigationRecommendation = (farmId) => api.get(`/api/irrigation/recommendation/${farmId}`);
