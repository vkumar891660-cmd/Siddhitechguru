import React, { useRef, useState } from 'react';
import { QrCode, Copy, Check, Printer, Smartphone, IndianRupee, ShieldCheck } from 'lucide-react';
import { AppSettings, Loan, Customer } from '../types';
import { formatINR } from '../utils/finance';
import { triggerInstantPrint } from '../utils/print';
import siddhiEmblem from '../assets/images/siddhi_finance_emblem_1798364379375.jpg';

interface QRCenterViewProps {
  loans: Loan[];
  customers: Customer[];
  settings: AppSettings;
}

export const QRCenterView: React.FC<QRCenterViewProps> = ({
  loans,
  customers,
  settings
}) => {
  const [upiId, setUpiId] = useState('siddhifinance.kasia@oksbi');
  const [payeeName, setPayeeName] = useState('Siddhi Communication & Finance Services - Kushinagar');
  const [amount, setAmount] = useState('1500');
  const [note, setNote] = useState('Weekly Kendra EMI Collection');
  const [copied, setCopied] = useState(false);

  const upiString = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(payeeName)}&am=${amount}&cu=INR&tn=${encodeURIComponent(note)}`;
  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=280x280&data=${encodeURIComponent(upiString)}`;

  const qrPrintRef = useRef<HTMLDivElement | null>(null);

  const handleCopyUpi = () => {
    navigator.clipboard.writeText(upiId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrintQR = () => {
    triggerInstantPrint(qrPrintRef.current, {
      title: `Siddhi_Finance_UPI_QR_${amount}`,
      pageSize: 'auto',
      withGoldBorder: true
    });
  };

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-xl">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <QrCode className="w-5 h-5 text-amber-400" />
            <span>Dynamic UPI QR Code Generator & Payment Hub</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Generate instant digital QR codes for cashless Kendra collections, EMI repayments, and bank disbursements via GPay, PhonePe, Paytm & BHIM.
          </p>
        </div>

        <button
          onClick={handlePrintQR}
          className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-extrabold rounded-xl text-xs shadow-md shadow-amber-900/30 transition-all"
        >
          <Printer className="w-4 h-4" />
          <span>Print QR Standee (A4)</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 6 Cols: Configuration Controls */}
        <div className="no-print lg:col-span-6 p-5 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-xl space-y-4 text-xs">
          <h3 className="text-sm font-bold text-white flex items-center gap-2 pb-3 border-b border-slate-800">
            <Smartphone className="w-4 h-4 text-blue-400" />
            <span>Merchant UPI Gateway Parameters</span>
          </h3>

          <div className="space-y-3.5">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Company / Branch UPI ID (VPA)</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  className="flex-1 px-3 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white font-mono"
                />
                <button
                  onClick={handleCopyUpi}
                  className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl font-bold flex items-center gap-1 shrink-0"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Merchant Display Name</label>
              <input
                type="text"
                value={payeeName}
                onChange={(e) => setPayeeName(e.target.value)}
                className="w-full px-3 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white font-semibold"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Collection Amount (₹)</label>
                <div className="relative">
                  <IndianRupee className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                  <input
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full pl-8 pr-3 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white font-mono font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Quick Select Loan EMI</label>
                <select
                  onChange={(e) => {
                    const l = loans.find(item => item.id === e.target.value);
                    if (l) {
                      setAmount(l.emiAmount.toString());
                      setNote(`EMI Loan #${l.loanNo} - ${l.customerName}`);
                    }
                  }}
                  className="w-full px-3 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white"
                >
                  <option value="">Select borrower EMI...</option>
                  {loans.slice(0, 10).map(l => (
                    <option key={l.id} value={l.id}>
                      {l.customerName} ({formatINR(l.emiAmount)})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Transaction Note / Reference</label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full px-3 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white"
              />
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-300 flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-blue-400 shrink-0" />
            <p className="text-[11px] leading-relaxed">
              Dynamic UPI string automatically embeds VPA, merchant name, exact amount, and loan reference for instant one-tap scanning on GPay, PhonePe, and Paytm.
            </p>
          </div>
        </div>

        {/* Right 6 Cols: Printable Standee QR Preview */}
        <div className="lg:col-span-6 flex justify-center">
          <div ref={qrPrintRef} className="print-page w-full max-w-[420px] bg-white text-slate-900 p-8 rounded-3xl shadow-2xl border-[6px] border-double border-amber-600 flex flex-col items-center text-center space-y-4">
            <div className="flex items-center gap-2.5 border-b-2 border-slate-900 pb-3 w-full justify-center">
              <div className="w-10 h-10 rounded-lg overflow-hidden border border-slate-900 shrink-0">
                <img 
                  src={siddhiEmblem} 
                  alt="Siddhi Communication & Finance Services Logo" 
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="text-left">
                <h1 className="text-sm font-black uppercase text-slate-950 tracking-tight">{settings.companyName}</h1>
                <p className="text-[10px] font-bold text-slate-600">Kushinagar Branch · Cashless Collection</p>
              </div>
            </div>

            <div className="py-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 bg-slate-100 px-3 py-1 rounded-full border border-slate-200">
                Scan & Pay via Any UPI App
              </span>
            </div>

            {/* QR Image Box */}
            <div className="p-3 bg-white rounded-2xl border-2 border-slate-900 shadow-lg inline-block">
              <img 
                src={qrImageUrl} 
                alt="UPI QR Code" 
                className="w-56 h-56 object-contain"
                crossOrigin="anonymous"
              />
            </div>

            <div className="space-y-1">
              <p className="text-lg font-black font-mono text-slate-950 tabular-nums">
                ₹{Number(amount || 0).toLocaleString('en-IN')}
              </p>
              <p className="text-xs font-semibold text-blue-900 bg-blue-50 px-3 py-1 rounded-lg border border-blue-200 font-mono">
                {upiId}
              </p>
            </div>

            <p className="text-[11px] text-slate-500 italic">
              {note}
            </p>

            <div className="pt-4 border-t border-slate-200 w-full flex items-center justify-between text-[10px] text-slate-600 font-bold">
              <span>GPay · PhonePe · Paytm</span>
              <span>RBI Regulated MFI</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
