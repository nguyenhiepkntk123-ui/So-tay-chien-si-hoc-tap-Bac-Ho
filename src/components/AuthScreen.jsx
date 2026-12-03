import { useState, useEffect, useMemo } from 'react';
import {
  LogIn,
  UserPlus,
  User,
  Lock,
  Building2,
  Award,
  Loader2,
  CheckCircle2,
  XCircle,
  Eye,
  EyeOff,
} from 'lucide-react';
import { api } from '../services/api';

export function AuthScreen({ onLogin, onRegister }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState('');
  const [rank, setRank] = useState('Binh nhất');
  const [unit, setUnit] = useState('Tiểu đội 1 - Đại đội 2');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Live username availability check during registration
  const [usernameStatus, setUsernameStatus] = useState('idle'); // 'idle' | 'checking' | 'available' | 'taken' | 'invalid'

  useEffect(() => {
    if (mode !== 'register') {
      setUsernameStatus('idle');
      return;
    }

    const raw = username;
    if (!raw) {
      setUsernameStatus('idle');
      return;
    }

    if (/\s/.test(raw) || !/^[a-zA-Z0-9._-]{3,24}$/.test(raw)) {
      setUsernameStatus('invalid');
      return;
    }

    setUsernameStatus('checking');
    const timer = setTimeout(async () => {
      try {
        const res = await api.checkUsername(raw);
        if (!res.validFormat) {
          setUsernameStatus('invalid');
        } else {
          setUsernameStatus(res.available ? 'available' : 'taken');
        }
      } catch {
        setUsernameStatus('idle');
      }
    }, 320);

    return () => clearTimeout(timer);
  }, [username, mode]);

  const passwordChecks = useMemo(() => {
    return {
      minLength: password.length >= 8,
      hasUpper: /[A-Z]/.test(password),
      hasSpecial: /[^A-Za-z0-9\s]/.test(password),
      noSpaces: password.length > 0 && !/\s/.test(password),
    };
  }, [password]);

  const isPasswordStrong =
    passwordChecks.minLength &&
    passwordChecks.hasUpper &&
    passwordChecks.hasSpecial &&
    passwordChecks.noSpaces;

  const isUsernameValidForRegister =
    username.length >= 3 &&
    !/\s/.test(username) &&
    /^[a-zA-Z0-9._-]{3,24}$/.test(username) &&
    usernameStatus !== 'taken';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (mode === 'register') {
      if (/\s/.test(username) || !/^[a-zA-Z0-9._-]{3,24}$/.test(username)) {
        setError('Tên đăng nhập dài 3–24 ký tự không dấu và không chứa dấu cách.');
        return;
      }
      if (usernameStatus === 'taken') {
        setError('Tài khoản này đã tồn tại. Vui lòng nhập tên đăng nhập chưa từng tồn tại.');
        return;
      }
      if (!isPasswordStrong) {
        setError(
          'Mật khẩu chưa đạt yêu cầu: cần từ 8 ký tự trở lên, có chữ in hoa, có ký tự đặc biệt và không chứa dấu cách.'
        );
        return;
      }
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        await onLogin({ username, password });
      } else {
        await onRegister({ username, password, name, rank, unit });
      }
    } catch (err) {
      setError(err?.message || 'Không thể thực hiện. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  const renderCheckRow = (passed, label, touched) => {
    const color = passed
      ? 'text-emerald-700'
      : touched
      ? 'text-red-600'
      : 'text-slate-500';
    return (
      <li className={`flex items-center gap-1.5 text-[11px] font-medium ${color}`}>
        {passed ? (
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
        ) : (
          <XCircle
            className={`w-3.5 h-3.5 flex-shrink-0 ${
              touched ? 'text-red-500' : 'text-slate-300'
            }`}
          />
        )}
        <span>{label}</span>
      </li>
    );
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#FAF6EE]">
      <div className="w-full max-w-md ceremonial-card rounded-2xl border border-amber-200 overflow-hidden shadow-2xl animate-fade-in">
        {/* Banner trang trọng */}
        <div className="red-gradient p-6 text-center text-white border-b-2 border-flag-gold">
          <div className="w-16 h-16 mx-auto mb-3 flex items-center justify-center">
            <img
              src="/army-logo.png"
              alt="Quân hiệu Quân đội nhân dân Việt Nam"
              className="w-full h-full object-contain drop-shadow-[0_4px_10px_rgba(0,0,0,0.4)]"
            />
          </div>
          <h1 className="font-display font-bold text-lg sm:text-xl text-flag-yellow uppercase tracking-wide">
            Sổ Tay Chiến Sĩ Học Tập Bác Hồ
          </h1>
          <p className="text-xs text-amber-100/90 mt-1">
            Đẩy mạnh học tập, thực hành tư tưởng, đạo đức, phương pháp phong cách Hồ Chí Minh
          </p>
        </div>

        {/* Chuyển đổi Đăng nhập / Đăng ký */}
        <div className="grid grid-cols-2 border-b border-amber-100 bg-amber-50/40">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`py-3 text-xs font-bold flex items-center justify-center gap-1.5 border-b-2 transition cursor-pointer ${
              mode === 'login'
                ? 'border-flag-red text-flag-red bg-white'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <LogIn className="w-4 h-4" /> Đăng nhập
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`py-3 text-xs font-bold flex items-center justify-center gap-1.5 border-b-2 transition cursor-pointer ${
              mode === 'register'
                ? 'border-flag-red text-flag-red bg-white'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <UserPlus className="w-4 h-4" /> Đăng ký tài khoản mới
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-800">
              {error}
            </div>
          )}

          {/* Tên đăng nhập */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Tên đăng nhập
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                autoComplete="username"
                placeholder="Nhập tên đăng nhập..."
                className="w-full pl-9 pr-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-flag-red/20 focus:border-flag-red"
              />
            </div>

            {mode === 'register' && (
              <div className="mt-1.5 p-2.5 rounded-xl bg-amber-50/70 border border-amber-200/80 space-y-1">
                <p className="text-[11px] font-semibold text-flag-dark">
                  Yêu cầu tên tài khoản:
                </p>
                <ul className="space-y-0.5">
                  {renderCheckRow(
                    usernameStatus === 'available',
                    usernameStatus === 'checking'
                      ? 'Đang kiểm tra tài khoản chưa từng tồn tại...'
                      : usernameStatus === 'taken'
                      ? 'Tài khoản này đã tồn tại — vui lòng chọn tên khác'
                      : 'Tài khoản phải chưa từng tồn tại trong hệ thống',
                    username.length > 0 && usernameStatus === 'taken'
                  )}
                  {renderCheckRow(
                    username.length >= 3 &&
                      !/\s/.test(username) &&
                      /^[a-zA-Z0-9._-]{3,24}$/.test(username),
                    'Từ 3–24 ký tự không dấu, không chứa dấu cách',
                    username.length > 0
                  )}
                </ul>
              </div>
            )}
          </div>

          {/* Mật khẩu */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Mật khẩu
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                placeholder="Nhập mật khẩu..."
                className="w-full pl-9 pr-10 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-flag-red/20 focus:border-flag-red"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {mode === 'register' && (
              <div className="mt-1.5 p-2.5 rounded-xl bg-amber-50/70 border border-amber-200/80 space-y-1">
                <p className="text-[11px] font-semibold text-flag-dark">
                  Yêu cầu mật khẩu bắt buộc:
                </p>
                <ul className="space-y-0.5">
                  {renderCheckRow(
                    passwordChecks.minLength,
                    'Có từ 8 ký tự trở lên',
                    password.length > 0
                  )}
                  {renderCheckRow(
                    passwordChecks.hasUpper,
                    'Có ít nhất 1 chữ in hoa (A–Z)',
                    password.length > 0
                  )}
                  {renderCheckRow(
                    passwordChecks.hasSpecial,
                    'Có ít nhất 1 ký tự đặc biệt (@, #, $, !, *, ...)',
                    password.length > 0
                  )}
                  {renderCheckRow(
                    passwordChecks.noSpaces,
                    'Không chứa dấu cách (khoảng trắng)',
                    password.length > 0
                  )}
                </ul>
              </div>
            )}
          </div>

          {mode === 'register' && (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Họ và tên quân nhân
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  placeholder="Ví dụ: Lê Minh Tuấn"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-flag-red/20 focus:border-flag-red"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Cấp bậc
                  </label>
                  <div className="relative">
                    <Award className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={rank}
                      onChange={(e) => setRank(e.target.value)}
                      required
                      placeholder="Binh nhất..."
                      className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 focus:outline-none focus:border-flag-red"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Đơn vị / Tiểu đội
                  </label>
                  <div className="relative">
                    <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={unit}
                      onChange={(e) => setUnit(e.target.value)}
                      required
                      placeholder="Tiểu đội 1..."
                      className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 focus:outline-none focus:border-flag-red"
                    />
                  </div>
                </div>
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={
              loading ||
              (mode === 'register' && (!isPasswordStrong || !isUsernameValidForRegister))
            }
            className="w-full py-2.5 red-gradient text-white font-bold rounded-xl text-sm shadow-md hover:opacity-95 disabled:opacity-50 disabled:cursor-not-allowed transition flex items-center justify-center gap-2 cursor-pointer"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {mode === 'login' ? 'Đăng nhập vào Sổ Tay' : 'Tạo tài khoản & Tham gia'}
          </button>

          {mode === 'login' && (
            <p className="text-[11px] text-slate-500 text-center pt-2 border-t border-slate-100">
              Chưa có tài khoản chiến sĩ? Chọn mục{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
                className="font-bold text-flag-red hover:underline cursor-pointer"
              >
                Đăng ký tài khoản mới
              </button>{' '}
              ở phía trên.
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
