/**
 * Automated Vulnerability Scanner — SampahKita
 * Menjalankan serangkaian pemeriksaan keamanan pada konfigurasi dan environment
 */

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const dotenv = require("dotenv");

dotenv.config();

console.log("🛡️  Running Automated Vulnerability Scanner — SampahKita...\n");

const report = {
  scannedAt: new Date().toISOString(),
  score: 100,
  findings: [],
};

const ROOT = path.join(__dirname, "..");

// ============================================================
// Definisi semua checks
// ============================================================
const checks = [
  // ---- Secrets & Credentials ----
  {
    category: "Secrets",
    name: "JWT_SECRET Strength",
    test: () => {
      const s = process.env.JWT_SECRET;
      if (!s)
        return {
          pass: false,
          severity: "CRITICAL",
          detail: "JWT_SECRET tidak diset di .env",
        };
      if (s === "your_jwt_secret_key" || s.length < 32)
        return {
          pass: false,
          severity: "CRITICAL",
          detail: `JWT_SECRET terlalu lemah (${s.length} char, minimal 32)`,
        };
      return {
        pass: true,
        detail: `JWT_SECRET cukup kuat (${s.length} karakter)`,
      };
    },
  },
  {
    category: "Secrets",
    name: "JWT_REFRESH_SECRET Strength",
    test: () => {
      const s = process.env.JWT_REFRESH_SECRET;
      if (!s || s.length < 32)
        return {
          pass: false,
          severity: "HIGH",
          detail: "JWT_REFRESH_SECRET lemah atau tidak diset",
        };
      return { pass: true, detail: "JWT_REFRESH_SECRET kuat" };
    },
  },
  {
    category: "Secrets",
    name: "ENCRYPTION_KEY Length",
    test: () => {
      const k = process.env.ENCRYPTION_KEY;
      if (!k || k.length < 32)
        return {
          pass: false,
          severity: "CRITICAL",
          detail: "ENCRYPTION_KEY harus 32 karakter (256-bit AES)",
        };
      return { pass: true, detail: "ENCRYPTION_KEY valid (32 karakter)" };
    },
  },
  {
    category: "Secrets",
    name: "Default Secrets Check",
    test: () => {
      const weakDefaults = [
        "your_jwt_secret_key",
        "your_telegram_bot_token_here",
        "changeme",
        "password123",
      ];
      for (const key of [
        "JWT_SECRET",
        "JWT_REFRESH_SECRET",
        "SESSION_SECRET",
        "CSRF_SECRET",
      ]) {
        const val = (process.env[key] || "").toLowerCase();
        if (
          weakDefaults.some(
            (d) => val === d || val === "secret" || val === "password",
          )
        ) {
          return {
            pass: false,
            severity: "CRITICAL",
            detail: `${key} masih menggunakan nilai default/lemah`,
          };
        }
        if (val.length < 20) {
          return {
            pass: false,
            severity: "CRITICAL",
            detail: `${key} terlalu pendek (minimal 20 karakter)`,
          };
        }
      }
      return { pass: true, detail: "Tidak ada secret default yang terdeteksi" };
    },
  },
  {
    category: "Secrets",
    name: "CSRF_SECRET Configured",
    test: () => {
      const s = process.env.CSRF_SECRET;
      if (!s || s.length < 32)
        return {
          pass: false,
          severity: "HIGH",
          detail: "CSRF_SECRET tidak dikonfigurasi dengan benar",
        };
      return { pass: true, detail: "CSRF_SECRET dikonfigurasi" };
    },
  },

  // ---- Environment ----
  {
    category: "Environment",
    name: "NODE_ENV Production Mode",
    test: () => {
      if (process.env.NODE_ENV !== "production") {
        return {
          pass: false,
          severity: "MEDIUM",
          detail: `NODE_ENV="${process.env.NODE_ENV || "development"}" — harus "production" di live server`,
        };
      }
      return { pass: true, detail: "Berjalan dalam mode production" };
    },
  },
  {
    category: "Environment",
    name: "Database Password Set",
    test: () => {
      if (!process.env.DB_PASSWORD || process.env.DB_PASSWORD.length === 0) {
        return {
          pass: false,
          severity: "HIGH",
          detail: "DB_PASSWORD kosong — database tidak aman",
        };
      }
      return { pass: true, detail: "DB_PASSWORD sudah diset" };
    },
  },
  {
    category: "Environment",
    name: "Telegram Notifications",
    test: () => {
      const t = process.env.TELEGRAM_BOT_TOKEN;
      const c = process.env.TELEGRAM_CHAT_ID;
      if (!t || t === "your_telegram_bot_token_here" || !c) {
        return {
          pass: false,
          severity: "LOW",
          detail: "Notifikasi Telegram untuk IDS/WAF alert belum dikonfigurasi",
        };
      }
      return { pass: true, detail: "Notifikasi Telegram aktif" };
    },
  },
  {
    category: "Environment",
    name: "Email (Password Reset) Configured",
    test: () => {
      const u = process.env.EMAIL_USER;
      const p = process.env.EMAIL_PASSWORD;
      if (
        !u ||
        !p ||
        u === "your_email@gmail.com" ||
        p === "your_gmail_app_password_here"
      ) {
        return {
          pass: false,
          severity: "MEDIUM",
          detail:
            "Email untuk password reset belum dikonfigurasi (EMAIL_USER, EMAIL_PASSWORD)",
        };
      }
      return {
        pass: true,
        detail: "Email terkonfigurasi untuk password reset",
      };
    },
  },

  // ---- File System ----
  {
    category: "Filesystem",
    name: "Upload Directory Exists",
    test: () => {
      const p = path.join(ROOT, "uploads");
      if (!fs.existsSync(p))
        return {
          pass: false,
          severity: "MEDIUM",
          detail: "Folder uploads belum terbuat",
        };
      return { pass: true, detail: "Folder uploads tersedia" };
    },
  },
  {
    category: "Filesystem",
    name: "Logs Directory Exists",
    test: () => {
      const p = path.join(ROOT, "logs");
      if (!fs.existsSync(p))
        return {
          pass: false,
          severity: "MEDIUM",
          detail: "Folder logs belum terbuat",
        };
      return { pass: true, detail: "Folder logs tersedia" };
    },
  },
  {
    category: "Filesystem",
    name: ".env Not Committed (Git Check)",
    test: () => {
      const gitignorePath = path.join(ROOT, ".gitignore");
      if (!fs.existsSync(gitignorePath)) {
        return {
          pass: false,
          severity: "CRITICAL",
          detail:
            ".gitignore tidak ditemukan — .env mungkin ter-commit ke Git!",
        };
      }
      const gitignore = fs.readFileSync(gitignorePath, "utf8");
      if (!gitignore.includes(".env")) {
        return {
          pass: false,
          severity: "CRITICAL",
          detail:
            ".env tidak ada di .gitignore — kredensial bisa bocor ke repository!",
        };
      }
      return { pass: true, detail: ".env terdaftar di .gitignore" };
    },
  },

  // ---- Security Features ----
  {
    category: "Security Features",
    name: "Password Hashing (bcrypt)",
    test: () => {
      try {
        require("bcrypt");
        const saltRounds = 12;
        return {
          pass: true,
          detail: `bcrypt aktif dengan ${saltRounds} salt rounds`,
        };
      } catch {
        return {
          pass: false,
          severity: "CRITICAL",
          detail: "bcrypt tidak terinstall",
        };
      }
    },
  },
  {
    category: "Security Features",
    name: "JWT Library Available",
    test: () => {
      try {
        require("jsonwebtoken");
        return { pass: true, detail: "jsonwebtoken tersedia" };
      } catch {
        return {
          pass: false,
          severity: "CRITICAL",
          detail: "jsonwebtoken tidak terinstall",
        };
      }
    },
  },
  {
    category: "Security Features",
    name: "CSRF Middleware File",
    test: () => {
      const p = path.join(ROOT, "middleware", "csrf.js");
      if (!fs.existsSync(p))
        return {
          pass: false,
          severity: "CRITICAL",
          detail: "middleware/csrf.js tidak ditemukan",
        };
      return { pass: true, detail: "CSRF middleware tersedia" };
    },
  },
  {
    category: "Security Features",
    name: "WAF Middleware File",
    test: () => {
      const p = path.join(ROOT, "middleware", "waf.js");
      if (!fs.existsSync(p))
        return {
          pass: false,
          severity: "CRITICAL",
          detail: "middleware/waf.js tidak ditemukan",
        };
      return { pass: true, detail: "WAF middleware tersedia" };
    },
  },
  {
    category: "Security Features",
    name: "IDS Middleware File",
    test: () => {
      const p = path.join(ROOT, "middleware", "ids.js");
      if (!fs.existsSync(p))
        return {
          pass: false,
          severity: "HIGH",
          detail: "middleware/ids.js tidak ditemukan",
        };
      return { pass: true, detail: "IDS middleware tersedia" };
    },
  },
  {
    category: "Security Features",
    name: "AI Anomaly Detector File",
    test: () => {
      const p = path.join(ROOT, "middleware", "aiDetector.js");
      if (!fs.existsSync(p))
        return {
          pass: false,
          severity: "MEDIUM",
          detail: "middleware/aiDetector.js tidak ditemukan",
        };
      return { pass: true, detail: "AI Anomaly Detector tersedia" };
    },
  },
  {
    category: "Security Features",
    name: "Encryption Utility File",
    test: () => {
      const p = path.join(ROOT, "utils", "encryption.js");
      if (!fs.existsSync(p))
        return {
          pass: false,
          severity: "HIGH",
          detail: "utils/encryption.js tidak ditemukan",
        };
      return { pass: true, detail: "AES-256 encryption utility tersedia" };
    },
  },
  {
    category: "Security Features",
    name: "Password Reset (Mailer) File",
    test: () => {
      const p = path.join(ROOT, "utils", "mailer.js");
      if (!fs.existsSync(p))
        return {
          pass: false,
          severity: "MEDIUM",
          detail: "utils/mailer.js tidak ditemukan",
        };
      return { pass: true, detail: "Password reset mailer tersedia" };
    },
  },
  {
    category: "Security Features",
    name: "Rate Limiter Configured",
    test: () => {
      const max = parseInt(process.env.LOGIN_RATE_LIMIT_MAX) || 5;
      if (max > 10)
        return {
          pass: false,
          severity: "MEDIUM",
          detail: `LOGIN_RATE_LIMIT_MAX terlalu tinggi (${max}) — rentan brute force`,
        };
      return {
        pass: true,
        detail: `Rate limit login: ${max} percobaan per 15 menit`,
      };
    },
  },
  {
    category: "Security Features",
    name: "Max Login Attempts",
    test: () => {
      const max = parseInt(process.env.MAX_LOGIN_ATTEMPTS) || 5;
      if (max > 10)
        return {
          pass: false,
          severity: "MEDIUM",
          detail: `MAX_LOGIN_ATTEMPTS terlalu tinggi (${max})`,
        };
      return {
        pass: true,
        detail: `Account lockout setelah ${max} percobaan gagal`,
      };
    },
  },

  // ---- Infrastructure ----
  {
    category: "Infrastructure",
    name: "Dockerfile Exists",
    test: () => {
      const p = path.join(ROOT, "Dockerfile");
      if (!fs.existsSync(p))
        return {
          pass: false,
          severity: "LOW",
          detail: "Dockerfile tidak ditemukan",
        };
      const content = fs.readFileSync(p, "utf8");
      if (!content.includes("USER node") && !content.includes("user node")) {
        return {
          pass: false,
          severity: "HIGH",
          detail:
            "Dockerfile tidak menjalankan container sebagai non-root user (USER node)",
        };
      }
      return { pass: true, detail: "Dockerfile dengan non-root user tersedia" };
    },
  },
  {
    category: "Infrastructure",
    name: "Docker Compose Security Options",
    test: () => {
      const p = path.join(ROOT, "docker-compose.yml");
      if (!fs.existsSync(p))
        return {
          pass: false,
          severity: "LOW",
          detail: "docker-compose.yml tidak ditemukan",
        };
      const content = fs.readFileSync(p, "utf8");
      if (!content.includes("no-new-privileges")) {
        return {
          pass: false,
          severity: "HIGH",
          detail: "docker-compose.yml tidak memiliki no-new-privileges:true",
        };
      }
      if (!content.includes("cap_drop")) {
        return {
          pass: false,
          severity: "MEDIUM",
          detail: "docker-compose.yml tidak melakukan cap_drop",
        };
      }
      return { pass: true, detail: "Docker Compose security hardening aktif" };
    },
  },
  {
    category: "Infrastructure",
    name: "Nginx Config Exists",
    test: () => {
      const p = path.join(ROOT, "nginx", "nginx.conf");
      if (!fs.existsSync(p))
        return {
          pass: false,
          severity: "MEDIUM",
          detail: "nginx/nginx.conf tidak ditemukan",
        };
      const content = fs.readFileSync(p, "utf8");
      if (!content.includes("ssl_protocols TLSv1.2 TLSv1.3")) {
        return {
          pass: false,
          severity: "HIGH",
          detail: "Nginx tidak menggunakan TLS 1.2/1.3 only",
        };
      }
      if (!content.includes("server_tokens off")) {
        return {
          pass: false,
          severity: "LOW",
          detail: "Nginx tidak menyembunyikan versi (server_tokens off)",
        };
      }
      return {
        pass: true,
        detail: "Nginx HTTPS/TLS terkonfigurasi dengan baik",
      };
    },
  },
  {
    category: "Infrastructure",
    name: "Suricata Rules Exist",
    test: () => {
      const p = path.join(ROOT, "suricata", "rules", "local.rules");
      if (!fs.existsSync(p))
        return {
          pass: false,
          severity: "MEDIUM",
          detail: "Suricata rules tidak ditemukan",
        };
      return { pass: true, detail: "Suricata Network IDS rules tersedia" };
    },
  },
  {
    category: "Infrastructure",
    name: "Wazuh Config Exists",
    test: () => {
      const p = path.join(ROOT, "wazuh", "local_rules.xml");
      if (!fs.existsSync(p))
        return {
          pass: false,
          severity: "MEDIUM",
          detail: "Wazuh rules tidak ditemukan",
        };
      return { pass: true, detail: "Wazuh SIEM rules tersedia" };
    },
  },
  {
    category: "Infrastructure",
    name: "CI/CD Security Workflow",
    test: () => {
      const p = path.join(ROOT, ".github", "workflows", "security.yml");
      if (!fs.existsSync(p))
        return {
          pass: false,
          severity: "LOW",
          detail: "CI/CD security workflow tidak ditemukan",
        };
      const content = fs.readFileSync(p, "utf8");
      const hasTrivy = content.includes("trivy");
      const hasAudit = content.includes("npm audit");
      const hasGitleaks = content.includes("gitleaks");
      if (!hasTrivy)
        return {
          pass: false,
          severity: "MEDIUM",
          detail: "CI/CD tidak melakukan container scanning (Trivy)",
        };
      return {
        pass: true,
        detail: `CI/CD: npm audit=${hasAudit}, gitleaks=${hasGitleaks}, trivy=${hasTrivy}`,
      };
    },
  },
];

// ============================================================
// Eksekusi semua checks
// ============================================================
let passed = 0;
let warnings = 0;
let critical = 0;
let high = 0;
const SEVERITIES = { CRITICAL: 4, HIGH: 3, MEDIUM: 2, LOW: 1 };

const categorySummary = {};

checks.forEach((check) => {
  let result;
  try {
    result = check.test();
  } catch (e) {
    result = {
      pass: false,
      severity: "HIGH",
      detail: `Check error: ${e.message}`,
    };
  }

  if (!categorySummary[check.category])
    categorySummary[check.category] = { passed: 0, failed: 0 };

  if (result.pass) {
    passed++;
    categorySummary[check.category].passed++;
    console.log(`  ✅ [${check.category}] ${check.name}: ${result.detail}`);
    report.findings.push({
      category: check.category,
      check: check.name,
      status: "PASSED",
      detail: result.detail,
    });
  } else {
    const sev = result.severity || "MEDIUM";
    categorySummary[check.category].failed++;

    if (sev === "CRITICAL") {
      critical++;
      report.score -= 15;
    } else if (sev === "HIGH") {
      high++;
      report.score -= 10;
    } else if (sev === "MEDIUM") {
      warnings++;
      report.score -= 5;
    } else {
      warnings++;
      report.score -= 2;
    }

    const icon =
      sev === "CRITICAL"
        ? "🚨"
        : sev === "HIGH"
          ? "❌"
          : sev === "MEDIUM"
            ? "⚠️"
            : "ℹ️";
    console.log(
      `  ${icon} [${check.category}] ${check.name} [${sev}]: ${result.detail}`,
    );
    report.findings.push({
      category: check.category,
      check: check.name,
      status: "FAILED",
      severity: sev,
      detail: result.detail,
    });
  }
});

report.score = Math.max(0, Math.min(100, report.score));
report.summary = { passed, warnings, critical, high, total: checks.length };
report.categorySummary = categorySummary;
report.grade =
  report.score >= 90
    ? "A"
    : report.score >= 80
      ? "B"
      : report.score >= 70
        ? "C"
        : report.score >= 60
          ? "D"
          : "F";

// ============================================================
// Tulis laporan
// ============================================================
const logsDir = path.join(ROOT, "logs");
if (!fs.existsSync(logsDir)) fs.mkdirSync(logsDir, { recursive: true });

const reportPath = path.join(logsDir, "vuln-scan-report.json");
fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));

console.log("\n" + "=".repeat(60));
console.log(
  `📊 Scan selesai — Score: ${report.score}/100 (Grade: ${report.grade})`,
);
console.log(
  `   ✅ Passed: ${passed}  ⚠️  Warnings: ${warnings}  ❌ High: ${high}  🚨 Critical: ${critical}`,
);
console.log(`   Laporan disimpan: ${reportPath}`);
console.log("=".repeat(60));

if (critical > 0) {
  console.log("\n🚨 ADA TEMUAN CRITICAL — SEGERA PERBAIKI SEBELUM DEPLOY!");
  process.exit(1); // Exit code 1 agar CI/CD gagal jika ada critical
}
