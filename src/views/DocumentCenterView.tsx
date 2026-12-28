import React, { useRef, useState } from 'react';
import {
  FileText,
  Printer,
  Download,
  Globe,
  ChevronRight,
  Loader2,
  CheckCircle2
} from 'lucide-react';
import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import { Loan, Customer, AppSettings } from '../types';
import { formatINR, amountInWords, formatDateIndian } from '../utils/finance';
import { triggerInstantPrint } from '../utils/print';
import siddhiEmblem from '../assets/images/siddhi_finance_emblem_1798364379375.jpg';

interface DocumentCenterViewProps {
  loans: Loan[];
  customers: Customer[];
  settings: AppSettings;
  selectedLoanId?: string;
}

type DocumentType =
  | 'promissory_note'
  | 'terms_conditions'
  | 'key_fact_statement'
  | 'kyc_consent'
  | 'sanction_letter'
  | 'loan_agreement'
  | 'client_passbook';

export const DocumentCenterView: React.FC<DocumentCenterViewProps> = ({
  loans,
  customers,
  settings,
  selectedLoanId
}) => {
  const [docType, setDocType] = useState<DocumentType>('promissory_note');
  const [activeLoanId, setActiveLoanId] = useState<string>(selectedLoanId || loans[0]?.id || '');
  const [docLanguage, setDocLanguage] = useState<'en' | 'hi'>('en');
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [pdfNotice, setPdfNotice] = useState<string | null>(null);
  const printRef = useRef<HTMLDivElement | null>(null);

  const activeLoan = loans.find(l => l.id === activeLoanId) || loans[0];
  const activeCustomer = customers.find(c => c.id === activeLoan?.customerId) || customers[0];

  const docList: {
    id: DocumentType;
    titleEn: string;
    titleHi: string;
    fileSlug: string;
    descEn: string;
    descHi: string;
  }[] = [
    {
      id: 'promissory_note',
      titleEn: 'Print DP note (promissory note)',
      titleHi: 'मांग प्रतिज्ञा पत्र (DP Note)',
      fileSlug: 'DP_Note',
      descEn: 'Demand promissory note with revenue stamp',
      descHi: 'राजस्व टिकट सहित मांग प्रतिज्ञा पत्र'
    },
    {
      id: 'terms_conditions',
      titleEn: 'Print terms and conditions',
      titleHi: 'नियम एवं शर्तें प्रिंट करें',
      fileSlug: 'Terms_Conditions',
      descEn: 'General lending terms, prepayment rules, and grace periods',
      descHi: 'ऋण नियम, पूर्व-भुगतान एवं सामान्य शर्तें'
    },
    {
      id: 'key_fact_statement',
      titleEn: 'Print key fact statement (KFS)',
      titleHi: 'मुख्य तथ्य विवरण (KFS) प्रिंट करें',
      fileSlug: 'KFS',
      descEn: 'RBI mandated APR, annualized rate, and all-inclusive cost',
      descHi: 'RBI द्वारा निर्धारित APR एवं कुल लागत विवरण'
    },
    {
      id: 'kyc_consent',
      titleEn: 'KYC consent (client consent for use of KYC)',
      titleHi: 'केवाईसी सहमति (UIDAI एवं CKYC)',
      fileSlug: 'KYC_Consent',
      descEn: 'UIDAI authentication and CKYC declaration form',
      descHi: 'UIDAI सत्यापन एवं CKYC सहमति घोषणा पत्र'
    },
    {
      id: 'sanction_letter',
      titleEn: 'Print sanction letter',
      titleHi: 'ऋण स्वीकृति पत्र प्रिंट करें',
      fileSlug: 'Sanction_Letter',
      descEn: 'Official sanction letter specifying principal, interest, and terms',
      descHi: 'मूलधन, ब्याज एवं शर्तों सहित स्वीकृति पत्र'
    },
    {
      id: 'loan_agreement',
      titleEn: 'Print loan agreement',
      titleHi: 'ऋण अनुबंध पत्र प्रिंट करें',
      fileSlug: 'Loan_Agreement',
      descEn: 'Legal contract under Indian Contract Act & RBI MFI norms',
      descHi: 'भारतीय अनुबंध अधिनियम एवं RBI नियमों के अंतर्गत'
    },
    {
      id: 'client_passbook',
      titleEn: 'Print client loan passbook',
      titleHi: 'ग्राहक ऋण पासबुक प्रिंट करें',
      fileSlug: 'Client_Passbook',
      descEn: 'Borrower photo, loan summary & full EMI repayment schedule',
      descHi: 'ग्राहक फोटो, ऋण विवरण एवं पूरी किस्त भुगतान सारणी'
    }
  ];

  const isHi = docLanguage === 'hi';
  const freqLabelHi =
    activeLoan?.frequency === 'weekly'
      ? 'साप्ताहिक'
      : activeLoan?.frequency === 'fortnightly'
      ? 'पाक्षिक'
      : 'मासिक';
  const interestTypeHi =
    activeLoan?.interestType === 'flat' ? 'फ्लैट' : 'घटते शेष (Reducing)';

  const handleOnePagePrint = () => {
    setPdfNotice(null);
    const meta = docList.find(d => d.id === docType);
    triggerInstantPrint(printRef.current, {
      title: `Siddhi_Finance_${meta?.fileSlug || 'Document'}_${activeLoan?.loanNo || ''}`,
      pageSize: docType === 'promissory_note' ? 'a4-half' : 'a4-full',
      withGoldBorder: true
    });
  };

  const inlineImageToDataUrl = (imgEl: HTMLImageElement, maxDim = 600): Promise<string | null> => {
    return new Promise((resolve) => {
      try {
        const src = imgEl.getAttribute('src') || imgEl.src;
        if (!src) return resolve(null);
        if (src.startsWith('data:')) return resolve(src);

        const drawToDataUrl = (source: HTMLImageElement) => {
          try {
            const natW = source.naturalWidth || 200;
            const natH = source.naturalHeight || 200;
            const scale = Math.min(1, maxDim / Math.max(natW, natH));
            const canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round(natW * scale));
            canvas.height = Math.max(1, Math.round(natH * scale));
            const ctx = canvas.getContext('2d');
            if (!ctx) return resolve(null);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
            resolve(canvas.toDataURL('image/png'));
          } catch {
            resolve(null);
          }
        };

        if (imgEl.complete && imgEl.naturalWidth > 0) {
          drawToDataUrl(imgEl);
          return;
        }

        const loader = new Image();
        loader.crossOrigin = 'anonymous';
        loader.onload = () => drawToDataUrl(loader);
        loader.onerror = () => resolve(null);
        loader.src = src;
      } catch {
        resolve(null);
      }
    });
  };

  const handleDownloadPdf = async () => {
    if (!printRef.current || !activeLoan) return;
    setIsGeneratingPdf(true);
    setPdfNotice(null);

    // Capture inside an isolated offscreen true-A4-width wrapper with a 6px white
    // safety frame around the border so all 4 sides of the gold double border
    // (especially the bottom border) are NEVER clipped by html-to-image!
    const host = document.createElement('div');
    host.style.position = 'fixed';
    host.style.left = '-99999px';
    host.style.top = '0';
    host.style.width = '806px';
    host.style.background = '#ffffff';
    host.style.padding = '0';
    host.style.margin = '0';
    host.style.zIndex = '-1';

    try {
      const originalImgs = Array.from(printRef.current.querySelectorAll('img'));
      const clone = printRef.current.cloneNode(true) as HTMLDivElement;
      clone.style.boxSizing = 'border-box';
      clone.style.width = '794px';
      clone.style.maxWidth = '794px';
      clone.style.minWidth = '794px';
      clone.style.height = 'auto';
      clone.style.margin = '0';
      clone.style.boxShadow = 'none';
      clone.style.transform = 'none';
      clone.style.borderRadius = '0';
      clone.style.border = '6px double #d97706';

      // Safety frame around clone guarantees zero edge clipping
      const captureFrame = document.createElement('div');
      captureFrame.style.boxSizing = 'border-box';
      captureFrame.style.width = '806px';
      captureFrame.style.padding = '6px';
      captureFrame.style.background = '#ffffff';
      captureFrame.style.margin = '0';

      // Pre-inline every <img> as a compact data URL so html-to-image never fails
      // fetching local/large PNG assets (cacheBust/loadResourceDataURL bug).
      const cloneImgs = Array.from(clone.querySelectorAll('img'));
      await Promise.all(
        cloneImgs.map(async (cImg, idx) => {
          const orig = originalImgs[idx] || cImg;
          const dataUrl = await inlineImageToDataUrl(orig, 512);
          if (dataUrl) {
            cImg.setAttribute('src', dataUrl);
          } else {
            cImg.removeAttribute('src');
            cImg.style.display = 'none';
          }
        })
      );

      captureFrame.appendChild(clone);
      host.appendChild(captureFrame);
      document.body.appendChild(host);

      // Give layout a frame to settle at exact width
      await new Promise(resolve => setTimeout(resolve, 120));

      const frameRect = captureFrame.getBoundingClientRect();
      const captureWidth = Math.ceil(Math.max(captureFrame.offsetWidth, frameRect.width, 806));
      const captureHeight = Math.ceil(Math.max(captureFrame.offsetHeight, frameRect.height, clone.offsetHeight + 12));

      const dataUrl = await toPng(captureFrame, {
        cacheBust: false,
        skipAutoScale: true,
        pixelRatio: 2,
        width: captureWidth,
        height: captureHeight,
        backgroundColor: '#ffffff',
        style: {
          margin: '0',
          boxShadow: 'none',
          transform: 'none'
        }
      });

      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      const pageWidth = pdf.internal.pageSize.getWidth(); // 210mm
      const pageHeight = pdf.internal.pageSize.getHeight(); // 297mm
      const margin = 6;
      const maxWidth = pageWidth - margin * 2; // 198mm
      const maxHeight =
        docType === 'promissory_note'
          ? 142 // Crisp half A4 page height
          : pageHeight - margin * 2; // Full A4 page height (285mm)

      const img = new Image();
      img.src = dataUrl;
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Image load failed'));
      });

      const imgRatio = img.width / img.height;
      let renderWidth = maxWidth;
      let renderHeight = renderWidth / imgRatio;

      if (renderHeight > maxHeight) {
        renderHeight = maxHeight;
        renderWidth = renderHeight * imgRatio;
      }

      const xOffset = (pageWidth - renderWidth) / 2;
      const yOffset = margin;

      pdf.addImage(dataUrl, 'PNG', xOffset, yOffset, renderWidth, renderHeight, undefined, 'FAST');

      const slug = docList.find(d => d.id === docType)?.fileSlug || 'Document';
      const langTag = docLanguage === 'hi' ? 'HI' : 'EN';
      const safeLoanNo = activeLoan.loanNo.replace(/[^a-zA-Z0-9_-]/g, '_');
      pdf.save(`Siddhi_Finance_${slug}_${safeLoanNo}_${langTag}.pdf`);

      setPdfNotice(
        docType === 'promissory_note'
          ? isHi
            ? 'DP Note (हाफ A4 पेज PDF) सफलतापूर्वक डाउनलोड हो गया!'
            : 'DP Note (Half A4 Page PDF) downloaded successfully!'
          : isHi
          ? 'फुल A4 पेज PDF सफलतापूर्वक डाउनलोड हो गई!'
          : 'Full A4 Page PDF downloaded successfully!'
      );
      setTimeout(() => setPdfNotice(null), 3500);
    } catch (err) {
      console.error('PDF generation failed, falling back to print dialog:', err);
      handleOnePagePrint();
    } finally {
      if (host.parentNode) {
        host.parentNode.removeChild(host);
      }
      setIsGeneratingPdf(false);
    }
  };

  if (!activeLoan || !activeCustomer) {
    return (
      <div className="p-6 text-slate-400 text-center">
        No loans available for document generation.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Top Banner (No-Print) */}
      <div className="no-print flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-5 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-xl">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <FileText className="w-5 h-5 text-amber-400" />
            <span>
              {isHi
                ? 'विधिक दस्तावेज़ एवं प्रिंट केंद्र'
                : 'Official Legal Documentation Center'}
            </span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {isHi
              ? 'सभी 7 दस्तावेज़ (पासबुक सहित) हिन्दी / English में बदलें, 1-पेज में प्रिंट करें या सीधे PDF डाउनलोड करें।'
              : 'Switch all 7 documents (including Passbook) between English & Hindi, print on 1 A4 page, or download PDF directly.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Quick Language Convert Button */}
          <button
            type="button"
            onClick={() => setDocLanguage(isHi ? 'en' : 'hi')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold border transition-all cursor-pointer ${
              isHi
                ? 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-400/50'
                : 'bg-blue-600 hover:bg-blue-500 text-white border-blue-400/50'
            }`}
          >
            <Globe className="w-4 h-4" />
            <span>{isHi ? 'Convert to English' : 'हिन्दी में बदलें'}</span>
          </button>

          {/* One-Page Print Button */}
          <button
            type="button"
            onClick={handleOnePagePrint}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold rounded-xl text-xs shadow-md transition-all cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>{isHi ? '1-पेज प्रिंट (A4)' : '1-Page Print (A4)'}</span>
          </button>

          {/* Direct PDF Download Button */}
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={isGeneratingPdf}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white font-extrabold rounded-xl text-xs shadow-md transition-all cursor-pointer"
          >
            {isGeneratingPdf ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            <span>
              {isGeneratingPdf
                ? isHi
                  ? 'PDF बन रही है...'
                  : 'Preparing PDF...'
                : isHi
                ? 'PDF डाउनलोड करें'
                : 'Download PDF (1 Page)'}
            </span>
          </button>
        </div>
      </div>

      {pdfNotice && (
        <div className="no-print flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-bold">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{pdfNotice}</span>
        </div>
      )}

      {/* Grid: Left Document Navigator, Right Printable Letterhead Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 4 Cols: Document Switcher & Target Loan Selector */}
        <div className="no-print lg:col-span-4 space-y-4">
          {/* Select Loan */}
          <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-xl space-y-2">
            <label className="block text-xs font-bold text-slate-300">
              {isHi
                ? 'ऋण एवं ग्राहक खाता चुनें:'
                : 'Select Loan & Borrower Account:'}
            </label>
            <select
              value={activeLoanId}
              onChange={(e) => setActiveLoanId(e.target.value)}
              className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-blue-500"
            >
              {loans.map(l => (
                <option key={l.id} value={l.id}>
                  {l.loanNo} - {l.customerName} ({formatINR(l.principal)})
                </option>
              ))}
            </select>
          </div>

          {/* List of Available Legal Documents (6 Exact Options) */}
          <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-xl space-y-3">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
              {isHi ? 'दस्तावेज़ टेम्पलेट चुनें:' : 'Select Document Template:'}
            </span>
            {docList.map(item => {
              const isActive = docType === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setDocType(item.id)}
                  className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-start justify-between gap-2 cursor-pointer ${
                    isActive
                      ? 'bg-blue-600 border-blue-400/60 text-white'
                      : 'bg-slate-800/90 border-slate-700/80 hover:bg-slate-700/90 text-slate-100'
                  }`}
                >
                  <div>
                    <h4 className="text-xs font-bold">
                      {isHi ? item.titleHi : item.titleEn}
                    </h4>
                    <p
                      className={`text-[10px] mt-0.5 line-clamp-1 ${
                        isActive ? 'text-blue-100' : 'text-slate-400'
                      }`}
                    >
                      {isHi ? item.descHi : item.descEn}
                    </p>
                  </div>
                  <ChevronRight
                    className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${
                      isActive ? 'text-white' : 'text-slate-400'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Right 8 Cols: Action Strip + Live Printable A4 Letterhead Document */}
        <div className="lg:col-span-8 flex flex-col items-center gap-3">
          {/* Per-Document Control Bar right above the paper */}
          <div className="no-print w-full max-w-[800px] flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-900/80 border border-slate-800">
            <div className="flex items-center bg-slate-800 p-0.5 rounded-lg border border-slate-700 text-xs font-bold">
              <button
                type="button"
                onClick={() => setDocLanguage('en')}
                className={`px-3 py-1 rounded-md transition-colors cursor-pointer ${
                  !isHi ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setDocLanguage('hi')}
                className={`px-3 py-1 rounded-md transition-colors cursor-pointer ${
                  isHi ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                हिन्दी
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleOnePagePrint}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-[11px] cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{isHi ? '1-पेज प्रिंट' : '1-Page Print'}</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={isGeneratingPdf}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white font-extrabold text-[11px] cursor-pointer"
              >
                {isGeneratingPdf ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Download className="w-3.5 h-3.5" />
                )}
                <span>{isHi ? 'PDF डाउनलोड' : 'Download PDF'}</span>
              </button>
            </div>
          </div>

          {/* Crisp True-A4 Horizontal Scroll Preview Wrapper (never collapses on mobile!) */}
          <div className="w-full overflow-x-auto pb-2 flex justify-start lg:justify-center">
            <div
              ref={printRef}
              className={`print-page bg-white text-slate-900 rounded-xl shadow-2xl border-[6px] border-double border-amber-600 select-text leading-snug shrink-0 ${
                docType === 'promissory_note'
                  ? 'dp-note-half w-[794px] max-w-[794px] p-5'
                  : 'print-page-full w-[794px] max-w-[794px] min-h-[1080px] p-8 flex flex-col justify-between'
              }`}
            >
              {/* Formal Corporate Letterhead (Always horizontal row) */}
              <div className={`flex flex-row items-center justify-between border-b-2 border-slate-900 gap-4 ${
                docType === 'promissory_note' ? 'pb-2.5 mb-3' : 'pb-4 mb-5'
              }`}>
                <div className="flex flex-row items-center gap-3 min-w-0">
                  <div className={`rounded-lg overflow-hidden border-2 border-slate-900 shrink-0 bg-white ${
                    docType === 'promissory_note' ? 'w-11 h-11' : 'w-14 h-14'
                  }`}>
                    <img
                      src={siddhiEmblem}
                      alt="Siddhi Communication & Finance Services Logo"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <h1 className={`font-black text-slate-950 uppercase tracking-tight leading-tight ${
                      docType === 'promissory_note' ? 'text-sm' : 'text-base'
                    }`}>
                      {isHi ? 'सिद्धि कम्युनिकेशन एंड फाइनेंस सर्विसेज' : settings.companyName}
                    </h1>
                    <p className="text-[10px] font-bold text-slate-700 tracking-wide">
                      {isHi ? 'स्मार्ट फाइनेंस, सरल प्रबंधन' : settings.tagline} · {settings.address}
                    </p>
                    <p className="text-[9.5px] text-slate-500 font-mono mt-0.5">
                      {settings.cin} &nbsp;|&nbsp; {settings.rbiMfiReg}
                    </p>
                  </div>
                </div>

                <div className="text-right text-[10px] font-mono shrink-0 leading-tight">
                  <p className="font-bold text-slate-900">
                    {isHi ? 'संदर्भ: ' : 'REF: '}
                    {activeLoan.loanNo}
                  </p>
                  <p className="text-slate-600">
                    {isHi ? 'दिनांक: ' : 'DATE: '}
                    {formatDateIndian(new Date().toISOString().split('T')[0])}
                  </p>
                  <p className="text-slate-600">
                    {isHi ? 'शाखा: कुशीनगर (BR-KSN)' : 'BRANCH: Kushinagar (BR-KSN)'}
                  </p>
                </div>
              </div>

              {/* 1. DEMAND PROMISSORY NOTE (Compact Half-A4 Layout, Revenue Stamp Upper-Left, Guarantor Right) */}
              {docType === 'promissory_note' && (
                <div className="space-y-2.5 text-[11px] leading-snug">
                  {/* Heading + Amount Strip side-by-side */}
                  <div className="flex flex-row items-center justify-between gap-3 px-3 py-2 bg-amber-50/80 border border-amber-400 rounded-md">
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-bold text-slate-800 uppercase text-[10px]">
                        {isHi ? 'ऋण राशि:' : 'Amount:'}
                      </span>
                      <span className="px-2.5 py-0.5 bg-white border-2 border-slate-900 rounded font-mono font-black text-xs text-slate-950 tabular-nums">
                        {formatINR(activeLoan.principal)}/-
                      </span>
                    </div>

                    <div className="text-center flex-1">
                      <h2 className="text-sm font-extrabold uppercase tracking-wide text-slate-950 border-b border-slate-900 inline-block">
                        {isHi
                          ? 'मांग प्रतिज्ञा पत्र (DEMAND PROMISSORY NOTE)'
                          : 'DEMAND PROMISSORY NOTE (D.P. NOTE)'}
                      </h2>
                      <p className="text-[9px] font-semibold text-slate-600">
                        {isHi
                          ? '(परक्राम्य लिखत अधिनियम, 1881 की धारा 4 के अंतर्गत)'
                          : '(Under Section 4 of the Negotiable Instruments Act, 1881)'}
                      </p>
                    </div>

                    <div className="text-right text-[10px] font-semibold text-slate-800 shrink-0 leading-tight">
                      <p>
                        {isHi ? 'स्थान: ' : 'Place: '}
                        <span className="font-bold text-slate-950">
                          {isHi ? 'कुशीनगर, उ.प्र.' : 'Kushinagar, U.P.'}
                        </span>
                      </p>
                      <p>
                        {isHi ? 'दिनांक: ' : 'Date: '}
                        <span className="font-mono font-bold text-slate-950">
                          {formatDateIndian(activeLoan.appliedDate)}
                        </span>
                      </p>
                    </div>
                  </div>

                  {/* Signature / Revenue Stamp Row (TOP-LEFT: Revenue Stamp Ticket, RIGHT: Guarantor Sign) */}
                  <div className="flex flex-row items-stretch justify-between gap-4 pt-1">
                    {/* UPPER LEFT: Revenue Stamp ("टिकट") + Borrower Cross-Signature */}
                    <div className="w-60 shrink-0 flex flex-col items-center text-center px-3 py-2 border border-red-300 rounded-md bg-red-50/30">
                      <p className="text-[9px] font-extrabold uppercase tracking-wider text-slate-800 mb-1">
                        {isHi ? 'राजस्व टिकट पर हस्ताक्षर करें' : 'Sign Across Revenue Stamp'}
                      </p>
                      <div className="relative flex items-center justify-center w-24 h-24 bg-white border border-dashed border-red-500 rounded-sm p-0.5 mb-1">
                        <img
                          src="/assets/aistudio/file_000000007b449211827d83a95cbf109a_9a56087d.png"
                          alt="Indian Revenue Stamp 100 P."
                          className="w-full h-full object-contain mix-blend-multiply select-none pointer-events-none"
                          style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}
                        />
                      </div>
                      <p className="font-extrabold text-[10px] text-slate-950">
                        {isHi ? 'ऋणधारक हस्ताक्षर / अंगूठा निशान' : 'Borrower Signature / LTI'}
                      </p>
                      <p className="text-[9.5px] font-bold text-slate-700 leading-tight">{activeCustomer.name}</p>
                    </div>

                    {/* CENTER: Legal Promise Body */}
                    <div className="flex-1 px-3 py-2 border border-slate-300 rounded-md bg-white text-justify text-[11px] leading-relaxed text-slate-900 flex flex-col justify-center gap-1.5">
                      {isHi ? (
                        <>
                          <p>
                            मांग पर, मैं/हम <strong>{activeCustomer.name}</strong>{' '}
                            {activeCustomer.gender === 'female' ? 'पत्नी/पुत्री' : 'पुत्र'}{' '}
                            <strong>{activeCustomer.fatherOrHusbandName}</strong>, निवासी{' '}
                            <strong>
                              {activeCustomer.address || activeCustomer.village}, {activeCustomer.district} - {activeCustomer.pinCode}
                            </strong>{' '}
                            (मोबाइल: <span className="font-mono font-semibold">+91 {activeCustomer.mobile}</span>, आधार:{' '}
                            <span className="font-mono font-semibold">{activeCustomer.aadhaarNo}</span>), एतद्द्वारा{' '}
                            <strong>सिद्धि कम्युनिकेशन एंड फाइनेंस सर्विसेज</strong> को{' '}
                            <strong>{formatINR(activeLoan.principal)}/-</strong> (अक्षरों में:{' '}
                            <strong>{amountInWords(activeLoan.principal)}</strong>) की धनराशि,{' '}
                            <strong>{activeLoan.interestRate}% वार्षिक</strong> ({interestTypeHi}) ब्याज सहित मांग पर अदा करने का वचन देता/देती/देते हैं।
                          </p>
                          <p>
                            उक्त ऋण का पुनर्भुगतान <strong>{activeLoan.tenure}</strong> {freqLabelHi} किस्तों (प्रत्येक किस्त{' '}
                            <strong>{formatINR(activeLoan.emiAmount)}/-</strong>, कुल देय{' '}
                            <strong>{formatINR(activeLoan.totalRepayable)}/-</strong>) में किया जाएगा।
                          </p>
                        </>
                      ) : (
                        <>
                          <p>
                            ON DEMAND, I/We <strong>{activeCustomer.name}</strong>,{' '}
                            {activeCustomer.gender === 'female' ? 'W/o' : 'S/o'}{' '}
                            <strong>{activeCustomer.fatherOrHusbandName}</strong>, residing at{' '}
                            <strong>
                              {activeCustomer.address || activeCustomer.village}, {activeCustomer.district} - {activeCustomer.pinCode}
                            </strong>{' '}
                            (Mob: <span className="font-mono font-semibold">+91 {activeCustomer.mobile}</span>, Aadhaar:{' '}
                            <span className="font-mono font-semibold">{activeCustomer.aadhaarNo}</span>), promise to pay to{' '}
                            <strong>{settings.companyName}</strong>, or order, the sum of{' '}
                            <strong>{formatINR(activeLoan.principal)}/-</strong> (Rupees{' '}
                            <strong>{amountInWords(activeLoan.principal)}</strong>), for value received, with interest at{' '}
                            <strong>{activeLoan.interestRate}% p.a.</strong> ({activeLoan.interestType}).
                          </p>
                          <p>
                            Repayment shall be made in <strong>{activeLoan.tenure}</strong> consecutive{' '}
                            <strong>{activeLoan.frequency}</strong> installments of{' '}
                            <strong>{formatINR(activeLoan.emiAmount)}/-</strong> each (Total Repayable:{' '}
                            <strong>{formatINR(activeLoan.totalRepayable)}/-</strong>).
                          </p>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Bottom Strip: 4-Col Loan Summary (Left/Center) + Guarantor Signature (Right Side) */}
                  <div className="flex flex-row items-end justify-between gap-4 pt-2 border-t border-slate-300">
                    <div className="flex-1 grid grid-cols-4 gap-2 text-[10px]">
                      <div className="p-1.5 bg-slate-50 border border-slate-300 rounded">
                        <span className="text-slate-500 block text-[9px]">
                          {isHi ? 'ऋण खाता सं.' : 'Loan A/c No.'}
                        </span>
                        <span className="font-mono font-bold text-slate-950">{activeLoan.loanNo}</span>
                      </div>
                      <div className="p-1.5 bg-slate-50 border border-slate-300 rounded">
                        <span className="text-slate-500 block text-[9px]">
                          {isHi ? 'ग्राहक आईडी' : 'Customer ID'}
                        </span>
                        <span className="font-mono font-bold text-slate-950">{activeCustomer.customerId}</span>
                      </div>
                      <div className="p-1.5 bg-slate-50 border border-slate-300 rounded">
                        <span className="text-slate-500 block text-[9px]">
                          {isHi ? 'ब्याज दर' : 'Interest'}
                        </span>
                        <span className="font-mono font-bold text-slate-950">{activeLoan.interestRate}% p.a.</span>
                      </div>
                      <div className="p-1.5 bg-slate-50 border border-slate-300 rounded">
                        <span className="text-slate-500 block text-[9px]">
                          {isHi ? 'किस्त (EMI)' : 'EMI Amount'}
                        </span>
                        <span className="font-mono font-bold text-slate-950">{formatINR(activeLoan.emiAmount)}</span>
                      </div>
                    </div>

                    {/* RIGHT SIDE: Guarantor / Co-Borrower Signature */}
                    <div className="w-56 shrink-0 text-center px-3 py-2 border border-slate-300 rounded-md bg-slate-50/70">
                      <div className="border-b border-slate-800 h-10 mb-1"></div>
                      <p className="font-extrabold text-[10px] text-slate-950">
                        {isHi
                          ? 'जमानतदार / सह-ऋणधारक हस्ताक्षर'
                          : 'Guarantor / Co-Borrower Sign'}
                      </p>
                      <p className="text-[9.5px] font-semibold text-slate-700 leading-tight">
                        {activeLoan.guarantorName} ({activeLoan.guarantorRelation})
                      </p>
                      <p className="text-[9px] text-slate-500 mt-0.5">
                        {isHi ? 'दिनांक: ______________' : 'Date: ______________'}
                      </p>
                    </div>
                  </div>

                  <div className="text-center text-[8.5px] text-slate-500 pt-1 border-t border-slate-200">
                    {isHi
                      ? `यह मांग प्रतिज्ञा पत्र ${settings.companyName} के ऋण खाता ${activeLoan.loanNo} के लिए मूल रूप से जारी किया गया है।`
                      : `This Demand Promissory Note is issued exclusively for Loan Account ${activeLoan.loanNo} with ${settings.companyName}.`}
                  </div>
                </div>
              )}

            {/* 2. KEY FACT STATEMENT (KFS) */}
            {docType === 'key_fact_statement' && (
              <div className="flex-1 flex flex-col justify-between gap-5 text-xs">
                <div className="space-y-5">
                <div className="text-center py-1">
                  <h2 className="text-base font-extrabold uppercase tracking-wide border-b-2 border-slate-900 pb-1 inline-block text-slate-950">
                    {isHi
                      ? 'मुख्य तथ्य विवरण (KEY FACT STATEMENT - KFS)'
                      : 'KEY FACT STATEMENT (KFS) - RBI MANDATED'}
                  </h2>
                  <p className="text-slate-600 text-[10px] mt-1">
                    {isHi
                      ? 'भारतीय रिजर्व बैंक (RBI) के माइक्रोफाइनेंस ऋण दिशानिर्देशों के अंतर्गत सभी लागतों का पारदर्शी विवरण'
                      : 'As per RBI Master Direction on Regulatory Framework for Microfinance Loans'}
                  </p>
                </div>

                <div className="p-2.5 bg-slate-50 border border-slate-300 rounded-lg flex flex-wrap justify-between gap-2 text-[11px]">
                  <span>
                    <strong>{isHi ? 'ऋणधारक: ' : 'Borrower: '}</strong>
                    {activeCustomer.name}
                  </span>
                  <span>
                    <strong>{isHi ? 'खाता सं.: ' : 'Loan No.: '}</strong>
                    <span className="font-mono">{activeLoan.loanNo}</span>
                  </span>
                </div>

                <table className="w-full border border-slate-300 text-left text-xs">
                  <tbody className="divide-y divide-slate-300">
                    <tr className="bg-slate-50">
                      <td className="p-2 border-r border-slate-300 font-semibold w-1/2">
                        {isHi ? '1. ऋण मूलधन राशि' : '1. Loan Principal Amount'}
                      </td>
                      <td className="p-2 font-bold font-mono">{formatINR(activeLoan.principal)}</td>
                    </tr>
                    <tr>
                      <td className="p-2 border-r border-slate-300 font-semibold">
                        {isHi ? '2. शुद्ध वितरण राशि (शुल्क कटौती के बाद)' : '2. Net Disbursed Amount (After Fees)'}
                      </td>
                      <td className="p-2 font-bold font-mono text-emerald-800">
                        {formatINR(activeLoan.netDisbursedAmount)}
                      </td>
                    </tr>
                    <tr className="bg-slate-50">
                      <td className="p-2 border-r border-slate-300 font-semibold">
                        {isHi ? '3. ब्याज दर का प्रकार एवं प्रतिशत' : '3. Interest Rate Type & %'}
                      </td>
                      <td className="p-2 font-mono">
                        {activeLoan.interestRate}% {isHi ? 'वार्षिक' : 'p.a.'} (
                        {isHi ? interestTypeHi : activeLoan.interestType})
                      </td>
                    </tr>
                    <tr>
                      <td className="p-2 border-r border-slate-300 font-semibold">
                        {isHi ? '4. वार्षिक प्रतिशत दर (APR)' : '4. Annual Percentage Rate (APR)'}
                      </td>
                      <td className="p-2 font-mono font-bold text-blue-900">
                        {(activeLoan.interestRate * 1.15).toFixed(2)}%{' '}
                        {isHi ? '(सभी शुल्कों सहित)' : 'All-Inclusive'}
                      </td>
                    </tr>
                    <tr className="bg-slate-50">
                      <td className="p-2 border-r border-slate-300 font-semibold">
                        {isHi ? '5. कुल देय ब्याज राशि' : '5. Total Interest Payable'}
                      </td>
                      <td className="p-2 font-mono font-bold">{formatINR(activeLoan.totalInterest)}</td>
                    </tr>
                    <tr>
                      <td className="p-2 border-r border-slate-300 font-semibold">
                        {isHi ? '6. प्रोसेसिंग शुल्क + GST (18%)' : '6. Processing Fee + GST (18%)'}
                      </td>
                      <td className="p-2 font-mono">
                        {formatINR(activeLoan.processingFeeAmount + activeLoan.gstAmount)}
                      </td>
                    </tr>
                    <tr className="bg-slate-50">
                      <td className="p-2 border-r border-slate-300 font-semibold">
                        {isHi ? '7. कुल पुनर्भुगतान राशि (मूलधन + ब्याज)' : '7. Total Repayable Amount (Principal + Interest)'}
                      </td>
                      <td className="p-2 font-mono font-bold text-slate-950">
                        {formatINR(activeLoan.totalRepayable)}
                      </td>
                    </tr>
                    <tr>
                      <td className="p-2 border-r border-slate-300 font-semibold">
                        {isHi ? '8. किस्त अवधि एवं राशि' : '8. Repayment Tenure & Frequency'}
                      </td>
                      <td className="p-2 capitalize">
                        {activeLoan.tenure} {isHi ? freqLabelHi : activeLoan.frequency}{' '}
                        {isHi ? 'किस्तें — प्रत्येक' : 'Installments of'} {formatINR(activeLoan.emiAmount)}
                      </td>
                    </tr>
                    <tr className="bg-slate-50">
                      <td className="p-2 border-r border-slate-300 font-semibold">
                        {isHi ? '9. पूर्व-भुगतान / फोरक्लोजर शुल्क' : '9. Prepayment / Foreclosure Penalty'}
                      </td>
                      <td className="p-2 font-bold text-emerald-700">
                        {isHi ? 'शून्य (RBI नियम अनुसार कोई शुल्क नहीं)' : 'NIL (Zero Penalty as per RBI)'}
                      </td>
                    </tr>
                  </tbody>
                </table>

                <div className="p-3 bg-amber-50 border border-amber-300 rounded-lg text-[11px] text-amber-950 space-y-1">
                  <p className="font-extrabold uppercase text-[10.5px]">
                    {isHi ? 'भाग-B: अन्य महत्वपूर्ण RBI खुलासे एवं शुल्क विवरण' : 'Part B: Additional RBI Disclosures & Charges'}
                  </p>
                  <table className="w-full text-[10.5px] border-collapse">
                    <tbody className="divide-y divide-amber-200/80">
                      <tr>
                        <td className="py-1 font-semibold w-1/2">{isHi ? '10. ऋण का प्रकार / जमानत (Collateral)' : '10. Loan Nature / Collateral Status'}</td>
                        <td className="py-1 font-bold">{isHi ? 'बिना जमानत (Collateral-Free Microfinance Loan)' : 'Unsecured / Collateral-Free Microfinance Loan'}</td>
                      </tr>
                      <tr>
                        <td className="py-1 font-semibold">{isHi ? '11. कूलिंग-ऑफ / रद्द करने की अवधि' : '11. Cooling-off / Look-up Period'}</td>
                        <td className="py-1 font-semibold">{isHi ? 'वितरण के 3 कार्यदिवस (बिना किसी अतिरिक्त शुल्क के)' : '3 Working Days from Disbursement (Zero Penalty)'}</td>
                      </tr>
                      <tr>
                        <td className="py-1 font-semibold">{isHi ? '12. ऋण बीमा शुल्क (यदि लागू हो)' : '12. Credit Life Insurance Charge (if applicable)'}</td>
                        <td className="py-1 font-mono font-semibold">{formatINR(activeLoan.insuranceAmount || 0)} {isHi ? '(स्वेच्छा से)' : '(Optional)'}</td>
                      </tr>
                      <tr>
                        <td className="py-1 font-semibold">{isHi ? '13. विलंबित भुगतान शुल्क' : '13. Overdue / Penal Charges'}</td>
                        <td className="py-1">{isHi ? 'कोई चक्रवृद्धि ब्याज नहीं; केवल RBI मानक पारदर्शी शुल्क' : 'No compounding; transparent RBI-compliant charges only'}</td>
                      </tr>
                      <tr>
                        <td className="py-1 font-semibold">{isHi ? '14. परिवार की आय का FOIR मूल्यांकन' : '14. Household Repayment Capacity (FOIR)'}</td>
                        <td className="py-1">{isHi ? 'कुल EMI मासिक पारिवारिक आय के 50% से कम निर्धारित' : 'Total EMI capped at ≤50% of monthly household income'}</td>
                      </tr>
                      <tr>
                        <td className="py-1 font-semibold">{isHi ? '15. कोई छुपा शुल्क नहीं' : '15. Hidden Charges Declaration'}</td>
                        <td className="py-1 font-bold text-emerald-800">{isHi ? 'शून्य (सभी लागत इस KFS में शामिल हैं)' : 'NIL (All costs fully disclosed in this KFS)'}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Part C: 3-Level Grievance Redressal Matrix */}
                <div className="p-3 bg-slate-50 border border-slate-300 rounded-lg text-[10.5px] space-y-1.5">
                  <p className="font-extrabold uppercase text-slate-900 border-b border-slate-300 pb-1">
                    {isHi ? 'भाग-C: वसूली प्रक्रिया एवं शिकायत निवारण तंत्र (RBI Ombudsman)' : 'Part C: Recovery Mechanism & 3-Tier Grievance Redressal'}
                  </p>
                  {isHi ? (
                    <div className="space-y-1 text-slate-800 leading-snug">
                      <p><strong>स्तर 1 (शाखा प्रबंधक):</strong> कुशीनगर मुख्य शाखा (BR-KSN), टोल-फ्री हेल्पलाइन <strong>1800-123-4567</strong> (निपटान समय: 7 कार्यदिवस)।</p>
                      <p><strong>स्तर 2 (प्रमुख नोडल अधिकारी):</strong> सिद्धि कम्युनिकेशन एंड फाइनेंस सर्विसेज, ईमेल: <span className="font-mono">{settings.email}</span> (निपटान समय: 15 कार्यदिवस)।</p>
                      <p><strong>स्तर 3 (RBI लोकपाल):</strong> यदि 30 दिनों के भीतर समाधान नहीं होता है, तो ग्राहक भारतीय रिजर्व बैंक एकीकृत लोकपाल योजना के अंतर्गत <strong>cms.rbi.org.in</strong> पर शिकायत दर्ज कर सकते हैं।</p>
                      <p><strong>वसूली आचार संहिता:</strong> ऋण वसूली केवल केंद्र बैठक स्थल या शाखा पर प्रातः 8:00 से सायं 7:00 बजे के बीच सभ्य व मर्यादित तरीके से की जाएगी।</p>
                    </div>
                  ) : (
                    <div className="space-y-1 text-slate-800 leading-snug">
                      <p><strong>Level 1 (Branch Manager):</strong> Kushinagar Main Branch (BR-KSN), Toll-Free Helpline <strong>1800-123-4567</strong> (Resolution: 7 working days).</p>
                      <p><strong>Level 2 (Principal Nodal Officer):</strong> Siddhi Communication &amp; Finance Services, Email: <span className="font-mono">{settings.email}</span> (Resolution: 15 working days).</p>
                      <p><strong>Level 3 (RBI Integrated Ombudsman):</strong> If unresolved within 30 days, borrower may escalate online at <strong>cms.rbi.org.in</strong> under the RBI Integrated Ombudsman Scheme.</p>
                      <p><strong>Fair Recovery Conduct:</strong> Collections occur strictly between 8:00 AM and 7:00 PM at designated Kendra/branch locations without harassment or coercion.</p>
                    </div>
                  )}
                </div>

                {/* Borrower Vernacular Acknowledgment */}
                <div className="p-2.5 bg-blue-50/70 border border-blue-200 rounded-lg text-[10.5px] text-slate-800 leading-snug">
                  <strong>{isHi ? 'ऋणधारक की घोषणा: ' : 'Borrower Declaration: '}</strong>
                  {isHi
                    ? 'मैंने यह मुख्य तथ्य विवरण (KFS) अपनी पसंद की भाषा में पढ़/सुन व समझ लिया है तथा इसकी एक प्रति मुझे ऋण वितरण से पूर्व प्राप्त हो गई है। मैं सभी शर्तों, ब्याज दर (APR) और पुनर्भुगतान अनुसूची से सहमत हूँ।'
                    : 'I confirm that this Key Fact Statement (KFS) has been explained to me in my preferred language, and I have received a copy prior to loan disbursement. I understand and accept the APR, fees, and repayment schedule.'}
                </div>

                </div>

                <div className="flex justify-between items-end pt-10 mt-auto border-t border-slate-300">
                  <div className="text-center">
                    <div className="w-44 border-b border-slate-600 mb-1.5"></div>
                    <p className="font-bold text-[11px]">
                      {isHi ? 'ऋणधारक के हस्ताक्षर / अंगूठा निशान' : 'Borrower Signature / Thumb'}
                    </p>
                  </div>
                  <div className="text-center">
                    <div className="w-44 border-b border-slate-600 mb-1.5"></div>
                    <p className="font-bold text-[11px]">
                      {isHi ? 'अधिकृत अधिकारी मुहर एवं हस्ताक्षर' : 'Authorized Officer Stamp'}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* 3. SANCTION LETTER */}
            {docType === 'sanction_letter' && (
              <div className="flex-1 flex flex-col justify-between gap-5 text-xs">
                <div className="space-y-5">
                <div className="text-center py-1">
                  <h2 className="text-base font-extrabold uppercase tracking-wide border-b-2 border-slate-900 pb-1 inline-block text-slate-950">
                    {isHi ? 'ऋण स्वीकृति पत्र (LOAN SANCTION LETTER)' : 'LOAN SANCTION LETTER'}
                  </h2>
                </div>

                <div className="pt-1 leading-snug">
                  <p className="font-bold">{isHi ? 'प्रति,' : 'To,'}</p>
                  <p className="font-bold text-sm text-slate-950">{activeCustomer.name}</p>
                  <p>
                    {isHi
                      ? activeCustomer.gender === 'female'
                        ? 'पत्नी/पुत्री '
                        : 'पुत्र '
                      : activeCustomer.gender === 'female'
                      ? 'W/o '
                      : 'S/o '}
                    {activeCustomer.fatherOrHusbandName}
                  </p>
                  <p>
                    {activeCustomer.address || activeCustomer.village}, {activeCustomer.district} -{' '}
                    {activeCustomer.pinCode}
                  </p>
                  <p>
                    {isHi ? 'मोबाइल: ' : 'Mobile: '}+91 {activeCustomer.mobile}
                  </p>
                </div>

                <p className="text-justify leading-normal">
                  {isHi
                    ? 'प्रिय ग्राहक, हमें यह सूचित करते हुए प्रसन्नता हो रही है कि आपके आवेदन एवं ऋण पात्रता मूल्यांकन के आधार पर, सिद्धि कम्युनिकेशन एंड फाइनेंस सर्विसेज द्वारा आपको निम्नलिखित शर्तों के अधीन ऋण स्वीकृत किया गया है:'
                    : 'Dear Customer, We are pleased to inform you that based on your application and credit assessment, Siddhi Communication & Finance Services has sanctioned a microfinance loan to you with the following terms and conditions:'}
                </p>

                <table className="w-full border border-slate-300 text-left text-xs">
                  <tbody className="divide-y divide-slate-300">
                    <tr className="bg-slate-50 font-semibold">
                      <td className="p-2 border-r border-slate-300 w-1/2">
                        {isHi ? 'स्वीकृत ऋण योजना' : 'Sanctioned Loan Product'}
                      </td>
                      <td className="p-2 font-bold text-slate-950">{activeLoan.loanProduct}</td>
                    </tr>
                    <tr>
                      <td className="p-2 border-r border-slate-300">
                        {isHi ? 'स्वीकृत मूलधन राशि' : 'Sanctioned Principal Amount'}
                      </td>
                      <td className="p-2 font-bold font-mono text-slate-950 tabular-nums">
                        {formatINR(activeLoan.principal)} ({amountInWords(activeLoan.principal)})
                      </td>
                    </tr>
                    <tr className="bg-slate-50 font-semibold">
                      <td className="p-2 border-r border-slate-300">
                        {isHi ? 'ब्याज दर' : 'Rate of Interest'}
                      </td>
                      <td className="p-2 font-mono tabular-nums">
                        {activeLoan.interestRate}% {isHi ? 'वार्षिक' : 'p.a.'} (
                        {isHi ? interestTypeHi : activeLoan.interestType})
                      </td>
                    </tr>
                    <tr>
                      <td className="p-2 border-r border-slate-300">
                        {isHi ? 'पुनर्भुगतान आवृत्ति एवं अवधि' : 'Repayment Frequency & Tenure'}
                      </td>
                      <td className="p-2 capitalize">
                        {isHi ? freqLabelHi : activeLoan.frequency} ({activeLoan.tenure}{' '}
                        {isHi ? 'किस्तें' : 'Installments'})
                      </td>
                    </tr>
                    <tr className="bg-slate-50 font-semibold">
                      <td className="p-2 border-r border-slate-300">
                        {isHi ? 'प्रत्येक किस्त राशि (EMI)' : 'Installment EMI Amount'}
                      </td>
                      <td className="p-2 font-bold font-mono text-slate-950 tabular-nums">
                        {formatINR(activeLoan.emiAmount)}
                      </td>
                    </tr>
                    <tr>
                      <td className="p-2 border-r border-slate-300">
                        {isHi ? 'प्रोसेसिंग शुल्क + GST (18%)' : 'Processing Fee + GST (18%)'}
                      </td>
                      <td className="p-2 font-mono tabular-nums">
                        {formatINR(activeLoan.processingFeeAmount + activeLoan.gstAmount)}
                      </td>
                    </tr>
                    <tr className="bg-slate-50 font-semibold">
                      <td className="p-2 border-r border-slate-300">
                        {isHi ? 'शुद्ध वितरण राशि' : 'Net Disbursement Payout'}
                      </td>
                      <td className="p-2 font-bold font-mono text-emerald-800 tabular-nums">
                        {formatINR(activeLoan.netDisbursedAmount)}
                      </td>
                    </tr>
                  </tbody>
                </table>

                <div className="p-3 bg-slate-50 border border-slate-300 rounded-lg space-y-1.5 text-[10.5px] text-slate-800 leading-snug">
                  <p className="font-extrabold uppercase text-slate-950 border-b border-slate-300 pb-1">
                    {isHi ? 'महत्वपूर्ण स्वीकृति शर्तें एवं RBI अनुपालन बिंदु' : 'Key Sanction Conditions & RBI Compliance Covenants'}
                  </p>
                  {isHi ? (
                    <>
                      <p>1. <strong>उद्देश्य एवं उपयोग:</strong> ऋण राशि का उपयोग केवल आवेदन में घोषित आय-सृजन व्यवसाय ({activeLoan.purpose || 'आजीविका गतिविधि'}) के लिए ही किया जाएगा।</p>
                      <p>2. <strong>केंद्र बैठक उपस्थिति:</strong> ऋणधारक निर्धारित समय पर प्रत्येक {freqLabelHi} केंद्र बैठक में उपस्थित होकर किस्त का भुगतान करेंगे तथा प्रत्येक भुगतान की रसीद प्राप्त करेंगे।</p>
                      <p>3. <strong>जमानत मुक्त ऋण:</strong> यह RBI मास्टर डायरेक्शन के अंतर्गत पूर्णतः बिना जमानत (Collateral-Free) माइक्रोफाइनेंस ऋण है; कोई सुरक्षा जमा नहीं ली गई है।</p>
                      <p>4. <strong>शून्य पूर्व-भुगतान शुल्क:</strong> ऋणधारक बिना किसी फोरक्लोजर या पूर्व-भुगतान जुर्माने के किसी भी समय शेष ऋण राशि जमा कर खाता बंद करवा सकते हैं।</p>
                      <p>5. <strong>कूलिंग-ऑफ अवधि:</strong> वितरण की तिथि से 3 कार्यदिवस के भीतर ऋणधारक बिना अतिरिक्त शुल्क मूलधन व आनुपातिक ब्याज लौटाकर ऋण रद्द कर सकते हैं।</p>
                      <p>6. <strong>आय मूल्यांकन (FOIR):</strong> पारिवारिक मासिक आय का सत्यापन कर यह सुनिश्चित किया गया है कि कुल EMI दायित्व आय के 50% की सीमा के भीतर है।</p>
                      <p>7. <strong>दस्तावेज़ की प्रति एवं वैधता:</strong> यह स्वीकृति पत्र जारी होने से 15 दिनों तक वैध है। ऋण अनुबंध व KFS की प्रति ऋणधारक को उपलब्ध कराई गई है।</p>
                    </>
                  ) : (
                    <>
                      <p>1. <strong>End-Use Declaration:</strong> Loan proceeds shall be utilized strictly for the declared income-generating activity ({activeLoan.purpose || 'livelihood business'}).</p>
                      <p>2. <strong>Kendra Discipline:</strong> Borrower agrees to attend scheduled {activeLoan.frequency} Kendra meetings regularly and collect an official receipt for every payment.</p>
                      <p>3. <strong>Collateral-Free Facility:</strong> In compliance with RBI Master Directions, this is an unsecured microfinance loan with no collateral or security deposit held.</p>
                      <p>4. <strong>Zero Prepayment Penalty:</strong> Borrower may prepay or foreclose the loan at any time without any prepayment or foreclosure charges.</p>
                      <p>5. <strong>Cooling-Off Period:</strong> Borrower may cancel the loan within 3 working days of disbursement by repaying principal and proportionate interest without penalty.</p>
                      <p>6. <strong>Household Income Check (FOIR):</strong> Borrower’s household assessment confirms total EMI obligations remain within RBI’s 50% monthly income cap.</p>
                      <p>7. <strong>Validity &amp; Copy:</strong> This sanction letter is valid for 15 days from issuance. Vernacular copies of KFS and Agreement have been provided.</p>
                    </>
                  )}
                </div>

                {/* RBI Fair Practices Notice & Acceptance */}
                <div className="p-2.5 bg-amber-50 border border-amber-300 rounded-lg text-[10.5px] text-amber-950 leading-snug">
                  <strong>{isHi ? 'शिकायत निवारण एवं स्वीकृति: ' : 'Grievance Redressal & Acceptance: '}</strong>
                  {isHi
                    ? `किसी भी सहायता हेतु शाखा प्रबंधक या टोल-फ्री 1800-123-4567 / ${settings.email} पर संपर्क करें। समाधान न होने पर RBI लोकपाल पोर्टल cms.rbi.org.in उपलब्ध है। नीचे हस्ताक्षर करके मैं उपरोक्त सभी शर्तों को स्वीकार करता/करती हूँ।`
                    : `For support, contact the Branch Manager, Toll-Free 1800-123-4567, or ${settings.email}. Unresolved grievances may be escalated at cms.rbi.org.in. By signing below, I accept all sanctioned terms.`}
                </div>

                </div>

                <div className="flex justify-between items-end pt-10 mt-auto border-t border-slate-300">
                  <div className="text-center">
                    <div className="w-44 border-b border-slate-600 mb-1.5"></div>
                    <p className="font-bold text-[11px]">
                      {isHi ? 'ऋणधारक के हस्ताक्षर / अंगूठा' : "Borrower's Signature / Thumb"}
                    </p>
                    <p className="text-[10px] text-slate-500">
                      {isHi ? 'दिनांक: ____________' : 'Date: ____________'}
                    </p>
                  </div>
                  <div className="text-center">
                    <div className="w-44 border-b border-slate-600 mb-1.5"></div>
                    <p className="font-bold text-[11px]">
                      {isHi ? 'अधिकृत शाखा प्रबंधक' : 'Authorized Branch Manager'}
                    </p>
                    <p className="text-[10px] text-slate-500">
                      {isHi ? 'सिद्धि कम्युनिकेशन एंड फाइनेंस सर्विसेज' : 'Siddhi Communication & Finance Services'}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* 4. LOAN AGREEMENT */}
            {docType === 'loan_agreement' && (
              <div className="flex-1 flex flex-col justify-between gap-5 text-xs text-justify leading-relaxed">
                <div className="space-y-4">
                <div className="text-center py-1">
                  <h2 className="text-base font-extrabold uppercase tracking-wide border-b-2 border-slate-900 pb-1 inline-block text-slate-950">
                    {isHi
                      ? 'ऋण अनुबंध पत्र (MICROFINANCE LOAN AGREEMENT)'
                      : 'MICROFINANCE LOAN AGREEMENT & UNDERTAKING'}
                  </h2>
                </div>

                {isHi ? (
                  <>
                    <p>
                      यह ऋण अनुबंध आज दिनांक <strong>{formatDateIndian(activeLoan.appliedDate)}</strong> को कुशीनगर, उत्तर प्रदेश में भारतीय अनुबंध अधिनियम, 1872 एवं RBI माइक्रोफाइनेंस दिशानिर्देशों के अंतर्गत निम्नलिखित पक्षों के बीच निष्पादित किया गया:
                    </p>
                    <p className="p-2.5 bg-slate-50 border border-slate-300 rounded-md">
                      <strong>प्रथम पक्ष (ऋणदाता):</strong> <strong>सिद्धि कम्युनिकेशन एंड फाइनेंस सर्विसेज</strong>, RBI पंजीकृत NBFC-MFI (पंजी. सं.: {settings.rbiMfiReg}), शाखा कसया, कुशीनगर, उ.प्र. - 274402।<br />
                      <strong>द्वितीय पक्ष (ऋणधारक):</strong> <strong>{activeCustomer.name}</strong>, {activeCustomer.gender === 'female' ? 'पत्नी/पुत्री' : 'पुत्र'} <strong>{activeCustomer.fatherOrHusbandName}</strong>, निवासी {activeCustomer.address || activeCustomer.village}, {activeCustomer.district} - {activeCustomer.pinCode} (आधार: <span className="font-mono">{activeCustomer.aadhaarNo}</span>, मो.: <span className="font-mono">+91 {activeCustomer.mobile}</span>)।
                    </p>

                    <div className="space-y-2 text-[11px] leading-snug">
                      <p><strong>1. ऋण राशि एवं ब्याज दर:</strong> ऋणदाता <strong>{formatINR(activeLoan.principal)}/-</strong> ({amountInWords(activeLoan.principal)}) की राशि <strong>{activeLoan.interestRate}% वार्षिक</strong> ({interestTypeHi}) ब्याज दर पर प्रदान करने हेतु सहमत है। कुल देय ब्याज <strong>{formatINR(activeLoan.totalInterest)}/-</strong> तथा कुल पुनर्भुगतान राशि <strong>{formatINR(activeLoan.totalRepayable)}/-</strong> है।</p>
                      <p><strong>2. पुनर्भुगतान अनुसूची एवं रसीद:</strong> ऋणधारक कुल देय राशि का भुगतान <strong>{activeLoan.tenure}</strong> लगातार {freqLabelHi} किस्तों (प्रत्येक किस्त <strong>{formatINR(activeLoan.emiAmount)}/-</strong>) में निर्धारित केंद्र बैठक अथवा अधिकृत UPI/बैंक माध्यम से करेगा/करेगी। प्रत्येक भुगतान पर आधिकारिक रसीद एवं पासबुक प्रविष्टि अनिवार्य है।</p>
                      <p><strong>3. जमानत मुक्त ऋण एवं उपयोग:</strong> यह ऋण पूर्णतः जमानत मुक्त (Collateral-Free) है। ऋणधारक घोषणा करता/करती है कि राशि केवल घोषित आय-सृजन कार्य ({activeLoan.purpose || 'व्यवसाय/आजीविका'}) में उपयोग की जाएगी तथा इसका दुरुपयोग नहीं होगा।</p>
                      <p><strong>4. संयुक्त दायित्व (JLG) वचनबद्धता:</strong> JLG समूह ऋण होने की स्थिति में समूह के सभी सदस्य आपसी सहयोग व समय पर पुनर्भुगतान हेतु संयुक्त एवं पृथक रूप से नैतिक व विधिक उत्तरदायी होंगे।</p>
                      <p><strong>5. पूर्व-भुगतान एवं कूलिंग-ऑफ अवधि:</strong> RBI नियमों के अनुसार ऋणधारक किसी भी समय बिना किसी फोरक्लोजर/प्रीपेमेंट शुल्क के अपना ऋण बंद करवा सकता/सकती है। साथ ही वितरण के 3 कार्यदिवस के भीतर बिना दंड ऋण रद्द करने का अधिकार सुरक्षित है।</p>
                      <p><strong>6. विलंब, वसूली एवं फेयर प्रैक्टिस कोड:</strong> किस्त में विलंब होने पर केवल पारदर्शी, बिना चक्रवृद्धि ब्याज वाला शुल्क लागू होगा। कंपनी के प्रतिनिधि प्रातः 8:00 से सायं 7:00 बजे के बीच सभ्य आचार संहिता का पालन करते हुए ही संपर्क करेंगे।</p>
                      <p><strong>7. क्रेडिट ब्यूरो रिपोर्टिंग एवं गोपनीयता:</strong> ऋणधारक सहमत है कि उसके पुनर्भुगतान इतिहास को RBI अधिकृत क्रेडिट ब्यूरो (CIBIL/Equifax/Experian/CRIF) को नियमित रूप से रिपोर्ट किया जाएगा।</p>
                      <p><strong>8. विवाद एवं न्यायिक क्षेत्राधिकार:</strong> किसी भी शिकायत हेतु टोल-फ्री 1800-123-4567 या <strong>cms.rbi.org.in</strong> पर संपर्क किया जा सकता है। इस अनुबंध से उत्पन्न समस्त विवाद कुशीनगर (उत्तर प्रदेश) के न्यायालयों के अधीन होंगे।</p>
                    </div>

                    <div className="p-2.5 bg-amber-50 border border-amber-300 rounded-md text-[10.5px] text-amber-950">
                      <strong>भाषा समझ एवं प्रति प्राप्ति घोषणा:</strong> मैंने इस अनुबंध पत्र एवं मुख्य तथ्य विवरण (KFS) की समस्त शर्तों को अपनी पसंद की भाषा में पढ़/सुन व पूर्णतः समझ लिया है तथा इसकी एक हस्ताक्षरित प्रति मुझे प्राप्त हो गई है।
                    </div>
                  </>
                ) : (
                  <>
                    <p>
                      THIS AGREEMENT made on <strong>{formatDateIndian(activeLoan.appliedDate)}</strong> at Kushinagar, Uttar Pradesh under the Indian Contract Act, 1872 and RBI Master Direction on Microfinance Loans between:
                    </p>
                    <p className="p-2.5 bg-slate-50 border border-slate-300 rounded-md">
                      <strong>FIRST PARTY (Lender):</strong> <strong>SIDDHI FINANCE PRIVATE LIMITED</strong>, RBI Registered NBFC-MFI (Reg: {settings.rbiMfiReg}), Kasia Branch, Kushinagar, U.P. - 274402.<br />
                      <strong>SECOND PARTY (Borrower):</strong> <strong>{activeCustomer.name}</strong>, {activeCustomer.gender === 'female' ? 'W/o' : 'S/o'} <strong>{activeCustomer.fatherOrHusbandName}</strong>, residing at {activeCustomer.address || activeCustomer.village}, {activeCustomer.district} - {activeCustomer.pinCode} (Aadhaar: <span className="font-mono">{activeCustomer.aadhaarNo}</span>, Mob: <span className="font-mono">+91 {activeCustomer.mobile}</span>).
                    </p>

                    <div className="space-y-2 text-[11px] leading-snug">
                      <p><strong>1. LOAN AMOUNT &amp; INTEREST:</strong> The Lender agrees to lend and the Borrower agrees to borrow <strong>{formatINR(activeLoan.principal)}/-</strong> ({amountInWords(activeLoan.principal)}) carrying interest at <strong>{activeLoan.interestRate}% p.a.</strong> ({activeLoan.interestType}). Total interest payable is <strong>{formatINR(activeLoan.totalInterest)}/-</strong> and total repayable is <strong>{formatINR(activeLoan.totalRepayable)}/-</strong>.</p>
                      <p><strong>2. REPAYMENT SCHEDULE &amp; RECEIPTS:</strong> Borrower irrevocably promises to repay in <strong>{activeLoan.tenure}</strong> consecutive {activeLoan.frequency} installments of <strong>{formatINR(activeLoan.emiAmount)}/-</strong> each at the Kendra meeting or via official UPI/bank modes. Obtaining an official receipt and passbook update is mandatory for every payment.</p>
                      <p><strong>3. COLLATERAL-FREE &amp; END-USE:</strong> This is an unsecured, collateral-free microfinance loan. The Borrower declares that proceeds shall be utilized solely for the declared income-generating activity ({activeLoan.purpose || 'livelihood business'}).</p>
                      <p><strong>4. JOINT LIABILITY (JLG) UNDERTAKING:</strong> In case of JLG Group loans, all group members stand jointly and severally committed as peer guarantors to ensure timely installment repayment.</p>
                      <p><strong>5. PREPAYMENT &amp; COOLING-OFF PERIOD:</strong> As per RBI norms, the Borrower may prepay/foreclose the loan at any time with ZERO penalty. A 3-working-day cooling-off period from disbursement is also provided.</p>
                      <p><strong>6. DEFAULT &amp; FAIR RECOVERY CONDUCT:</strong> Delayed payments attract transparent non-compounding charges only. Recovery staff shall strictly adhere to RBI Fair Practices Code, contacting borrowers only between 8:00 AM and 7:00 PM with dignity and respect.</p>
                      <p><strong>7. CREDIT BUREAU REPORTING:</strong> Borrower consents to periodic reporting of repayment track record to RBI-licensed Credit Information Companies (CIBIL, Equifax, Experian, CRIF High Mark).</p>
                      <p><strong>8. GRIEVANCE &amp; JURISDICTION:</strong> Any grievance may be reported on Toll-Free 1800-123-4567 or escalated to RBI Ombudsman at <strong>cms.rbi.org.in</strong>. Courts at Kushinagar, U.P. shall have exclusive jurisdiction.</p>
                    </div>

                    <div className="p-2.5 bg-amber-50 border border-amber-300 rounded-md text-[10.5px] text-amber-950">
                      <strong>VERNACULAR DECLARATION:</strong> I confirm that all clauses of this Agreement and the accompanying KFS have been read out and explained to me in my preferred language, and I have received a signed copy thereof.
                    </div>
                  </>
                )}

                </div>

                <div className="flex justify-between items-end pt-10 mt-auto border-t border-slate-300">
                  <div className="text-center">
                    <div className="w-40 border-b border-slate-600 mb-1.5"></div>
                    <p className="font-bold text-[11px]">
                      {isHi ? 'ऋणधारक हस्ताक्षर / अंगूठा' : 'Signature / Thumb of Borrower'}
                    </p>
                  </div>
                  <div className="text-center">
                    <div className="w-40 border-b border-slate-600 mb-1.5"></div>
                    <p className="font-bold text-[11px]">
                      {isHi ? 'जमानतदार हस्ताक्षर' : 'Guarantor Signature'}
                    </p>
                  </div>
                  <div className="text-center">
                    <div className="w-40 border-b border-slate-600 mb-1.5"></div>
                    <p className="font-bold text-[11px]">
                      {isHi ? 'वास्ते सिद्धि कम्युनिकेशन एंड फाइनेंस सर्विसेज' : 'For Siddhi Communication & Finance Services'}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* 5. TERMS & CONDITIONS */}
            {docType === 'terms_conditions' && (
              <div className="flex-1 flex flex-col justify-between gap-5 text-xs text-justify leading-relaxed">
                <div className="space-y-4">
                <div className="text-center py-1">
                  <h2 className="text-base font-extrabold uppercase tracking-wide border-b-2 border-slate-900 pb-1 inline-block text-slate-950">
                    {isHi ? 'नियम एवं शर्तें (TERMS & CONDITIONS)' : 'TERMS & CONDITIONS OF MICROFINANCE LENDING'}
                  </h2>
                </div>

                {isHi ? (
                  <div className="space-y-2 text-[11px] leading-snug">
                    <p className="text-[10.5px] font-semibold text-slate-600 text-center pb-1">
                      (भारतीय रिजर्व बैंक (RBI) मास्टर डायरेक्शन — माइक्रोफाइनेंस ऋण विनियामक ढांचा एवं फेयर प्रैक्टिस कोड के अंतर्गत)
                    </p>
                    <p><strong>1. केंद्र बैठक अनुशासन एवं उपस्थिति:</strong> ऋणधारक को सिद्धि कम्युनिकेशन एंड फाइनेंस सर्विसेज अधिकारी द्वारा निर्धारित समय पर प्रत्येक केंद्र बैठक में समय से उपस्थित होना अनिवार्य है। बिना पूर्व सूचना लगातार अनुपस्थिति पर समीक्षा की जा सकती है।</p>
                    <p><strong>2. ऋण राशि का सही उपयोग (End-Use):</strong> वितरित ऋण राशि का उपयोग केवल आवेदन में घोषित आय-सृजन कार्य (डेयरी, हस्तशिल्प, किराना/छोटी दुकान, सिलाई, कृषि आदि) के लिए ही किया जाएगा। धन का दुरुपयोग वर्जित है।</p>
                    <p><strong>3. पुनर्भुगतान एवं अनिवार्य रसीद:</strong> किस्तों का भुगतान केंद्र बैठक में नकद या आधिकारिक UPI/IMPS के माध्यम से किया जाएगा। प्रत्येक भुगतान पर रसीद एवं पासबुक प्रविष्टि प्राप्त करना आवश्यक है।</p>
                    <p><strong>4. पारदर्शी ब्याज दर एवं कोई छुपा शुल्क नहीं:</strong> ब्याज दर घटते शेष/फ्लैट विधि से KFS में स्पष्ट दर्शाई गई है। KFS में अंकित शुल्कों के अतिरिक्त कोई छुपा या अनधिकृत शुल्क नहीं लिया जाएगा।</p>
                    <p><strong>5. विलंबित भुगतान एवं मर्यादित वसूली संहिता:</strong> किस्त में देरी होने पर RBI नियमों के अनुसार बिना चक्रवृद्धि ब्याज के पारदर्शी अनुस्मारक शुल्क लगेगा। वसूली केवल प्रातः 8:00 से सायं 7:00 बजे के बीच सभ्य व सम्मानजनक तरीके से की जाएगी। किसी भी प्रकार का दबाव या अभद्र व्यवहार सख्त वर्जित है।</p>
                    <p><strong>6. पूर्व-भुगतान स्वतंत्रता (Zero Foreclosure Charge):</strong> ऋणधारक किसी भी समय बिना किसी अतिरिक्त फोरक्लोजर या प्रीपेमेंट शुल्क के अपना पूरा ऋण एकमुश्त समाप्त कर सकते हैं।</p>
                    <p><strong>7. कूलिंग-ऑफ अवधि (3 कार्यदिवस):</strong> ऋण वितरण के 3 कार्यदिवस के भीतर ऋणधारक बिना किसी अतिरिक्त दंड के केवल मूलधन एवं आनुपातिक ब्याज लौटाकर ऋण अनुबंध रद्द कर सकते हैं।</p>
                    <p><strong>8. पारिवारिक आय सीमा (FOIR ≤ 50%):</strong> RBI नियमों के अनुसार ऋणधारक के सभी सक्रिय ऋणों की कुल मासिक किस्तें उसकी मासिक पारिवारिक आय के 50% से अधिक नहीं होनी चाहिए।</p>
                    <p><strong>9. क्रेडिट ब्यूरो एवं डेटा गोपनीयता:</strong> ऋणधारक की केवाईसी व पुनर्भुगतान जानकारी गोपनीय रखी जाएगी एवं RBI अधिकृत क्रेडिट ब्यूरो (CIBIL/Equifax/Experian/CRIF) को रिपोर्ट की जाएगी।</p>
                    <p><strong>10. शिकायत निवारण एवं RBI लोकपाल:</strong> किसी भी शिकायत की स्थिति में शाखा प्रबंधक / टोल-फ्री हेल्पलाइन <strong>1800-123-4567</strong> या ईमेल <span className="font-mono">{settings.email}</span> पर संपर्क करें। 30 दिन में समाधान न होने पर <strong>cms.rbi.org.in</strong> पर शिकायत दर्ज की जा सकती है।</p>
                  </div>
                ) : (
                  <div className="space-y-2 text-[11px] leading-snug">
                    <p className="text-[10.5px] font-semibold text-slate-600 text-center pb-1">
                      (Under RBI Master Direction – Regulatory Framework for Microfinance Loans &amp; Fair Practices Code)
                    </p>
                    <p><strong>1. Kendra Center Discipline &amp; Attendance:</strong> The borrower shall attend scheduled Kendra center meetings punctually. Continuous absence without prior intimation may trigger an operational review.</p>
                    <p><strong>2. End-Use of Loan Proceeds:</strong> Loan funds must be utilized exclusively for the income-generating activity declared in the application (Dairy, Handicraft, Retail Shop, Tailoring, Agriculture, etc.). Diversion of funds is strictly prohibited.</p>
                    <p><strong>3. Repayment Mode &amp; Mandatory Receipt:</strong> Installments may be paid in cash at Kendra meetings or via authorized UPI/IMPS/Bank transfer. Always obtain an official printed/digital receipt and passbook entry for every payment.</p>
                    <p><strong>4. Transparent Pricing &amp; Zero Hidden Fees:</strong> Interest rate, APR, and applicable fees are transparently disclosed in the KFS. No hidden, undisclosed, or unauthorized charge shall be levied.</p>
                    <p><strong>5. Overdue Charges &amp; Fair Recovery Code:</strong> Delayed payments attract transparent non-compounding charges per RBI norms. Recovery contacts are strictly restricted to 8:00 AM–7:00 PM at designated locations; harassment, coercion, or intimidation is strictly prohibited.</p>
                    <p><strong>6. Freedom of Prepayment (NIL Penalty):</strong> The borrower may prepay or foreclose the loan at any time without incurring any prepayment or foreclosure penalty under RBI directions.</p>
                    <p><strong>7. Cooling-Off Period (3 Working Days):</strong> Within 3 working days of disbursement, the borrower may exit the loan without penalty by repaying principal and proportionate APR interest.</p>
                    <p><strong>8. Household Debt Cap (FOIR ≤ 50%):</strong> Per RBI rules, total monthly repayment obligations across all active loans must not exceed 50% of the verified monthly household income.</p>
                    <p><strong>9. Credit Bureau Reporting &amp; Privacy:</strong> KYC and repayment history are protected securely and shared only with authorized Credit Information Companies (CIBIL, Equifax, Experian, CRIF) and regulators.</p>
                    <p><strong>10. Grievance Redressal &amp; RBI Ombudsman:</strong> For complaints, contact Branch Manager, Toll-Free <strong>1800-123-4567</strong>, or <span className="font-mono">{settings.email}</span>. Unresolved complaints after 30 days may be filed at <strong>cms.rbi.org.in</strong>.</p>
                  </div>
                )}

                <div className="p-2.5 bg-slate-50 border border-slate-300 rounded-md text-[10.5px] text-slate-800">
                  <strong>{isHi ? 'स्वीकृति पुष्टि: ' : 'Acknowledgment: '}</strong>
                  {isHi
                    ? `मैं (${activeCustomer.name}) पुष्टि करता/करती हूँ कि उपरोक्त सभी नियम एवं शर्तें मुझे अपनी भाषा में समझा दी गई हैं और मैं इनका पालन करने के लिए सहमत हूँ।`
                    : `I (${activeCustomer.name}) confirm that all terms & conditions above have been explained in my preferred language and I agree to abide by them.`}
                </div>

                </div>

                <div className="flex justify-between items-end pt-10 mt-auto border-t border-slate-300">
                  <div className="text-center">
                    <div className="w-44 border-b border-slate-600 mb-1.5"></div>
                    <p className="font-bold text-[11px]">
                      {isHi ? 'ऋणधारक की स्वीकृति एवं हस्ताक्षर' : 'Borrower Acknowledgment'}
                    </p>
                  </div>
                  <div className="text-center">
                    <div className="w-44 border-b border-slate-600 mb-1.5"></div>
                    <p className="font-bold text-[11px]">
                      {isHi ? 'सिद्धि कम्युनिकेशन एंड फाइनेंस सर्विसेज' : 'Siddhi Communication & Finance Services'}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* 6. KYC CONSENT */}
            {docType === 'kyc_consent' && (
              <div className="flex-1 flex flex-col justify-between gap-5 text-xs text-justify leading-relaxed">
                <div className="space-y-5">
                <div className="text-center py-1">
                  <h2 className="text-base font-extrabold uppercase tracking-wide border-b-2 border-slate-900 pb-1 inline-block text-slate-950">
                    {isHi
                      ? 'केवाईसी एवं आधार डेटा सहमति पत्र (KYC CONSENT)'
                      : 'KYC & AADHAAR DATA AUTHENTICATION CONSENT'}
                  </h2>
                </div>

                {isHi ? (
                  <p>
                    मैं, <strong>{activeCustomer.name}</strong>, आधार संख्या{' '}
                    <strong className="font-mono">{activeCustomer.aadhaarNo}</strong> एवं पैन संख्या{' '}
                    <strong className="font-mono">{activeCustomer.panNo}</strong> का/की धारक, सिद्धि कम्युनिकेशन एंड फाइनेंस सर्विसेज को ऋण पात्रता जांच, केवाईसी अनुपालन, CKYC रजिस्ट्री एवं क्रेडिट ब्यूरो रिपोर्टिंग हेतु UIDAI से मेरे आधार विवरण एवं जनसांख्यिकीय जानकारी प्राप्त व सत्यापित करने की स्वेच्छा से स्पष्ट सहमति देता/देती हूँ।
                  </p>
                ) : (
                  <p>
                    I, <strong>{activeCustomer.name}</strong>, holder of Aadhaar Number{' '}
                    <strong>{activeCustomer.aadhaarNo}</strong> and PAN <strong>{activeCustomer.panNo}</strong>, hereby give my explicit voluntary consent to Siddhi Communication &amp; Finance Services to obtain and authenticate my Aadhaar number, biometrics, and demographic information from UIDAI and CKYC registry for the purpose of microfinance loan underwriting, KYC compliance, and credit bureau reporting.
                  </p>
                )}

                <div className="p-3 bg-slate-50 border border-slate-300 rounded-lg grid grid-cols-2 gap-x-4 gap-y-2 text-[11px]">
                  <p><strong>{isHi ? 'ग्राहक का नाम: ' : 'Customer Name: '}</strong>{activeCustomer.name}</p>
                  <p><strong>{isHi ? 'ग्राहक आईडी: ' : 'Customer ID: '}</strong><span className="font-mono">{activeCustomer.customerId}</span></p>
                  <p><strong>{isHi ? 'पिता / पति का नाम: ' : 'Father / Husband: '}</strong>{activeCustomer.fatherOrHusbandName}</p>
                  <p><strong>{isHi ? 'मोबाइल नंबर: ' : 'Mobile Number: '}</strong><span className="font-mono">+91 {activeCustomer.mobile}</span></p>
                  <p><strong>{isHi ? 'आधार संख्या (UID): ' : 'Aadhaar UID: '}</strong><span className="font-mono">{activeCustomer.aadhaarNo}</span></p>
                  <p><strong>{isHi ? 'पैन संख्या (PAN): ' : 'PAN Number: '}</strong><span className="font-mono">{activeCustomer.panNo}</span></p>
                  <p className="col-span-2"><strong>{isHi ? 'निवास पता: ' : 'Address: '}</strong>{activeCustomer.address || activeCustomer.village}, {activeCustomer.district}, {activeCustomer.state} - {activeCustomer.pinCode}</p>
                  <p><strong>{isHi ? 'ऋण खाता सं.: ' : 'Loan A/c No.: '}</strong><span className="font-mono">{activeLoan.loanNo}</span></p>
                  <p><strong>{isHi ? 'सहमति दिनांक: ' : 'Consent Date: '}</strong>{formatDateIndian(new Date().toISOString().split('T')[0])}</p>
                </div>

                {/* RBI KYC Master Direction Declarations */}
                <div className="p-3 bg-white border border-slate-300 rounded-lg space-y-2 text-[10.5px] leading-snug text-slate-800">
                  <p className="font-extrabold uppercase text-slate-950 border-b border-slate-300 pb-1">
                    {isHi ? 'RBI KYC एवं डेटा सुरक्षा घोषणाएं (Master Direction – KYC, PMLA & Aadhaar Act)' : 'RBI KYC & Data Privacy Declarations (Master Direction – KYC, PMLA & Aadhaar Act)'}
                  </p>
                  {isHi ? (
                    <>
                      <p><strong>1. स्वैच्छिक आधार सहमति एवं वैकल्पिक OVD अधिकार:</strong> मैं स्वेच्छा से आधार ई-केवाईसी (OTP/बायोमेट्रिक) सत्यापन हेतु सहमति दे रहा/रही हूँ। मुझे यह स्पष्ट बताया गया है कि मैं आधार के स्थान पर अन्य वैध आधिकारिक पहचान दस्तावेज़ (मतदाता पहचान पत्र, ड्राइविंग लाइसेंस, पासपोर्ट या मनरेगा जॉब कार्ड) भी प्रस्तुत कर सकता/सकती हूँ।</p>
                      <p><strong>2. CKYC रजिस्ट्री एवं क्रेडिट ब्यूरो सहमति:</strong> मैं कंपनी को मेरी केवाईसी जानकारी केंद्रीय केवाईसी रिकॉर्ड रजिस्ट्री (CKYCR) पर अपलोड/डाउनलोड करने तथा RBI अधिकृत क्रेडिट ब्यूरो (CIBIL, Equifax, Experian, CRIF) से क्रेडिट जांच करने की अनुमति देता/देती हूँ।</p>
                      <p><strong>3. उद्देश्य सीमा एवं गोपनीयता सुरक्षा:</strong> मेरे व्यक्तिगत व आधार विवरण का उपयोग केवल ऋण पात्रता मूल्यांकन, KYC/PMLA अनुपालन और विनियामक रिपोर्टिंग के लिए किया जाएगा। आधार संख्या एवं डेटा सूचना प्रौद्योगिकी अधिनियम व RBI साइबर सुरक्षा मानकों के अनुसार सुरक्षित रूप से एन्क्रिप्ट कर संग्रहीत किए जाएंगे।</p>
                      <p><strong>4. अद्यतन एवं सूचना अधिकार:</strong> भविष्य में मेरे पते, मोबाइल या केवाईसी विवरण में किसी भी परिवर्तन की सूचना मैं शाखा को समय पर दूंगा/दूंगी तथा मेरी किसी भी डेटा गोपनीयता शिकायत हेतु टोल-फ्री हेल्पलाइन <strong>1800-123-4567</strong> उपलब्ध है।</p>
                    </>
                  ) : (
                    <>
                      <p><strong>1. Voluntary Aadhaar &amp; Alternative OVD Right:</strong> I voluntarily opt for Aadhaar e-KYC (OTP/Biometric) authentication. I confirm I was informed of my right to submit alternative Officially Valid Documents (OVDs) such as Voter ID, Driving License, Passport, or NREGA Job Card instead of Aadhaar.</p>
                      <p><strong>2. CKYC Registry &amp; Credit Bureau Authorization:</strong> I authorize Siddhi Communication &amp; Finance Services to fetch/upload my KYC records with the Central KYC Records Registry (CKYCR) and obtain my credit report from RBI-authorized Credit Bureaus (CIBIL, Equifax, Experian, CRIF High Mark).</p>
                      <p><strong>3. Purpose Limitation &amp; Data Protection:</strong> My Aadhaar and demographic details shall be used strictly for loan underwriting, KYC/PMLA compliance, and statutory reporting. All records are stored confidentially and securely per the Aadhaar Act 2016, IT Act, and RBI data protection guidelines.</p>
                      <p><strong>4. Periodic Update &amp; Privacy Grievance:</strong> I undertake to promptly notify the branch of any change in my address, mobile, or KYC details. For any data privacy concern or consent withdrawal inquiry, I may contact Toll-Free <strong>1800-123-4567</strong> or <span className="font-mono">{settings.email}</span>.</p>
                    </>
                  )}
                </div>

                {/* Specific Consent Checkboxes */}
                <div className="p-3 bg-amber-50/70 border border-amber-300 rounded-lg space-y-1.5 text-[10.5px] text-slate-900">
                  <p className="font-extrabold uppercase text-[10px] text-amber-950 mb-1">
                    {isHi ? 'चयनित सहमति बिंदु (Ticked Consents):' : 'Specific Consents Granted:'}
                  </p>
                  <p>☑ {isHi ? 'UIDAI से आधार जनसांख्यिकीय / ई-केवाईसी सत्यापन हेतु सहमति' : 'Consent for UIDAI Aadhaar demographic / e-KYC verification'}</p>
                  <p>☑ {isHi ? 'CKYC रजिस्ट्री एवं क्रेडिट ब्यूरो रिपोर्ट जांच हेतु सहमति' : 'Consent for CKYC Registry sync & Credit Bureau inquiry'}</p>
                  <p>☑ {isHi ? 'EMI देय तिथि, रसीद एवं महत्वपूर्ण अलर्ट SMS/WhatsApp द्वारा प्राप्त करने हेतु सहमति' : 'Consent to receive EMI reminders, receipts & alerts via SMS/WhatsApp'}</p>
                </div>

                <p className="text-[10.5px] text-slate-600">
                  {isHi
                    ? 'घोषणा: ऊपर दी गई सभी जानकारी मेरी जानकारी एवं विश्वास के अनुसार सत्य और सही है तथा यह सहमति मैंने बिना किसी दबाव के स्वेच्छा से दी है।'
                    : 'Declaration: All particulars stated above are true and correct to the best of my knowledge, and this consent is executed voluntarily without coercion.'}
                </p>

                </div>

                <div className="flex justify-between items-end pt-10 mt-auto border-t border-slate-300">
                  <div className="text-center">
                    <div className="w-44 border-b border-slate-600 mb-1.5"></div>
                    <p className="font-bold text-[11px]">
                      {isHi ? 'ऋणधारक हस्ताक्षर / अंगूठे का निशान' : 'Signature / Thumb Impression of Borrower'}
                    </p>
                  </div>
                  <div className="text-center">
                    <div className="w-44 border-b border-slate-600 mb-1.5"></div>
                    <p className="font-bold text-[11px]">
                      {isHi ? 'केवाईसी सत्यापन अधिकारी' : 'KYC Verification Officer'}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* 7. CLIENT LOAN PASSBOOK (Full A4 with Client Photo automatically printed on right side) */}
            {docType === 'client_passbook' && (
              <div className="flex-1 flex flex-col justify-between gap-4 text-[11px]">
                <div className="space-y-4">
                  {/* Passbook Heading */}
                  <div className="text-center py-1.5 bg-amber-50 border border-amber-400 rounded-md">
                    <h2 className="text-base font-black uppercase tracking-wide text-slate-950">
                      {isHi ? 'ग्राहक ऋण पासबुक (CLIENT LOAN PASSBOOK)' : 'CLIENT LOAN PASSBOOK'}
                    </h2>
                    <p className="text-[10px] font-semibold text-slate-700">
                      {isHi
                        ? 'कृपया प्रत्येक केंद्र बैठक एवं किस्त भुगतान के समय यह पासबुक साथ रखें।'
                        : 'Please bring this passbook to every Kendra meeting and installment payment.'}
                    </p>
                  </div>

                  {/* Borrower Details + Client Photo on Right Side */}
                  <div className="flex flex-row items-stretch justify-between gap-4 p-3.5 rounded-lg border-2 border-slate-800 bg-slate-50/70">
                    <div className="flex-1 grid grid-cols-2 gap-x-4 gap-y-2 text-[11px]">
                      <div>
                        <span className="text-[9.5px] uppercase font-bold text-slate-500 block">
                          {isHi ? 'ग्राहक का नाम' : 'Borrower Name'}
                        </span>
                        <span className="font-extrabold text-slate-950 text-xs">{activeCustomer.name}</span>
                      </div>
                      <div>
                        <span className="text-[9.5px] uppercase font-bold text-slate-500 block">
                          {isHi ? 'ग्राहक आईडी' : 'Customer ID'}
                        </span>
                        <span className="font-mono font-bold text-slate-950">{activeCustomer.customerId}</span>
                      </div>
                      <div>
                        <span className="text-[9.5px] uppercase font-bold text-slate-500 block">
                          {isHi ? 'पिता / पति का नाम' : 'Father / Husband Name'}
                        </span>
                        <span className="font-semibold text-slate-900">{activeCustomer.fatherOrHusbandName}</span>
                      </div>
                      <div>
                        <span className="text-[9.5px] uppercase font-bold text-slate-500 block">
                          {isHi ? 'मोबाइल नंबर' : 'Mobile Number'}
                        </span>
                        <span className="font-mono font-bold text-slate-900">+91 {activeCustomer.mobile}</span>
                      </div>
                      <div className="col-span-2">
                        <span className="text-[9.5px] uppercase font-bold text-slate-500 block">
                          {isHi ? 'पूरा पता' : 'Address'}
                        </span>
                        <span className="font-semibold text-slate-900">
                          {activeCustomer.address || activeCustomer.village}, {activeCustomer.district}, {activeCustomer.state} - {activeCustomer.pinCode}
                        </span>
                      </div>
                      <div>
                        <span className="text-[9.5px] uppercase font-bold text-slate-500 block">
                          {isHi ? 'आधार संख्या' : 'Aadhaar No.'}
                        </span>
                        <span className="font-mono font-semibold text-slate-900">{activeCustomer.aadhaarNo}</span>
                      </div>
                      <div>
                        <span className="text-[9.5px] uppercase font-bold text-slate-500 block">
                          {isHi ? 'केंद्र / समूह' : 'Kendra / Branch'}
                        </span>
                        <span className="font-semibold text-slate-900">
                          {activeLoan.centerName || activeLoan.branchName}
                        </span>
                      </div>
                      <div>
                        <span className="text-[9.5px] uppercase font-bold text-slate-500 block">
                          {isHi ? 'नामित (Nominee)' : 'Nominee'}
                        </span>
                        <span className="font-semibold text-slate-900">
                          {activeCustomer.nomineeName || activeLoan.guarantorName} ({activeCustomer.nomineeRelation || activeLoan.guarantorRelation})
                        </span>
                      </div>
                      <div>
                        <span className="text-[9.5px] uppercase font-bold text-slate-500 block">
                          {isHi ? 'अधिकारी का नाम' : 'Loan Officer'}
                        </span>
                        <span className="font-semibold text-slate-900">{activeLoan.loanOfficerName}</span>
                      </div>
                    </div>

                    {/* Client Photo Box (Automatically printed on one side) */}
                    <div className="w-28 shrink-0 flex flex-col items-center justify-center">
                      <div className="w-28 h-32 rounded-md border-2 border-slate-900 bg-white overflow-hidden flex items-center justify-center">
                        {activeCustomer.photoUrl ? (
                          <img
                            src={activeCustomer.photoUrl}
                            alt={activeCustomer.name}
                            className="w-full h-full object-cover"
                            style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}
                          />
                        ) : (
                          <div className="text-center px-2 text-[9px] text-slate-400 font-semibold leading-tight">
                            {isHi ? 'ग्राहक फोटो यहाँ लगाएं' : 'Affix Client Photo Here'}
                          </div>
                        )}
                      </div>
                      <span className="text-[9px] font-bold text-slate-700 mt-1 uppercase tracking-wider">
                        {isHi ? 'ग्राहक फोटो' : 'Client Photo'}
                      </span>
                    </div>
                  </div>

                  {/* Loan Summary Strip */}
                  <div className="grid grid-cols-5 gap-2 text-center">
                    <div className="p-2 bg-white border border-slate-400 rounded">
                      <span className="text-[9px] font-bold text-slate-500 block uppercase">
                        {isHi ? 'ऋण खाता सं.' : 'Loan A/c'}
                      </span>
                      <span className="font-mono font-extrabold text-slate-950 text-[10px]">{activeLoan.loanNo}</span>
                    </div>
                    <div className="p-2 bg-white border border-slate-400 rounded">
                      <span className="text-[9px] font-bold text-slate-500 block uppercase">
                        {isHi ? 'मूलधन राशि' : 'Principal'}
                      </span>
                      <span className="font-mono font-extrabold text-slate-950">{formatINR(activeLoan.principal)}</span>
                    </div>
                    <div className="p-2 bg-white border border-slate-400 rounded">
                      <span className="text-[9px] font-bold text-slate-500 block uppercase">
                        {isHi ? 'ब्याज दर' : 'Interest'}
                      </span>
                      <span className="font-mono font-extrabold text-slate-950">{activeLoan.interestRate}% ({isHi ? interestTypeHi.split(' ')[0] : activeLoan.interestType})</span>
                    </div>
                    <div className="p-2 bg-white border border-slate-400 rounded">
                      <span className="text-[9px] font-bold text-slate-500 block uppercase">
                        {isHi ? 'किस्त राशि' : 'EMI Amount'}
                      </span>
                      <span className="font-mono font-extrabold text-blue-900">{formatINR(activeLoan.emiAmount)}</span>
                    </div>
                    <div className="p-2 bg-white border border-slate-400 rounded">
                      <span className="text-[9px] font-bold text-slate-500 block uppercase">
                        {isHi ? 'कुल देय राशि' : 'Total Repayable'}
                      </span>
                      <span className="font-mono font-extrabold text-emerald-800">{formatINR(activeLoan.totalRepayable)}</span>
                    </div>
                  </div>

                  {/* EMI Repayment Schedule Table */}
                  <div>
                    <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-900 mb-1.5 flex items-center justify-between">
                      <span>{isHi ? 'किस्त भुगतान विवरण (Repayment Schedule)' : 'Repayment Schedule & Passbook Ledger'}</span>
                      <span className="font-mono text-[10px] text-slate-600">
                        {isHi ? 'अवधि:' : 'Tenure:'} {activeLoan.tenure} {isHi ? freqLabelHi : activeLoan.frequency} · {isHi ? 'वितरण तिथि:' : 'Disbursed:'} {formatDateIndian(activeLoan.disbursedDate || activeLoan.appliedDate)}
                      </span>
                    </h3>
                    <table className="w-full border border-slate-400 text-[9.5px] border-collapse">
                      <thead className="bg-slate-200 text-slate-900 uppercase">
                        <tr>
                          <th className="py-1 px-1.5 border border-slate-400 text-center w-8">#</th>
                          <th className="py-1 px-1.5 border border-slate-400 text-center">{isHi ? 'देय तिथि' : 'Due Date'}</th>
                          <th className="py-1 px-1.5 border border-slate-400 text-right">{isHi ? 'किस्त (EMI)' : 'EMI Amt'}</th>
                          <th className="py-1 px-1.5 border border-slate-400 text-right">{isHi ? 'मूलधन' : 'Principal'}</th>
                          <th className="py-1 px-1.5 border border-slate-400 text-right">{isHi ? 'ब्याज' : 'Interest'}</th>
                          <th className="py-1 px-1.5 border border-slate-400 text-right">{isHi ? 'शेष राशि' : 'Balance'}</th>
                          <th className="py-1 px-1.5 border border-slate-400 text-center">{isHi ? 'भुगतान तिथि / रसीद' : 'Paid Date / Receipt'}</th>
                          <th className="py-1 px-1.5 border border-slate-400 text-center w-16">{isHi ? 'हस्ताक्षर' : 'Officer Sign'}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(activeLoan.emiSchedule && activeLoan.emiSchedule.length > 0
                          ? activeLoan.emiSchedule.slice(0, 26)
                          : Array.from({ length: Math.min(18, activeLoan.tenure || 12) }).map((_, i) => ({
                              installmentNo: i + 1,
                              dueDate: '',
                              emiAmount: activeLoan.emiAmount,
                              principalComponent: Math.round(activeLoan.principal / (activeLoan.tenure || 12)),
                              interestComponent: Math.round(activeLoan.totalInterest / (activeLoan.tenure || 12)),
                              remainingBalance: Math.max(0, activeLoan.principal - Math.round((activeLoan.principal / (activeLoan.tenure || 12)) * (i + 1))),
                              status: 'due' as const,
                              paidDate: undefined,
                              receiptId: undefined
                            }))
                        ).map(inst => (
                          <tr key={inst.installmentNo} className={inst.status === 'paid' ? 'bg-emerald-50/70' : inst.status === 'overdue' ? 'bg-rose-50/70' : ''}>
                            <td className="py-0.5 px-1.5 border border-slate-300 text-center font-mono font-bold">{inst.installmentNo}</td>
                            <td className="py-0.5 px-1.5 border border-slate-300 text-center font-mono">{inst.dueDate ? formatDateIndian(inst.dueDate) : '____/____'}</td>
                            <td className="py-0.5 px-1.5 border border-slate-300 text-right font-mono font-bold">{formatINR(inst.emiAmount)}</td>
                            <td className="py-0.5 px-1.5 border border-slate-300 text-right font-mono">{formatINR(inst.principalComponent)}</td>
                            <td className="py-0.5 px-1.5 border border-slate-300 text-right font-mono">{formatINR(inst.interestComponent)}</td>
                            <td className="py-0.5 px-1.5 border border-slate-300 text-right font-mono">{formatINR(inst.remainingBalance)}</td>
                            <td className="py-0.5 px-1.5 border border-slate-300 text-center font-mono">
                              {inst.status === 'paid'
                                ? `${inst.paidDate ? formatDateIndian(inst.paidDate) : 'Paid'}`
                                : inst.status === 'overdue'
                                ? (isHi ? 'बकाया' : 'Overdue')
                                : ''}
                            </td>
                            <td className="py-0.5 px-1.5 border border-slate-300"></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {activeLoan.emiSchedule && activeLoan.emiSchedule.length > 26 && (
                      <p className="text-[9px] text-slate-500 mt-1 italic text-right">
                        {isHi
                          ? `* पृष्ठ 1 पर प्रथम 26 किस्तें दर्शाई गई हैं (कुल ${activeLoan.emiSchedule.length} किस्तें)।`
                          : `* Showing first 26 of ${activeLoan.emiSchedule.length} installments on Page 1.`}
                      </p>
                    )}
                  </div>
                </div>

                {/* Footer Signatures */}
                <div className="pt-3 mt-auto border-t border-slate-400 flex items-end justify-between text-[10px]">
                  <div className="text-center">
                    <div className="w-40 border-b border-slate-700 mb-1 h-6"></div>
                    <p className="font-bold">{isHi ? 'ऋणधारक हस्ताक्षर / अंगूठा' : 'Borrower Signature / LTI'}</p>
                  </div>
                  <div className="text-center text-[9px] text-slate-600 max-w-xs leading-tight">
                    {isHi
                      ? 'नोट: किसी भी भुगतान पर रसीद अवश्य लें। शिकायत हेतु टोल-फ्री: 1800-123-4567'
                      : 'Note: Always collect official receipt for every payment. Helpline: 1800-123-4567'}
                  </div>
                  <div className="text-center">
                    <div className="w-40 border-b border-slate-700 mb-1 h-6"></div>
                    <p className="font-bold">{isHi ? 'शाखा प्रबंधक मुहर एवं हस्ताक्षर' : 'Branch Manager Stamp & Sign'}</p>
                  </div>
                </div>
              </div>
            )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
