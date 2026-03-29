const marketService = require('./services/marketService');
console.log("Market Service Exports:", Object.keys(marketService));
console.log("getTodayStoredPrices type:", typeof marketService.getTodayStoredPrices);
