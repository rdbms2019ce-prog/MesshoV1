/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ShoppingBag, AlertCircle, ExternalLink, User, LogOut, Mail, Lock, Chrome, X, Gift, Phone, Image as ImageIcon, Hash, CheckCircle2, LayoutDashboard, Users, ShoppingCart, ArrowLeft, Trash2, Eye } from 'lucide-react';
import { 
  onAuthStateChanged, 
  signInWithPopup, 
  signOut, 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword,
  User as FirebaseUser
} from 'firebase/auth';
import { doc, setDoc, getDoc, serverTimestamp, collection, addDoc, onSnapshot, query, orderBy, limit, deleteDoc, updateDoc } from 'firebase/firestore';
import { auth, db, googleProvider } from './firebase';

// --- Types ---
interface Product {
  id: string;
  link: string;
  image: string;
  price: string;
}

interface ProductCardProps {
  product: Product;
  index: number;
  onBuy: (product: Product) => void;
}

const INITIAL_PRODUCTS: Product[] = [
  { id: "M001", link: "https://www.meesho.com/af_invite/7000553:instagram_stories:2858014?p_id=486506574&ext_id=81nivi&utm_source=instagram_stories", image: "https://images.meesho.com/images/products/486506574/hnmjz_512.avif?width=512", price: "₹422" },
  { id: "M002", link: "https://www.meesho.com/af_invite/7000553:instagram_stories:2858053?p_id=111103369&ext_id=1u5bwp&utm_source=instagram_stories", image: "https://images.meesho.com/images/products/111103369/bllig_512.avif?width=512", price: "₹541" },
  { id: "M003", link: "https://www.meesho.com/af_invite/7000553:instagram_stories:2858092?p_id=498569476&ext_id=88u2o4&utm_source=instagram_stories", image: "https://images.meesho.com/images/products/498569476/mznkq_512.avif?width=512", price: "₹297" },
  { id: "M004", link: "https://www.meesho.com/af_invite/7000553:instagram_stories:2858165?p_id=17482101&ext_id=aep9x&utm_source=instagram_stories", image: "https://images.meesho.com/images/products/17482101/f8d9d_512.avif?width=512", price: "₹699" },
  { id: "M005", link: "https://www.meesho.com/af_invite/7000553:instagram_stories:2858208?p_id=488849064&ext_id=831qco&utm_source=instagram_stories", image: "https://images.meesho.com/images/products/488849064/mfewv_512.avif?width=512", price: "₹300" },
  { id: "M006", link: "https://www.meesho.com/af_invite/7000553:instagram_stories:2858239?p_id=258147959&ext_id=49p08n&utm_source=instagram_stories", image: "https://images.meesho.com/images/products/258147959/ufqan_512.avif?width=512", price: "₹544" },
  { id: "M007", link: "https://www.meesho.com/af_invite/7000553:instagram_stories:2858265?p_id=12040954&ext_id=762uy&utm_source=instagram_stories", image: "https://images.meesho.com/images/products/12040954/db188_512.avif?width=512", price: "₹638" },
  { id: "M008", link: "https://www.meesho.com/af_invite/7000553:instagram_stories:2858326?p_id=494779686&ext_id=86kug6&utm_source=instagram_stories", image: "https://images.meesho.com/images/products/494779686/ncrx2_512.avif?width=512", price: "₹337" },
  { id: "M009", link: "https://www.meesho.com/af_invite/7000553:instagram_stories:2858381?p_id=498482323&ext_id=88s7f7&utm_source=instagram_stories", image: "https://images.meesho.com/images/products/498482323/n9htv_512.avif?width=512", price: "₹279" },
  { id: "M010", link: "https://www.meesho.com/af_invite/7000553:instagram_stories:2858413?p_id=500277745&ext_id=89uos1&utm_source=instagram_stories", image: "https://images.meesho.com/images/products/500277745/cqmx2_512.avif?width=512", price: "₹989" },
  { id: "M011", link: "https://www.meesho.com/af_invite/7000553:instagram_stories:2858437?p_id=497546894&ext_id=8885n2&utm_source=instagram_stories", image: "https://images.meesho.com/images/products/497546894/y13f7_512.avif?width=512", price: "₹362" },
  { id: "M012", link: "https://www.meesho.com/af_invite/7000553:instagram_stories:2858482?p_id=41176190&ext_id=oijr2&utm_source=instagram_stories", image: "https://images.meesho.com/images/products/41176190/mbqqr_512.avif?width=512", price: "₹603" }
];

export default function App() {
  const [products] = useState<Product[]>(INITIAL_PRODUCTS);
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [view, setView] = useState<'store' | 'admin'>('store');
  const [showAuthModal, setShowAuthModal] = useState<'login' | 'register' | null>(null);
  const [authReason, setAuthReason] = useState<string | null>(null);
  const [showClaimModal, setShowClaimModal] = useState<Product | 'manual' | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [claimSuccess, setClaimSuccess] = useState(false);

  // Auth State Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
        if (userDoc.exists()) {
          setIsAdmin(userDoc.data().role === 'admin' || currentUser.email === 'rdbms2019ce@gmail.com');
        } else if (currentUser.email === 'rdbms2019ce@gmail.com') {
          setIsAdmin(true);
        }
      } else {
        setIsAdmin(false);
        setView('store');
      }
      setLoading(false);
      if (currentUser) setAuthReason(null);
    });
    return () => unsubscribe();
  }, []);

  const handleGoogleSignIn = async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;
      
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      if (!userDoc.exists()) {
        const role = user.email === 'rdbms2019ce@gmail.com' ? 'admin' : 'user';
        await setDoc(doc(db, 'users', user.uid), {
          uid: user.uid,
          email: user.email,
          displayName: user.displayName || 'Anonymous',
          createdAt: serverTimestamp(),
          role: role
        });
        setIsAdmin(role === 'admin');
      } else {
        setIsAdmin(userDoc.data().role === 'admin' || user.email === 'rdbms2019ce@gmail.com');
      }
      setShowAuthModal(null);
      setAuthReason(null);
    } catch (error: any) {
      if (error.code === 'auth/network-request-failed') {
        setAuthError("Network error: Please check your internet connection or disable any ad-blockers/VPNs that might be blocking Google services.");
      } else {
        setAuthError(error.message);
      }
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
  };

  const handleClaimClick = (product: Product | 'manual') => {
    if (!user) {
      setAuthReason('Please login to claim your ₹20 cashback offer!');
      setShowAuthModal('login');
      return;
    }
    setShowClaimModal(product);
  };

  const handleBuyClick = async (product: Product) => {
    try {
      await addDoc(collection(db, 'orders'), {
        productId: product.id,
        productPrice: product.price,
        userId: user?.uid || 'anonymous',
        userEmail: user?.email || 'anonymous',
        timestamp: serverTimestamp()
      });
      window.open(product.link, '_blank');
    } catch (error) {
      console.error("Error recording order:", error);
      window.open(product.link, '_blank');
    }
  };

  if (view === 'admin' && isAdmin) {
    return <AdminDashboard onBack={() => setView('store')} />;
  }

  return (
    <div className="min-h-screen bg-bg-warm text-text-dark font-sans selection:bg-accent-gold/20">
      {/* Scrolling Banner */}
      <div className="bg-gradient-to-r from-amber-400 via-orange-400 to-amber-400 py-2.5 overflow-hidden whitespace-nowrap sticky top-0 z-50 shadow-md">
        <div className="inline-block animate-marquee font-bold text-white text-sm tracking-wider drop-shadow-sm">
          🎉 Rs 20/- discount on purchasing any product using the website link! 🎉 &nbsp;&nbsp;&nbsp;&nbsp;
          🎉 Rs 20/- discount on purchasing any product using the website link! 🎉 &nbsp;&nbsp;&nbsp;&nbsp;
          🎉 Rs 20/- discount on purchasing any product using the website link! 🎉 &nbsp;&nbsp;&nbsp;&nbsp;
          🎉 Rs 20/- discount on purchasing any product using the website link! 🎉 &nbsp;&nbsp;&nbsp;&nbsp;
        </div>
      </div>

      <header className="bg-white/80 backdrop-blur-md border-b border-border-warm py-6 px-6 md:px-10 sticky top-[44px] z-40 flex flex-col md:flex-row items-center justify-between gap-4 shadow-sm">
        <div className="text-center md:text-left">
          <motion.h1 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="text-2xl md:text-3xl font-serif font-bold text-primary-warm"
          >
            Ethnic Wear Collection
          </motion.h1>
          <p className="text-[13px] text-text-muted italic">
            Curated elegance for every occasion.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {loading ? (
            <div className="w-8 h-8 border-2 border-primary-warm border-t-transparent rounded-full animate-spin"></div>
          ) : user ? (
            <div className="flex items-center gap-4 bg-bg-warm px-4 py-2 rounded-full border border-border-warm shadow-inner">
              <div className="flex items-center gap-2">
                {user.photoURL ? (
                  <img src={user.photoURL} alt="User" className="w-8 h-8 rounded-full border border-white shadow-sm" />
                ) : (
                  <div className="w-8 h-8 bg-primary-warm text-white rounded-full flex items-center justify-center">
                    <User size={16} />
                  </div>
                )}
                <span className="text-sm font-medium hidden sm:inline">{user.displayName || user.email}</span>
              </div>
              {isAdmin && (
                <button 
                  onClick={() => setView('admin')}
                  className="p-2 text-primary-warm hover:bg-primary-warm/10 rounded-full transition-colors"
                  title="Admin Dashboard"
                >
                  <LayoutDashboard size={20} />
                </button>
              )}
              <button 
                onClick={handleLogout}
                className="text-red-500 hover:text-red-600 transition-colors p-1"
                title="Logout"
              >
                <LogOut size={20} />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button 
                onClick={() => {
                  setAuthReason(null);
                  setShowAuthModal('login');
                }}
                className="px-6 py-2 rounded-full font-semibold text-sm transition-all bg-white border-2 border-primary-warm text-primary-warm hover:bg-primary-warm hover:text-white active:scale-95 shadow-sm"
              >
                Login
              </button>
              <button 
                onClick={() => {
                  setAuthReason(null);
                  setShowAuthModal('register');
                }}
                className="px-6 py-2 rounded-full font-semibold text-sm transition-all bg-gradient-to-r from-primary-warm to-orange-600 text-white hover:shadow-lg hover:scale-105 active:scale-95 shadow-md"
              >
                Register
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 md:px-10 py-12 pb-12">
        <div className="mb-12 bg-gradient-to-br from-primary-warm/5 to-orange-600/5 p-8 rounded-3xl border border-primary-warm/10 flex flex-col md:flex-row items-center gap-8 shadow-sm">
          <div className="bg-white p-4 rounded-2xl shadow-md rotate-3">
            <Gift size={48} className="text-orange-500" />
          </div>
          <div className="text-center md:text-left flex-1">
            <h2 className="text-2xl font-serif font-bold text-primary-warm mb-2">Special Cashback Offer!</h2>
            <p className="text-text-muted max-w-xl mb-4">
              Get an additional <span className="font-bold text-orange-600">₹20 cashback</span> on every purchase. Simply upload your purchase details below to claim your reward!
            </p>
            <button 
              onClick={() => handleClaimClick('manual')}
              className="px-8 py-3 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-xl font-bold shadow-lg hover:shadow-xl hover:scale-105 active:scale-95 transition-all flex items-center justify-center gap-2 w-full md:w-auto"
            >
              <Gift size={18} />
              Claim ₹20 Cashback Now
            </button>
          </div>
        </div>

        {products.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 md:gap-8">
            {products.map((product, index) => (
              <ProductCard key={index} product={product} index={index} onBuy={handleBuyClick} />
            ))}
          </div>
        ) : (
          <div className="py-24 text-center border border-border-warm bg-white rounded-3xl shadow-sm">
            <ShoppingBag size={48} className="mx-auto text-border-warm mb-4" />
            <p className="text-text-muted font-medium">No products available at the moment.</p>
          </div>
        )}
      </main>

      <section className="max-w-4xl mx-auto px-6 md:px-10 pb-16 text-center">
        <div className="p-8 bg-white/50 border border-border-warm rounded-3xl shadow-sm backdrop-blur-sm">
          <p className="text-[11px] text-text-muted leading-relaxed uppercase tracking-widest font-medium">
            Affiliate Disclosure: This website is a curated collection of products from Meesho. 
            When you click on links to various merchants on this site and make a purchase, 
            this can result in this site earning a commission. Affiliate programs and 
            affiliations include, but are not limited to, the Meesho Affiliate Program.
          </p>
        </div>
      </section>

      <footer className="bg-text-dark text-bg-warm py-12 text-center border-t border-white/10">
        <div className="max-w-7xl mx-auto px-6">
          <h2 className="font-serif text-xl font-bold mb-4">Meesho Ethnic Wear</h2>
          <p className="text-xs opacity-60 tracking-widest uppercase mb-8">© 2024 Meesho Ethnic Collection • All Rights Reserved</p>
          <div className="flex justify-center gap-6 opacity-40">
            <div className="w-8 h-8 rounded-full border border-white"></div>
            <div className="w-8 h-8 rounded-full border border-white"></div>
            <div className="w-8 h-8 rounded-full border border-white"></div>
          </div>
        </div>
      </footer>

      {/* Auth Modal */}
      <AnimatePresence>
        {showAuthModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                setShowAuthModal(null);
                setAuthReason(null);
              }}
              className="absolute inset-0 bg-text-dark/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden border border-border-warm"
            >
              <div className="p-8">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-2xl font-serif font-bold text-primary-warm">
                    {showAuthModal === 'login' ? 'Welcome Back' : 'Create Account'}
                  </h2>
                  <button onClick={() => {
                    setShowAuthModal(null);
                    setAuthReason(null);
                  }} className="text-text-muted hover:text-text-dark transition-colors">
                    <X size={24} />
                  </button>
                </div>

                {authReason && (
                  <div className="mb-6 p-4 bg-orange-50 border border-orange-100 text-orange-700 rounded-xl flex items-center gap-3 text-sm font-medium">
                    <Gift size={20} className="text-orange-500 shrink-0" />
                    {authReason}
                  </div>
                )}

                {authError && (
                  <div className="mb-6 p-4 bg-red-50 border border-red-100 text-red-600 rounded-xl flex items-center gap-2 text-sm">
                    <AlertCircle size={16} />
                    {authError}
                  </div>
                )}

                <AuthForm 
                  type={showAuthModal} 
                  onSuccess={() => {
                    setShowAuthModal(null);
                    setAuthReason(null);
                  }} 
                  onError={setAuthError} 
                />

                <div className="relative my-8">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-border-warm"></div>
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-white px-4 text-text-muted tracking-widest">Or continue with</span>
                  </div>
                </div>

                <button 
                  onClick={handleGoogleSignIn}
                  className="w-full flex items-center justify-center gap-3 py-3 border-2 border-border-warm rounded-xl font-semibold text-text-dark hover:bg-bg-warm transition-all active:scale-[0.98]"
                >
                  <Chrome size={20} className="text-red-500" />
                  Google
                </button>

                <p className="mt-8 text-center text-sm text-text-muted">
                  {showAuthModal === 'login' ? "Don't have an account?" : "Already have an account?"}{' '}
                  <button 
                    onClick={() => setShowAuthModal(showAuthModal === 'login' ? 'register' : 'login')}
                    className="text-primary-warm font-bold hover:underline"
                  >
                    {showAuthModal === 'login' ? 'Register Now' : 'Login Here'}
                  </button>
                </p>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Claim Modal */}
      <AnimatePresence>
        {showClaimModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                if (!claimSuccess) setShowClaimModal(null);
              }}
              className="absolute inset-0 bg-text-dark/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden border border-border-warm"
            >
              <div className="p-8">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-2xl font-serif font-bold text-primary-warm">
                    {claimSuccess ? 'Success!' : 'Claim ₹20 Cashback'}
                  </h2>
                  <button onClick={() => {
                    setShowClaimModal(null);
                    setClaimSuccess(false);
                  }} className="text-text-muted hover:text-text-dark transition-colors">
                    <X size={24} />
                  </button>
                </div>

                {claimSuccess ? (
                  <div className="text-center py-8">
                    <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6">
                      <CheckCircle2 size={48} />
                    </div>
                    <h3 className="text-xl font-bold text-text-dark mb-2">Claim Submitted!</h3>
                    <p className="text-text-muted mb-8">
                      Your cashback claim has been received. We will verify your purchase and process the cashback to your WhatsApp number soon.
                    </p>
                    <button 
                      onClick={() => {
                        setShowClaimModal(null);
                        setClaimSuccess(false);
                      }}
                      className="px-8 py-3 bg-primary-warm text-white rounded-xl font-bold shadow-lg hover:shadow-xl transition-all"
                    >
                      Awesome!
                    </button>
                  </div>
                ) : (
                  <CashbackForm 
                    product={showClaimModal === 'manual' ? null : showClaimModal} 
                    user={user!} 
                    onSuccess={() => setClaimSuccess(true)} 
                  />
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <style>{`
        @keyframes marquee {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        .animate-marquee {
          display: inline-block;
          animation: marquee 30s linear infinite;
        }
      `}</style>
    </div>
  );
}

function CashbackForm({ product, user, onSuccess }: { product: Product | null, user: FirebaseUser, onSuccess: () => void }) {
  const [whatsapp, setWhatsapp] = useState('');
  const [productId, setProductId] = useState(product?.id || '');
  const [productPrice, setProductPrice] = useState(product?.price || '');
  const [image, setImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 1024 * 1024) { // 1MB limit for Base64 storage
        setError("Image size must be less than 1MB");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(reader.result as string);
        setError(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!whatsapp.match(/^\+?[0-9]{10,15}$/)) {
      setError("Please enter a valid WhatsApp number (10-15 digits)");
      return;
    }
    if (!image) {
      setError("Please upload a product image/screenshot");
      return;
    }
    if (!productId.trim()) {
      setError("Product ID is required");
      return;
    }
    if (!productPrice.trim()) {
      setError("Product Price is required");
      return;
    }

    setLoading(true);
    try {
      await addDoc(collection(db, 'cashback_claims'), {
        userId: user.uid,
        productId: productId,
        productPrice: productPrice,
        productImage: image,
        whatsappNumber: whatsapp,
        status: 'pending',
        createdAt: serverTimestamp()
      });
      onSuccess();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1">
          <label className="text-xs font-bold text-text-muted uppercase tracking-wider px-1">Product ID</label>
          <div className="relative">
            <Hash className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted" size={18} />
            <input 
              type="text" 
              required 
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              placeholder="e.g. M001"
              className="w-full pl-12 pr-4 py-3 bg-bg-warm border-2 border-transparent focus:border-primary-warm rounded-xl outline-none transition-all"
            />
          </div>
        </div>
        <div className="space-y-1">
          <label className="text-xs font-bold text-text-muted uppercase tracking-wider px-1">Product Price</label>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted font-bold">₹</span>
            <input 
              type="text" 
              required 
              value={productPrice}
              onChange={(e) => setProductPrice(e.target.value)}
              placeholder="e.g. 422"
              className="w-full pl-12 pr-4 py-3 bg-bg-warm border-2 border-transparent focus:border-primary-warm rounded-xl outline-none transition-all"
            />
          </div>
        </div>
      </div>

      <div className="space-y-1">
        <label className="text-xs font-bold text-text-muted uppercase tracking-wider px-1">WhatsApp Number</label>
        <div className="relative">
          <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted" size={18} />
          <input 
            type="tel" 
            required 
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value)}
            placeholder="e.g. +919876543210"
            className="w-full pl-12 pr-4 py-3 bg-bg-warm border-2 border-transparent focus:border-primary-warm rounded-xl outline-none transition-all"
          />
        </div>
      </div>

      <div className="space-y-1">
        <label className="text-xs font-bold text-text-muted uppercase tracking-wider px-1">Product Image (file upload)</label>
        <div className="relative">
          <input 
            type="file" 
            accept="image/*"
            onChange={handleFileChange}
            className="hidden" 
            id="image-upload"
          />
          <label 
            htmlFor="image-upload"
            className="w-full flex flex-col items-center justify-center gap-3 py-6 border-2 border-dashed border-border-warm rounded-2xl cursor-pointer hover:bg-bg-warm transition-all group"
          >
            {image ? (
              <div className="relative w-full h-32 px-4">
                <img src={image} alt="Preview" className="w-full h-full object-contain rounded-lg" />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded-lg">
                  <p className="text-white text-xs font-bold">Change Image</p>
                </div>
              </div>
            ) : (
              <>
                <div className="p-3 bg-primary-warm/10 text-primary-warm rounded-full">
                  <ImageIcon size={24} />
                </div>
                <p className="text-sm font-medium text-text-muted">Click to upload product image</p>
                <p className="text-[10px] text-text-muted/60 uppercase tracking-widest">Max 1MB • JPG, PNG</p>
              </>
            )}
          </label>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-100 text-red-600 rounded-xl flex items-center gap-2 text-sm">
          <AlertCircle size={16} />
          {error}
        </div>
      )}

      <button 
        type="submit" 
        disabled={loading}
        className="w-full py-4 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-xl font-bold shadow-lg hover:shadow-xl hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50 disabled:scale-100"
      >
        {loading ? 'Submitting...' : 'Submit Claim'}
      </button>
    </form>
  );
}

function AuthForm({ type, onSuccess, onError }: { type: 'login' | 'register', onSuccess: () => void, onError: (err: string) => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (type === 'register') {
        const result = await createUserWithEmailAndPassword(auth, email, password);
        await setDoc(doc(db, 'users', result.user.uid), {
          uid: result.user.uid,
          email: email,
          displayName: displayName,
          createdAt: serverTimestamp(),
          role: 'user'
        });
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
      onSuccess();
    } catch (error: any) {
      if (error.code === 'auth/network-request-failed') {
        onError("Network error: Please check your internet connection or disable any ad-blockers/VPNs.");
      } else {
        onError(error.message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {type === 'register' && (
        <div className="space-y-1">
          <label className="text-xs font-bold text-text-muted uppercase tracking-wider px-1">Full Name</label>
          <div className="relative">
            <User className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted" size={18} />
            <input 
              type="text" 
              required 
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="John Doe"
              className="w-full pl-12 pr-4 py-3 bg-bg-warm border-2 border-transparent focus:border-primary-warm rounded-xl outline-none transition-all"
            />
          </div>
        </div>
      )}
      <div className="space-y-1">
        <label className="text-xs font-bold text-text-muted uppercase tracking-wider px-1">Email Address</label>
        <div className="relative">
          <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted" size={18} />
          <input 
            type="email" 
            required 
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="email@example.com"
            className="w-full pl-12 pr-4 py-3 bg-bg-warm border-2 border-transparent focus:border-primary-warm rounded-xl outline-none transition-all"
          />
        </div>
      </div>
      <div className="space-y-1">
        <label className="text-xs font-bold text-text-muted uppercase tracking-wider px-1">Password</label>
        <div className="relative">
          <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted" size={18} />
          <input 
            type="password" 
            required 
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full pl-12 pr-4 py-3 bg-bg-warm border-2 border-transparent focus:border-primary-warm rounded-xl outline-none transition-all"
          />
        </div>
      </div>
      <button 
        type="submit" 
        disabled={loading}
        className="w-full py-4 bg-gradient-to-r from-primary-warm to-orange-600 text-white rounded-xl font-bold shadow-lg hover:shadow-xl hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50 disabled:scale-100 mt-4"
      >
        {loading ? 'Processing...' : type === 'login' ? 'Login' : 'Create Account'}
      </button>
    </form>
  );
}

const ProductCard: React.FC<ProductCardProps> = ({ product, index, onBuy }) => {
  const [imgSrc, setImgSrc] = useState(product.image);
  const fallbackImg = "https://picsum.photos/seed/ethnic/400/600?blur=2";

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.03 }}
      className="product-card bg-white rounded-2xl overflow-hidden shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-[0_8px_30px_rgb(0,0,0,0.12)] transition-all duration-500 border border-border-warm flex flex-col group"
    >
      <div className="h-[180px] bg-bg-warm flex items-center justify-center overflow-hidden relative">
        <img
          src={imgSrc}
          alt="Product"
          referrerPolicy="no-referrer"
          onError={() => setImgSrc(fallbackImg)}
          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
        <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-sm px-2 py-1 rounded-lg border border-border-warm shadow-sm">
          <p className="text-[10px] font-bold text-primary-warm tracking-tighter">ID: {product.id}</p>
        </div>
      </div>
      
      <div className="p-4 text-center flex flex-col justify-between flex-1">
        <div className="price font-bold text-primary-warm text-xl mb-4 drop-shadow-sm">
          {product.price}
        </div>
        
        <div className="space-y-2">
          <button
            onClick={() => onBuy(product)}
            className="w-full bg-gradient-to-r from-primary-warm to-orange-600 text-white py-2.5 rounded-xl font-bold text-[13px] hover:shadow-lg hover:scale-[1.02] active:scale-95 transition-all text-center flex items-center justify-center gap-2"
          >
            Buy on Meesho
            <ExternalLink size={14} />
          </button>
        </div>
      </div>
    </motion.div>
  );
};

function AdminDashboard({ onBack }: { onBack: () => void }) {
  const [users, setUsers] = useState<any[]>([]);
  const [claims, setClaims] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'stats' | 'users' | 'claims'>('stats');

  useEffect(() => {
    const unsubUsers = onSnapshot(query(collection(db, 'users'), orderBy('createdAt', 'desc')), (snap) => {
      setUsers(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    const unsubClaims = onSnapshot(query(collection(db, 'cashback_claims'), orderBy('createdAt', 'desc')), (snap) => {
      setClaims(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    const unsubOrders = onSnapshot(collection(db, 'orders'), (snap) => {
      setOrders(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    });

    return () => {
      unsubUsers();
      unsubClaims();
      unsubOrders();
    };
  }, []);

  const updateClaimStatus = async (id: string, status: string) => {
    try {
      await updateDoc(doc(db, 'cashback_claims', id), { status });
    } catch (error) {
      console.error("Error updating claim:", error);
    }
  };

  const deleteClaim = async (id: string) => {
    if (window.confirm("Are you sure you want to delete this claim?")) {
      try {
        await deleteDoc(doc(db, 'cashback_claims', id));
      } catch (error) {
        console.error("Error deleting claim:", error);
      }
    }
  };

  const getOrderCount = (productId: string) => {
    return orders.filter(o => o.productId === productId).length;
  };

  return (
    <div className="min-h-screen bg-bg-warm font-sans">
      <header className="bg-white border-b border-border-warm py-4 px-6 sticky top-0 z-50 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-4">
          <button onClick={onBack} className="p-2 hover:bg-bg-warm rounded-full transition-colors text-text-muted">
            <ArrowLeft size={20} />
          </button>
          <h1 className="text-xl font-serif font-bold text-primary-warm">Admin Dashboard</h1>
        </div>
        <div className="flex bg-bg-warm p-1 rounded-xl border border-border-warm">
          <button 
            onClick={() => setActiveTab('stats')}
            className={`px-4 py-1.5 rounded-lg text-sm font-bold transition-all ${activeTab === 'stats' ? 'bg-white text-primary-warm shadow-sm' : 'text-text-muted hover:text-text-dark'}`}
          >
            Stats
          </button>
          <button 
            onClick={() => setActiveTab('users')}
            className={`px-4 py-1.5 rounded-lg text-sm font-bold transition-all ${activeTab === 'users' ? 'bg-white text-primary-warm shadow-sm' : 'text-text-muted hover:text-text-dark'}`}
          >
            Users
          </button>
          <button 
            onClick={() => setActiveTab('claims')}
            className={`px-4 py-1.5 rounded-lg text-sm font-bold transition-all ${activeTab === 'claims' ? 'bg-white text-primary-warm shadow-sm' : 'text-text-muted hover:text-text-dark'}`}
          >
            Claims
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6">
        {loading ? (
          <div className="flex items-center justify-center py-24">
            <div className="w-12 h-12 border-4 border-primary-warm border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            {activeTab === 'stats' && (
              <div className="space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="bg-white p-6 rounded-3xl border border-border-warm shadow-sm">
                    <div className="flex items-center gap-4 mb-4">
                      <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl"><Users size={24} /></div>
                      <h3 className="font-bold text-text-muted uppercase text-xs tracking-widest">Total Users</h3>
                    </div>
                    <p className="text-4xl font-serif font-bold text-text-dark">{users.length}</p>
                  </div>
                  <div className="bg-white p-6 rounded-3xl border border-border-warm shadow-sm">
                    <div className="flex items-center gap-4 mb-4">
                      <div className="p-3 bg-green-50 text-green-600 rounded-2xl"><ShoppingCart size={24} /></div>
                      <h3 className="font-bold text-text-muted uppercase text-xs tracking-widest">Total Orders</h3>
                    </div>
                    <p className="text-4xl font-serif font-bold text-text-dark">{orders.length}</p>
                  </div>
                  <div className="bg-white p-6 rounded-3xl border border-border-warm shadow-sm">
                    <div className="flex items-center gap-4 mb-4">
                      <div className="p-3 bg-orange-50 text-orange-600 rounded-2xl"><Gift size={24} /></div>
                      <h3 className="font-bold text-text-muted uppercase text-xs tracking-widest">Cashback Claims</h3>
                    </div>
                    <p className="text-4xl font-serif font-bold text-text-dark">{claims.length}</p>
                  </div>
                </div>

                <div className="bg-white rounded-3xl border border-border-warm shadow-sm overflow-hidden">
                  <div className="p-6 border-b border-border-warm">
                    <h3 className="font-serif font-bold text-lg">Product Performance (Clicks)</h3>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-bg-warm">
                          <th className="p-4 text-xs font-bold uppercase text-text-muted tracking-widest">Product ID</th>
                          <th className="p-4 text-xs font-bold uppercase text-text-muted tracking-widest">Price</th>
                          <th className="p-4 text-xs font-bold uppercase text-text-muted tracking-widest">Total Clicks</th>
                          <th className="p-4 text-xs font-bold uppercase text-text-muted tracking-widest">Conversion Rate</th>
                        </tr>
                      </thead>
                      <tbody>
                        {INITIAL_PRODUCTS.map(p => {
                          const count = getOrderCount(p.id);
                          const claimCount = claims.filter(c => c.productId === p.id).length;
                          return (
                            <tr key={p.id} className="border-b border-border-warm hover:bg-bg-warm/50 transition-colors">
                              <td className="p-4 font-bold text-primary-warm">{p.id}</td>
                              <td className="p-4 text-text-muted">{p.price}</td>
                              <td className="p-4 font-bold">{count}</td>
                              <td className="p-4">
                                <div className="flex items-center gap-2">
                                  <div className="flex-1 h-2 bg-bg-warm rounded-full overflow-hidden">
                                    <div 
                                      className="h-full bg-green-500" 
                                      style={{ width: `${count > 0 ? (claimCount / count) * 100 : 0}%` }}
                                    />
                                  </div>
                                  <span className="text-xs font-bold text-text-muted">
                                    {count > 0 ? ((claimCount / count) * 100).toFixed(1) : 0}%
                                  </span>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'users' && (
              <div className="bg-white rounded-3xl border border-border-warm shadow-sm overflow-hidden">
                <div className="p-6 border-b border-border-warm">
                  <h3 className="font-serif font-bold text-lg">Registered Users</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-bg-warm">
                        <th className="p-4 text-xs font-bold uppercase text-text-muted tracking-widest">Name</th>
                        <th className="p-4 text-xs font-bold uppercase text-text-muted tracking-widest">Email</th>
                        <th className="p-4 text-xs font-bold uppercase text-text-muted tracking-widest">Role</th>
                        <th className="p-4 text-xs font-bold uppercase text-text-muted tracking-widest">Joined</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map(u => (
                        <tr key={u.id} className="border-b border-border-warm hover:bg-bg-warm/50 transition-colors">
                          <td className="p-4 font-bold">{u.displayName}</td>
                          <td className="p-4 text-text-muted">{u.email}</td>
                          <td className="p-4">
                            <span className={`px-2 py-1 rounded-lg text-[10px] font-bold uppercase tracking-widest ${u.role === 'admin' ? 'bg-purple-100 text-purple-600' : 'bg-blue-100 text-blue-600'}`}>
                              {u.role}
                            </span>
                          </td>
                          <td className="p-4 text-text-muted text-sm">
                            {u.createdAt?.toDate().toLocaleDateString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === 'claims' && (
              <div className="space-y-6">
                <div className="bg-white rounded-3xl border border-border-warm shadow-sm overflow-hidden">
                  <div className="p-6 border-b border-border-warm">
                    <h3 className="font-serif font-bold text-lg">Cashback Claims</h3>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-bg-warm">
                          <th className="p-4 text-xs font-bold uppercase text-text-muted tracking-widest">Product</th>
                          <th className="p-4 text-xs font-bold uppercase text-text-muted tracking-widest">WhatsApp</th>
                          <th className="p-4 text-xs font-bold uppercase text-text-muted tracking-widest">Status</th>
                          <th className="p-4 text-xs font-bold uppercase text-text-muted tracking-widest">Image</th>
                          <th className="p-4 text-xs font-bold uppercase text-text-muted tracking-widest">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {claims.map(c => (
                          <tr key={c.id} className="border-b border-border-warm hover:bg-bg-warm/50 transition-colors">
                            <td className="p-4">
                              <p className="font-bold text-primary-warm">{c.productId}</p>
                              <p className="text-xs text-text-muted">₹{c.productPrice}</p>
                            </td>
                            <td className="p-4 font-medium">{c.whatsappNumber}</td>
                            <td className="p-4">
                              <select 
                                value={c.status}
                                onChange={(e) => updateClaimStatus(c.id, e.target.value)}
                                className={`px-2 py-1 rounded-lg text-[10px] font-bold uppercase tracking-widest outline-none border-none cursor-pointer ${
                                  c.status === 'pending' ? 'bg-orange-100 text-orange-600' : 
                                  c.status === 'approved' ? 'bg-green-100 text-green-600' : 
                                  'bg-red-100 text-red-600'
                                }`}
                              >
                                <option value="pending">Pending</option>
                                <option value="approved">Approved</option>
                                <option value="rejected">Rejected</option>
                              </select>
                            </td>
                            <td className="p-4">
                              <button 
                                onClick={() => window.open(c.productImage, '_blank')}
                                className="p-2 text-blue-500 hover:bg-blue-50 rounded-lg transition-colors"
                                title="View Image"
                              >
                                <Eye size={18} />
                              </button>
                            </td>
                            <td className="p-4">
                              <button 
                                onClick={() => deleteClaim(c.id)}
                                className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                                title="Delete Claim"
                              >
                                <Trash2 size={18} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </main>
    </div>
  );
}
