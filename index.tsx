import React, { useState, useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';

// --- Types ---
type ViewState = 'home' | 'login' | 'register' | 'verify-email' | 'forgot-password' | 'profile' | 'deal-details' | 'complete-profile' | 'create-ad' | 'provider-ads' | 'wallet' | 'my-purchases' | 'favorites' | 'notifications' | 'provider-dashboard' | 'provider-profile' | 'provider-reviews' | 'my-gifts' | 'privacy-policy' | 'support' | 'admin-login' | 'admin-dashboard';
type UserRole = 'customer' | 'provider' | 'admin';
type DealType = 'discount' | 'coupon' | 'offer';
type OrderStatus = 'pending' | 'completed';
type VerificationStatus = 'unverified' | 'pending' | 'verified';

// Location Data Structure
interface LocationData {
  [city: string]: string[]; // City -> Governorates
}

interface BusinessProfile {
  businessName: string;
  logo: string;
  // Verification
  crDocument: string; // File URL
  crNumber?: string;
  freelanceNumber?: string;
  nationalUnifiedNumber?: string;
  storeLink?: string;
  // Payment & Contact
  ibanDocument: string; // File URL
  bankIban: string;
  whatsapp: string; // Payment contact
  // Status
  verificationStatus: VerificationStatus;
  locations: {city: string, gov: string, lat: number, lng: number}[];
}

interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: UserRole;
  mobile: string;
  businessProfile?: BusinessProfile;
  walletBalance: number;
  isEmailVerified?: boolean; 
  isMobileVerified?: boolean;
  isBanned?: boolean; // For Admin
  registrationDate?: number;
}

interface Deal {
  id: number;
  providerId: string;
  providerName: string;
  providerLogo: string;
  category: string;
  type: DealType;
  title: string;
  image: string;
  cities: string[];
  originalPrice?: number;
  discountedPrice?: number;
  couponCode?: string;
  productName?: string;
  description: string;
  beneficiaryCount: number;
  viewCount: number;
  isPremium: boolean;
  packagePrice?: number;
  startTime: number;
  endTime: number;
  daysDuration: number;
}

interface Order {
  id: string;
  dealId: number;
  dealTitle: string;
  dealImage: string;
  dealType?: DealType;
  couponCode?: string;
  providerId: string;
  customerId: string;
  type: 'purchase' | 'gift';
  status: OrderStatus;
  date: number;
  qrCode?: string;
  isRated?: boolean;
}

interface Review {
  id: string;
  dealId: number;
  providerId: string;
  customerId: string;
  customerName: string;
  rating: number; // 1-5
  comment: string;
  date: number;
}

interface AdPackage {
  id: string;
  name: string;
  price: number;
  durationDays: number;
  description: string;
  color: string;
  icon: string;
  features: string[];
  isNotification?: boolean;
}

// --- Configuration ---
const PAYMENT_CONFIG = {
  APP_ID: "APP_ID_1763531701179",
  SECRET_KEY: "1eb44e08-3109-3116-a3e4-3ec300173b6c"
};

const INITIAL_LOCATIONS: LocationData = {
  "الرياض": ["مدينة الرياض", "الدرعية", "الخرج", "المجمعة", "الزلفي", "الأفلاج", "وادي الدواسر", "شقراء", "حوطة بني تميم", "عفيف", "الغاط"],
  "مكة المكرمة": ["مكة المكرمة", "جدة", "الطائف", "القنفذة", "رابغ", "الليث", "الجموم", "خليص", "الكامل"],
  "المدينة المنورة": ["المدينة المنورة", "ينبع", "العلا", "بدر", "خيبر", "الحناكية", "مهد الذهب"],
  "المنطقة الشرقية": ["الدمام", "الخبر", "الظهران", "الجبيل", "الأحساء", "حفر الباطن", "الخفجي", "القطيف", "رأس تنورة", "النعيرية"],
  "عسير": ["أبها", "خميس مشيط", "بيشة", "محايل", "النماص", "أحد رفيدة", "ظهران الجنوب"],
  "القصيم": ["بريدة", "عنيزة", "الرس", "البكيرية", "المذنب", "البدائع"],
  "تبوك": ["تبوك", "الوجه", "ضباء", "أملج", "تيماء", "حقل"],
  "حائل": ["حائل", "بقعاء", "الغزالة", "الشنان"],
  "الحدود الشمالية": ["عرعر", "طريف", "رفحاء", "العويقيلة"],
  "جازان": ["جازان", "صبيا", "أبو عريش", "صامطة", "الدرب", "بيش", "العارضة"],
  "نجران": ["نجران", "شرورة", "حبونا", "يدمة"],
  "الباحة": ["الباحة", "بلجرشي", "المندق", "المخواة", "قلوة"],
  "الجوف": ["سكاكا", "القريات", "دومة الجندل", "طبرجل"]
};

const AD_PACKAGES: AdPackage[] = [
  {
    id: 'premium',
    name: 'باقة الإعلانات المميزة',
    price: 500,
    durationDays: 6,
    description: 'ظهور الإعلان مباشرة بعد المراجعة',
    color: 'bg-gradient-to-br from-yellow-300 to-yellow-500',
    icon: 'crown',
    features: ['يستمر لمدة 6 أيام', 'ظهور في أعلى القائمة', 'شارة "مميز"']
  },
  {
    id: 'bronze',
    name: 'باقة الإعلانات البرونزية',
    price: 300,
    durationDays: 3,
    description: 'ظهور الإعلان مباشرة بعد المراجعة',
    color: 'bg-gradient-to-br from-orange-300 to-orange-400',
    icon: 'award',
    features: ['يستمر لمدة 3 أيام', 'ظهور مميز']
  },
  {
    id: 'standard',
    name: 'باقة الإعلانات العادية',
    price: 50,
    durationDays: 2,
    description: 'ظهور حسب الأولوية',
    color: 'bg-gradient-to-br from-blue-300 to-blue-400',
    icon: 'bullhorn',
    features: ['يستمر لمدة يومين', 'أولوية حسب الدور', 'انتظار 48 ساعة بعد الانتهاء']
  },
  {
    id: 'notification',
    name: 'باقة الإشعارات',
    price: 500,
    durationDays: 0,
    description: 'إرسال مباشر للعملاء',
    color: 'bg-gradient-to-br from-red-400 to-red-600',
    icon: 'bell',
    features: ['إرسال إشعار فوري', 'استهداف عملاء نفس المدينة', 'وصول عالي ومباشر'],
    isNotification: true
  }
];

const INITIAL_DEALS: Deal[] = [
  {
    id: 1,
    providerId: "p1",
    providerName: "مطاعم الذواقة",
    providerLogo: "https://cdn-icons-png.flaticon.com/512/3170/3170733.png",
    category: "restaurant",
    type: 'discount',
    title: "وجبة عشاء فاخرة لشخصين",
    image: "https://images.unsplash.com/photo-1544148103-0773bf10d330?auto=format&fit=crop&q=80&w=800",
    cities: ["الرياض"],
    originalPrice: 350,
    discountedPrice: 199,
    description: "استمتع بأشهى المأكولات مع خصم خاص لفترة محدودة. يشمل العرض المقبلات والطبق الرئيسي والمشروبات.",
    beneficiaryCount: 50,
    viewCount: 1240,
    isPremium: true,
    packagePrice: 500,
    startTime: Date.now() - 3600000,
    endTime: Date.now() + 86400000 * 2,
    daysDuration: 3
  },
  {
    id: 2,
    providerId: "p2",
    providerName: "مركز العناية",
    providerLogo: "https://cdn-icons-png.flaticon.com/512/3997/3997662.png",
    category: "health",
    type: 'coupon',
    title: "خصم 50% على خدمات المساج",
    productName: "جلسة مساج سويدي",
    couponCode: "RELAX2024",
    image: "https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&q=80&w=800",
    cities: ["جدة", "مكة المكرمة"],
    description: "كوبون خصم فوري عند الدفع في الفرع.",
    beneficiaryCount: 100,
    viewCount: 850,
    isPremium: false,
    packagePrice: 50,
    startTime: Date.now(),
    endTime: Date.now() + 86400000,
    daysDuration: 1
  },
  {
    id: 3,
    providerId: "p3",
    providerName: "تجربة الكوبونات",
    providerLogo: "https://cdn-icons-png.flaticon.com/512/2550/2550223.png",
    category: "entertainment",
    type: 'coupon',
    title: "كوبون تجريبي (مخفي الكود)",
    productName: "تجربة",
    couponCode: "SECRET-CODE-999",
    image: "https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?auto=format&fit=crop&q=80&w=800",
    cities: ["الرياض", "جدة", "الدمام"],
    originalPrice: 100,
    discountedPrice: 10,
    description: "هذا إعلان تجريبي لاختبار ميزة إخفاء الكوبون. لن يظهر كود الكوبون (SECRET-CODE-999) إلا بعد إتمام عملية الدفع.",
    beneficiaryCount: 5,
    viewCount: 300,
    isPremium: true,
    packagePrice: 500,
    startTime: Date.now(),
    endTime: Date.now() + 86400000 * 5,
    daysDuration: 5
  }
];

// Mock Users for Demo
const INITIAL_USERS: User[] = [
  { id: 'u1', firstName: 'أحمد', lastName: 'محمد', email: 'ahmed@test.com', mobile: '501234567', role: 'customer', walletBalance: 100, isEmailVerified: true, isMobileVerified: true, registrationDate: Date.now() - 1000000 },
  { id: 'p1', firstName: 'مطعم', lastName: 'الذواقة', email: 'food@test.com', mobile: '509876543', role: 'provider', walletBalance: 5000, isEmailVerified: true, isMobileVerified: true, businessProfile: { businessName: 'مطاعم الذواقة', logo: '', verificationStatus: 'verified', locations: [], crDocument: '', ibanDocument: '', bankIban: '', whatsapp: '' }, registrationDate: Date.now() - 5000000 },
  { id: 'p2', firstName: 'مركز', lastName: 'العناية', email: 'care@test.com', mobile: '505555555', role: 'provider', walletBalance: 200, isEmailVerified: true, isMobileVerified: true, businessProfile: { businessName: 'مركز العناية', logo: '', verificationStatus: 'pending', locations: [], crDocument: '', ibanDocument: '', bankIban: '', whatsapp: '' }, registrationDate: Date.now() - 200000 }
];

// ... (Helper functions remain the same: formatCurrency, Countdown, FileUpload, StaticPage, Sidebar, DealCard, DealDetails, CompleteProfile, ProviderAds, ProviderReviews, ProfileView, AdminLogin)

// --- Helpers ---
const formatCurrency = (amount: number) => new Intl.NumberFormat('ar-SA', { style: 'currency', currency: 'SAR' }).format(amount);

const Countdown = ({ endTime, style = 'text' }: { endTime: number, style?: 'text' | 'box' | 'mini-box' }) => {
  const [timeLeft, setTimeLeft] = useState(Math.max(0, endTime - Date.now()));

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(Math.max(0, endTime - Date.now()));
    }, 1000);
    return () => clearInterval(timer);
  }, [endTime]);

  const days = Math.floor(timeLeft / (1000 * 60 * 60 * 24));
  const hours = Math.floor((timeLeft % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((timeLeft % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((timeLeft % (1000 * 60)) / 1000);

  if (style === 'box') {
     return (
       <div className="flex gap-2 justify-center" dir="ltr">
          <div className="flex flex-col items-center"><div className="bg-gray-100 text-gray-800 font-bold text-xl w-12 h-12 flex items-center justify-center rounded-lg shadow-sm border border-gray-200">{days}</div><span className="text-[10px] text-gray-500 mt-1">يوم</span></div>
          <div className="flex flex-col items-center"><div className="bg-gray-100 text-gray-800 font-bold text-xl w-12 h-12 flex items-center justify-center rounded-lg shadow-sm border border-gray-200">{hours}</div><span className="text-[10px] text-gray-500 mt-1">ساعة</span></div>
          <div className="flex flex-col items-center"><div className="bg-gray-100 text-gray-800 font-bold text-xl w-12 h-12 flex items-center justify-center rounded-lg shadow-sm border border-gray-200">{minutes}</div><span className="text-[10px] text-gray-500 mt-1">دقيقة</span></div>
          <div className="flex flex-col items-center"><div className="bg-gray-100 text-gray-800 font-bold text-xl w-12 h-12 flex items-center justify-center rounded-lg shadow-sm border border-gray-200">{seconds}</div><span className="text-[10px] text-gray-500 mt-1">ثانية</span></div>
       </div>
     );
  }

  if (style === 'mini-box') {
    return (
      <div className="flex gap-1" dir="ltr">
         <div className="flex flex-col items-center"><div className="bg-gray-50 text-gray-800 font-bold text-sm w-8 h-8 flex items-center justify-center rounded border border-gray-200 shadow-sm">{days}</div><span className="text-[8px] text-gray-400 mt-[1px]">يوم</span></div>
         <div className="flex flex-col items-center"><div className="bg-gray-50 text-gray-800 font-bold text-sm w-8 h-8 flex items-center justify-center rounded border border-gray-200 shadow-sm">{hours}</div><span className="text-[8px] text-gray-400 mt-[1px]">س</span></div>
         <div className="flex flex-col items-center"><div className="bg-gray-50 text-gray-800 font-bold text-sm w-8 h-8 flex items-center justify-center rounded border border-gray-200 shadow-sm">{minutes}</div><span className="text-[8px] text-gray-400 mt-[1px]">د</span></div>
         <div className="flex flex-col items-center"><div className="bg-gray-50 text-gray-800 font-bold text-sm w-8 h-8 flex items-center justify-center rounded border border-gray-200 shadow-sm">{seconds}</div><span className="text-[8px] text-gray-400 mt-[1px]">ث</span></div>
      </div>
    );
 }

  if (timeLeft <= 0) return <div className="text-xs text-gray-400 font-bold bg-gray-100 px-2 py-1 rounded">منتهي</div>;

  return (
    <div className="flex items-center gap-1 text-xs font-mono font-bold text-brand-red bg-red-50 px-2 py-1 rounded">
      <i className="fas fa-clock animate-pulse"></i>
      <span>{days}ي {hours}:{minutes}:{seconds}</span>
    </div>
  );
};

const FileUpload = ({ label, required, onChange, previewUrl, accept }: { label: string, required?: boolean, onChange: (e: any) => void, previewUrl?: string, accept?: string }) => {
  const isPdf = accept?.includes('pdf');
  
  return (
    <div className="w-full">
      <label className="block text-xs font-bold text-brand-blue mb-1">
        {label} {required && <span className="text-red-500">*</span>}
        {isPdf && <span className="text-[10px] text-gray-400 font-normal mr-1 float-left bg-gray-100 px-1 rounded">PDF</span>}
        {!isPdf && accept?.includes('image') && <span className="text-[10px] text-gray-400 font-normal mr-1 float-left bg-gray-100 px-1 rounded">JPEG, PNG</span>}
      </label>
      <div className={`relative flex flex-col items-center justify-center w-full h-24 border-2 border-dashed rounded-lg cursor-pointer transition ${!previewUrl && required ? 'invalid:border-red-500' : 'border-brand-blue/20 hover:bg-brand-blue/5'} bg-white`}>
        <div className="flex flex-col items-center justify-center pt-5 pb-6">
          <i className={`fas ${isPdf ? 'fa-file-pdf' : 'fa-cloud-upload-alt'} text-brand-blue/50 mb-2 text-xl`}></i>
          <p className="mb-1 text-xs text-gray-500"><span className="font-semibold">اضغط للرفع</span></p>
          <p className="text-[10px] text-gray-400">{isPdf ? 'ملفات PDF فقط' : 'صور فقط'}</p>
        </div>
        <input type="file" required={required} accept={accept} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" onChange={onChange} />
        {previewUrl && (
          <div className="absolute inset-0 w-full h-full bg-white rounded-lg flex items-center justify-center overflow-hidden z-10 border border-brand-blue/20">
             {isPdf ? (
               <div className="flex flex-col items-center text-red-600">
                 <i className="fas fa-file-pdf text-3xl mb-1"></i>
                 <span className="text-[10px] font-bold text-gray-700">تم إرفاق الملف</span>
               </div>
             ) : (
               <img src={previewUrl} className="w-full h-full object-contain" />
             )}
             <div className="absolute bottom-1 right-2 text-xs text-green-600 bg-white/90 px-2 py-0.5 rounded shadow-sm border border-green-100 flex items-center gap-1 font-bold z-20">
               <i className="fas fa-check-circle"></i> تم
             </div>
          </div>
        )}
      </div>
    </div>
  );
};

const StaticPage = ({ title, type, content, setView }: any) => {
    return (
        <div className="min-h-screen bg-gray-50 pb-20">
            <div className="bg-white p-4 shadow mb-4 flex items-center gap-4">
                <button onClick={() => setView('home')}><i className="fas fa-arrow-right"></i></button>
                <h2 className="font-bold">{title}</h2>
            </div>
            <div className="p-4 bg-white mx-4 rounded-xl shadow-sm text-sm text-gray-600 leading-loose">
                {type === 'privacy' && (content || "سيتم إضافة نص سياسة الخصوصية هنا من قبل الإدارة.")}
                {type === 'support' && (
                    <div className="space-y-4">
                        <p>للتواصل مع الدعم الفني، يرجى مراسلتنا:</p>
                        {content ? (
                            <div dangerouslySetInnerHTML={{__html: content}}></div>
                        ) : (
                            <ul className="list-disc pr-5">
                                <li>البريد: support@saudideals.com</li>
                                <li>واتساب: +966500000000</li>
                            </ul>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

// Sidebar
const Sidebar = ({ 
  isOpen, 
  onClose, 
  user, 
  onLogout, 
  setView,
  selectedCity,
  setSelectedCity,
  selectedGov,
  setSelectedGov,
  locationsData
}: any) => {
  return (
    <>
      {isOpen && <div className="fixed inset-0 bg-black/50 z-40 transition-opacity" onClick={onClose}></div>}
      <div className={`fixed top-0 right-0 h-full w-80 bg-white shadow-2xl z-50 transform transition-transform duration-300 overflow-y-auto ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}>
        <div className="p-4 bg-brand-blue text-white flex justify-between items-center sticky top-0 z-10">
          <h2 className="text-xl font-bold">القائمة</h2>
          <button onClick={onClose} className="text-white hover:text-brand-yellow"><i className="fas fa-times text-xl"></i></button>
        </div>
        <div className="p-4 space-y-6">
          {user && (
            <div className="space-y-2 border-b border-gray-100 pb-4">
              <div className="flex items-center gap-3 mb-2 bg-gray-50 p-3 rounded-lg">
                <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center text-brand-blue text-xl border-2 border-white shadow">
                  {user.businessProfile?.logo ? <img src={user.businessProfile.logo} className="w-full h-full rounded-full object-cover"/> : <i className="fas fa-user"></i>}
                </div>
                <div>
                  <div className="font-bold text-gray-800 text-sm">{user.role === 'provider' ? user.businessProfile?.businessName : user.firstName + ' ' + user.lastName}</div>
                  <div className="text-[10px] text-gray-500 uppercase">{user.role === 'provider' ? 'مقدم خدمة' : 'عميل'}</div>
                </div>
              </div>
              
              {/* Provider Actions */}
              {user.role === 'provider' && (
                <>
                  <button onClick={() => { setView('provider-ads'); onClose(); }} className="flex items-center gap-3 w-full p-2 hover:bg-gray-50 rounded text-gray-700 font-bold text-sm border-r-4 border-transparent hover:border-brand-orange">
                    <div className="w-8 h-8 rounded bg-brand-orange text-white flex items-center justify-center"><i className="fas fa-bullhorn"></i></div> إعلاناتي
                  </button>
                  <button onClick={() => { setView('provider-dashboard'); onClose(); }} className="flex items-center gap-3 w-full p-2 hover:bg-gray-50 rounded text-gray-700 font-bold text-sm">
                    <div className="w-8 h-8 rounded bg-brand-blue text-white flex items-center justify-center"><i className="fas fa-tachometer-alt"></i></div> لوحة تحكم الطلبات
                  </button>
                  <button onClick={() => { setView('provider-reviews'); onClose(); }} className="flex items-center gap-3 w-full p-2 hover:bg-gray-50 rounded text-gray-700 font-bold text-sm">
                    <div className="w-8 h-8 rounded bg-yellow-400 text-white flex items-center justify-center"><i className="fas fa-star"></i></div> تقييماتي
                  </button>
                </>
              )}
              
              <button onClick={() => { setView('my-purchases'); onClose(); }} className="flex items-center gap-3 w-full p-2 hover:bg-gray-50 rounded text-gray-700 font-bold text-sm">
                 <div className="w-8 h-8 rounded bg-green-500 text-white flex items-center justify-center"><i className="fas fa-shopping-bag"></i></div> {user.role === 'provider' ? 'أرشيف عروضي' : 'مشترياتي'}
              </button>

              {user.role === 'customer' && (
                <button onClick={() => { setView('my-gifts'); onClose(); }} className="flex items-center gap-3 w-full p-2 hover:bg-gray-50 rounded text-gray-700 font-bold text-sm">
                   <div className="w-8 h-8 rounded bg-purple-500 text-white flex items-center justify-center"><i className="fas fa-gift"></i></div> إهدائاتي
                </button>
              )}
            </div>
          )}
          
          <div>
            <h3 className="font-bold text-gray-800 mb-3 flex items-center gap-2 text-sm"><i className="fas fa-map-marker-alt text-brand-orange"></i> تصفح حسب المنطقة</h3>
            <div className="space-y-1">
              <button 
                className={`w-full text-right px-3 py-2 rounded text-sm ${selectedCity === '' ? 'bg-brand-blue text-white' : 'hover:bg-gray-100'}`}
                onClick={() => { setSelectedCity(''); setSelectedGov(''); setView('home'); onClose(); }}
              >
                كل المناطق
              </button>
              {Object.keys(locationsData).map(city => (
                <div key={city}>
                  <button 
                    className={`w-full text-right px-3 py-2 rounded flex justify-between items-center text-sm ${selectedCity === city ? 'bg-brand-yellow text-brand-black font-bold' : 'hover:bg-gray-100 text-gray-700'}`}
                    onClick={() => { 
                      if(selectedCity === city) { setSelectedCity(''); } 
                      else { setSelectedCity(city); setSelectedGov(''); setView('home'); /* Keep open */ }
                    }}
                  >
                    {city}
                    {selectedCity === city && <i className="fas fa-chevron-down text-xs"></i>}
                  </button>
                  {selectedCity === city && (
                    <div className="mr-4 border-r-2 border-gray-200 mt-1 space-y-1">
                      <button 
                        className={`w-full text-right px-3 py-1 text-xs rounded ${selectedGov === '' ? 'text-brand-orange font-bold' : 'text-gray-500 hover:text-gray-800'}`}
                        onClick={() => { setSelectedGov(''); onClose(); }}
                      >
                        الكل في {city}
                      </button>
                      {locationsData[city].map((gov: string) => (
                        <button 
                          key={gov}
                          className={`w-full text-right px-3 py-1 text-xs rounded ${selectedGov === gov ? 'text-brand-blue font-bold' : 'text-gray-500 hover:text-gray-800'}`}
                          onClick={() => { setSelectedGov(gov); onClose(); }}
                        >
                          {gov}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
          
          {/* Static Pages Links */}
          <div className="pt-4 border-t border-gray-100 space-y-1">
             <button onClick={() => { setView('privacy-policy'); onClose(); }} className="flex items-center gap-3 w-full p-2 hover:bg-gray-50 rounded text-gray-600 font-bold text-xs">
                 <i className="fas fa-shield-alt w-5 text-center"></i> سياسة الخصوصية والاستخدام
             </button>
             <button onClick={() => { setView('support'); onClose(); }} className="flex items-center gap-3 w-full p-2 hover:bg-gray-50 rounded text-gray-600 font-bold text-xs">
                 <i className="fas fa-headset w-5 text-center"></i> {user?.role === 'provider' ? 'الدعم الفني' : 'اتصل بنا'}
             </button>
             {/* Admin Link */}
             <button onClick={() => { setView('admin-login'); onClose(); }} className="flex items-center gap-3 w-full p-2 hover:bg-gray-50 rounded text-gray-500 font-bold text-xs mt-2">
                 <i className="fas fa-user-shield w-5 text-center"></i> دخول الإدارة
             </button>
          </div>

          {user && (
             <div className="pt-4 border-t border-gray-100">
               <button onClick={() => { onLogout(); onClose(); }} className="text-red-500 font-bold hover:bg-red-50 w-full p-2 rounded text-right text-sm"><i className="fas fa-sign-out-alt ml-2"></i> تسجيل الخروج</button>
             </div>
          )}
          {!user && (
            <div className="pt-4 border-t border-gray-100 text-center">
              <button onClick={() => { setView('login'); onClose(); }} className="w-full bg-brand-blue text-white py-2 rounded-lg font-bold text-sm">دخول / تسجيل</button>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

// ... (DealCard, DealDetails, CompleteProfile, ProviderAds, ProviderReviews, ProfileView, AdminLogin remain the same) ...

// Deal Card
const DealCard: React.FC<{ deal: Deal, onClick: () => void }> = ({ deal, onClick }) => {
  const isExpired = deal.endTime < Date.now();
  return (
    <div onClick={onClick} className={`bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-lg transition-shadow cursor-pointer border border-gray-100 flex flex-col h-full ${isExpired ? 'opacity-70 grayscale' : ''}`}>
      {/* Image Top */}
      <div className="relative h-48 w-full">
        <img src={deal.image} alt={deal.title} className="w-full h-full object-cover" />
        {isExpired && <div className="absolute inset-0 bg-black/40 flex items-center justify-center font-bold text-white text-lg">منتهي</div>}
        {deal.isPremium && !isExpired && <div className="absolute top-2 right-2 bg-brand-yellow text-brand-black text-[10px] font-bold px-2 py-1 rounded shadow"><i className="fas fa-crown"></i> مميز</div>}
        <div className="absolute bottom-2 left-2 bg-black/60 text-white text-[10px] px-2 py-1 rounded-full backdrop-blur-sm flex items-center gap-1">
          <i className="fas fa-eye"></i> {deal.viewCount}
        </div>
      </div>
      
      {/* Content Bottom */}
      <div className="p-3 flex flex-col flex-1">
        <div className="flex justify-between items-start mb-2">
           <h3 className="font-bold text-gray-800 text-sm leading-snug line-clamp-2 flex-1 ml-2">{deal.title}</h3>
           <div className="flex flex-col items-end">
             {deal.originalPrice && <span className="text-gray-400 text-xs line-through">{deal.originalPrice}</span>}
             {deal.discountedPrice && <span className="text-brand-blue font-bold text-lg">{deal.discountedPrice} <span className="text-xs">ر.س</span></span>}
           </div>
        </div>
        
        <div className="mt-auto space-y-2">
          <div className="flex items-center gap-1 text-xs text-gray-500">
             <i className="fas fa-map-marker-alt text-brand-orange"></i>
             <span>{deal.cities[0]}</span>
          </div>
          
          <div className="flex items-end justify-between border-t border-gray-100 pt-2 mt-2">
             <Countdown endTime={deal.endTime} style="mini-box" />
             {!isExpired && <button className="bg-brand-blue text-white text-xs px-3 py-1 rounded hover:bg-brand-orange transition mb-1">احجز الآن</button>}
          </div>
        </div>
      </div>
    </div>
  );
};

// Deal Details
const DealDetails = ({ deal, onBack, onPurchase, provider }: { deal: Deal, onBack: () => void, onPurchase: (type: 'purchase' | 'gift') => void, provider?: User }) => {
  const [showPurchaseModal, setShowPurchaseModal] = useState(false);
  const [purchaseType, setPurchaseType] = useState<'purchase' | 'gift'>('purchase');

  const handleAction = (type: 'purchase' | 'gift') => {
    setPurchaseType(type);
    setShowPurchaseModal(true);
  };

  const confirmPurchase = () => {
    onPurchase(purchaseType);
    setShowPurchaseModal(false);
  };

  return (
    <div className="bg-white min-h-screen pb-24">
      {/* Header Image */}
      <div className="relative h-64 md:h-80">
        <img src={deal.image} className="w-full h-full object-cover" />
        <button onClick={onBack} className="absolute top-4 right-4 bg-black/30 text-white p-2 rounded-full hover:bg-black/50"><i className="fas fa-arrow-right"></i></button>
        <div className="absolute bottom-4 left-4 flex gap-2">
          <button className="bg-white/90 text-gray-800 p-2 rounded-full shadow hover:bg-white" onClick={() => navigator.share?.({title: deal.title, text: deal.description, url: window.location.href})}><i className="fas fa-share-alt"></i></button>
          <button className="bg-white/90 text-red-500 p-2 rounded-full shadow hover:bg-white"><i className="far fa-heart"></i></button>
        </div>
      </div>

      <div className="container mx-auto px-4 -mt-6 relative z-10">
        <div className="bg-white rounded-xl shadow-lg p-4 space-y-4">
          <div className="flex justify-between items-start">
            <h1 className="text-xl font-bold text-gray-900 leading-snug">{deal.title}</h1>
            <div className="flex flex-col items-end">
               {deal.discountedPrice && <span className="text-2xl font-bold text-brand-blue">{deal.discountedPrice} ر.س</span>}
               {deal.originalPrice && <span className="text-sm text-gray-400 line-through">{deal.originalPrice} ر.س</span>}
            </div>
          </div>
          
          <div className="bg-gray-50 rounded-lg p-4 text-center">
            <p className="text-xs text-gray-500 mb-2">ينتهي العرض خلال</p>
            <Countdown endTime={deal.endTime} style="box" />
          </div>

          <div className="border-t border-gray-100 pt-4">
             <h3 className="font-bold text-sm mb-2">تفاصيل العرض</h3>
             <p className="text-gray-600 text-sm leading-relaxed">{deal.description}</p>
          </div>

          {/* Provider Card */}
          <div className="border border-gray-100 rounded-lg p-3 flex items-center justify-between bg-gray-50">
            <div className="flex items-center gap-3">
               <img src={deal.providerLogo} className="w-12 h-12 rounded-full border bg-white" />
               <div>
                 <div className="font-bold text-sm">{deal.providerName}</div>
                 <div className="text-xs text-yellow-500"><i className="fas fa-star"></i> 4.8</div>
               </div>
            </div>
            <button className="text-brand-blue text-xs font-bold border border-brand-blue px-3 py-1 rounded hover:bg-brand-blue hover:text-white transition">زيارة المتجر</button>
          </div>
        </div>
      </div>

      {/* Sticky Bottom Action */}
      <div className="fixed bottom-0 left-0 right-0 bg-white shadow-[0_-5px_15px_rgba(0,0,0,0.1)] p-4 flex gap-3 z-30 pb-safe">
         <button onClick={() => handleAction('purchase')} className="flex-1 bg-brand-blue text-white py-3 rounded-xl font-bold hover:bg-blue-900 transition shadow-lg shadow-blue-200">
           شراء الآن
         </button>
         <button onClick={() => handleAction('gift')} className="flex-1 bg-purple-600 text-white py-3 rounded-xl font-bold hover:bg-purple-700 transition shadow-lg shadow-purple-200">
           <i className="fas fa-gift mr-1"></i> إهداء
         </button>
      </div>

      {/* Purchase Modal */}
      {showPurchaseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
           <div className="bg-white rounded-xl shadow-2xl p-6 max-w-sm w-full animate-bounce-in">
              <div className="text-center mb-4">
                <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto text-3xl mb-3">
                  <i className="fab fa-whatsapp"></i>
                </div>
                <h3 className="font-bold text-xl mb-2">خطوات {purchaseType === 'gift' ? 'الإهداء' : 'الشراء'}</h3>
                
                {/* Steps Explanation */}
                <div className="bg-gray-50 rounded-lg p-3 text-right text-xs space-y-2 text-gray-600 mb-4">
                   <div className="flex items-start gap-2">
                     <span className="bg-brand-blue text-white w-4 h-4 rounded-full flex items-center justify-center text-[10px] mt-0.5">1</span>
                     <span>سيتم توجيهك <b>للواتساب</b> لإتمام عملية الدفع مع مقدم الخدمة.</span>
                   </div>
                   <div className="flex items-start gap-2">
                     <span className="bg-brand-blue text-white w-4 h-4 rounded-full flex items-center justify-center text-[10px] mt-0.5">2</span>
                     <span>بعد السداد، سيقوم مقدم الخدمة بـ <b>قبول الطلب</b>.</span>
                   </div>
                   <div className="flex items-start gap-2">
                     <span className="bg-brand-blue text-white w-4 h-4 rounded-full flex items-center justify-center text-[10px] mt-0.5">3</span>
                     <span>يظهر لك <b>باركود / كوبون</b> الاستفادة في قائمة "مشترياتي".</span>
                   </div>
                </div>
              </div>
              
              <div className="bg-yellow-50 border border-yellow-200 p-3 rounded text-xs text-yellow-800 mb-6">
                <i className="fas fa-exclamation-triangle ml-1"></i>
                <b>هام:</b> احتفظ بإيصال التحويل حتى يتم إصدار الباركود.
              </div>
              
              <div className="flex gap-2">
                 <button onClick={() => setShowPurchaseModal(false)} className="flex-1 bg-gray-100 text-gray-700 py-2 rounded-lg font-bold">إلغاء</button>
                 <button onClick={confirmPurchase} className="flex-1 bg-green-600 text-white py-2 rounded-lg font-bold shadow-lg shadow-green-200">موافق، الذهاب للواتساب</button>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};

// Complete Profile Wizard (Updated)
const CompleteProfile = ({ onSubmit, setView, locationsData }: { onSubmit: (data: BusinessProfile) => void, setView: (v: ViewState) => void, locationsData: LocationData }) => {
  const [step, setStep] = useState(1);
  const [submitted, setSubmitted] = useState(false);
  const [locations, setLocations] = useState<{city: string, gov: string, lat: number, lng: number}[]>([]);
  
  // Form State
  const [formData, setFormData] = useState({
    businessName: '',
    logo: '',
    // Step 1: Verification
    crDocument: '', // Required
    crNumber: '',
    freelanceNumber: '',
    nationalUnifiedNumber: '',
    storeLink: '',
    // Step 2: Payment
    ibanDocument: '', // Required
    bankIban: '', // No leading zero
    whatsapp: '', // 9 digits, no leading zero
    // Map Picker State
    tempCity: '',
    tempGov: ''
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, field: string) => {
    if (e.target.files && e.target.files.length > 0) {
      const url = URL.createObjectURL(e.target.files[0]);
      setFormData(prev => ({ ...prev, [field]: url }));
    }
  };

  const validateStep1 = () => {
    setSubmitted(true);
    if (!formData.businessName || !formData.logo || !formData.crDocument) return false;
    return true;
  };

  const validateStep2 = () => {
    setSubmitted(true);
    if (!formData.ibanDocument) return false;
    const ibanRegex = /^[1-9][0-9]*$/;
    const whatsappRegex = /^[1-9][0-9]{8}$/;
    if (!ibanRegex.test(formData.bankIban)) return false;
    if (!whatsappRegex.test(formData.whatsapp)) return false;
    return true;
  };

  const handleNext = () => {
    if (step === 1) {
      if (validateStep1()) { setStep(2); setSubmitted(false); }
    } else if (step === 2) {
      if (validateStep2()) { setStep(3); setSubmitted(false); }
    }
  };

  const handleAddLocation = () => {
     if(formData.tempCity) {
       setLocations([...locations, {city: formData.tempCity, gov: formData.tempGov, lat: 24.7136, lng: 46.6753}]);
       setFormData(prev => ({...prev, tempCity: '', tempGov: ''}));
     }
  };

  const handleFinalSubmit = () => {
    if (locations.length === 0) { alert("يرجى إضافة موقع واحد على الأقل"); return; }
    onSubmit({
      ...formData,
      verificationStatus: 'pending', // Set to pending (Under Review)
      locations
    });
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-20 p-4">
       {/* Back Button */}
       <div className="max-w-lg mx-auto mb-4 flex justify-between items-center">
         <h2 className="font-bold text-lg text-brand-blue">ملف المنشأة</h2>
         <button onClick={() => setView('profile')} className="text-gray-500 hover:text-brand-blue flex items-center gap-1 text-sm font-bold">
            عودة <i className="fas fa-arrow-left"></i>
         </button>
       </div>

       <div className="max-w-lg mx-auto bg-white rounded-xl shadow p-6">
          {/* Progress */}
          <div className="flex justify-between items-center mb-6 px-4">
             {[1,2,3].map(i => (
               <div key={i} className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${step >= i ? 'bg-brand-blue text-white' : 'bg-gray-200 text-gray-500'}`}>
                 {i}
               </div>
             ))}
             <div className="absolute left-0 right-0 h-1 bg-gray-100 -z-10 top-10 mx-10"></div>
          </div>
          
          <h2 className="text-xl font-bold text-brand-blue mb-1">
            {step === 1 && "البيانات الأساسية والتوثيق"}
            {step === 2 && "بيانات السداد والتواصل"}
            {step === 3 && "إدارة الفروع والمواقع"}
          </h2>
          <p className="text-xs text-gray-500 mb-6">يرجى تعبئة البيانات بدقة لتوثيق حسابك</p>

          <form className={`space-y-4 ${submitted ? 'submitted' : ''}`} noValidate onSubmit={e => e.preventDefault()}>
            
            {/* Step 1 */}
            {step === 1 && (
              <>
                 <FileUpload label="شعار المتجر" required onChange={e => handleFileChange(e, 'logo')} previewUrl={formData.logo} accept="image/jpeg, image/png" />
                 
                 <div>
                   <label className="block text-xs font-bold text-brand-blue mb-1">اسم المتجر/المحل <span className="text-red-500">*</span></label>
                   <input type="text" required value={formData.businessName} onChange={e => setFormData({...formData, businessName: e.target.value})} className="w-full p-2 border rounded text-sm bg-gray-50" />
                 </div>

                 <div className="bg-indigo-50 p-4 rounded-xl border border-indigo-100 space-y-3 mt-4">
                    <div className="flex items-center gap-2 mb-1"><i className="fas fa-shield-alt text-indigo-600"></i><h4 className="font-bold text-indigo-900 text-sm">معلومات التوثيق</h4></div>
                    <FileUpload label="إرفاق السجل/الوثيقة" required onChange={e => handleFileChange(e, 'crDocument')} previewUrl={formData.crDocument} accept="application/pdf" />
                    <div>
                      <label className="block text-xs font-bold text-indigo-800 mb-1">رقم السجل التجاري</label>
                      <input type="text" pattern="\d*" value={formData.crNumber} onChange={e => { if(/^\d*$/.test(e.target.value)) setFormData({...formData, crNumber: e.target.value}) }} className="w-full p-2 border rounded text-sm" placeholder="أرقام فقط " />
                    </div>
                 </div>
              </>
            )}

            {/* Step 2 */}
            {step === 2 && (
              <>
                <div className="bg-yellow-50 p-3 rounded text-xs text-yellow-800 border border-yellow-200 mb-2">
                   <i className="fas fa-info-circle ml-1"></i>
                   يرجى التأكد من رقم الايبان ورقم الواتساب حيث سيتم توجيه العملاء للدفع من خلالها
                </div>
                
                <FileUpload label="شهادة الآيبان (للمراجعة)" required onChange={e => handleFileChange(e, 'ibanDocument')} previewUrl={formData.ibanDocument} accept="application/pdf" />

                <div>
                   <label className="block text-xs font-bold text-brand-blue mb-1">رقم الحساب البنكي (IBAN) <span className="text-red-500">*</span></label>
                   <input 
                     type="text" 
                     required 
                     pattern="[1-9][0-9]*"
                     value={formData.bankIban} 
                     onChange={e => { const val = e.target.value; if (val === '' || /^[1-9][0-9]*$/.test(val)) setFormData({...formData, bankIban: val}); }}
                     className="w-full p-2 border rounded text-sm font-mono text-left" 
                     placeholder="SA..." 
                     dir="ltr"
                   />
                </div>

                <div>
                   <label className="block text-xs font-bold text-brand-blue mb-1">رقم واتساب (للسداد) <span className="text-red-500">*</span></label>
                   <div className="flex gap-2" dir="ltr">
                     <span className="p-2 bg-gray-100 rounded border text-sm flex items-center">+966</span>
                     <input 
                       type="tel" 
                       required 
                       pattern="[1-9][0-9]{8}"
                       maxLength={9}
                       value={formData.whatsapp} 
                       onChange={e => { const val = e.target.value; if (val === '' || /^[1-9][0-9]*$/.test(val)) setFormData({...formData, whatsapp: val}); }}
                       className="flex-1 p-2 border rounded text-sm font-mono" 
                       placeholder="5xxxxxxxx" 
                     />
                   </div>
                </div>
              </>
            )}

            {/* Step 3 */}
            {step === 3 && (
               <div className="space-y-4">
                 <div className="grid grid-cols-2 gap-2">
                    <select className="p-2 border rounded text-sm" value={formData.tempCity} onChange={e => setFormData({...formData, tempCity: e.target.value})}>
                      <option value="">المنطقة</option>
                      {Object.keys(locationsData).map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                    <select className="p-2 border rounded text-sm" value={formData.tempGov} onChange={e => setFormData({...formData, tempGov: e.target.value})}>
                      <option value="">المدينة / المحافظة</option>
                      {formData.tempCity && locationsData[formData.tempCity]?.map((g:string) => <option key={g} value={g}>{g}</option>)}
                    </select>
                 </div>
                 <button onClick={handleAddLocation} className="w-full py-2 bg-gray-800 text-white rounded text-sm">+ إضافة فرع</button>
                 
                 <div className="space-y-2 mt-4">
                   {locations.map((loc, i) => (
                     <div key={i} className="flex justify-between items-center bg-white border p-2 rounded shadow-sm text-sm">
                       <span><i className="fas fa-map-pin text-red-500 ml-2"></i> {loc.city} - {loc.gov || 'الرئيسي'}</span>
                       <button onClick={() => setLocations(locations.filter((_, idx) => idx !== i))} className="text-red-500"><i className="fas fa-trash"></i></button>
                     </div>
                   ))}
                 </div>
               </div>
            )}

            <div className="flex gap-3 pt-6">
              {step > 1 && <button onClick={() => setStep(step - 1)} className="flex-1 bg-gray-200 text-gray-700 py-3 rounded font-bold">السابق</button>}
              {step < 3 ? (
                <button onClick={handleNext} className="flex-1 bg-brand-blue text-white py-3 rounded font-bold hover:bg-blue-900 shadow-lg">التالي</button>
              ) : (
                <button onClick={handleFinalSubmit} className="flex-1 bg-green-600 text-white py-3 rounded font-bold hover:bg-green-700 shadow-lg">حفظ وإرسال للمراجعة</button>
              )}
            </div>
          </form>
       </div>
    </div>
  );
};

const ProviderAds = ({ user, deals, setView, onAddDeal }: { user: User, deals: Deal[], setView: (v: ViewState) => void, onAddDeal: (d: Deal) => void }) => {
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState<Partial<Deal>>({
    title: '',
    description: '',
    originalPrice: 0,
    discountedPrice: 0,
    image: '',
    daysDuration: 7
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newDeal: Deal = {
       id: Date.now(),
       providerId: user.id,
       providerName: user.businessProfile?.businessName || '',
       providerLogo: user.businessProfile?.logo || '',
       category: 'other',
       type: 'discount',
       title: formData.title || '',
       image: formData.image || 'https://via.placeholder.com/800',
       cities: user.businessProfile?.locations.map(l => l.city) || ['الرياض'],
       originalPrice: formData.originalPrice,
       discountedPrice: formData.discountedPrice,
       description: formData.description || '',
       beneficiaryCount: 0,
       viewCount: 0,
       isPremium: false,
       startTime: Date.now(),
       endTime: Date.now() + ((formData.daysDuration || 7) * 86400000),
       daysDuration: formData.daysDuration || 7
    };
    onAddDeal(newDeal);
    setShowForm(false);
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
       <div className="bg-white p-4 shadow mb-4 flex justify-between items-center">
         <div className="flex gap-4 items-center">
            <button onClick={() => setView('home')}><i className="fas fa-arrow-right"></i></button>
            <h2 className="font-bold">إعلاناتي</h2>
         </div>
         <button onClick={() => setShowForm(true)} className="bg-brand-blue text-white px-3 py-1 rounded text-sm font-bold"><i className="fas fa-plus ml-1"></i> إضافة إعلان</button>
       </div>
       
       {showForm ? (
          <div className="p-4 m-4 bg-white rounded shadow">
             <h3 className="font-bold mb-4">بيانات الإعلان</h3>
             <form onSubmit={handleSubmit} className="space-y-4">
                <input className="w-full border p-2 rounded text-sm" placeholder="عنوان العرض" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} required />
                <textarea className="w-full border p-2 rounded text-sm h-24" placeholder="تفاصيل العرض والشروط" value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} required></textarea>
                <div className="flex gap-2">
                   <input type="number" className="w-full border p-2 rounded text-sm" placeholder="السعر الأساسي" value={formData.originalPrice || ''} onChange={e => setFormData({...formData, originalPrice: Number(e.target.value)})} />
                   <input type="number" className="w-full border p-2 rounded text-sm" placeholder="السعر بعد الخصم" value={formData.discountedPrice || ''} onChange={e => setFormData({...formData, discountedPrice: Number(e.target.value)})} required />
                </div>
                <input className="w-full border p-2 rounded text-sm" placeholder="رابط الصورة" value={formData.image} onChange={e => setFormData({...formData, image: e.target.value})} />
                <div className="flex gap-2 pt-2">
                   <button type="button" onClick={() => setShowForm(false)} className="flex-1 bg-gray-200 py-2 rounded">إلغاء</button>
                   <button className="flex-1 bg-brand-blue text-white py-2 rounded">نشر</button>
                </div>
             </form>
          </div>
       ) : (
          <div className="px-4 space-y-4">
             {deals.filter(d => d.providerId === user.id).map(d => (
                <DealCard key={d.id} deal={d} onClick={() => {}} />
             ))}
             {deals.filter(d => d.providerId === user.id).length === 0 && <div className="text-center text-gray-400 py-10">لا توجد إعلانات</div>}
          </div>
       )}
    </div>
  );
};

const ProviderReviews = ({ reviews, setView }: { reviews: Review[], setView: (v: ViewState) => void }) => {
  return (
    <div className="min-h-screen bg-gray-50 pb-20">
       <div className="bg-white p-4 shadow mb-4 flex items-center gap-4">
            <button onClick={() => setView('home')}><i className="fas fa-arrow-right"></i></button>
            <h2 className="font-bold">التقييمات</h2>
       </div>
       <div className="px-4 space-y-3">
          {reviews.map(r => (
             <div key={r.id} className="bg-white p-4 rounded shadow-sm">
                <div className="flex justify-between mb-2">
                   <span className="font-bold text-sm">{r.customerName}</span>
                   <div className="text-yellow-400 text-xs">
                     {[...Array(5)].map((_, i) => <i key={i} className={`fas fa-star ${i < r.rating ? '' : 'text-gray-200'}`}></i>)}
                   </div>
                </div>
                <p className="text-gray-600 text-sm">{r.comment}</p>
                <div className="text-[10px] text-gray-400 mt-2 text-left" dir="ltr">{new Date(r.date).toLocaleDateString()}</div>
             </div>
          ))}
          {reviews.length === 0 && <div className="text-center text-gray-400 py-10">لا توجد تقييمات</div>}
       </div>
    </div>
  );
};

const ProfileView = ({ user, setView, onLogout, onUpdateUser, onSimulateApproval }: any) => {
   return (
      <div className="min-h-screen bg-gray-50 pb-24">
         <div className="bg-brand-blue text-white p-6 pt-10 pb-16 rounded-b-[3rem] shadow-lg mb-[-3rem] relative z-0">
            <div className="flex items-center gap-4">
               <div className="w-20 h-20 bg-white rounded-full p-1 shadow">
                  <img src={user.role === 'provider' ? (user.businessProfile?.logo || 'https://via.placeholder.com/100') : 'https://via.placeholder.com/100?text=User'} className="w-full h-full rounded-full object-cover"/>
               </div>
               <div>
                  <h2 className="font-bold text-xl">{user.role === 'provider' ? user.businessProfile?.businessName : user.firstName + ' ' + user.lastName}</h2>
                  <div className="opacity-80 text-sm">{user.email}</div>
                  <div className="flex gap-2 mt-1">
                     <span className="bg-white/20 px-2 py-0.5 rounded text-[10px]">{user.role === 'provider' ? 'مقدم خدمة' : 'عميل'}</span>
                     {user.role === 'provider' && <span className={`px-2 py-0.5 rounded text-[10px] ${user.businessProfile?.verificationStatus === 'verified' ? 'bg-green-500' : 'bg-yellow-500'}`}>{user.businessProfile?.verificationStatus}</span>}
                  </div>
               </div>
            </div>
         </div>
         
         <div className="px-4 relative z-10">
            {user.role === 'provider' && user.businessProfile?.verificationStatus !== 'verified' && (
                <div className="bg-white p-4 rounded-xl shadow-sm mb-4 border border-orange-100">
                   <h3 className="font-bold text-orange-600 mb-1">حالة الحساب: {user.businessProfile?.verificationStatus === 'pending' ? 'قيد المراجعة' : 'غير موثق'}</h3>
                   <p className="text-xs text-gray-500 mb-3">يرجى إكمال البيانات وتوثيق الحساب للبدء في نشر العروض.</p>
                   {user.businessProfile?.verificationStatus === 'unverified' && <button onClick={() => setView('complete-profile')} className="w-full py-2 bg-orange-500 text-white rounded font-bold text-sm shadow">إكمال التوثيق</button>}
                </div>
            )}

            <div className="bg-white rounded-xl shadow-sm overflow-hidden mb-4">
               <button className="w-full p-4 border-b flex items-center justify-between hover:bg-gray-50">
                  <span className="flex items-center gap-3"><i className="fas fa-wallet w-6 text-center text-green-600"></i> المحفظة</span>
                  <span className="font-bold text-gray-800">{user.walletBalance} ر.س</span>
               </button>
               <button onClick={() => setView('support')} className="w-full p-4 border-b flex items-center justify-between hover:bg-gray-50">
                  <span className="flex items-center gap-3"><i className="fas fa-headset w-6 text-center text-blue-600"></i> الدعم والمساعدة</span>
                  <i className="fas fa-chevron-left text-gray-300 text-xs"></i>
               </button>
               <button onClick={() => setView('privacy-policy')} className="w-full p-4 flex items-center justify-between hover:bg-gray-50">
                  <span className="flex items-center gap-3"><i className="fas fa-shield-alt w-6 text-center text-gray-600"></i> السياسة والخصوصية</span>
                  <i className="fas fa-chevron-left text-gray-300 text-xs"></i>
               </button>
            </div>

            <button onClick={onLogout} className="w-full py-3 bg-red-50 text-red-500 rounded-xl font-bold hover:bg-red-100 transition">تسجيل الخروج</button>
         </div>
      </div>
   );
}

// --- ADMIN COMPONENTS ---

const AdminLogin = ({ setView }: any) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if(email === 'salehalghmdi07@gmail.com' && password === 'Aa@123456789Aa') {
        setView('admin-dashboard');
    } else {
        alert("بيانات الدخول غير صحيحة");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-900 p-4" dir="rtl">
       <div className="bg-white p-8 rounded-xl shadow-2xl w-full max-w-sm">
          <div className="text-center mb-6">
             <i className="fas fa-user-shield text-4xl text-brand-blue mb-2"></i>
             <h2 className="font-bold text-xl text-gray-800">دخول الإدارة</h2>
          </div>
          <form onSubmit={handleLogin} className="space-y-4">
             <input type="email" placeholder="البريد الإلكتروني" className="w-full p-3 border rounded text-left" dir="ltr" value={email} onChange={e=>setEmail(e.target.value)} />
             <input type="password" placeholder="كلمة المرور" className="w-full p-3 border rounded text-left" dir="ltr" value={password} onChange={e=>setPassword(e.target.value)} />
             <button className="w-full bg-brand-blue text-white py-3 rounded font-bold">دخول</button>
          </form>
          <button onClick={() => setView('login')} className="w-full mt-4 text-xs text-gray-500 hover:text-gray-800">عودة للتطبيق</button>
       </div>
    </div>
  );
}

const AdminDashboard = ({ 
    users, setUsers, 
    deals, setDeals, 
    orders, setOrders, 
    locations, setLocations,
    privacyText, setPrivacyText,
    setView 
}: any) => {
    const [tab, setTab] = useState('home');
    
    // Modal States
    const [editingUser, setEditingUser] = useState<User | null>(null);
    const [notifyingUser, setNotifyingUser] = useState<User | null>(null);
    const [viewingDocsUser, setViewingDocsUser] = useState<User | null>(null);
    
    const [notifyMessage, setNotifyMessage] = useState('');

    // Shared Functions
    const toggleBan = (id: string) => {
        setUsers(users.map((u:User) => u.id === id ? {...u, isBanned: !u.isBanned} : u));
    };

    const handleSaveUser = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingUser) {
            setUsers(users.map((u:User) => u.id === editingUser.id ? editingUser : u));
            setEditingUser(null);
        }
    };

    const handleSendNotification = () => {
        if(notifyingUser && notifyMessage) {
            alert(`تم إرسال الإشعار بنجاح إلى ${notifyingUser.firstName}`);
            setNotifyingUser(null);
            setNotifyMessage('');
        }
    };

    // Stats
    const stats = {
        visitors: 12500, // mock
        customers: users.filter((u:User) => u.role === 'customer').length,
        unregisteredCustomers: 2300, // mock
        providers: users.filter((u:User) => u.role === 'provider').length,
        verifiedProviders: users.filter((u:User) => u.role === 'provider' && u.businessProfile?.verificationStatus === 'verified').length,
        pendingProviders: users.filter((u:User) => u.role === 'provider' && u.businessProfile?.verificationStatus === 'pending').length,
        unverifiedProviders: users.filter((u:User) => u.role === 'provider' && u.businessProfile?.verificationStatus === 'unverified').length,
    };

    // Sub-components for Admin Tabs
    
    // 1. Users Manager
    const UsersManager = () => {
        return (
            <div className="bg-white rounded shadow overflow-hidden">
                <table className="w-full text-sm text-right">
                    <thead className="bg-gray-100 text-gray-600">
                        <tr>
                            <th className="p-3">الاسم</th>
                            <th className="p-3">البريد</th>
                            <th className="p-3">الجوال</th>
                            <th className="p-3">الحالة</th>
                            <th className="p-3">إجراءات</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y">
                        {users.filter((u:User) => u.role === 'customer').map((u:User) => (
                            <tr key={u.id}>
                                <td className="p-3">{u.firstName} {u.lastName}</td>
                                <td className="p-3 font-mono text-xs">{u.email}</td>
                                <td className="p-3 font-mono text-xs">{u.mobile}</td>
                                <td className="p-3">{u.isBanned ? <span className="text-red-500 font-bold">محظور</span> : <span className="text-green-500">نشط</span>}</td>
                                <td className="p-3 flex gap-2">
                                    <button onClick={() => toggleBan(u.id)} className={`px-2 py-1 rounded text-xs text-white ${u.isBanned ? 'bg-green-500' : 'bg-red-500'}`}>{u.isBanned ? 'فك الحظر' : 'حظر IP'}</button>
                                    <button onClick={() => setNotifyingUser(u)} className="px-2 py-1 rounded text-xs bg-blue-500 text-white">إشعار</button>
                                    <button onClick={() => setEditingUser(u)} className="px-2 py-1 rounded text-xs bg-gray-500 text-white">تعديل</button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        );
    }

    // 2. Providers Manager
    const ProvidersManager = () => {
        const verifyProvider = (id: string, status: VerificationStatus) => {
            setUsers(users.map((u:User) => u.id === id ? {...u, businessProfile: {...u.businessProfile!, verificationStatus: status}} : u));
        };
        return (
            <div className="space-y-4">
               {users.filter((u:User) => u.role === 'provider').map((u:User) => (
                   <div key={u.id} className="bg-white p-4 rounded shadow border-r-4 border-brand-blue flex justify-between items-start">
                       <div>
                           <h3 className="font-bold text-lg">{u.businessProfile?.businessName || u.firstName} <span className={`text-xs px-2 rounded ${u.businessProfile?.verificationStatus === 'verified' ? 'bg-green-100 text-green-600' : 'bg-yellow-100 text-yellow-600'}`}>{u.businessProfile?.verificationStatus}</span></h3>
                           <div className="text-sm text-gray-500 mt-1">
                               <div>سجل تجاري: {u.businessProfile?.crNumber || '-'}</div>
                               <div>IBAN: {u.businessProfile?.bankIban || '-'}</div>
                           </div>
                           <div className="mt-2 flex gap-2">
                               {u.businessProfile?.crDocument && <button onClick={() => setViewingDocsUser(u)} className="text-blue-500 text-xs underline">عرض الوثائق</button>}
                           </div>
                       </div>
                       <div className="flex flex-col gap-2">
                           {u.businessProfile?.verificationStatus === 'pending' && (
                               <>
                                 <button onClick={() => verifyProvider(u.id, 'verified')} className="bg-green-500 text-white px-3 py-1 rounded text-xs">موافقة وتوثيق</button>
                                 <button onClick={() => verifyProvider(u.id, 'unverified')} className="bg-red-500 text-white px-3 py-1 rounded text-xs">رفض الملف</button>
                               </>
                           )}
                           <button onClick={() => setEditingUser(u)} className="bg-gray-200 text-gray-700 px-3 py-1 rounded text-xs">تعديل بيانات</button>
                           <button onClick={() => setNotifyingUser(u)} className="bg-blue-500 text-white px-3 py-1 rounded text-xs">إشعار</button>
                           <button onClick={() => toggleBan(u.id)} className={`${u.isBanned ? 'bg-green-600' : 'bg-gray-800'} text-white px-3 py-1 rounded text-xs`}>{u.isBanned ? 'فك الحظر' : 'حظر'}</button>
                       </div>
                   </div>
               ))}
            </div>
        );
    }
    
    // 3. Ads Manager
    const AdsManager = () => {
        const deleteDeal = (id: number) => {
            setDeals(deals.filter((d:Deal) => d.id !== id));
        }
        return (
            <div className="space-y-4">
                {deals.map((d:Deal) => (
                    <div key={d.id} className="bg-white p-4 rounded shadow flex justify-between items-center">
                        <div className="flex items-center gap-3">
                            <img src={d.image} className="w-16 h-16 rounded object-cover" />
                            <div>
                                <h4 className="font-bold">{d.title}</h4>
                                <div className="text-xs text-gray-500">{d.providerName} | {d.type}</div>
                            </div>
                        </div>
                        <div className="flex gap-2">
                            <button onClick={() => deleteDeal(d.id)} className="text-red-500 border border-red-500 px-3 py-1 rounded text-xs hover:bg-red-50">حذف</button>
                            <button className="text-blue-500 border border-blue-500 px-3 py-1 rounded text-xs hover:bg-blue-50">تعديل</button>
                        </div>
                    </div>
                ))}
            </div>
        )
    }

    // 5. Locations Manager
    const LocationsManager = () => {
        const [newCity, setNewCity] = useState('');
        const [targetCity, setTargetCity] = useState('');
        const [newGov, setNewGov] = useState('');

        const addCity = () => {
            if(newCity && !locations[newCity]) {
                setLocations({...locations, [newCity]: []});
                setNewCity('');
            }
        };

        const addGov = () => {
            if(targetCity && newGov && locations[targetCity]) {
                setLocations({...locations, [targetCity]: [...locations[targetCity], newGov]});
                setNewGov('');
            }
        };

        return (
            <div className="bg-white p-6 rounded shadow space-y-6">
                <div>
                    <h3 className="font-bold mb-2">إضافة منطقة جديدة</h3>
                    <div className="flex gap-2">
                        <input type="text" value={newCity} onChange={e=>setNewCity(e.target.value)} className="border p-2 rounded text-sm" placeholder="اسم المنطقة" />
                        <button onClick={addCity} className="bg-green-500 text-white px-4 rounded text-sm">إضافة</button>
                    </div>
                </div>
                <div className="border-t pt-4">
                    <h3 className="font-bold mb-2">إضافة مدينة/محافظة لمنطقة</h3>
                    <div className="flex gap-2">
                        <select value={targetCity} onChange={e=>setTargetCity(e.target.value)} className="border p-2 rounded text-sm">
                            <option value="">اختر المنطقة</option>
                            {Object.keys(locations).map(c => <option key={c} value={c}>{c}</option>)}
                        </select>
                        <input type="text" value={newGov} onChange={e=>setNewGov(e.target.value)} className="border p-2 rounded text-sm" placeholder="اسم المدينة/المحافظة" />
                        <button onClick={addGov} className="bg-brand-blue text-white px-4 rounded text-sm">إضافة</button>
                    </div>
                </div>
                <div className="border-t pt-4">
                    <h3 className="font-bold mb-2">القائمة الحالية</h3>
                    <div className="h-60 overflow-y-auto border rounded p-2 text-sm">
                        {Object.keys(locations).map(city => (
                            <div key={city} className="mb-2">
                                <div className="font-bold text-gray-800 bg-gray-50 p-1 flex justify-between">
                                    {city} 
                                    <button onClick={() => { const newL = {...locations}; delete newL[city]; setLocations(newL); }} className="text-red-500 text-xs">حذف</button>
                                </div>
                                <div className="pr-4 text-gray-500 text-xs">
                                    {locations[city].map((g:string, i:number) => (
                                        <span key={i} className="inline-block bg-gray-100 rounded px-2 py-1 ml-1 mb-1">{g}</span>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-100 flex font-sans" dir="rtl">
            {/* Sidebar */}
            <div className="w-64 bg-gray-900 text-white flex-shrink-0 flex flex-col">
                <div className="p-6 font-bold text-xl border-b border-gray-800">لوحة التحكم</div>
                <nav className="flex-1 overflow-y-auto p-4 space-y-1">
                    <button onClick={()=>setTab('home')} className={`w-full text-right p-3 rounded ${tab==='home'?'bg-brand-blue':'hover:bg-gray-800'}`}><i className="fas fa-home ml-2 w-6"></i> الرئيسية</button>
                    <button onClick={()=>setTab('users')} className={`w-full text-right p-3 rounded ${tab==='users'?'bg-brand-blue':'hover:bg-gray-800'}`}><i className="fas fa-users ml-2 w-6"></i> العملاء</button>
                    <button onClick={()=>setTab('providers')} className={`w-full text-right p-3 rounded ${tab==='providers'?'bg-brand-blue':'hover:bg-gray-800'}`}><i className="fas fa-store ml-2 w-6"></i> مقدمي الخدمة</button>
                    <button onClick={()=>setTab('ads')} className={`w-full text-right p-3 rounded ${tab==='ads'?'bg-brand-blue':'hover:bg-gray-800'}`}><i className="fas fa-bullhorn ml-2 w-6"></i> الإعلانات</button>
                    <button onClick={()=>setTab('finance')} className={`w-full text-right p-3 rounded ${tab==='finance'?'bg-brand-blue':'hover:bg-gray-800'}`}><i className="fas fa-wallet ml-2 w-6"></i> المالية</button>
                    <button onClick={()=>setTab('locations')} className={`w-full text-right p-3 rounded ${tab==='locations'?'bg-brand-blue':'hover:bg-gray-800'}`}><i className="fas fa-map-marked ml-2 w-6"></i> المناطق والمدن</button>
                    <button onClick={()=>setTab('orders')} className={`w-full text-right p-3 rounded ${tab==='orders'?'bg-brand-blue':'hover:bg-gray-800'}`}><i className="fas fa-shopping-cart ml-2 w-6"></i> الطلبات</button>
                    <button onClick={()=>setTab('content')} className={`w-full text-right p-3 rounded ${tab==='content'?'bg-brand-blue':'hover:bg-gray-800'}`}><i className="fas fa-file-alt ml-2 w-6"></i> المحتوى</button>
                </nav>
                <button onClick={()=>setView('login')} className="p-4 bg-red-600 hover:bg-red-700 text-center font-bold">تسجيل خروج</button>
            </div>

            {/* Main Content */}
            <div className="flex-1 overflow-y-auto relative">
                <header className="bg-white shadow p-4 mb-6">
                    <h2 className="font-bold text-gray-800 text-xl">
                        {tab === 'home' && 'نظرة عامة'}
                        {tab === 'users' && 'إدارة العملاء'}
                        {tab === 'providers' && 'إدارة مقدمي الخدمة'}
                        {tab === 'ads' && 'إدارة الإعلانات'}
                        {tab === 'finance' && 'الإدارة المالية'}
                        {tab === 'locations' && 'إدارة المناطق'}
                        {tab === 'orders' && 'الطلبات والإهداءات'}
                        {tab === 'content' && 'إدارة المحتوى'}
                    </h2>
                </header>

                <div className="p-6">
                    {tab === 'home' && (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                            <div className="bg-white p-6 rounded shadow-sm border-r-4 border-blue-500">
                                <div className="text-gray-500 text-sm">عدد الزوار</div>
                                <div className="text-3xl font-bold">{stats.visitors}</div>
                            </div>
                            <div className="bg-white p-6 rounded shadow-sm border-r-4 border-green-500">
                                <div className="text-gray-500 text-sm">العملاء المسجلين</div>
                                <div className="text-3xl font-bold">{stats.customers}</div>
                            </div>
                            <div className="bg-white p-6 rounded shadow-sm border-r-4 border-gray-400">
                                <div className="text-gray-500 text-sm">العملاء غير المسجلين</div>
                                <div className="text-3xl font-bold">{stats.unregisteredCustomers}</div>
                            </div>
                            <div className="bg-white p-6 rounded shadow-sm border-r-4 border-orange-500">
                                <div className="text-gray-500 text-sm">مقدمي الخدمة (الكل)</div>
                                <div className="text-3xl font-bold">{stats.providers}</div>
                            </div>
                             <div className="bg-white p-6 rounded shadow-sm border-r-4 border-yellow-500">
                                <div className="text-gray-500 text-sm">مقدمي خدمة قيد المراجعة</div>
                                <div className="text-3xl font-bold">{stats.pendingProviders}</div>
                            </div>
                            <div className="bg-white p-6 rounded shadow-sm border-r-4 border-green-600">
                                <div className="text-gray-500 text-sm">مقدمي خدمة موثقين</div>
                                <div className="text-3xl font-bold">{stats.verifiedProviders}</div>
                            </div>
                            <div className="bg-white p-6 rounded shadow-sm border-r-4 border-red-500">
                                <div className="text-gray-500 text-sm">مقدمي خدمة غير موثقين</div>
                                <div className="text-3xl font-bold">{stats.unverifiedProviders}</div>
                            </div>

                            {/* Charts Visualization (CSS Based) */}
                            <div className="col-span-full bg-white p-6 rounded shadow mt-4">
                                <h3 className="font-bold mb-4">أداء المتاجر (الأعلى تقييماً)</h3>
                                <div className="space-y-4">
                                    <div className="flex items-center text-sm">
                                        <span className="w-32">مطاعم الذواقة</span>
                                        <div className="flex-1 h-4 bg-gray-100 rounded overflow-hidden mx-2"><div className="h-full bg-green-500" style={{width: '95%'}}></div></div>
                                        <span>4.9</span>
                                    </div>
                                    <div className="flex items-center text-sm">
                                        <span className="w-32">مركز العناية</span>
                                        <div className="flex-1 h-4 bg-gray-100 rounded overflow-hidden mx-2"><div className="h-full bg-blue-500" style={{width: '80%'}}></div></div>
                                        <span>4.0</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {tab === 'users' && <UsersManager />}
                    {tab === 'providers' && <ProvidersManager />}
                    {tab === 'ads' && <AdsManager />}
                    {tab === 'locations' && <LocationsManager />}
                    
                    {tab === 'finance' && (
                         <div className="bg-white p-6 rounded shadow">
                            <div className="flex gap-4 mb-6">
                                <input type="date" className="border p-2 rounded" />
                                <span className="self-center">إلى</span>
                                <input type="date" className="border p-2 rounded" />
                                <button className="bg-brand-blue text-white px-4 rounded">تصفية</button>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="bg-green-50 p-4 rounded border border-green-200 text-center">
                                    <div className="text-green-800 font-bold mb-1">صافي الربح</div>
                                    <div className="text-2xl font-bold text-green-600">{formatCurrency(15000)}</div>
                                </div>
                                <div className="bg-blue-50 p-4 rounded border border-blue-200 text-center">
                                    <div className="text-blue-800 font-bold mb-1">مدفوعات الإعلانات</div>
                                    <div className="text-2xl font-bold text-blue-600">{formatCurrency(5400)}</div>
                                </div>
                            </div>
                         </div>
                    )}

                    {tab === 'orders' && (
                        <div className="bg-white p-6 rounded shadow">
                            <h3 className="font-bold mb-4">الطلبات النشطة والمعلقة</h3>
                            <table className="w-full text-sm text-right">
                                <thead className="bg-gray-100"><tr><th className="p-3">رقم الطلب</th><th className="p-3">النوع</th><th className="p-3">الحالة</th><th className="p-3">إجراءات</th></tr></thead>
                                <tbody>
                                    {orders.map((o:Order) => (
                                        <tr key={o.id} className="border-t">
                                            <td className="p-3">#{o.id}</td>
                                            <td className="p-3">{o.type === 'gift' ? 'إهداء' : 'شراء'}</td>
                                            <td className="p-3">{o.status}</td>
                                            <td className="p-3 text-xs"><button className="text-red-500">حذف</button></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {tab === 'content' && (
                        <div className="bg-white p-6 rounded shadow space-y-6">
                            <div>
                                <h3 className="font-bold mb-2">سياسة الخصوصية</h3>
                                <textarea 
                                    className="w-full border rounded p-3 text-sm h-32" 
                                    value={privacyText}
                                    onChange={e => setPrivacyText(e.target.value)}
                                ></textarea>
                                <button className="mt-2 bg-blue-600 text-white px-4 py-2 rounded text-sm">حفظ</button>
                            </div>
                            <div className="border-t pt-4">
                                <h3 className="font-bold mb-2">بيانات اتصل بنا</h3>
                                <div className="grid grid-cols-2 gap-4">
                                    <input type="text" placeholder="البريد الإلكتروني" className="border p-2 rounded" />
                                    <input type="text" placeholder="رقم الهاتف" className="border p-2 rounded" />
                                </div>
                                <button className="mt-2 bg-blue-600 text-white px-4 py-2 rounded text-sm">حفظ</button>
                            </div>
                        </div>
                    )}
                </div>

                {/* --- Modals --- */}
                {editingUser && (
                    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                        <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md">
                            <h3 className="font-bold text-lg mb-4">تعديل بيانات {editingUser.role === 'provider' ? 'مقدم الخدمة' : 'العميل'}</h3>
                            <form onSubmit={handleSaveUser} className="space-y-3">
                                <div>
                                    <label className="text-xs text-gray-500">الاسم الأول</label>
                                    <input type="text" className="w-full border p-2 rounded" value={editingUser.firstName} onChange={e => setEditingUser({...editingUser, firstName: e.target.value})} />
                                </div>
                                <div>
                                    <label className="text-xs text-gray-500">الاسم الأخير</label>
                                    <input type="text" className="w-full border p-2 rounded" value={editingUser.lastName} onChange={e => setEditingUser({...editingUser, lastName: e.target.value})} />
                                </div>
                                <div>
                                    <label className="text-xs text-gray-500">البريد الإلكتروني</label>
                                    <input type="email" className="w-full border p-2 rounded" value={editingUser.email} onChange={e => setEditingUser({...editingUser, email: e.target.value})} />
                                </div>
                                <div>
                                    <label className="text-xs text-gray-500">رقم الجوال</label>
                                    <input type="text" className="w-full border p-2 rounded" value={editingUser.mobile} onChange={e => setEditingUser({...editingUser, mobile: e.target.value})} />
                                </div>
                                <div className="flex gap-2 mt-4">
                                    <button type="button" onClick={() => setEditingUser(null)} className="flex-1 bg-gray-200 py-2 rounded">إلغاء</button>
                                    <button type="submit" className="flex-1 bg-brand-blue text-white py-2 rounded">حفظ التغييرات</button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                {notifyingUser && (
                    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                        <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md">
                            <h3 className="font-bold text-lg mb-4">إرسال إشعار إلى {notifyingUser.firstName}</h3>
                            <textarea 
                                className="w-full border p-3 rounded h-32 mb-4" 
                                placeholder="اكتب نص الإشعار هنا..."
                                value={notifyMessage}
                                onChange={e => setNotifyMessage(e.target.value)}
                            ></textarea>
                            <div className="flex gap-2">
                                <button onClick={() => setNotifyingUser(null)} className="flex-1 bg-gray-200 py-2 rounded">إلغاء</button>
                                <button onClick={handleSendNotification} className="flex-1 bg-blue-600 text-white py-2 rounded">إرسال</button>
                            </div>
                        </div>
                    </div>
                )}

                {viewingDocsUser && viewingDocsUser.businessProfile && (
                    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                        <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-2xl overflow-y-auto max-h-[90vh]">
                            <div className="flex justify-between items-center mb-4">
                                <h3 className="font-bold text-lg">وثائق {viewingDocsUser.businessProfile.businessName}</h3>
                                <button onClick={() => setViewingDocsUser(null)}><i className="fas fa-times text-xl"></i></button>
                            </div>
                            <div className="space-y-6">
                                <div>
                                    <h4 className="font-bold text-sm mb-2 text-brand-blue">السجل التجاري / الوثيقة</h4>
                                    <div className="border rounded p-4 bg-gray-50 flex justify-center">
                                        {viewingDocsUser.businessProfile.crDocument ? (
                                            viewingDocsUser.businessProfile.crDocument.startsWith('blob:') ? 
                                            <iframe src={viewingDocsUser.businessProfile.crDocument} className="w-full h-64 border-0" title="CR Document"></iframe> :
                                            <div className="text-gray-500">رابط الملف: <a href={viewingDocsUser.businessProfile.crDocument} target="_blank" className="text-blue-500 underline">فتح الملف</a></div>
                                        ) : (
                                            <span className="text-red-500">لا يوجد ملف مرفق</span>
                                        )}
                                    </div>
                                    <div className="text-xs text-gray-500 mt-1">رقم السجل: {viewingDocsUser.businessProfile.crNumber || '-'}</div>
                                </div>
                                
                                <div>
                                    <h4 className="font-bold text-sm mb-2 text-brand-blue">شهادة الآيبان</h4>
                                    <div className="border rounded p-4 bg-gray-50 flex justify-center">
                                        {viewingDocsUser.businessProfile.ibanDocument ? (
                                            viewingDocsUser.businessProfile.ibanDocument.startsWith('blob:') ?
                                            <iframe src={viewingDocsUser.businessProfile.ibanDocument} className="w-full h-64 border-0" title="IBAN Document"></iframe> :
                                            <div className="text-gray-500">رابط الملف: <a href={viewingDocsUser.businessProfile.ibanDocument} target="_blank" className="text-blue-500 underline">فتح الملف</a></div>
                                        ) : (
                                            <span className="text-red-500">لا يوجد ملف مرفق</span>
                                        )}
                                    </div>
                                    <div className="text-xs text-gray-500 mt-1 font-mono text-left" dir="ltr">IBAN: {viewingDocsUser.businessProfile.bankIban || '-'}</div>
                                </div>
                            </div>
                            <div className="mt-6 flex justify-end">
                                <button onClick={() => setViewingDocsUser(null)} className="bg-brand-blue text-white px-6 py-2 rounded">إغلاق</button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

// --- Main App Logic ---
const App = () => {
  const [view, setView] = useState<ViewState>('home');
  const [user, setUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>(INITIAL_USERS); // State for all users
  const [deals, setDeals] = useState<Deal[]>(INITIAL_DEALS);
  const [orders, setOrders] = useState<Order[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  
  // Locations Lifted State
  const [locations, setLocations] = useState<LocationData>(INITIAL_LOCATIONS);
  
  // Content State
  const [privacyText, setPrivacyText] = useState("سياسة الخصوصية والاستخدام...");

  // Pending email for verification
  const [pendingEmail, setPendingEmail] = useState('');
  
  // Filters
  const [selectedCity, setSelectedCity] = useState('');
  const [selectedGov, setSelectedGov] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  
  // Selected Deal state
  const [activeDeal, setActiveDeal] = useState<Deal | null>(null);

  const filteredDeals = deals.filter(deal => {
    if (selectedCity) {
      const regionCities = locations[selectedCity] || [];
      const dealHasCityInRegion = deal.cities.some(c => c === selectedCity || regionCities.includes(c));
      if (!dealHasCityInRegion) return false;
    }
    if (selectedGov && !deal.cities.includes(selectedGov)) return false;
    return true;
  });

  const handleLogin = (u: any) => {
    // Merge login user with users list if exists, or add
    const existing = users.find(existing => existing.email === u.email);
    if(existing) {
        if(existing.isBanned) { alert("عذراً، هذا الحساب محظور من قبل الإدارة."); return; }
        setUser(existing);
    } else {
        setUser(u);
    }
    setView('home');
  };

  const handleRegisterSuccess = (u: any) => {
    // Add to global users list
    setUsers([...users, u]);
    if (u.isEmailVerified && u.isMobileVerified) {
       setUser(u);
       setView('home');
    } else if (u.isEmailVerified && !u.isMobileVerified) {
      setUser(u);
      setView('home'); 
    } else {
       setPendingEmail(u.email);
       setView('verify-email');
    }
  };

  const handleVerifySuccess = () => {
    setView('login');
  };

  const handleCreateOrder = (type: 'purchase' | 'gift') => {
    if(!user) { setView('login'); return; }
    if(!activeDeal) return;

    const newOrder: Order = {
      id: Math.random().toString(36).substr(2, 9),
      dealId: activeDeal.id,
      dealTitle: activeDeal.title,
      dealImage: activeDeal.image,
      dealType: activeDeal.type,
      couponCode: activeDeal.couponCode,
      providerId: activeDeal.providerId,
      customerId: user.id,
      type: type,
      status: 'pending',
      date: Date.now()
    };
    setOrders([...orders, newOrder]);
    
    // Construct WhatsApp Message
    const providerPhone = "9665xxxxxxxx"; 
    const text = `مرحباً، أرغب في تأكيد ${type === 'purchase' ? 'شراء' : 'إهداء'} العرض: ${activeDeal.title}. رقم الطلب: ${newOrder.id}`;
    const url = `https://wa.me/${providerPhone}?text=${encodeURIComponent(text)}`;
    
    window.open(url, '_blank');
    setView(type === 'gift' ? 'my-gifts' : 'my-purchases');
  };
  
  const handleAddDeal = (newDeal: Deal) => {
    setDeals([newDeal, ...deals]);
  };
  
  const handleRateOrder = (orderId: string, rating: number, comment: string) => {
    const order = orders.find(o => o.id === orderId);
    if (!order || !user) return;

    const newReview: Review = {
      id: Date.now().toString(),
      dealId: order.dealId,
      providerId: order.providerId,
      customerId: user.id,
      customerName: user.firstName + ' ' + user.lastName,
      rating,
      comment,
      date: Date.now()
    };
    
    setReviews([newReview, ...reviews]);
    setOrders(orders.map(o => o.id === orderId ? {...o, isRated: true} : o));
  };

  // Helper for bottom nav indicator logic
  const isAccountVerified = user && (
      user.role === 'provider'
      ? (user.isEmailVerified && user.isMobileVerified && user.businessProfile?.verificationStatus === 'verified')
      : (user.isEmailVerified && user.isMobileVerified)
  );

  const needsAttention = user && !isAccountVerified;

  return (
    <div className="bg-gray-100 min-h-screen font-sans text-right" dir="rtl">
       {/* Conditional rendering based on Admin Login/Dashboard */}
       
       {view === 'admin-login' && <AdminLogin setView={setView} />}
       {view === 'admin-dashboard' && (
           <AdminDashboard 
                users={users} setUsers={setUsers}
                deals={deals} setDeals={setDeals}
                orders={orders} setOrders={setOrders}
                locations={locations} setLocations={setLocations}
                privacyText={privacyText} setPrivacyText={setPrivacyText}
                setView={setView} 
           />
       )}
       
       {/* Main App Views (Hidden if Admin) */}
       {!['admin-login', 'admin-dashboard'].includes(view) && (
       <>
       <Sidebar 
         isOpen={sidebarOpen} 
         onClose={() => setSidebarOpen(false)}
         user={user}
         onLogout={() => { setUser(null); setView('home'); }}
         setView={setView}
         selectedCity={selectedCity}
         setSelectedCity={setSelectedCity}
         selectedGov={selectedGov}
         setSelectedGov={setSelectedGov}
         locationsData={locations}
       />

       {view === 'home' && (
         <div className="pb-24">
            <div className="bg-brand-blue text-white p-4 pb-12 rounded-b-[2rem] shadow-lg relative z-10">
              <div className="flex justify-between items-center mb-6">
                 <div className="flex items-center gap-2">
                   <div className="bg-white text-brand-blue p-2 rounded-lg font-bold text-xl"><i className="fas fa-tags"></i></div>
                   <div className="flex flex-col"><span className="font-bold text-lg">صفقات السعودية</span><span className="text-[10px] text-blue-200">الأفضل في المملكة</span></div>
                 </div>
                 <button onClick={() => setSidebarOpen(true)} className="bg-white/10 p-2 rounded-full hover:bg-white/20"><i className="fas fa-bars text-xl"></i></button>
              </div>
              <div className="relative">
                <input type="text" placeholder="ابحث عن العروض، المطاعم..." className="w-full py-3 px-5 pr-12 rounded-full text-gray-800 shadow-md focus:outline-none" />
                <div className="absolute top-1/2 -translate-y-1/2 right-4 text-gray-400"><i className="fas fa-search"></i></div>
              </div>
            </div>
            
            {selectedCity && <div className="container mx-auto px-4 mt-4"><h2 className="font-bold text-gray-800">أفضل العروض في {selectedCity} {selectedGov ? `- ${selectedGov}` : ''}</h2></div>}

            <div className="container mx-auto px-4 -mt-6 relative z-20 mb-6">
              <div className="bg-white rounded-xl shadow p-2 flex justify-around overflow-x-auto gap-4 no-scrollbar">
                 {[{icon: 'fire', label: 'الكل', color: 'text-brand-red'}, {icon: 'utensils', label: 'مطاعم', color: 'text-brand-orange'}, {icon: 'spa', label: 'صحة', color: 'text-purple-500'}, {icon: 'gamepad', label: 'ترفيه', color: 'text-green-500'}].map((c, i) => (
                   <button key={i} className="flex flex-col items-center min-w-[60px] p-2 hover:bg-gray-50 rounded"><div className={`text-xl mb-1 ${c.color}`}><i className={`fas fa-${c.icon}`}></i></div><span className="text-xs font-bold text-gray-600">{c.label}</span></button>
                 ))}
              </div>
            </div>
            <div className="container mx-auto px-4 space-y-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredDeals.map(deal => <DealCard key={deal.id} deal={deal} onClick={() => { setActiveDeal(deal); setView('deal-details'); }} />)}
            </div>
         </div>
       )}

       {view === 'deal-details' && activeDeal && (
         <DealDetails deal={activeDeal} onBack={() => setView('home')} onPurchase={handleCreateOrder} />
       )}

       {view === 'complete-profile' && (
         <CompleteProfile onSubmit={(data) => { if(user){ setUser({...user, businessProfile: data}); setView('profile'); }}} setView={setView} locationsData={locations} />
       )}
       
       {view === 'provider-ads' && user && <ProviderAds user={user} deals={deals} setView={setView} onAddDeal={handleAddDeal} />}
       {view === 'provider-reviews' && <ProviderReviews reviews={reviews.filter(r => r.providerId === user?.id)} setView={setView} />}
       
       {view === 'login' && (
           <div>
               <Login setView={setView} onLogin={handleLogin} />
               <div className="fixed bottom-0 w-full text-center p-2 bg-gray-100 border-t z-50">
                   <button onClick={() => setView('admin-login')} className="text-xs text-gray-500 hover:text-gray-800 font-bold opacity-70 hover:opacity-100 flex items-center justify-center gap-1 w-full py-2">
                       <i className="fas fa-lock"></i> الدخول كمسؤول
                   </button>
               </div>
           </div>
       )}
       {view === 'register' && <Register setView={setView} onRegister={handleRegisterSuccess} />}
       {view === 'verify-email' && <VerifyEmail email={pendingEmail} setView={setView} onVerified={handleVerifySuccess} />}
       {view === 'forgot-password' && <ForgotPassword setView={setView} />}
       
       {view === 'my-purchases' && <MyPurchases orders={orders} setView={setView} onRate={handleRateOrder} />}
       {view === 'my-gifts' && <MyGifts orders={orders} setView={setView} />}
       {view === 'provider-dashboard' && <ProviderDashboard orders={orders} setOrders={setOrders} setView={setView} />}
       {view === 'profile' && (
         <ProfileView 
            user={user} 
            setView={setView} 
            onLogout={() => { setUser(null); setView('home'); }} 
            onUpdateUser={(newData: any, needsReverify: boolean) => {
               if(user) {
                   if(needsReverify) {
                      const updatedUser = {
                          ...user, 
                          ...newData, 
                          isEmailVerified: user.isEmailVerified, 
                          isMobileVerified: true 
                      };
                      setUser(updatedUser);
                   } else {
                      setUser({...user, ...newData});
                   }
               }
            }}
            onSimulateApproval={() => {}} 
         />
       )}

       {view === 'privacy-policy' && <StaticPage title="سياسة الخصوصية والاستخدام" type="privacy" content={privacyText} setView={setView} />}
       {view === 'support' && <StaticPage title={user?.role === 'provider' ? 'الدعم الفني' : 'اتصل بنا'} type="support" content={null} setView={setView} />}
       
       {['favorites', 'notifications'].includes(view) && (
          <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
            <div className="text-center">
              <i className="fas fa-hammer text-4xl text-gray-300 mb-4"></i>
              <h2 className="text-xl font-bold text-gray-600">قريباً</h2>
              <button onClick={() => setView('home')} className="mt-4 text-brand-blue">عودة للرئيسية</button>
            </div>
          </div>
       )}

       {user && !['login', 'register', 'verify-email', 'forgot-password', 'complete-profile', 'deal-details'].includes(view) && (
         <div className="fixed bottom-0 left-0 right-0 bg-white shadow-[0_-5px_15px_rgba(0,0,0,0.1)] h-16 flex items-center justify-around z-40 pb-safe px-2">
            
            <button onClick={() => setView('home')} className={`flex flex-col items-center gap-1 w-1/5 ${view === 'home' ? 'text-brand-blue' : 'text-gray-400'}`}>
              <i className="fas fa-home text-xl"></i><span className="text-[10px] font-bold">الرئيسية</span>
            </button>
            
            <button onClick={() => setSidebarOpen(true)} className={`flex flex-col items-center gap-1 w-1/5 text-gray-400`}>
              <i className="fas fa-filter text-xl"></i><span className="text-[10px] font-bold">فلتر</span>
            </button>
            
            <button onClick={() => setView('favorites')} className={`flex flex-col items-center gap-1 w-1/5 ${view === 'favorites' ? 'text-brand-blue' : 'text-gray-400'}`}>
              <i className="fas fa-heart text-xl"></i><span className="text-[10px] font-bold">المفضلة</span>
            </button>

            <button onClick={() => setView('notifications')} className={`flex flex-col items-center gap-1 w-1/5 ${view === 'notifications' ? 'text-brand-blue' : 'text-gray-400'}`}>
              <i className="fas fa-bell text-xl"></i><span className="text-[10px] font-bold">الاشعارات</span>
            </button>

            <button onClick={() => user ? setView('profile') : setView('login')} className={`relative flex flex-col items-center gap-1 w-1/5 ${view === 'profile' ? 'text-brand-blue' : 'text-gray-400'}`}>
              <i className="fas fa-user text-xl"></i>
              <span className="text-[10px] font-bold">حسابي</span>
              {needsAttention && <span className="absolute top-1 right-3 w-3 h-3 bg-red-500 rounded-full border-2 border-white"></span>}
            </button>
            
         </div>
       )}
       </>
       )}
    </div>
  );
};

const root = createRoot(document.getElementById('root')!);
root.render(<App />);