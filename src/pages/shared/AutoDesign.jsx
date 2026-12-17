import { useRef, useState } from 'react';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import AsyncSelect from 'react-select/async';
import Cropper from 'react-easy-crop';
import { toast } from 'react-toastify';
import { FileDown, Sparkles, Upload, CheckSquare, Square, Eye, Save } from 'lucide-react';
import DashboardLayout from '../../components/DashboardLayout';
import Invoice from '../../components/Invoice';
import { useAuth } from '../../context/AuthContext';
import { orderAPI, orderDesignAPI, invoiceAPI } from '../../utils/api';
import { formatRupiah } from '../../utils/formatHelper';
import aqiqahTemplate from '../../assets/template/aqiqah.png';
import tasyakurTemplate from '../../assets/template/tasyakur.png';

const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });

const formatEventDateWithDay = (dateStr) => {
  if (!dateStr) return '-';
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    const [y, m, d] = dateStr.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    return dt.toLocaleDateString('id-ID', {
      weekday: 'long',
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
  }
  return dateStr;
};

const wrapText = (ctx, text, x, y, maxWidth, lineHeight) => {
  const words = String(text || '').split(' ');
  let line = '';
  let curY = y;
  for (let n = 0; n < words.length; n++) {
    const testLine = line + words[n] + ' ';
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && n > 0) {
      ctx.fillText(line.trim(), x, curY);
      line = words[n] + ' ';
      curY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line.trim()) {
    ctx.fillText(line.trim(), x, curY);
    curY += lineHeight;
  }
  return curY;
};

const DEFAULT_CERT_DOA =
  'Semoga tumbuh jadi sosok yang positif vibes-nya dan mantap masa depannya. Gak gampang baper, rajin ibadah, sukses dunia akhirat, dan bahagiain orang tua, tanpa bikin drama.';

const DEFAULT_TASYAKUR_DOA =
  'Semoga Allah SWT menjadikan ananda sebagai anak yang saleh/salihah, sehat, cerdas, berbakti kepada orang tua, serta membawa kebahagiaan dan keberkahan bagi keluarga.';

const renderCertificateCanvas = async ({
  childName,
  parentName,
  formattedDate,
  photoDataUrl,
  customTitle,
  customIntro,
  customTagline,
  customDoa,
  nameFontScale = 1,
}) => {
  const bg = await loadImage(aqiqahTemplate);
  const canvas = document.createElement('canvas');
  canvas.width = bg.width || 1240;
  canvas.height = bg.height || 1754;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bg, 0, 0, canvas.width, canvas.height);

  const W = canvas.width;
  const H = canvas.height;
  const centerX = W / 2;

  // Judul kuning dengan outline ungu (seperti contoh)
  ctx.textAlign = 'center';
  ctx.font = `900 ${Math.round(W * 0.068)}px Arial, sans-serif`;
  ctx.lineWidth = Math.round(W * 0.012);
  ctx.strokeStyle = '#5d0aa5';
  ctx.strokeText(customTitle || 'SERTIFIKAT AQIQAH', centerX, H * 0.215);
  ctx.fillStyle = '#facc15';
  ctx.fillText(customTitle || 'SERTIFIKAT AQIQAH', centerX, H * 0.215);

  const hasPhoto = Boolean(photoDataUrl);
  if (hasPhoto) {
    try {
      const photoImg = await loadImage(photoDataUrl);
      const pw = W * 0.22;
      const ph = W * 0.26;
      const px = W * 0.07;
      const py = H * 0.255;
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(px + pw / 2, py + ph / 2, pw / 2, ph / 2, 0, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(photoImg, px, py, pw, ph);
      ctx.restore();
      ctx.strokeStyle = '#6d28d9';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(px + pw / 2, py + ph / 2, pw / 2, ph / 2, 0, 0, Math.PI * 2);
      ctx.stroke();
    } catch {
      // ignore
    }
  }

  const textX = hasPhoto ? W * 0.32 : centerX;
  ctx.textAlign = hasPhoto ? 'left' : 'center';

  ctx.fillStyle = '#1f2937';
  ctx.font = `bold ${Math.round(W * 0.023)}px Arial, sans-serif`;
  ctx.fillText(customIntro || 'Yeay! Telah dilaksanakan Aqiqah ananda:', textX, H * 0.27);

  ctx.fillStyle = '#6d28d9';
  ctx.font = `bold ${Math.round(W * 0.038 * nameFontScale)}px Arial, sans-serif`;
  ctx.fillText((childName || 'NAMA ANAK').toUpperCase(), textX, H * 0.325);

  ctx.fillStyle = '#1f2937';
  ctx.font = `bold ${Math.round(W * 0.021)}px Arial, sans-serif`;
  ctx.fillText(`Putra/i dari : ${parentName || '-'}`, textX, H * 0.375);
  ctx.fillText(`Aqiqah Day : ${formattedDate}`, textX, H * 0.415);

  ctx.fillStyle = '#1f2937';
  ctx.font = `bold ${Math.round(W * 0.021)}px Arial, sans-serif`;
  ctx.fillText(customTagline || 'Aqiqah? Done with love!', textX, H * 0.485);

  ctx.fillStyle = '#1f2937';
  ctx.font = `600 ${Math.round(W * 0.0175)}px Arial, sans-serif`;
  const doa = customDoa || DEFAULT_CERT_DOA;
  const doaMaxW = hasPhoto ? W * 0.56 : W * 0.44;
  const afterDoaY = wrapText(ctx, doa, textX, H * 0.525, doaMaxW, Math.round(W * 0.024));

  ctx.fillStyle = '#1f2937';
  ctx.font = `bold ${Math.round(W * 0.021)}px Arial, sans-serif`;
  ctx.fillText("Aamiin ya Rabbal 'Alamin.", textX, afterDoaY + H * 0.012);

  return canvas.toDataURL('image/jpeg', 0.92);
};

const renderTasyakurVariantCanvas = async ({
  variant,
  childName,
  parentName,
  formattedDate,
  pilihKambingSendiri,
  pilihSembelihSendiri,
  customTitle,
  customIntro,
  customTagline,
  customDoa,
  nameFontScale = 1,
}) => {
  const bg = await loadImage(tasyakurTemplate);
  const canvas = document.createElement('canvas');
  canvas.width = bg.width || 1200;
  canvas.height = bg.height || 850;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bg, 0, 0, canvas.width, canvas.height);

  const W = canvas.width;
  const H = canvas.height;
  const centerX = W * 0.50;

  ctx.textAlign = 'center';

  if (variant === 'ucapan') {
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#5d0aa5';
    ctx.lineWidth = Math.round(W * 0.008);
    ctx.font = `900 ${Math.round(W * 0.034)}px Arial, sans-serif`;
    ctx.strokeText(customTitle || 'TASYAKURAN AQIQAH', W * 0.64, H * 0.18);
    ctx.fillText(customTitle || 'TASYAKURAN AQIQAH', W * 0.64, H * 0.18);

    ctx.fillStyle = '#1f2937';
    ctx.font = `600 ${Math.round(W * 0.022)}px Arial, sans-serif`;
    ctx.fillText(customIntro || 'Yeay! Telah dilaksanakan Syukuran Aqiqah anak kami:', centerX, H * 0.28);

    ctx.fillStyle = '#5d0aa5';
    ctx.font = `bold ${Math.round(W * 0.036 * nameFontScale)}px Arial, sans-serif`;
    ctx.fillText((childName || 'NAMA ANAK').toUpperCase(), centerX, H * 0.37);

    ctx.fillStyle = '#111827';
    ctx.font = `bold ${Math.round(W * 0.022)}px Arial, sans-serif`;
    ctx.fillText(`Putra/i dari: ${parentName || '-'}`, centerX, H * 0.445);
    ctx.fillText(`Aqiqah Day: ${formattedDate}`, centerX, H * 0.50);

    ctx.fillStyle = '#374151';
    ctx.font = `${Math.round(W * 0.0165)}px Arial, sans-serif`;
    const doa = customDoa || DEFAULT_TASYAKUR_DOA;
    const endY = wrapText(ctx, doa, W * 0.49, H * 0.58, W * 0.38, Math.round(W * 0.024));
    ctx.font = `italic bold ${Math.round(W * 0.018)}px Arial, sans-serif`;
    ctx.fillText("Aamiin ya Rabbal 'Alamin.", W * 0.49, endY + H * 0.01);
  } else if (variant === 'sembelih') {
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#5d0aa5';
    ctx.lineWidth = Math.round(W * 0.008);
    ctx.font = `900 ${Math.round(W * 0.032)}px Arial, sans-serif`;
    ctx.strokeText(customTitle || 'PENYEMBELIHAN KAMBING', W * 0.64, H * 0.18);
    ctx.fillText(customTitle || 'PENYEMBELIHAN KAMBING', W * 0.64, H * 0.18);

    const hasStamp = pilihKambingSendiri || pilihSembelihSendiri;
    const leftX = hasStamp ? W * 0.28 : W * 0.26;
    const nameMaxW = W * 0.64;
    const baseNameSize = Math.round(W * 0.068 * nameFontScale);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#5d0aa5';
    ctx.font = `bold ${baseNameSize}px Arial, sans-serif`;
    const afterNameY = wrapText(
      ctx,
      (childName || 'NAMA ANAK').toUpperCase(),
      leftX,
      H * 0.35,
      nameMaxW,
      Math.round(baseNameSize * 1.15)
    );

    ctx.fillStyle = '#111827';
    ctx.font = `bold ${Math.round(W * 0.024)}px Arial, sans-serif`;
    ctx.fillText(`Putra/i dari: ${parentName || '-'}`, leftX, afterNameY + H * 0.04, W * 0.44);
    ctx.fillText(`Tgl acara: ${formattedDate}`, leftX, afterNameY + H * 0.11, W * 0.44);
    ctx.textAlign = 'center';

    if (hasStamp) {
      const stampText = pilihSembelihSendiri ? 'PILIH & SEMBELIH\nKAMBING SENDIRI' : 'PILIH KAMBING\nSENDIRI';
      const lines = stampText.split('\n');
      ctx.save();
      ctx.translate(W * 0.14, H * 0.58);
      ctx.rotate((-76 * Math.PI) / 180);
      const boxW = H * 0.62;
      const boxH = W * 0.14;
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.fillRect(-boxW / 2, -boxH / 2, boxW, boxH);
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = Math.max(4, Math.round(W * 0.008));
      ctx.strokeRect(-boxW / 2, -boxH / 2, boxW, boxH);
      ctx.fillStyle = '#ef4444';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const stampFontSize = Math.round(W * 0.024);
      ctx.font = `900 ${stampFontSize}px Arial, sans-serif`;
      const lineGap = stampFontSize * 1.25;
      lines.forEach((ln, i) => {
        const yOff = (i - (lines.length - 1) / 2) * lineGap;
        ctx.fillText(ln, 0, yOff, boxW * 0.9);
      });
      ctx.restore();
    }
  } else {
    // label produksi
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#5d0aa5';
    ctx.lineWidth = Math.round(W * 0.008);
    ctx.font = `900 ${Math.round(W * 0.034)}px Arial, sans-serif`;
    ctx.strokeText(customTitle || 'LABEL PRODUK', W * 0.64, H * 0.18);
    ctx.fillText(customTitle || 'LABEL PRODUK', W * 0.64, H * 0.18);

    const baseNameSize = Math.round(W * 0.072 * nameFontScale);
    ctx.fillStyle = '#5d0aa5';
    ctx.font = `bold ${baseNameSize}px Arial, sans-serif`;
    const afterNameY = wrapText(
      ctx,
      (childName || 'NAMA ANAK').toUpperCase(),
      centerX,
      H * 0.36,
      W * 0.78,
      Math.round(baseNameSize * 1.15)
    );

    ctx.fillStyle = '#111827';
    ctx.font = `bold ${Math.round(W * 0.025)}px Arial, sans-serif`;
    ctx.fillText(`Putra/i dari: ${parentName || '-'}`, centerX, afterNameY + H * 0.04);
    ctx.fillText(`Tgl acara: ${formattedDate}`, centerX, afterNameY + H * 0.11);
  }

  return canvas.toDataURL('image/jpeg', 0.92);
};

const getCroppedImg = async (imageSrc, pixelCrop) => {
  const image = await loadImage(imageSrc);
  const canvas = document.createElement('canvas');
  canvas.width = pixelCrop.width;
  canvas.height = pixelCrop.height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(
    image,
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height,
    0,
    0,
    pixelCrop.width,
    pixelCrop.height
  );
  return canvas.toDataURL('image/jpeg', 0.92);
};

const addGrid8ToPdf = (doc, imgDataUrl) => {
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const marginX = 8;
  const marginY = 8;
  const gapX = 4;
  const gapY = 4;
  const cols = 2;
  const rows = 4;
  const cellW = (pageW - marginX * 2 - gapX * (cols - 1)) / cols;
  const cellH = (pageH - marginY * 2 - gapY * (rows - 1)) / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = marginX + c * (cellW + gapX);
      const y = marginY + r * (cellH + gapY);
      doc.addImage(imgDataUrl, 'JPEG', x, y, cellW, cellH);
    }
  }
};

const AutoDesign = ({ role: propRole }) => {
  const { user } = useAuth();
  const effectiveRole = propRole || user?.role || 'admin';

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [invoiceData, setInvoiceData] = useState(null);
  const invoicePrintRef = useRef(null);
  const [pilihKambingSendiri, setPilihKambingSendiri] = useState(false);
  const [pilihSembelihSendiri, setPilihSembelihSendiri] = useState(false);
  const [customCertTitle, setCustomCertTitle] = useState('SERTIFIKAT AQIQAH');
  const [customCertIntro, setCustomCertIntro] = useState('Yeay! Telah dilaksanakan Aqiqah ananda:');
  const [customCertTagline, setCustomCertTagline] = useState('Aqiqah? Done with love!');
  const [customCertDoa, setCustomCertDoa] = useState(DEFAULT_CERT_DOA);
  const [customTasyakurTitle, setCustomTasyakurTitle] = useState('TASYAKURAN AQIQAH');
  const [customTasyakurIntro, setCustomTasyakurIntro] = useState('Yeay! Telah dilaksanakan Syukuran Aqiqah anak kami:');
  const [customTasyakurDoa, setCustomTasyakurDoa] = useState(DEFAULT_TASYAKUR_DOA);
  const [customSembelihTitle, setCustomSembelihTitle] = useState('PENYEMBELIHAN KAMBING');
  const [customLabelTitle, setCustomLabelTitle] = useState('LABEL PRODUK');
  const [nameFontScale, setNameFontScale] = useState(1.2);
  const [certFontScale, setCertFontScale] = useState(1.2);
  const [childName, setChildName] = useState('');
  const [parentName, setParentName] = useState('');
  const [eventDate, setEventDate] = useState(() => new Date().toLocaleDateString('en-CA'));
  const [photoDataUrl, setPhotoDataUrl] = useState('');
  const [rawPhotoUrl, setRawPhotoUrl] = useState('');
  const [cropModalOpen, setCropModalOpen] = useState(false);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
  const [selected, setSelected] = useState({
    sertifikat: true,
    ucapan: false,
    sembelih: true,
    label: true,
  });
  const [generating, setGenerating] = useState(false);
  const [previewImages, setPreviewImages] = useState([]);

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setRawPhotoUrl(reader.result);
      setCrop({ x: 0, y: 0 });
      setZoom(1);
      setCropModalOpen(true);
    };
    reader.readAsDataURL(file);
  };

  const handleApplyCrop = async () => {
    if (!rawPhotoUrl || !croppedAreaPixels) return;
    try {
      const cropped = await getCroppedImg(rawPhotoUrl, croppedAreaPixels);
      setPhotoDataUrl(cropped);
      setCropModalOpen(false);
      toast.success('Foto berhasil di-crop');
    } catch {
      toast.error('Gagal memotong foto');
    }
  };

  const toggleItem = (key) => {
    setSelected((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const loadOrderOptions = async (inputValue) => {
    try {
      const res = await orderAPI.getAll({
        search: inputValue?.trim() || undefined,
        limit: 20,
      });
      const list = res.data?.data || (Array.isArray(res.data) ? res.data : []);
      return list.map((o) => ({
        value: o.id,
        label: `#${o.id} - ${o.guest_customer_name || o.customer_name || 'Pelanggan'} (${o.status})`,
        order: o,
      }));
    } catch {
      return [];
    }
  };

  const handleResetForm = () => {
    setSelectedOrder(null);
    setInvoiceData(null);
    setChildName('');
    setParentName('');
    setEventDate(new Date().toLocaleDateString('en-CA'));
    setPhotoDataUrl('');
    setPilihKambingSendiri(false);
    setPilihSembelihSendiri(false);
    setPreviewImages([]);
    toast.info('Form direset, siap untuk membuat desain baru');
  };

  const handleGenerate = async (mode = 'download') => {
    if (!childName.trim() || !parentName.trim() || !eventDate) {
      toast.error('Nama anak, nama orang tua, dan tanggal acara wajib diisi');
      return;
    }
    const chosenKeys = Object.entries(selected)
      .filter(([, v]) => v)
      .map(([k]) => k);
    if (chosenKeys.length === 0) {
      toast.error('Pilih minimal 1 desain yang ingin dibuat');
      return;
    }

    try {
      setGenerating(true);
      const formattedDate = formatEventDateWithDay(eventDate);
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const previews = [];
      let isFirstPage = true;

      const nextPage = (orientation = 'portrait') => {
        if (!isFirstPage) {
          doc.addPage('a4', orientation);
        } else if (orientation === 'landscape') {
          doc.deletePage(1);
          doc.addPage('a4', 'landscape');
        }
        isFirstPage = false;
      };

      // Lembar pertama: Nota lengkap (Invoice.jsx) jika pesanan dipilih
      if (selectedOrder?.value && invoicePrintRef.current && invoiceData) {
        nextPage('portrait');
        const invCanvas = await html2canvas(invoicePrintRef.current, {
          scale: 2,
          useCORS: true,
          backgroundColor: '#ffffff',
        });
        const invImg = invCanvas.toDataURL('image/jpeg', 0.92);
        const pw = doc.internal.pageSize.getWidth();
        const ph = doc.internal.pageSize.getHeight();
        const ratio = Math.min(pw / invCanvas.width, ph / invCanvas.height);
        const drawW = invCanvas.width * ratio;
        const drawH = invCanvas.height * ratio;
        doc.addImage(invImg, 'JPEG', (pw - drawW) / 2, 0, drawW, drawH);
      }

      if (selected.sertifikat) {
        const img = await renderCertificateCanvas({
          childName,
          parentName,
          formattedDate,
          photoDataUrl,
          customTitle: customCertTitle,
          customIntro: customCertIntro,
          customTagline: customCertTagline,
          customDoa: customCertDoa,
          nameFontScale: certFontScale,
        });
        previews.push({ title: 'Sertifikat Aqiqah (1 Lembar Penuh)', img });
        nextPage();
        const pw = doc.internal.pageSize.getWidth();
        const ph = doc.internal.pageSize.getHeight();
        doc.addImage(img, 'JPEG', 0, 0, pw, ph);
      }

      if (selected.ucapan) {
        const img = await renderTasyakurVariantCanvas({
          variant: 'ucapan',
          childName,
          parentName,
          formattedDate,
          customTitle: customTasyakurTitle,
          customIntro: customTasyakurIntro,
          customDoa: customTasyakurDoa,
          nameFontScale: certFontScale,
        });
        previews.push({ title: 'Kartu Ucapan Tasyakuran (1 Lembar isi 8)', img });
        nextPage();
        addGrid8ToPdf(doc, img);
      }

      if (selected.sembelih) {
        const img = await renderTasyakurVariantCanvas({
          variant: 'sembelih',
          childName,
          parentName,
          formattedDate,
          pilihKambingSendiri,
          pilihSembelihSendiri,
          customTitle: customSembelihTitle,
          nameFontScale,
        });
        previews.push({ title: 'Kartu Sembelih Kambing (1 Lembar A4 Penuh)', img });
        nextPage('landscape');
        const pw = doc.internal.pageSize.getWidth();
        const ph = doc.internal.pageSize.getHeight();
        doc.addImage(img, 'JPEG', 0, 0, pw, ph);
      }

      if (selected.label) {
        const img = await renderTasyakurVariantCanvas({
          variant: 'label',
          childName,
          parentName,
          formattedDate,
          customTitle: customLabelTitle,
          nameFontScale,
        });
        previews.push({ title: 'Label Produksi Aqiqah (1 Lembar isi 8)', img });
        nextPage();
        addGrid8ToPdf(doc, img);
      }

      setPreviewImages(previews);

      const safeName = childName.trim().replace(/[^a-zA-Z0-9_-]+/g, '-');
      const fileName = `Desain-Aqiqah-${safeName || 'Otomatis'}.pdf`;

      if (mode === 'save_order') {
        if (!selectedOrder?.value) {
          toast.error('Pilih pesanan terlebih dahulu untuk menyimpan file ke pesanan');
          return;
        }
        const pdfBlob = doc.output('blob');
        const fd = new FormData();
        fd.append('file', pdfBlob, fileName);
        fd.append('file_name', fileName);
        await orderDesignAPI.uploadForOrder(selectedOrder.value, fd);
        toast.success(`File PDF berhasil disimpan ke Pesanan #${selectedOrder.value}!`);
      } else if (mode === 'download' || mode === true) {
        doc.save(fileName);
        toast.success(`PDF berhasil dibuat (${chosenKeys.length} desain)!`);
      } else {
        toast.success('Preview desain berhasil diperbarui');
      }
    } catch (error) {
      console.error('Error generating auto design PDF:', error);
      toast.error('Gagal membuat desain PDF');
    } finally {
      setGenerating(false);
    }
  };

  const designOptions = [
    { key: 'sertifikat', label: 'Sertifikat Aqiqah', desc: '1 lembar A4 penuh + foto anak' },
    { key: 'ucapan', label: 'Kartu Ucapan (Tasyakuran)', desc: '1 lembar A4 isi 8 gambar' },
    { key: 'sembelih', label: 'Kartu Sembelih Kambing', desc: '1 lembar A4 penuh' },
    { key: 'label', label: 'Label Produksi', desc: '1 lembar A4 isi 8 gambar' },
  ];

  return (
    <DashboardLayout role={effectiveRole}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Sparkles className="w-7 h-7 text-purple-700" />
            Desain Otomatis Aqiqah
          </h1>
          <p className="text-gray-600 text-sm mt-1">
            Isi data acara dan centang desain yang dibutuhkan untuk menghasilkan 1 file PDF siap cetak.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 bg-white rounded-xl shadow p-6 space-y-4">
            <h2 className="text-lg font-semibold text-gray-900">Data Acara Aqiqah</h2>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Pilih Pesanan (Opsional)
              </label>
              <AsyncSelect
                cacheOptions
                defaultOptions
                loadOptions={loadOrderOptions}
                isClearable
                value={selectedOrder}
                onChange={async (opt) => {
                  setSelectedOrder(opt);
                  setInvoiceData(null);
                  let resolvedDate = '';
                  if (opt?.order?.delivery_notes) {
                    try {
                      const dn =
                        typeof opt.order.delivery_notes === 'string'
                          ? JSON.parse(opt.order.delivery_notes)
                          : opt.order.delivery_notes;
                      if (dn?.event_date && /^\d{4}-\d{2}-\d{2}$/.test(String(dn.event_date).trim())) {
                        resolvedDate = String(dn.event_date).trim();
                      }
                    } catch {
                      // ignore
                    }
                  }
                  if (!resolvedDate && opt?.order?.guest_event_date) {
                    const rawDate = String(opt.order.guest_event_date).trim();
                    if (/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) {
                      resolvedDate = rawDate;
                    } else {
                      const d = new Date(rawDate);
                      if (!Number.isNaN(d.getTime())) {
                        resolvedDate = d.toLocaleDateString('en-CA');
                      }
                    }
                  }
                  if (resolvedDate) {
                    setEventDate(resolvedDate);
                  }
                  if (opt?.value) {
                    try {
                      const invRes = await invoiceAPI.getInvoiceData(opt.value);
                      setInvoiceData(invRes.data);
                    } catch {
                      // ignore
                    }
                  }
                }}
                placeholder="Cari #ID atau nama pemesan..."
                className="text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nama Anak *</label>
              <input
                type="text"
                value={childName}
                onChange={(e) => setChildName(e.target.value)}
                placeholder="Contoh: Nafasya Aulia Putri Jasmine"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-purple-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nama Orang Tua *</label>
              <input
                type="text"
                value={parentName}
                onChange={(e) => setParentName(e.target.value)}
                placeholder="Contoh: Anggi & Sofyatur R"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-purple-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tanggal Acara *</label>
              <input
                type="date"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-purple-500"
              />
              {eventDate && (
                <p className="text-xs text-purple-700 mt-1">
                  Format: {formatEventDateWithDay(eventDate)}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Foto Anak (untuk Sertifikat, Opsional)
              </label>
              <label className="flex items-center gap-2 px-3 py-2 border border-dashed border-purple-300 rounded-lg cursor-pointer hover:bg-purple-50 text-sm text-purple-700">
                <Upload className="w-4 h-4" />
                <span>{photoDataUrl ? 'Ganti Foto Anak' : 'Upload Foto Anak'}</span>
                <input type="file" accept="image/*" onChange={handlePhotoChange} className="hidden" />
              </label>
              {photoDataUrl && (
                <div className="mt-2 flex items-center gap-3">
                  <img
                    src={photoDataUrl}
                    alt="Preview Anak"
                    className="w-20 h-20 object-cover rounded-full border-2 border-purple-400"
                  />
                  {rawPhotoUrl && (
                    <button
                      type="button"
                      onClick={() => setCropModalOpen(true)}
                      className="text-xs px-3 py-1.5 bg-purple-100 text-purple-800 rounded-lg font-medium hover:bg-purple-200"
                    >
                      Crop Ulang
                    </button>
                  )}
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Ukuran Nama Kartu Sembelih &amp; Label ({Math.round(nameFontScale * 100)}%)
              </label>
              <input
                type="range"
                min="0.6"
                max="1.4"
                step="0.05"
                value={nameFontScale}
                onChange={(e) => setNameFontScale(Number(e.target.value))}
                className="w-full accent-purple-700"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Ukuran Nama Sertifikat &amp; Tasyakuran ({Math.round(certFontScale * 100)}%)
              </label>
              <input
                type="range"
                min="0.6"
                max="1.4"
                step="0.05"
                value={certFontScale}
                onChange={(e) => setCertFontScale(Number(e.target.value))}
                className="w-full accent-purple-700"
              />
            </div>

            <div className="pt-2 border-t">
              <label className="block text-sm font-semibold text-gray-800 mb-2">
                Centang Desain yang Dibutuhkan:
              </label>
              <div className="space-y-2">
                {designOptions.map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => toggleItem(opt.key)}
                    className={`w-full flex items-start gap-2.5 p-2.5 rounded-lg border text-left transition ${
                      selected[opt.key]
                        ? 'bg-purple-50 border-purple-400 text-purple-900'
                        : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    {selected[opt.key] ? (
                      <CheckSquare className="w-5 h-5 text-purple-700 flex-shrink-0 mt-0.5" />
                    ) : (
                      <Square className="w-5 h-5 text-gray-400 flex-shrink-0 mt-0.5" />
                    )}
                    <div>
                      <div className="text-sm font-semibold">{opt.label}</div>
                      <div className="text-xs text-gray-500">{opt.desc}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {selected.sembelih && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg space-y-1.5 text-xs">
                <p className="font-semibold text-amber-900">Opsi Kartu Sembelih Kambing:</p>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pilihKambingSendiri}
                    onChange={(e) => setPilihKambingSendiri(e.target.checked)}
                    className="rounded text-purple-700"
                  />
                  <span>Pilih kambing sendiri</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pilihSembelihSendiri}
                    onChange={(e) => setPilihSembelihSendiri(e.target.checked)}
                    className="rounded text-purple-700"
                  />
                  <span>Pilih &amp; Sembelih kambing sendiri</span>
                </label>
              </div>
            )}

            <div className="pt-2 border-t space-y-3">
              <p className="text-sm font-semibold text-gray-800">Edit Teks Desain (Opsional):</p>
              {selected.sertifikat && (
                <div className="space-y-1.5 p-2.5 bg-gray-50 rounded-lg border">
                  <p className="text-xs font-bold text-purple-800">Sertifikat Aqiqah</p>
                  <input
                    type="text"
                    value={customCertTitle}
                    onChange={(e) => setCustomCertTitle(e.target.value)}
                    placeholder="Judul Sertifikat"
                    className="w-full px-2.5 py-1 border rounded text-xs"
                  />
                  <input
                    type="text"
                    value={customCertIntro}
                    onChange={(e) => setCustomCertIntro(e.target.value)}
                    placeholder="Teks Pembuka (Yeay!...)"
                    className="w-full px-2.5 py-1 border rounded text-xs"
                  />
                  <input
                    type="text"
                    value={customCertTagline}
                    onChange={(e) => setCustomCertTagline(e.target.value)}
                    placeholder="Tagline (Aqiqah? Done with love!)"
                    className="w-full px-2.5 py-1 border rounded text-xs"
                  />
                  <textarea
                    rows={3}
                    value={customCertDoa}
                    onChange={(e) => setCustomCertDoa(e.target.value)}
                    className="w-full px-2.5 py-1 border rounded text-xs"
                  />
                </div>
              )}
              {selected.ucapan && (
                <div className="space-y-1.5 p-2.5 bg-gray-50 rounded-lg border">
                  <p className="text-xs font-bold text-purple-800">Kartu Ucapan Tasyakuran</p>
                  <input
                    type="text"
                    value={customTasyakurTitle}
                    onChange={(e) => setCustomTasyakurTitle(e.target.value)}
                    placeholder="Judul Tasyakuran"
                    className="w-full px-2.5 py-1 border rounded text-xs"
                  />
                  <input
                    type="text"
                    value={customTasyakurIntro}
                    onChange={(e) => setCustomTasyakurIntro(e.target.value)}
                    placeholder="Teks Pembuka (Yeay!...)"
                    className="w-full px-2.5 py-1 border rounded text-xs"
                  />
                  <textarea
                    rows={3}
                    value={customTasyakurDoa}
                    onChange={(e) => setCustomTasyakurDoa(e.target.value)}
                    className="w-full px-2.5 py-1 border rounded text-xs"
                  />
                </div>
              )}
              {selected.sembelih && (
                <div>
                  <label className="block text-xs text-gray-600 mb-1">Judul Kartu Sembelih</label>
                  <input
                    type="text"
                    value={customSembelihTitle}
                    onChange={(e) => setCustomSembelihTitle(e.target.value)}
                    className="w-full px-2.5 py-1 border rounded text-xs"
                  />
                </div>
              )}
              {selected.label && (
                <div>
                  <label className="block text-xs text-gray-600 mb-1">Judul Label Produk</label>
                  <input
                    type="text"
                    value={customLabelTitle}
                    onChange={(e) => setCustomLabelTitle(e.target.value)}
                    className="w-full px-2.5 py-1 border rounded text-xs"
                  />
                </div>
              )}
            </div>

            <div className="flex flex-col gap-2 pt-2">
              <button
                type="button"
                disabled={generating}
                onClick={() => handleGenerate('preview')}
                className="w-full inline-flex items-center justify-center gap-2 bg-purple-100 text-purple-900 border border-purple-300 py-2.5 px-4 rounded-lg hover:bg-purple-200 font-semibold text-sm disabled:opacity-50"
              >
                <Eye className="w-4 h-4" />
                1. Lihat Preview Dulu
              </button>
              {selectedOrder && (
                <button
                  type="button"
                  disabled={generating}
                  onClick={() => handleGenerate('save_order')}
                  className="w-full inline-flex items-center justify-center gap-2 bg-emerald-600 text-white py-2.5 px-4 rounded-lg hover:bg-emerald-700 font-semibold text-sm disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  {generating ? 'Menyimpan...' : `2. Simpan PDF ke Pesanan #${selectedOrder.value}`}
                </button>
              )}
              <button
                type="button"
                disabled={generating}
                onClick={() => handleGenerate('download')}
                className="w-full inline-flex items-center justify-center gap-2 bg-purple-700 text-white py-2.5 px-4 rounded-lg hover:bg-purple-800 font-semibold text-sm disabled:opacity-50"
              >
                <FileDown className="w-4 h-4" />
                {generating ? 'Memproses PDF...' : 'Generate & Download PDF'}
              </button>
              <button
                type="button"
                onClick={handleResetForm}
                className="w-full inline-flex items-center justify-center gap-2 bg-red-50 text-red-700 border border-red-200 py-2 px-4 rounded-lg hover:bg-red-100 font-medium text-sm"
              >
                Hapus / Buat Baru
              </button>
            </div>
          </div>

          <div className="lg:col-span-2 bg-white rounded-xl shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Preview Desain</h2>
            {previewImages.length === 0 ? (
              <div className="border-2 border-dashed border-gray-200 rounded-xl p-12 text-center text-gray-500 text-sm">
                Isi data di sebelah kiri lalu klik <strong>Lihat Preview</strong> atau{' '}
                <strong>Generate &amp; Download PDF</strong>.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {previewImages.map((item, idx) => (
                  <div key={idx} className="border rounded-lg p-3 bg-gray-50 space-y-2">
                    <p className="text-xs font-semibold text-purple-800">{item.title}</p>
                    <img
                      src={item.img}
                      alt={item.title}
                      className="w-full h-auto rounded border bg-white"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
      {/* Crop Photo Modal */}
      {cropModalOpen && rawPhotoUrl && (
        <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-5 space-y-4">
            <h3 className="text-base font-bold text-gray-900">Crop Foto Anak</h3>
            <div className="relative w-full h-72 bg-gray-900 rounded-lg overflow-hidden">
              <Cropper
                image={rawPhotoUrl}
                crop={crop}
                zoom={zoom}
                aspect={22 / 26}
                cropShape="round"
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={(_, pixels) => setCroppedAreaPixels(pixels)}
              />
            </div>
            <div>
              <label className="block text-xs text-gray-600 mb-1">Zoom ({zoom.toFixed(1)}x)</label>
              <input
                type="range"
                min="1"
                max="3"
                step="0.1"
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="w-full accent-purple-700"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCropModalOpen(false)}
                className="px-4 py-2 border rounded-lg text-sm"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleApplyCrop}
                className="px-4 py-2 bg-purple-700 text-white rounded-lg text-sm font-semibold"
              >
                Simpan Hasil Crop
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Hidden Invoice renderer for PDF page 1 */}
      {invoiceData && (
        <div
          style={{
            position: 'fixed',
            left: '-9999px',
            top: 0,
            width: '896px',
            padding: '12px',
            background: '#ffffff',
            zIndex: -1,
          }}
        >
          <div ref={invoicePrintRef} style={{ background: '#ffffff', padding: '8px' }}>
            <Invoice
              order={invoiceData.order}
              items={invoiceData.items}
              company={invoiceData.company}
            />
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default AutoDesign;
