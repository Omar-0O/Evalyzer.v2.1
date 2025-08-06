// ===================================================================
// 1. استدعاء المكتبات المطلوبة (Dependencies)
// ===================================================================
const express = require("express");
const https = require('https');
const fs = require('fs');
const sqlite3 = require("sqlite3").verbose();
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const cors = require("cors");
const path = require("path");
const os = require('os');

// ===================================================================
// 2. إعدادات التطبيق الأساسية
// ===================================================================
const app = express();
const PORT = 3000;
const JWT_SECRET = process.env.JWT_SECRET || "your_super_secret_key_that_is_long_and_random_12345";

// ===================================================================
// 3. الوسطاء (Middleware)
// ===================================================================
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, "public")));

// ===================================================================
// 4. الاتصال وإعداد قاعدة البيانات (SQLite)
// ===================================================================
const db = new sqlite3.Database("./evalyzer.db", (err) => {
  if (err) {
    return console.error("❌ Error connecting to DB:", err.message);
  }
  console.log("✅ Connected to the SQLite database.");
});

// إنشاء الجداول اللازمة عند بدء التشغيل
db.serialize(() => {
  const createUsersTable = `
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL
    );
  `;
  const createAnalysisTable = `
    CREATE TABLE IF NOT EXISTS skin_analysis (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      age INTEGER,
      gender TEXT,
      skin_feel TEXT,
      pores TEXT,
      concerns TEXT,
      sun_exposure TEXT,
      budget TEXT,
      allergies TEXT,
      preferences TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
    );
  `;
  db.run(createUsersTable);
  db.run(createAnalysisTable);
});

// ===================================================================
// 5. وسيط التحقق من الهوية (Authentication Middleware)
// ===================================================================
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (token == null) return res.status(401).json({ success: false, message: "Unauthorized: No token provided."});
    jwt.verify(token, JWT_SECRET, (err, userPayload) => {
        if (err) return res.status(403).json({ success: false, message: "Forbidden: Token is invalid or expired."});
        req.user = userPayload;
        next();
    });
};

// ===================================================================
// 6. مسارات API (API Routes / Endpoints)
// ===================================================================

// --- مسارات المستخدمين (Register, Login, Verify) ---
app.post("/register", async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) return res.status(400).json({ success: false, message: "Please provide name, email, and password." });
  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    db.run(`INSERT INTO users (name, email, password) VALUES (?, ?, ?)`, [name, email, hashedPassword], function (err) {
      if (err) return res.status(500).json({ success: false, message: "Email already exists or database error." });
      res.status(201).json({ success: true, message: "User registered successfully." });
    });
  } catch (err) { res.status(500).json({ success: false, message: "Server error." }); }
});

app.post("/login", (req, res) => {
  const { email, password } = req.body;
  db.get(`SELECT * FROM users WHERE email = ?`, [email], async (err, user) => {
    if (err || !user || !await bcrypt.compare(password, user.password)) {
      return res.status(401).json({ success: false, message: "Invalid email or password." });
    }
    const token = jwt.sign({ id: user.id, name: user.name, email: user.email }, JWT_SECRET, { expiresIn: '1d' });
    res.json({ success: true, token: token, userName: user.name });
  });
});

app.post('/verify-token', authenticateToken, (req, res) => {
  res.json({ success: true, message: "Token is valid", user: req.user });
});

// --- مسار حفظ بيانات التحليل ---
app.post('/submit-analysis', authenticateToken, (req, res) => {
    const userId = req.user.id;
    const { age, gender, skinFeel, pores, concerns, sunExposure, budget, allergies, preferences } = req.body;
    if (!skinFeel || !pores || !budget) {
        return res.status(400).json({ success: false, message: "Missing required form data." });
    }
    const sql = `
        INSERT INTO skin_analysis (user_id, age, gender, skin_feel, pores, concerns, sun_exposure, budget, allergies, preferences) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
    const values = [userId, age, gender, skinFeel, pores, JSON.stringify(concerns || []), sunExposure, budget, allergies, JSON.stringify(preferences || [])];
    
    db.run(sql, values, function(err) {
        if (err) {
            console.error("❌ Database error on /submit-analysis:", err.message);
            return res.status(500).json({ success: false, message: "Failed to save analysis data." });
        }
        res.status(201).json({ success: true, message: "Analysis data saved successfully.", analysisId: this.lastID });
    });
});

// --- مسار تحليل الصورة (يعيد روتينًا ثابتًا) ---
app.post('/analyze-image', authenticateToken, (req, res) => {
    const { imageDataURL } = req.body;
    if (!imageDataURL) {
        return res.status(400).json({ success: false, message: "No image data provided." });
    }

    console.log(`✅ Received image for analysis. Will return a STATIC routine for user: ${req.user.name}`);
    
    const getUserAnalysisSql = `SELECT * FROM skin_analysis WHERE user_id = ? ORDER BY created_at DESC LIMIT 1`;
    
    db.get(getUserAnalysisSql, [req.user.id], (err, userAnalysis) => {
        if (err) {
            console.error("❌ DB error on /analyze-image:", err.message);
            return res.status(500).json({ success: false, message: "Server error while fetching user data." });
        }
        if (!userAnalysis) {
            return res.status(404).json({ success: false, message: "No form data found for this user. Please fill the form first." });
        }
        
        // **[تعديل رئيسي]** تعريف الروتين الثابت مباشرة هنا
        // سيتم إرجاع هذا الروتين لجميع المستخدمين
        const staticRoutine = [
            { step: "Step 1: Cleanse", product: "Eva B-White Facial Wash", reason: "A great starting point for daily cleansing to maintain skin purity." },
            { step: "Step 2: Treat", product: "Eva Hyaluronic Acid Serum", reason: "Provides essential hydration suitable for all skin types." },
            { step: "Step 3: Moisturize", product: "Eva Aloe Vera Moisturizer", reason: "Soothes and locks in moisture without being heavy." },
            { step: "Step 4: Protect", product: "Eva Sun & Sea SPF 50+", reason: "Crucial daily protection against sun damage for everyone." }
        ];

        // تجميع النتائج النهائية مع الروتين الثابت
        const finalResponse = {
            success: true,
            message: "Analysis completed successfully.",
            data: {
                skinType: userAnalysis.skin_feel.charAt(0).toUpperCase() + userAnalysis.skin_feel.slice(1),
                estimatedAge: userAnalysis.age ? `${userAnalysis.age - 2}-${userAnalysis.age + 2}` : '25-30',
                score: Math.floor(Math.random() * (95 - 75 + 1)) + 75,
                detectedConcerns: ["Signs of healthy skin", "Good hydration levels"],
                routine: staticRoutine // استخدام الروتين الثابت دائمًا
            }
        };

        res.status(200).json(finalResponse);
    });
});

// --- مسارات استرجاع البيانات ---
const parseAnalysisRow = (row) => {
    try { return { ...row, concerns: row.concerns ? JSON.parse(row.concerns) : [], preferences: row.preferences ? JSON.parse(row.preferences) : [] }; } 
    catch (e) { return row; }
};
app.get('/get-analysis', authenticateToken, (req, res) => {
    db.get(`SELECT * FROM skin_analysis WHERE user_id = ? ORDER BY created_at DESC LIMIT 1`, [req.user.id], (err, row) => {
        if (err) return res.status(500).json({ success: false, message: "DB error." });
        if (!row) return res.status(404).json({ success: false, message: "No analysis found." });
        res.json({ success: true, data: parseAnalysisRow(row) });
    });
});
app.get('/get-all-analyses', authenticateToken, (req, res) => {
    db.all(`SELECT * FROM skin_analysis WHERE user_id = ? ORDER BY created_at DESC`, [req.user.id], (err, rows) => {
        if (err) return res.status(500).json({ success: false, message: "DB error." });
        res.json({ success: true, data: rows.map(parseAnalysisRow), count: rows.length });
    });
});

// ===================================================================
// 7. & 8. معالجة الأخطاء وتشغيل الخادم
// ===================================================================
app.use((err, req, res, next) => {
    console.error('❌ Unexpected error:', err.stack);
    res.status(500).json({ success: false, message: 'Internal server error' });
});
app.use('*', (req, res) => {
    res.status(404).json({ success: false, message: 'Route not found' });
});
const getLocalIpAddress = () => {
    const networkInterfaces = os.networkInterfaces(); let localIp = null;
    for (const interfaceName in networkInterfaces) {
        for (const info of networkInterfaces[interfaceName]) {
            if (info.family === 'IPv4' && !info.internal) { localIp = info.address; break; }
        } if (localIp) break;
    } return localIp;
};
const startServer = () => {
    const HOST = '0.0.0.0';
    try {
        const sslOptions = { key: fs.readFileSync('localhost+1-key.pem'), cert: fs.readFileSync('localhost+1.pem') };
        https.createServer(sslOptions, app).listen(PORT, HOST, () => {
            const localIp = getLocalIpAddress();
            console.log('===================================================================');
            console.log('✅ Server is running securely with HTTPS!');
            console.log(`✅ Local access: https://localhost:${PORT}`);
            if (localIp) { console.log(`✅ Network access: https://${localIp}:${PORT}`); }
            console.log('===================================================================');
        });
    } catch (sslError) {
        console.log('⚠️  SSL certificates not found, falling back to HTTP...');
        app.listen(PORT, HOST, () => {
            const localIp = getLocalIpAddress();
            console.log('===================================================================');
            console.log('⚠️  Server is running with HTTP (not secure)');
            console.log(`✅ Local access: http://localhost:${PORT}`);
            if (localIp) { console.log(`✅ Network access: http://${localIp}:${PORT}`); }
            console.log('===================================================================');
        });
    }
};
startServer();