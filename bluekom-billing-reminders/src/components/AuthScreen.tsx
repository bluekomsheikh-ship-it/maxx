import React, { useState } from 'react';
import { 
  signInWithEmailAndPassword, 
  signOut 
} from 'firebase/auth';
import { auth, registerUser, UserProfile } from '../lib/firebase';
import { Wifi, Phone, Mail, Lock, User, ArrowRight, Eye, EyeOff, CheckCircle2, ShieldAlert, AlertCircle, Database, ArrowUpRight } from 'lucide-react';

interface AuthScreenProps {
  onAuthSuccess: (userProfile: UserProfile) => void;
}

export default function AuthScreen({ onAuthSuccess }: AuthScreenProps) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showFirebaseGuide, setShowFirebaseGuide] = useState(false);

  const validatePhone = (p: string) => {
    const clean = p.replace(/\D/g, '');
    return clean.length >= 7;
  };

  const handleContinueOffline = () => {
    // Attempt to read previously saved sandbox profile
    const savedLocal = localStorage.getItem('bluekom_last_active_local_profile_std');
    if (savedLocal) {
      try {
        const parsed = JSON.parse(savedLocal) as UserProfile;
        onAuthSuccess(parsed);
        return;
      } catch (_) {}
    }

    const fallbackName = name.trim() || 'Macaamiil Tijaabo ah';
    const fallbackPhone = phone.trim() || '+252659051000';
    const fallbackEmail = email.trim() || 'demo@bluekom.com';

    let formattedPhone = fallbackPhone;
    if (!formattedPhone.startsWith('+')) {
      const digits = formattedPhone.replace(/\D/g, '');
      if (digits.startsWith('0')) {
        formattedPhone = '+252' + digits.substring(1);
      } else if (digits.startsWith('252')) {
        formattedPhone = '+' + digits;
      } else {
        formattedPhone = '+252' + digits;
      }
    }

    const localProfile: UserProfile = {
      uid: 'local-tester-std', // Stable persistent offline ID
      name: fallbackName,
      phone: formattedPhone,
      email: fallbackEmail,
      createdAt: new Date().toISOString()
    };

    localStorage.setItem('bluekom_last_active_local_profile_std', JSON.stringify(localProfile));
    localStorage.setItem(`local_profile_local-tester-std`, JSON.stringify(localProfile));
    onAuthSuccess(localProfile);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    setShowFirebaseGuide(false);

    try {
      if (isSignUp) {
        if (!name.trim()) throw new Error('Fadlan geli magacaaga oo buuxa.');
        if (!phone.trim() || !validatePhone(phone)) throw new Error('Fadlan geli nambar telefoon oo sax ah (ugu yaraan 7 god).');
        if (password.length < 6) throw new Error('Furaha sirta ah (Password) waa inuu ka koobnaadaa ugu yaran 6 xaraf.');

        let formattedPhone = phone.trim();
        if (!formattedPhone.startsWith('+')) {
          const digits = formattedPhone.replace(/\D/g, '');
          if (digits.startsWith('0')) {
            formattedPhone = '+252' + digits.substring(1);
          } else if (digits.startsWith('252')) {
            formattedPhone = '+' + digits;
          } else {
            formattedPhone = '+252' + digits;
          }
        }

        const { profile } = await registerUser(email.trim(), password, name.trim(), formattedPhone);
        onAuthSuccess(profile);
      } else {
        const userCredential = await signInWithEmailAndPassword(auth, email.trim(), password);
        setLoading(false);
      }
    } catch (err: any) {
      console.error(err);
      let SomaliError = err.message;
      if (err.code === 'auth/email-already-in-use') {
        SomaliError = 'Email-kan hore ayaa loo isticmaalay. Fadlan is-diwaangeli adoo isticmaalaya email kale.';
      } else if (err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        SomaliError = 'Email-ka ama furaha sirta ah (Password) ee aad gelisay ma saxna.';
      } else if (err.code === 'auth/invalid-email') {
        SomaliError = 'Email-ka aad gelisay qaabkiisu ma saxna.';
      } else if (err.code === 'auth/weak-password') {
        SomaliError = 'Furaha sirta ah (Password) waa inuu ka koobnaadaa ugu yaran 6 xaraf.';
      } else if (err.code === 'auth/user-not-found') {
        SomaliError = 'Ma jiro isticmaale leh email-kan. Fadlan is-diwaangeli marka hore.';
      } else if (err.code === 'auth/operation-not-allowed' || err.message?.includes('operation-not-allowed')) {
        SomaliError = 'Xog-kaydiyaha Email/Password-ka wali kama shidna Firebase-kaaga. Fadlan daar sign-in provider-ka si aad u kaydiso xogtaada daruuriga ah.';
        setShowFirebaseGuide(true);
      }
      setError(SomaliError);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        {/* Brand identity icon */}
        <div className="flex justify-center">
          <div className="relative bg-gradient-to-tr from-blue-600 to-blue-500 p-4 rounded-2xl shadow-xl shadow-blue-500/20">
            <Wifi className="w-10 h-10 text-white stroke-[2.5]" />
            <div className="absolute -bottom-1 -right-1 bg-emerald-500 w-4.5 h-4.5 rounded-full ring-4 ring-white" />
          </div>
        </div>
        
        <h2 className="mt-6 text-center text-3xl font-extrabold tracking-tight text-slate-900 font-display">
          BLUEKOM BILLING
        </h2>
        <p className="mt-2 text-center text-xs text-slate-500 max-w-sm mx-auto animate-pulse">
          Maaree macaamiishaada internet-ka ee Somaliland oo u dir fariimaha biilasha qaab casri ah.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow-xl border border-slate-100 rounded-2xl sm:px-10">
          
          <div className="mb-6 flex bg-slate-100 p-1 rounded-xl">
            <button
              id="auth-tab-signin"
              onClick={() => {
                setIsSignUp(false);
                setError('');
                setShowFirebaseGuide(false);
              }}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                !isSignUp 
                  ? 'bg-white text-slate-900 shadow-sm font-extrabold' 
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Soo Gal (Sign In)
            </button>
            <button
              id="auth-tab-signup"
              onClick={() => {
                setIsSignUp(true);
                setError('');
                setShowFirebaseGuide(false);
              }}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                isSignUp 
                  ? 'bg-white text-slate-900 shadow-sm font-extrabold' 
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Samey User (Sign Up)
            </button>
          </div>

          {error && (
            <div className="mb-4 bg-rose-50 border border-rose-200 rounded-xl p-3 flex items-start gap-2.5 animate-fade-in text-rose-800">
              <ShieldAlert className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
              <div className="text-xs font-semibold leading-relaxed flex-1">
                <p>{error}</p>
              </div>
            </div>
          )}

          {showFirebaseGuide && (
            <div className="mb-5 bg-gradient-to-b from-blue-50 to-indigo-50 border border-blue-200 rounded-2xl p-4 animate-fade-in text-slate-700 text-xs leading-relaxed space-y-3 shadow-sm">
              <div className="flex items-center gap-2 font-bold text-blue-800">
                <Database className="w-4 h-4 text-blue-600" />
                <span>Sidee loo shidaa Firebase-ka? (3 Tallaabo)</span>
              </div>
              <ol className="list-decimal list-inside space-y-2 text-slate-650 font-medium pl-1">
                <li>Geli Koonsolka: <a href="https://console.firebase.google.com/" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline inline-flex items-center font-bold">Firebase Console <ArrowUpRight className="w-3 h-3" /></a></li>
                <li>Dooro Project-ka <strong>gen-lang-client-0884882788</strong></li>
                <li>Guji <strong>Build → Authentication → Sign-in method</strong>, dooro <strong>Email/Password</strong>, dabadeed daar (Enable) oo Save dheh!</li>
              </ol>

              <div className="pt-2 border-t border-blue-200/50 flex flex-col gap-2">
                <p className="font-semibold text-[10.5px] text-indigo-600">
                  Mise ma doonaysaa inaad tijaabiso barnaamijka adoo isticmaalaya xogta kombuyuutarkaaga (LocalStorage) oo aan u baahnayn Firebase?
                </p>
                <button
                  type="button"
                  onClick={handleContinueOffline}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded-xl py-2 px-3 font-extrabold text-xs transition-all shadow-sm flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Sii Soco adigoo isticmaalaya Local Mode!
                </button>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {isSignUp && (
              <>
                <div>
                  <label htmlFor="auth-name" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Magacaaga (Full Name)
                  </label>
                  <div className="relative rounded-xl shadow-sm">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <User className="h-4 w-4 text-slate-400" />
                    </div>
                    <input
                      id="auth-name"
                      type="text"
                      required
                      placeholder="Tusaale: Axmed Cali"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="block w-full pl-10 pr-3 py-2 border border-slate-200 rounded-xl text-neutral-800 text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all bg-slate-50/50"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="auth-phone" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Telefoonkaaga (Phone Number)
                  </label>
                  <div className="relative rounded-xl shadow-sm">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Phone className="h-4 w-4 text-slate-400" />
                    </div>
                    <input
                      id="auth-phone"
                      type="tel"
                      required
                      placeholder="Tusaale: 659001300 ama 634451234"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="block w-full pl-10 pr-3 py-2 border border-slate-200 rounded-xl text-neutral-800 text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all bg-slate-50/50"
                    />
                  </div>
                  <p className="mt-1 text-[10px] text-slate-400 font-medium">
                    Nambarkani wuxuu ka muuqan doonaa boggaaga guriga (User Profile).
                  </p>
                </div>
              </>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                E-mail Address
              </label>
              <div className="relative rounded-xl shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Mail className="h-4 w-4 text-slate-400" />
                </div>
                <input
                  id="auth-email"
                  type="email"
                  required
                  placeholder="amaah@bluekom.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="block w-full pl-10 pr-3 py-2 border border-slate-200 rounded-xl text-neutral-800 text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all bg-slate-50/50"
                />
              </div>
            </div>

            <div>
              <label htmlFor="auth-password" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Furaha Sirta (Password)
              </label>
              <div className="relative rounded-xl shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-4 w-4 text-slate-400" />
                </div>
                <input
                  id="auth-password"
                  type={showPassword ? "text" : "password"}
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="block w-full pl-10 pr-10 py-2 border border-slate-200 rounded-xl text-neutral-800 text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all bg-slate-50/50"
                />
                <button
                  type="button"
                  id="auth-toggle-password"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                id="auth-submit-button"
                disabled={loading}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs transition-all shadow-md shadow-blue-500/10 cursor-pointer flex items-center justify-center gap-2 disabled:bg-slate-300 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <span>{isSignUp ? 'Abuur Ekoon (Sign Up)' : 'Kala soco Halkan (Sign In)'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Fallback button to keep app completely usable without errors */}
          {!showFirebaseGuide && (
            <div className="mt-4 pt-4 border-t border-slate-100 flex justify-center">
              <button
                id="auth-bypass-local"
                type="button"
                onClick={handleContinueOffline}
                className="text-[11px] font-bold text-slate-500 hover:text-blue-600 cursor-pointer flex items-center gap-1.5 transition-all"
              >
                <span>Sii soco adoo isticmaalaya Akoon-Tijaabo ah (Local Sandbox Mode)</span>
              </button>
            </div>
          )}

          <div className="mt-6 border-t border-slate-100 pt-5 text-center">
            <span className="text-xs text-slate-500">
              {isSignUp ? 'Horey ma u lahayd Ekoon?' : 'Ekoon ma haysatid?'}
            </span>{' '}
            <button
              id="auth-toggle-screen"
              type="button"
              onClick={() => {
                setIsSignUp(!isSignUp);
                setError('');
                setShowFirebaseGuide(false);
              }}
              className="text-xs font-bold text-blue-600 hover:underline cursor-pointer"
            >
              {isSignUp ? 'Soo gal halkan' : 'Is-diiwaangeli hadda'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
