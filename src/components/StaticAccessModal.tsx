import React, { useState } from 'react';
import { KeyRound, X } from 'lucide-react';

interface StaticAccessModalProps {
  isOpen: boolean;
  initialToken: string;
  onSave: (token: string) => void;
  onClose: () => void;
}

export function StaticAccessModal({
  isOpen,
  initialToken,
  onSave,
  onClose,
}: StaticAccessModalProps) {
  const [token, setToken] = useState(initialToken);
  const [error, setError] = useState('');

  if (!isOpen) {
    return null;
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = token.trim();
    if (!cleaned) {
      setError('يرجى إدخال رمز التفعيل للمتابعة.');
      return;
    }
    setError('');
    onSave(cleaned);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="static-setup-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-900/35 backdrop-blur-xs"
    >
      <div className="w-full max-w-md rounded-2xl bg-white border border-zinc-200 shadow-xl p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center shrink-0">
              <KeyRound className="w-4 h-4 text-blue-600" />
            </div>
            <h2 id="static-setup-title" className="text-base font-bold text-zinc-900">
              تفعيل الاتصال السحابي
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق النافذة"
            className="w-9 h-9 rounded-xl text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-sm text-zinc-600 leading-relaxed mb-4">
          عند تشغيل المنصة على استضافة ثابتة، أدخل رمز التفعيل الخاص بك لمرة واحدة وسيتم حفظه محلياً في متصفحك فقط.
        </p>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label
              htmlFor="moody-access-token"
              className="block text-xs font-semibold text-zinc-700 mb-1.5"
            >
              رمز التفعيل
            </label>
            <input
              id="moody-access-token"
              type="password"
              dir="ltr"
              value={token}
              onChange={(e) => {
                setToken(e.target.value);
                if (error) setError('');
              }}
              placeholder="AIza..."
              className="w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-blue-600 focus:outline-none"
            />
            {error && <p className="mt-1.5 text-xs text-red-600">{error}</p>}
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-zinc-200 text-sm font-medium text-zinc-700 hover:bg-zinc-50 transition-colors cursor-pointer min-h-[42px]"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-zinc-900 text-sm font-semibold text-white hover:bg-zinc-800 transition-colors cursor-pointer min-h-[42px]"
            >
              حفظ والمتابعة
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
