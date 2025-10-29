// Generate a random SIP number
// Format: XXX.XX/XXXX/DPMPTSP/[LICENSE_TYPE]/MONTH/YEAR
// License types:
// - SIP: Surat Izin Praktik (Dokter Umum)
// - SIPD: Surat Izin Praktik Dokter (Dokter Umum)
// - SIPDSp: Surat Izin Praktik Dokter Spesialis
// - SIPPDSG: Surat Izin Praktik Dokter Gigi Spesialis
export function generateSIPNumber(type = 'random') {
    const random3Digits = Math.floor(Math.random() * 900 + 100);
    const random2Digits = Math.floor(Math.random() * 90 + 10);
    const random4Digits = Math.floor(Math.random() * 9000 + 1000);

    const year = new Date().getFullYear();
    const months = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
    const currentMonth = months[new Date().getMonth()];

    // License type options
    const licenseTypes = ['SIP', 'SIPD', 'SIPDSp', 'SIPPDSG'];

    let licenseType;
    if (type === 'random') {
        // Randomly select a license type
        licenseType = licenseTypes[Math.floor(Math.random() * licenseTypes.length)];
    } else {
        licenseType = type;
    }

    return `${random3Digits}.${random2Digits}/${random4Digits}/DPMPTSP/${licenseType}/${currentMonth}/${year}`;
}

// Format date to DD/MM/YYYY
export function formatDate(date) {
    const d = new Date(date);
    return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
}

// Generate unique ID
export function generateId(prefix, count) {
    return `${prefix}-${String(count).padStart(3, '0')}`;
}

// Parse validity date from string format "1 kali pemakaian sampai tanggal DD/MM/YYYY"
export function parseValidityDate(validityString) {
    // Extract date from validity string
    const dateMatch = validityString.match(/(\d{2}\/\d{2}\/\d{4})/);
    if (dateMatch) {
        const [day, month, year] = dateMatch[1].split('/');
        return new Date(year, month - 1, day);
    }
    return null;
}

// Calculate prescription status based on validity date
export function calculatePrescriptionStatus(validityString) {
    const validityDate = parseValidityDate(validityString);
    if (!validityDate) {
        return 'active'; // Default to active if cannot parse
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0); // Reset time to midnight for fair comparison

    return validityDate >= today ? 'active' : 'expired';
}

// Get prescription status (dynamic calculation)
export function getPrescriptionStatus(prescription) {
    return calculatePrescriptionStatus(prescription.validity);
}
