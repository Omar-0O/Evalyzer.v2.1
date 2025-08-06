// ===================================================================
// 1. قاعدة بيانات منتجات إيفا (مثال موسع)
// ===================================================================
// يمكنك توسيع هذه القائمة لتشمل جميع منتجات إيفا الحقيقية
const ALL_PRODUCTS = [
    // --- المنظفات (Cleansers) ---
    { id: 'C01', category: 'cleanser', name: 'Eva B-White Facial Wash', concerns: ['all'], budget: 'budget_friendly', skin_type: ['oily', 'combination', 'normal'], reason: "Deeply cleanses and helps lighten the skin." },
    { id: 'C02', category: 'cleanser', name: 'Eva Collagen Facial Wash', concerns: ['wrinkles', 'dullness'], budget: 'premium', skin_type: ['dry', 'normal', 'combination'], reason: "Cleanses while improving skin elasticity with marine collagen." },
    { id: 'C03', category: 'cleanser', name: 'Eva Hydration System Cleanser', concerns: ['dryness'], budget: 'premium', skin_type: ['dry', 'sensitive'], reason: "A gentle, hydrating cleanser for dry and sensitive skin." },

    // --- السيروم (Serums) ---
    { id: 'S01', category: 'serum', name: 'Eva Collagen Gold Serum', concerns: ['wrinkles', 'dullness'], budget: 'luxury', skin_type: ['all'], reason: "A luxury serum with gold particles to fight signs of aging." },
    { id: 'S02', category: 'serum', name: 'Eva Hyaluronic Acid Serum', concerns: ['dryness', 'wrinkles'], budget: 'premium', skin_type: ['all'], reason: "Provides intense hydration and plumps the skin." },
    { id: 'S03', category: 'serum', name: 'Eva Vitamin C Serum', concerns: ['darkspots', 'dullness'], budget: 'premium', skin_type: ['oily', 'combination', 'normal'], reason: "Brightens the skin and reduces hyperpigmentation." },

    // --- المرطبات (Moisturizers) ---
    { id: 'M01', category: 'moisturizer', name: 'Eva Collagen Anti-Ageing Cream', concerns: ['wrinkles'], budget: 'premium', skin_type: ['dry', 'normal'], reason: "Reduces the appearance of fine lines and wrinkles." },
    { id: 'M02', category: 'moisturizer', name: 'Eva Aloe Vera Moisturizer', concerns: ['redness', 'dryness'], budget: 'budget_friendly', skin_type: ['all'], reason: "Soothes and moisturizes the skin effectively." },
    { id: 'M03', category: 'moisturizer', name: 'Eva B-White Night Cream', concerns: ['darkspots'], budget: 'budget_friendly', skin_type: ['all'], reason: "Works overnight to lighten dark spots and even skin tone." },

    // --- واقي الشمس (Sunscreen) ---
    { id: 'SP01', category: 'sunscreen', name: 'Eva Sun & Sea SPF 50+', concerns: ['all'], budget: 'budget_friendly', skin_type: ['all'], reason: "Provides high protection against harmful sun rays." },
    { id: 'SP02', category: 'sunscreen', name: 'Eva Collagen Sunscreen SPF 50+', concerns: ['wrinkles'], budget: 'premium', skin_type: ['all'], reason: "Protects from the sun while providing anti-aging benefits." }
];


// ===================================================================
// 2. منطق توليد الروتين (Routine Generation Logic)
// ===================================================================
/**
 * يولد روتين عناية بالبشرة مخصص بناءً على بيانات المستخدم
 * @param {object} userData - كائن يحتوي على بيانات المستخدم (skinFeel, concerns, budget)
 * @returns {Array} - مصفوفة من المنتجات المقترحة للروتين
 */
function generateRoutineForUser(userData) {
    // تحديد نوع البشرة بناءً على إحساسها
    const skinTypeMapping = {
        'tight': 'dry',
        'shiny': 'oily',
        'combo': 'combination',
        'normal': 'normal'
    };
    const userSkinType = skinTypeMapping[userData.skinFeel] || 'normal';
    
    const userConcerns = userData.concerns || [];
    const userBudget = userData.budget || 'budget_friendly';

    let recommendedRoutine = [];

    // --- اختيار المنظف ---
    const cleanser = findBestMatch(ALL_PRODUCTS, 'cleanser', userSkinType, userConcerns, userBudget);
    if (cleanser) {
        recommendedRoutine.push({
            step: "Step 1: Cleanse (Morning & Night)",
            product: cleanser.name,
            reason: cleanser.reason
        });
    }

    // --- اختيار السيروم (العلاج) ---
    // يعطي الأولوية للسيروم الذي يعالج أول مشكلة يختارها المستخدم
    const serum = findBestMatch(ALL_PRODUCTS, 'serum', userSkinType, userConcerns, userBudget);
    if (serum) {
        recommendedRoutine.push({
            step: "Step 2: Treat (Morning)",
            product: serum.name,
            reason: serum.reason
        });
    }
    
    // --- اختيار المرطب ---
    const moisturizer = findBestMatch(ALL_PRODUCTS, 'moisturizer', userSkinType, userConcerns, userBudget);
    if (moisturizer) {
        recommendedRoutine.push({
            step: "Step 3: Moisturize (Morning & Night)",
            product: moisturizer.name,
            reason: moisturizer.reason
        });
    }
    
    // --- اختيار واقي الشمس ---
    const sunscreen = findBestMatch(ALL_PRODUCTS, 'sunscreen', userSkinType, userConcerns, userBudget);
    if (sunscreen) {
        recommendedRoutine.push({
            step: "Step 4: Protect (Morning)",
            product: sunscreen.name,
            reason: sunscreen.reason
        });
    }

    // إذا لم يتم العثور على أي منتج، يتم إرجاع رسالة افتراضية
    if (recommendedRoutine.length === 0) {
        return [{ step: "Info", product: "No specific routine generated", reason: "Could not find products matching your exact criteria. Please try different options." }];
    }

    return recommendedRoutine;
}

/**
 * دالة مساعدة للعثور على أفضل منتج مطابق
 * @param {Array} products - قائمة جميع المنتجات
 * @param {string} category - فئة المنتج المطلوب (e.g., 'cleanser')
 * @param {string} skinType - نوع بشرة المستخدم
 * @param {Array} concerns - مشاكل بشرة المستخدم
 * @param {string} budget - ميزانية المستخدم
 * @returns {object|null} - أفضل منتج مطابق أو لا شيء
 */
function findBestMatch(products, category, skinType, concerns, budget) {
    const filtered = products.filter(p =>
        p.category === category &&
        (p.skin_type.includes(skinType) || p.skin_type.includes('all'))
    );

    // 1. ابحث عن تطابق مثالي (الميزانية والمشكلة)
    let match = filtered.find(p => p.budget === budget && concerns.some(c => p.concerns.includes(c)));
    if (match) return match;
    
    // 2. ابحث عن تطابق الميزانية وأي مشكلة عامة 'all'
    match = filtered.find(p => p.budget === budget && p.concerns.includes('all'));
    if (match) return match;
    
    // 3. ابحث عن تطابق الميزانية (بغض النظر عن المشكلة)
    match = filtered.find(p => p.budget === budget);
    if (match) return match;
    
    // 4. إذا فشل كل شيء، أرجع أي منتج متاح في هذه الفئة
    return filtered.length > 0 ? filtered[0] : null;
}

// تصدير الدالة الرئيسية لاستخدامها في server.js
module.exports = { generateRoutineForUser };