class IrrigationService {
    /**
     * Calculate irrigation recommendation
     * @param {Object} data - { cropType, soilType, growthStage, rainfallForecast24h }
     * @returns {Object} - { recommendation, reason }
     */
    static getRecommendation(data) {
        const { cropType, soilType, growthStage, rainfallForecast24h } = data;

        // 1. High Rainfall Rule
        if (rainfallForecast24h > 10) {
            return {
                recommendation: 'Skip Irrigation',
                reason: `Significant rainfall expected (${rainfallForecast24h}mm). Nature will take care of the water today.`
            };
        }

        // 2. Low Rainfall / Moderate logic
        let threshold = 5; // Basic threshold

        // Adjust threshold based on Soil Type
        if (soilType.toLowerCase() === 'sandy') {
            threshold -= 2; // Needs more water, lower "skip" threshold
        } else if (soilType.toLowerCase() === 'clay') {
            threshold += 3; // Holds water, higher "skip" threshold
        }

        // Adjust threshold based on Growth Stage
        if (growthStage.toLowerCase() === 'flowering' || growthStage.toLowerCase() === 'vegetative') {
            threshold -= 1; // Critical stage, irrigate more easily
        }

        // Final Determination
        if (rainfallForecast24h > threshold) {
            return {
                recommendation: 'Check Soil Moisture',
                reason: `Light rain forecast (${rainfallForecast24h}mm). Check if the soil is damp before irrigating.`
            };
        }

        return {
            recommendation: 'Irrigate Today',
            reason: `Dry conditions expected. Based on your ${soilType} soil and ${cropType} (${growthStage} stage), irrigation is recommended.`
        };
    }
}

module.exports = IrrigationService;
