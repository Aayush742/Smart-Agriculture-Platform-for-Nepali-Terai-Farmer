const DiseaseService = require('./services/diseaseService');

async function testDiagnosisLogic() {
    console.log('--- Testing Manual Diagnosis (Expanded Database) ---');

    // Test Rice Blast (Existing but updated)
    const result1 = DiseaseService.diagnose('Rice', ['spindle-shaped lesions', 'gray centers']);
    console.log('Test 1 (Rice Blast):', result1 ? 'PASS' : 'FAIL', result1);

    // Test Potato Late Blight (New)
    const result2 = DiseaseService.diagnose('Potato', ['water-soaked spots', 'white mold', 'blackening stems']);
    console.log('Test 2 (Potato Late Blight):', result2 ? 'PASS' : 'FAIL', result2);

    // Test Stem Rust (New)
    const result3 = DiseaseService.diagnose('Wheat', ['black pustules', 'broken epidermis']);
    console.log('Test 3 (Wheat Stem Rust):', result3 ? 'PASS' : 'FAIL', result3);

    console.log('\n--- Testing Disease Name Matching ---');
    const result4 = DiseaseService.diagnoseByDiseaseName('Rice blast');
    console.log('Test 4 (Name Match):', result4 ? 'PASS' : 'FAIL', result4?.disease);

    const result5 = DiseaseService.diagnoseByDiseaseName('Late Blight');
    console.log('Test 5 (Name Match):', result5 ? 'PASS' : 'FAIL', result5?.disease);

    console.log('\n--- AI Integration Check (Conceptual) ---');
    console.log('Disease image scan uses local MobileNetV2 (backend/ml/predict_plant_disease.py).');
}

testDiagnosisLogic().catch(console.error);
