import React, { useRef, useState } from 'react';
import { 
  X, 
  Printer, 
  Share2, 
  CheckCircle, 
  FileText, 
  Smartphone, 
  Building,
  QrCode,
  Download
} from 'lucide-react';
import { CollectionTransaction, AppSettings } from '../types';
import { formatINR, amountInWords, formatDateIndian } from '../utils/finance';
import { triggerInstantPrint } from '../utils/print';
import siddhiEmblem from '../assets/images/siddhi_finance_emblem_1798364379375.jpg';

interface ReceiptModalProps {
  receipt: CollectionTransaction | null;
  settings: AppSettings;
  onClose: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({
  receipt,
  settings,
  onClose
}) => {
  const [printLayout, setPrintLayout] = useState<'thermal' | 'a4'>('thermal');
  const [copiedNotice, setCopiedNotice] = useState(false);
  const receiptRef = useRef<HTMLDivElement | null>(null);

  if (!receipt) return null;

  const handlePrint = () => {
    triggerInstantPrint(receiptRef.current?.querySelector('.print-page') as HTMLElement | null, {
      title: `Receipt_${receipt.receiptNo}`,
      pageSize: printLayout === 'thermal' ? 'thermal' : 'a4-half',
      withGoldBorder: printLayout === 'a4'
    });
  };

  const shareViaWhatsApp = () => {
    const text = `*SIDDHI FINANCE - REPAYMENT RECEIPT*\n` +
      `Receipt No: ${receipt.receiptNo}\n` +
      `Date: ${formatDateIndian(receipt.date)} ${receipt.time}\n` +
      `Borrower: ${receipt.customerName} (${receipt.customerId})\n` +
      `Loan No: ${receipt.loanNo}\n` +
      `Kendra: ${receipt.centerName || 'N/A'}\n` +
      `Installment #: ${receipt.installmentNo}\n` +
      `Amount Paid: ₹${receipt.totalAmount.toLocaleString('en-IN')}\n` +
      `Payment Mode: ${receipt.paymentMode.toUpperCase()}\n` +
      `Remaining Balance: ₹${receipt.remainingBalance.toLocaleString('en-IN')}\n` +
      `Collector: ${receipt.collectorName}\n` +
      `Thank you for on-time repayment! Smart Finance, Simple Management.`;

    const encoded = encodeURIComponent(text);
    window.open(`https://wa.me/?text=${encoded}`, '_blank');
  };

  const copyReceiptDetails = () => {
    const text = `Receipt: ${receipt.receiptNo} | Date: ${receipt.date} | Customer: ${receipt.customerName} | Paid: ₹${receipt.totalAmount} | Loan: ${receipt.loanNo}`;
    navigator.clipboard.writeText(text);
    setCopiedNotice(true);
    setTimeout(() => setCopiedNotice(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header Controls (No-Print) */}
        <div className="no-print flex items-center justify-between px-5 py-3.5 bg-slate-800/80 border-b border-slate-700/60">
          <div className="flex items-center gap-2">
            <ReceiptIcon className="w-5 h-5 text-amber-400" />
            <h3 className="text-sm font-bold text-white">Payment Receipt Voucher</h3>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center bg-slate-900 rounded-lg p-0.5 border border-slate-700 text-xs">
              <button
                onClick={() => setPrintLayout('thermal')}
                className={`px-2.5 py-1 rounded font-medium flex items-center gap-1 transition-colors ${
                  printLayout === 'thermal' 
                    ? 'bg-blue-600 text-white shadow-sm' 
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Smartphone className="w-3 h-3" />
                <span>Thermal</span>
              </button>
              <button
                onClick={() => setPrintLayout('a4')}
                className={`px-2.5 py-1 rounded font-medium flex items-center gap-1 transition-colors ${
                  printLayout === 'a4' 
                    ? 'bg-blue-600 text-white shadow-sm' 
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <FileText className="w-3 h-3" />
                <span>A4 Slip</span>
              </button>
            </div>

            <button
              onClick={onClose}
              className="p-1 text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Receipt Body */}
        <div ref={receiptRef} className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-950/50 flex justify-center">
          {printLayout === 'thermal' ? (
            /* 58mm/80mm Field Thermal Printer Format */
            <div className="print-page w-full max-w-[340px] bg-white text-black p-4 rounded-xl shadow-lg border border-slate-200 font-mono text-[11px] leading-tight select-text">
              <div className="text-center pb-2 border-b border-dashed border-gray-400">
                <div className="w-10 h-10 mx-auto mb-1 rounded-full overflow-hidden border border-amber-600/30">
                  <img 
                    src={siddhiEmblem} 
                    alt="Logo"
                    className="w-full h-full object-cover"
                  />
                </div>
                <h4 className="font-extrabold text-sm uppercase tracking-wide">{settings.companyName}</h4>
                <p className="text-[10px] text-gray-700">{settings.tagline}</p>
                <p className="text-[9px] text-gray-600">CIN: {settings.cin}</p>
                <p className="text-[9px] text-gray-600">{settings.rbiMfiReg}</p>
                <p className="text-[10px] font-semibold mt-1">Gorakhpur Main Branch</p>
              </div>

              <div className="py-2 border-b border-dashed border-gray-400 space-y-1">
                <div className="flex justify-between font-bold">
                  <span>RECEIPT NO:</span>
                  <span className="tabular-nums">{receipt.receiptNo}</span>
                </div>
                <div className="flex justify-between">
                  <span>DATE & TIME:</span>
                  <span className="tabular-nums">{formatDateIndian(receipt.date)} {receipt.time}</span>
                </div>
                <div className="flex justify-between">
                  <span>LOAN NO:</span>
                  <span className="font-bold tabular-nums">{receipt.loanNo}</span>
                </div>
                <div className="flex justify-between">
                  <span>BORROWER:</span>
                  <span className="font-bold">{receipt.customerName}</span>
                </div>
                <div className="flex justify-between">
                  <span>KENDRA / GRP:</span>
                  <span className="truncate">{receipt.centerName || 'Center Rampur'}</span>
                </div>
                <div className="flex justify-between">
                  <span>INSTALLMENT NO:</span>
                  <span className="font-bold tabular-nums">#{receipt.installmentNo}</span>
                </div>
              </div>

              {/* Amount Breakup */}
              <div className="py-2 border-b border-dashed border-gray-400 space-y-1">
                <div className="flex justify-between">
                  <span>Principal Component:</span>
                  <span className="tabular-nums">₹{receipt.principalPaid.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between">
                  <span>Interest Component:</span>
                  <span className="tabular-nums">₹{receipt.interestPaid.toLocaleString('en-IN')}</span>
                </div>
                {receipt.lateFee > 0 && (
                  <div className="flex justify-between text-red-700">
                    <span>Late Payment Charges:</span>
                    <span className="tabular-nums">₹{receipt.lateFee.toLocaleString('en-IN')}</span>
                  </div>
                )}
                <div className="flex justify-between pt-1 border-t border-gray-300 font-extrabold text-xs">
                  <span>TOTAL PAID:</span>
                  <span className="tabular-nums">₹{receipt.totalAmount.toLocaleString('en-IN')}</span>
                </div>
                <div className="text-[9px] text-gray-700 italic pt-0.5">
                  ({amountInWords(receipt.totalAmount)})
                </div>
                <div className="flex justify-between pt-1 text-[10px]">
                  <span>Payment Mode:</span>
                  <span className="font-bold uppercase">{receipt.paymentMode} {receipt.referenceNo ? `(${receipt.referenceNo})` : ''}</span>
                </div>
              </div>

              {/* Outstanding Balance */}
              <div className="py-2 border-b border-dashed border-gray-400 space-y-1">
                <div className="flex justify-between font-bold">
                  <span>REMAINING BALANCE:</span>
                  <span className="tabular-nums">₹{receipt.remainingBalance.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-[10px] text-gray-700">
                  <span>Collector:</span>
                  <span>{receipt.collectorName}</span>
                </div>
              </div>

              {/* Footer Note and Barcode/QR */}
              <div className="pt-2 text-center text-[9px] text-gray-600 space-y-1">
                <p className="font-semibold text-gray-800">*** COMPUTER GENERATED RECEIPT ***</p>
                <p>No physical signature required. Keep this receipt safely in your loan passbook.</p>
                <div className="flex items-center justify-center gap-1 text-[9px] text-gray-500 pt-1">
                  <QrCode className="w-4 h-4 text-gray-800" />
                  <span>Verify at www.siddhifinance.in/verify</span>
                </div>
              </div>
            </div>
          ) : (
            /* Formal A4 / Standard Office Voucher */
            <div className="print-page w-full bg-white text-black p-6 rounded-xl shadow-lg border border-slate-200 text-xs select-text">
              <div className="flex justify-between items-start pb-4 border-b-2 border-blue-900">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-lg overflow-hidden border border-blue-950">
                    <img 
                      src={siddhiEmblem} 
                      alt="Logo"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div>
                    <h3 className="font-bold text-base text-blue-950 uppercase">{settings.companyName}</h3>
                    <p className="text-[10px] text-gray-600 font-medium">{settings.tagline}</p>
                    <p className="text-[10px] text-gray-500">{settings.address}</p>
                    <p className="text-[10px] text-gray-500">CIN: {settings.cin} | {settings.rbiMfiReg}</p>
                  </div>
                </div>
                <div className="text-right">
                  <div className="inline-block px-3 py-1 bg-blue-100 text-blue-900 font-bold rounded text-xs mb-1">
                    OFFICIAL COLLECTION RECEIPT
                  </div>
                  <p className="font-mono font-bold text-gray-900">{receipt.receiptNo}</p>
                  <p className="text-gray-600 text-[11px]">{formatDateIndian(receipt.date)} {receipt.time}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 py-4 border-b border-gray-200">
                <div>
                  <h5 className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1">Customer Details</h5>
                  <p className="font-bold text-sm text-gray-900">{receipt.customerName}</p>
                  <p className="text-gray-600">ID: {receipt.customerId}</p>
                  <p className="text-gray-600">Center: {receipt.centerName || 'Rampur Kendra'}</p>
                  <p className="text-gray-600">Branch: {receipt.branchName || 'Gorakhpur Main'}</p>
                </div>
                <div>
                  <h5 className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1">Loan Account Details</h5>
                  <p className="font-bold font-mono text-gray-900">Loan A/c: {receipt.loanNo}</p>
                  <p className="text-gray-600">Installment #: {receipt.installmentNo}</p>
                  <p className="text-gray-600">Payment Mode: <span className="font-bold uppercase">{receipt.paymentMode}</span></p>
                  {receipt.referenceNo && <p className="text-gray-600">Txn Ref: {receipt.referenceNo}</p>}
                </div>
              </div>

              <table className="w-full my-4 border border-gray-200 text-left">
                <thead className="bg-gray-100 text-gray-700 text-[11px] uppercase">
                  <tr>
                    <th className="p-2 border-b">Description</th>
                    <th className="p-2 border-b text-right">Amount (INR)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  <tr>
                    <td className="p-2 font-medium">Principal Repayment</td>
                    <td className="p-2 text-right font-mono tabular-nums">₹{receipt.principalPaid.toLocaleString('en-IN')}</td>
                  </tr>
                  <tr>
                    <td className="p-2 font-medium">Interest Repayment</td>
                    <td className="p-2 text-right font-mono tabular-nums">₹{receipt.interestPaid.toLocaleString('en-IN')}</td>
                  </tr>
                  {receipt.lateFee > 0 && (
                    <tr>
                      <td className="p-2 font-medium text-red-700">Late Payment Penalty</td>
                      <td className="p-2 text-right font-mono text-red-700 tabular-nums">₹{receipt.lateFee.toLocaleString('en-IN')}</td>
                    </tr>
                  )}
                  <tr className="bg-blue-50/50 font-bold text-sm">
                    <td className="p-2 text-blue-950">Total Amount Received</td>
                    <td className="p-2 text-right text-blue-950 font-mono tabular-nums">₹{receipt.totalAmount.toLocaleString('en-IN')}</td>
                  </tr>
                </tbody>
              </table>

              <p className="text-[11px] text-gray-700 italic mb-4 font-serif">
                Amount in Words: <span className="font-bold not-italic">{amountInWords(receipt.totalAmount)}</span>
              </p>

              <div className="p-3 bg-amber-50 rounded border border-amber-200 flex justify-between items-center mb-6">
                <div>
                  <span className="text-[11px] text-amber-900 font-semibold">Remaining Principal Outstanding:</span>
                </div>
                <div className="text-base font-bold font-mono text-amber-950">
                  ₹{receipt.remainingBalance.toLocaleString('en-IN')}
                </div>
              </div>

              <div className="flex justify-between items-end pt-6 border-t border-gray-200">
                <div className="text-[10px] text-gray-500">
                  <p>Collected by: <span className="font-semibold text-gray-800">{receipt.collectorName}</span></p>
                  <p>Verification Code: {receipt.id.slice(-8).toUpperCase()}</p>
                </div>
                <div className="text-center">
                  <div className="w-32 border-b border-gray-400 mb-1"></div>
                  <p className="text-[10px] font-semibold text-gray-700">Authorized Signatory / Seal</p>
                  <p className="text-[9px] text-gray-500">Siddhi Communication &amp; Finance Services</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Action Footer (No-Print) */}
        <div className="no-print flex items-center justify-between px-5 py-3.5 bg-slate-900 border-t border-slate-800">
          <div className="flex items-center gap-2">
            <button
              onClick={shareViaWhatsApp}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition-colors"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>WhatsApp Share</span>
            </button>
            <button
              onClick={copyReceiptDetails}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors"
            >
              {copiedNotice ? <CheckCircle className="w-3.5 h-3.5 text-emerald-400" /> : <FileText className="w-3.5 h-3.5" />}
              <span>{copiedNotice ? 'Copied!' : 'Copy Summary'}</span>
            </button>
          </div>

          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-900/30 transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            <Printer className="w-4 h-4" />
            <span>Print Receipt</span>
          </button>
        </div>
      </div>
    </div>
  );
};

function ReceiptIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg 
      {...props} 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round"
    >
      <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/>
      <path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8"/>
      <path d="M12 6V4m0 16v-2"/>
    </svg>
  );
}
