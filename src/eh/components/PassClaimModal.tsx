import React, { useState, useEffect } from 'react';
import { PASS_TIERS } from '../data/passTiers';
import { X, CheckCircle2, Ticket, QrCode, ShieldCheck, Sparkles, User, Hash } from 'lucide-react';
import { EventItem, PassItem, UserProfile } from '../data/eventsData';
import { downloadThanganatPass } from '../utils/passGenerator';
import { ScanableQrCode } from './ScanableQrCode';
import { DatabaseService } from '../data/dbStore';

interface PassClaimModalProps {
  isOpen: boolean;
  onClose: () => void;
  event: EventItem | null;
  onPassClaimed: (pass: PassItem) => void;
  onBook: (eventId: string, tier: string) => Promise<{ pass?: PassItem | undefined; error?: string | undefined }>;
  onViewPasses: () => void;
  userProfile?: UserProfile;
}

export const PassClaimModal: React.FC<PassClaimModalProps> = ({
  isOpen,
  onClose,
  event,
  onPassClaimed,
  onBook,
  onViewPasses,
  userProfile,
}) => {
  const [studentName, setStudentName] = useState(userProfile?.name || '');
  const [rollNumber, setRollNumber] = useState(userProfile?.rollNumber || '');
  const [tier, setTier] = useState<string>('Normal Pass');
  const [includeGuest, setIncludeGuest] = useState(false);
  const [guestName, setGuestName] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);
  const [generatedPass, setGeneratedPass] = useState<PassItem | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [bookError, setBookError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setStudentName(userProfile?.name || '');
      setRollNumber(userProfile?.rollNumber || '');
    }
  }, [isOpen, userProfile]);

  if (!isOpen || !event) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setBookError(null);
    const res = await onBook(event.id, tier);
    setSubmitting(false);
    if (res.error || !res.pass) {
      setBookError(res.error || 'Booking failed.');
      return;
    }
    onPassClaimed(res.pass);
    setGeneratedPass(res.pass);
    setIsSuccess(true);
  };

  const handleClose = () => {
    setIsSuccess(false);
    setGeneratedPass(null);
    setBookError(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div 
        className="bg-white border border-[#e8e5dc] rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden relative"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Ribbon */}
        <div className="bg-gold-gradient px-6 py-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Ticket className="w-5 h-5 text-white/90" />
            <h3 className="font-serif font-bold text-lg">
              {isSuccess ? 'Pass Issued Successfully' : 'Claim Campus Entry Pass'}
            </h3>
          </div>
          <button
            onClick={handleClose}
            className="w-8 h-8 rounded-full bg-black/20 hover:bg-black/30 flex items-center justify-center transition-colors text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!isSuccess ? (
          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            {/* Event Summary Box */}
            <div className="p-3.5 bg-[#fbfbf9] rounded-xl border border-[#e8e5dc]">
              <span className="text-[10px] font-bold tracking-wider uppercase text-[#b8860b]">
                {event.categoryLabel}
              </span>
              <h4 className="font-serif font-bold text-base text-[#111116] mt-0.5">
                {event.title}
              </h4>
              <p className="text-xs text-[#62626e] mt-1">
                📍 {event.venue} • 🕒 {event.dateStr}
              </p>
            </div>

            {/* Student Info Inputs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#111116] mb-1.5 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-[#b8860b]" /> Student Name
                </label>
                <input
                  type="text"
                  required
                  value={studentName}
                  readOnly
                  title="Pass is issued to your verified account name"
                  className="w-full px-3 py-2 text-sm border border-[#e8e5dc] rounded-lg focus:border-[#b8860b] outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#111116] mb-1.5 flex items-center gap-1.5">
                  <Hash className="w-3.5 h-3.5 text-[#b8860b]" /> Enrollment Number
                </label>
                <input
                  type="text"
                  value={rollNumber || 'Not provided'}
                  readOnly
                  className="w-full px-3 py-2 text-sm border border-[#e8e5dc] rounded-lg focus:border-[#b8860b] outline-none font-mono"
                />
              </div>
            </div>

            {/* Pass level */}
            <div>
              <label className="block text-xs font-semibold text-[#111116] mb-1.5">Choose your pass</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {PASS_TIERS.map((t) => {
                  const selected = tier === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTier(t.id)}
                      aria-pressed={selected}
                      className={`p-3.5 rounded-xl border-2 text-left transition-all ${
                        selected ? 'border-[#b8860b] bg-[#fbf8ee] shadow-md' : 'border-[#e8e5dc] bg-white hover:border-[#d4af37]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-serif font-bold text-base text-[#111116]">{t.label}</span>
                        <span className={`w-4 h-4 rounded-full border-2 ${selected ? 'border-[#b8860b] bg-[#b8860b]' : 'border-[#c9c6bb]'}`} />
                      </div>
                      <div className="text-[11px] font-semibold text-[#7b5800] mb-2">{t.tagline}</div>
                      <ul className="space-y-1">
                        {t.benefits.map((b) => (
                          <li key={b} className="flex items-start gap-1.5 text-xs text-[#2d2d34]">
                            <CheckCircle2 className="w-3.5 h-3.5 mt-0.5 text-[#15803d] shrink-0" />
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                    </button>
                  );
                })}
              </div>
            </div>

            {bookError && (
              <div role="alert" className="p-3 rounded-xl border border-red-200 bg-red-50 text-xs font-semibold text-red-700">
                {bookError}
              </div>
            )}

            {/* Security Guarantee */}
            <div className="flex items-center gap-2 text-[11px] text-[#15803d]">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Instant contactless RFID QR sync tied to your student account.</span>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={handleClose}
                className="px-4 py-2.5 text-xs font-semibold text-[#62626e] hover:text-[#111116]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="disabled:opacity-60 bg-gold-gradient text-white px-6 py-2.5 text-xs font-bold uppercase tracking-wider rounded-lg shadow-gold-glow hover:opacity-95 transition-all flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4" />
                {submitting ? 'Booking…' : 'Claim Pass (Free)'}
              </button>
            </div>
          </form>
        ) : (
          /* Success Screen */
          <div className="p-6 text-center space-y-5 animate-in zoom-in-95">
            <div className="w-14 h-14 rounded-full bg-emerald-50 border border-emerald-200 text-[#15803d] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#15803d]">
                Turnstile Validation Ready
              </span>
              <h4 className="font-serif text-2xl font-bold text-[#111116] mt-1">
                Pass Generated!
              </h4>
              <p className="text-xs text-[#62626e] mt-1">
                Your entry pass is registered for <strong className="text-[#111116]">{studentName}</strong> ({rollNumber}).
              </p>
            </div>

            {/* Ticket Preview Card */}
            {generatedPass && (
              <div className="bg-[#fbfbf9] border border-[#d4af37]/40 rounded-xl p-4 text-left shadow-sm">
                <div className="flex justify-between items-start border-b border-[#e8e5dc] pb-2.5 mb-2.5">
                  <div>
                    <span className="text-[10px] font-bold text-[#b8860b] uppercase">
                      {generatedPass.passId}
                    </span>
                    <h5 className="font-serif font-bold text-sm text-[#111116]">
                      {generatedPass.eventTitle}
                    </h5>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                    Active
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <ScanableQrCode
                    payload={generatedPass.qrCodeSeed}
                    size={68}
                    allowInspect={false}
                  />
                  <div className="text-xs space-y-1">
                    <p className="font-semibold text-[#111116]">{generatedPass.gateInfo}</p>
                    <p className="text-[#62626e]">{generatedPass.turnstileInfo}</p>
                    <p className="text-[11px] text-[#b8860b] font-medium">{generatedPass.dateStr}</p>
                  </div>
                </div>
              </div>
            )}

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <button
                onClick={() => {
                  downloadThanganatPass(studentName, rollNumber, 'B.Tech CSE / Enrolled Scholar');
                }}
                className="flex-1 bg-white border-2 border-[#b8860b] text-[#745c00] py-2.5 px-3 rounded-xl font-bold text-xs hover:bg-amber-50 transition-colors flex items-center justify-center gap-1.5"
              >
                <span>Download Thanganat Pass</span>
              </button>
              <button
                onClick={() => {
                  handleClose();
                  onViewPasses();
                }}
                className="flex-1 bg-gold-gradient text-white py-2.5 px-3 rounded-xl font-bold text-xs uppercase tracking-wider shadow-gold-glow hover:opacity-95 transition-opacity"
              >
                View in Vault →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
