const { securityLogger } = require('../utils/logger');

// ============================================================
// HEURISTIC AND STATISTICAL ANOMALY DETECTION (AI / ML Inspired)
// ============================================================

/**
 * Mengukur Shannon Entropy dari suatu teks string.
 * Berguna untuk mendeteksi data acak, terenkripsi, atau terobfuskasi (seperti webshell, base64 payload, atau binary).
 */
function calculateEntropy(str) {
  if (!str || str.length < 5) return 0;
  const len = str.length;
  const freq = {};
  
  for (let i = 0; i < len; i++) {
    const char = str[i];
    freq[char] = (freq[char] || 0) + 1;
  }
  
  let entropy = 0;
  for (const char in freq) {
    const p = freq[char] / len;
    entropy -= p * Math.log2(p);
  }
  return entropy;
}

// Daftar bobot kata kunci mencurigakan untuk kalkulasi anomaly vector
const SUSPICIOUS_WEIGHTS = {
  'select': 1.5, 'union': 2.0, 'insert': 1.2, 'delete': 1.5, 'drop': 2.5, 'sleep': 2.5, 'benchmark': 2.5,
  'script': 2.0, 'onerror': 2.5, 'onload': 2.5, 'javascript:': 3.0, 'alert(': 3.0, 'eval(': 3.0,
  'whoami': 3.0, 'nc -e': 4.0, '/etc/passwd': 3.5, 'cmd.exe': 3.5, 'powershell': 3.0, 'request.getParameter': 3.0,
  '..\\..\\': 3.0, '../..': 3.0
};

/**
 * Menghitung skor anomali berdasarkan kombinasi entropy dan kecocokan bobot kata kunci
 */
function getAnomalyScore(str) {
  if (typeof str !== 'string' || str.length < 4) return 0;
  
  let score = 0;
  const text = str.toLowerCase();
  
  // 1. Cek kecocokan bobot kata kunci
  for (const [kw, w] of Object.entries(SUSPICIOUS_WEIGHTS)) {
    if (text.includes(kw)) {
      score += w;
    }
  }
  
  // 2. Tambahkan faktor entropy untuk string yang panjang
  if (str.length > 20) {
    const entropy = calculateEntropy(str);
    // Teks bahasa normal biasanya memiliki entropy antara 2.5 - 4.5.
    // Sandi terobfuskasi, kode binary, SQL injection kompleks biasanya memiliki entropy > 4.7
    if (entropy > 4.6) {
      score += (entropy - 4.2) * 1.5;
    }
  }
  
  return score;
}

/**
 * Scan rekursif untuk mendeteksi anomali pada objek/input
 */
function scanForAnomalies(obj, depth = 0) {
  if (depth > 5) return { isAnomalous: false, score: 0 };
  if (!obj) return { isAnomalous: false, score: 0 };
  
  if (typeof obj === 'string') {
    const score = getAnomalyScore(obj);
    return {
      isAnomalous: score >= 5.0, // Batas aman threshold anomali
      score,
      payload: obj
    };
  }
  
  if (typeof obj === 'object') {
    let maxScore = 0;
    let worstPayload = '';
    
    for (const key of Object.keys(obj)) {
      // Jangan scan token JWT karena memicu false positive karena entropy yang sangat tinggi
      if (['password', 'token', 'refreshToken'].includes(key)) continue;
      
      const keyResult = scanForAnomalies(key, depth + 1);
      const valResult = scanForAnomalies(obj[key], depth + 1);
      
      const currentWorst = keyResult.score > valResult.score ? keyResult : valResult;
      if (currentWorst.score > maxScore) {
        maxScore = currentWorst.score;
        worstPayload = currentWorst.payload;
      }
    }
    
    return {
      isAnomalous: maxScore >= 5.0,
      score: maxScore,
      payload: worstPayload
    };
  }
  
  return { isAnomalous: false, score: 0 };
}

/**
 * Middleware AI Detector
 * Mendeteksi serangan tidak dikenal (Zero-Day) menggunakan analisis statistik data dan entropy
 */
const aiDetectorMiddleware = (req, res, next) => {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const path = req.path;
  
  // Ambil request body yang tidak memuat password
  const bodyToScan = req.body ? { ...req.body } : {};
  delete bodyToScan.password;
  delete bodyToScan.confirmPassword;
  delete bodyToScan.newPassword;
  
  // Scan URL, Query Params, dan Body
  const scanTargets = {
    url: req.url,
    query: req.query,
    body: bodyToScan
  };
  
  const result = scanForAnomalies(scanTargets);
  
  if (result.isAnomalous) {
    securityLogger.idsAlert(ip, 'AI_ANOMALY_DETECTION', 
      `Statistical Anomaly Detected! Score: ${result.score.toFixed(2)}, Sample: "${result.payload.substring(0, 80)}"`
    );
    
    // Tulis ke security.log agar Wazuh dapat mengumpulkan datanya
    return res.status(403).json({
      message: 'Permintaan ditolak oleh sistem keamanan cerdas (AI Anomaly Detected).',
      code: 'AI_DETECTION_BLOCKED',
      score: parseFloat(result.score.toFixed(2))
    });
  }
  
  next();
};

module.exports = { aiDetectorMiddleware, calculateEntropy, getAnomalyScore };
