import api from './api';

export const getCurrentWeather = (lat, lon) => api.get(`/api/weather?lat=${lat}&lon=${lon}`);
export const getForecast = (lat, lon) => api.get(`/api/weather/forecast?lat=${lat}&lon=${lon}`);
