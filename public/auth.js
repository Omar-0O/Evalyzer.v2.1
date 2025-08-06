document.addEventListener('DOMContentLoaded', () => {
    
    // إعدادات الـ API
    const API_BASE_URL = window.location.origin; // للحصول على الـ URL الأساسي تلقائياً
    
    // دالة لفك تشفير التوكن مع التحقق من صحته
    function parseJwt(token) {
        try {
            const base64Url = token.split('.')[1];
            const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
            const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
                return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
            }).join(''));
            return JSON.parse(jsonPayload);
        } catch (e) {
            console.error("Could not parse JWT token:", e);
            return null;
        }
    }

    // دالة للتحقق من صحة التوكن وعدم انتهاء صلاحيته
    function isTokenValid(token) {
        if (!token) return false;
        
        try {
            const decoded = parseJwt(token);
            if (!decoded || !decoded.exp) return false;
            
            // التحقق من انتهاء الصلاحية (مع إضافة buffer 30 ثانية)
            const currentTime = Math.floor(Date.now() / 1000);
            const bufferTime = 30; // 30 seconds buffer
            
            if (decoded.exp < (currentTime + bufferTime)) {
                console.log("Token will expire soon or has expired");
                return false;
            }
            
            return true;
        } catch (error) {
            console.error("Token validation error:", error);
            return false;
        }
    }

    // دالة لتنظيف البيانات المنتهية الصلاحية
    function cleanupExpiredAuth() {
        localStorage.removeItem('authToken');
        localStorage.removeItem('userName');
        sessionStorage.clear();
        
        // إزالة أي بيانات إضافية مخزنة
        const keysToRemove = [];
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && (key.startsWith('user_') || key.startsWith('auth_'))) {
                keysToRemove.push(key);
            }
        }
        keysToRemove.forEach(key => localStorage.removeItem(key));
    }

    // دالة محسنة للتحقق من التوكن مع الخادم
    async function verifyTokenWithServer(token) {
        try {
            const response = await fetch(`${API_BASE_URL}/verify-token`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                }
            });
            
            if (response.ok) {
                const data = await response.json();
                return data.success;
            }
            return false;
        } catch (error) {
            console.error("Server token verification failed:", error);
            return false;
        }
    }

    // دالة لتحديث واجهة المستخدم مع تحسينات
    function updateHeaderUI(user) {
        const loginBtn = document.getElementById('login-btn');
        const welcomeSection = document.getElementById('welcome-section');
        const welcomeMessage = document.getElementById('welcome-message');

        if (!loginBtn || !welcomeSection || !welcomeMessage) {
            console.warn("بعض عناصر الـ Header غير موجودة - ربما نحن في صفحة مختلفة");
            return;
        }

        if (user && user.name) {
            loginBtn.style.display = 'none';
            welcomeMessage.innerHTML = `مرحباً، <strong>${user.name}</strong>`;
            welcomeSection.style.display = 'flex';
            
            // إضافة بيانات المستخدم للـ localStorage للوصول السريع
            localStorage.setItem('currentUser', JSON.stringify({
                id: user.id,
                name: user.name,
                email: user.email
            }));
        } else {
            loginBtn.style.display = 'inline-block';
            welcomeSection.style.display = 'none';
            localStorage.removeItem('currentUser');
        }
    }

    // دالة تسجيل الخروج محسنة مع تأكيد
    function logout(showConfirmation = true) {
        if (showConfirmation) {
            if (!confirm('هل أنت متأكد من تسجيل الخروج؟')) {
                return;
            }
        }
        
        cleanupExpiredAuth();
        
        // إظهار رسالة نجاح لفترة قصيرة
        const successMessage = document.createElement('div');
        successMessage.innerHTML = '✅ تم تسجيل الخروج بنجاح';
        successMessage.style.cssText = `
            position: fixed; top: 20px; right: 20px; z-index: 9999;
            background: #4CAF50; color: white; padding: 12px 20px;
            border-radius: 5px; font-weight: bold;
        `;
        document.body.appendChild(successMessage);
        
        setTimeout(() => {
            successMessage.remove();
            window.location.href = 'login.html';
        }, 1500);
    }

    // دالة لإعادة تسجيل الدخول تلقائياً مع تحسينات
    function redirectToLogin(message = 'يجب تسجيل الدخول أولاً', delay = 2000) {
        cleanupExpiredAuth();
        
        // إظهار رسالة تحذيرية
        const warningMessage = document.createElement('div');
        warningMessage.innerHTML = `⚠️ ${message}`;
        warningMessage.style.cssText = `
            position: fixed; top: 20px; right: 20px; z-index: 9999;
            background: #ff9800; color: white; padding: 12px 20px;
            border-radius: 5px; font-weight: bold;
        `;
        document.body.appendChild(warningMessage);
        
        setTimeout(() => {
            warningMessage.remove();
            window.location.href = 'login.html';
        }, delay);
    }

    // ---- الكود الرئيسي المحسن ----
    const token = localStorage.getItem('authToken');
    let currentUser = null;

    // التحقق من وجود التوكن أولاً
    if (!token) {
        console.log("No authentication token found");
        updateHeaderUI(null);
    } else {
        // التحقق من صحة التوكن محلياً
        if (isTokenValid(token)) {
            currentUser = parseJwt(token);
            console.log("Valid token found for user:", currentUser.name);
            updateHeaderUI(currentUser);
            
            // التحقق من التوكن مع الخادم في الخلفية (اختياري)
            verifyTokenWithServer(token).then(isValid => {
                if (!isValid) {
                    console.log("Token rejected by server");
                    redirectToLogin('انتهت صلاحية جلسة تسجيل الدخول من الخادم');
                }
            }).catch(err => {
                console.warn("Could not verify token with server:", err);
            });
        } else {
            console.log("Token expired or invalid, cleaning up...");
            redirectToLogin('انتهت صلاحية جلسة تسجيل الدخول. يرجى تسجيل الدخول مرة أخرى.');
            return;
        }
    }

    // ربط دالة تسجيل الخروج
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            logout();
        });
    }

    // دالة محسنة للتحقق من التوكن قبل الطلبات
    window.checkAuthBeforeRequest = function() {
        const token = localStorage.getItem('authToken');
        if (!token || !isTokenValid(token)) {
            redirectToLogin('يجب تسجيل الدخول أولاً');
            return false;
        }
        return true;
    };

    // دالة لإجراء طلب آمن مع معالجة محسنة للأخطاء
    window.secureApiCall = async function(url, options = {}) {
        const token = localStorage.getItem('authToken');
        
        if (!token || !isTokenValid(token)) {
            redirectToLogin('انتهت صلاحية جلسة تسجيل الدخول');
            return null;
        }

        // إضافة التوكن للـ headers
        const headers = {
            'Content-Type': 'application/json',
            ...options.headers,
            'Authorization': `Bearer ${token}`
        };

        try {
            const response = await fetch(url, {
                ...options,
                headers
            });

            // التعامل مع أخطاء التوكن
            if (response.status === 401) {
                console.log("Unauthorized - Token rejected by server");
                redirectToLogin('انتهت صلاحية جلسة تسجيل الدخول');
                return null;
            } else if (response.status === 403) {
                console.log("Forbidden - Access denied");
                redirectToLogin('ليس لديك صلاحية للوصول لهذا المحتوى');
                return null;
            }

            return response;
        } catch (error) {
            console.error("API call failed:", error);
            
            // التحقق من أخطاء الشبكة
            if (error.name === 'TypeError' && error.message.includes('fetch')) {
                throw new Error('فشل في الاتصال بالخادم. تحقق من اتصال الإنترنت.');
            }
            
            throw error;
        }
    };

    // دالة للحصول على بيانات المستخدم الحالي
    window.getCurrentUser = function() {
        const userData = localStorage.getItem('currentUser');
        if (userData) {
            try {
                return JSON.parse(userData);
            } catch (e) {
                console.error("Error parsing current user data:", e);
                return null;
            }
        }
        return currentUser;
    };

    // دالة للتحقق من صحة التوكن دورياً (كل 5 دقائق)
    function startTokenValidationCheck() {
        const intervalId = setInterval(() => {
            const token = localStorage.getItem('authToken');
            if (!token) {
                clearInterval(intervalId);
                return;
            }
            
            if (!isTokenValid(token)) {
                console.log("Token expired during session");
                clearInterval(intervalId);
                redirectToLogin('انتهت صلاحية جلسة تسجيل الدخول');
            }
        }, 5 * 60 * 1000); // كل 5 دقائق
        
        // حفظ معرف الـ interval لإيقافه لاحقاً
        window.tokenCheckInterval = intervalId;
    }

    // بدء فحص التوكن الدوري
    if (currentUser) {
        startTokenValidationCheck();
    }

    // دالة لإيقاف فحص التوكن الدوري عند الحاجة
    window.stopTokenValidationCheck = function() {
        if (window.tokenCheckInterval) {
            clearInterval(window.tokenCheckInterval);
            window.tokenCheckInterval = null;
        }
    };

    // إضافة معالج للأخطاء العامة
    window.addEventListener('unhandledrejection', function(event) {
        if (event.reason && (event.reason.status === 403 || event.reason.status === 401)) {
            console.log("Unhandled authentication error detected");
            redirectToLogin('خطأ في التحقق من الهوية');
        }
    });

    // معالج إغلاق النافذة لتنظيف الموارد
    window.addEventListener('beforeunload', function() {
        window.stopTokenValidationCheck();
    });

    // إضافة دالة مساعدة للتحقق من حالة تسجيل الدخول
    window.isUserLoggedIn = function() {
        const token = localStorage.getItem('authToken');
        return token && isTokenValid(token);
    };

    console.log("🔐 Authentication system initialized successfully");
});