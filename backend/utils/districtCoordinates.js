const DISTRICT_COORDINATES = {
    jhapa: { name: 'Jhapa', lat: 26.6983, lon: 87.8985 },
    morang: { name: 'Morang', lat: 26.5043, lon: 87.2799 },
    sunsari: { name: 'Sunsari', lat: 26.6833, lon: 87.1667 },
    saptari: { name: 'Saptari', lat: 26.6541, lon: 86.7482 },
    siraha: { name: 'Siraha', lat: 26.6676, lon: 86.2064 },
    dhanusha: { name: 'Dhanusha', lat: 26.8369, lon: 86.0279 },
    mahottari: { name: 'Mahottari', lat: 26.85, lon: 85.8333 },
    sarlahi: { name: 'Sarlahi', lat: 27.0, lon: 85.5667 },
    bara: { name: 'Bara', lat: 27.0167, lon: 85.0 },
    parsa: { name: 'Parsa', lat: 27.0, lon: 84.8667 },
    rautahat: { name: 'Rautahat', lat: 27.1833, lon: 85.2667 },
    rupandehi: { name: 'Rupandehi', lat: 27.5333, lon: 83.4167 },
    kapilvastu: { name: 'Kapilvastu', lat: 27.5333, lon: 83.0 },
    nparasi: { name: 'Nawalparasi', lat: 27.55, lon: 83.6667 },
    nawalparasi: { name: 'Nawalparasi', lat: 27.55, lon: 83.6667 },
    bardiya: { name: 'Bardiya', lat: 28.3, lon: 81.3667 },
    banke: { name: 'Banke', lat: 28.05, lon: 81.6167 },
    kailali: { name: 'Kailali', lat: 28.7, lon: 80.7833 },
    kanchanpur: { name: 'Kanchanpur', lat: 28.8333, lon: 80.3333 },
    chitwan: { name: 'Chitwan', lat: 27.5291, lon: 84.3542 },
    biratnagar: { name: 'Biratnagar', lat: 26.4833, lon: 87.2833 },
};

const normalizeDistrict = (district = '') => String(district).trim().toLowerCase().replace(/\s+/g, '');

const mapDistrictToCoordinates = (district) => {
    const key = normalizeDistrict(district);
    return DISTRICT_COORDINATES[key] || null;
};

module.exports = {
    DISTRICT_COORDINATES,
    mapDistrictToCoordinates,
};
