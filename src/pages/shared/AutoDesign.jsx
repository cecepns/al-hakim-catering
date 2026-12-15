import { useState } from 'react';
import { jsPDF } from 'jspdf';
import AsyncSelect from 'react-select/async';
import { toast } from 'react-toastify';
import { FileDown, Sparkles, Upload, CheckSquare, Square, Eye, Save } from 'lucide-react';
import DashboardLayout from '../../components/DashboardLayout';
import { useAuth } from '../../context/AuthContext';
import { orderAPI, orderDesignAPI } from '../../utils/api';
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

const renderCertificateCanvas = async ({ childName, parentName, formattedDate, photoDataUrl, customDoa }) => {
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

  ctx.textAlign = 'center';
  ctx.fillStyle = '#4c1d95';
  ctx.font = `bold ${Math.round(W * 0.04)}px Arial, sans-serif`;
  ctx.fillText('SERTIFIKAT AQIQAH', centerX, H * 0.215);

  ctx.fillStyle = '#1f2937';
  ctx.font = `600 ${Math.round(W * 0.023)}px Arial, sans-serif`;
  ctx.fillText('Yeay! Telah dilaksanakan Aqiqah ananda:', centerX, H * 0.255);

  ctx.fillStyle = '#5d0aa5';
  ctx.font = `bold ${Math.round(W * 0.04)}px Arial, sans-serif`;
  ctx.fillText((childName || 'NAMA ANAK').toUpperCase(), centerX, H * 0.302);

  // Foto anak (lingkaran/rounded)
  const photoSize = W * 0.16;
  const photoY = H * 0.325;
  if (photoDataUrl) {
    try {
      const photoImg = await loadImage(photoDataUrl);
      ctx.save();
      ctx.beginPath();
      ctx.arc(centerX, photoY + photoSize / 2, photoSize / 2, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(photoImg, centerX - photoSize / 2, photoY, photoSize, photoSize);
      ctx.restore();
      ctx.strokeStyle = '#7c3aed';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(centerX, photoY + photoSize / 2, photoSize / 2, 0, Math.PI * 2);
      ctx.stroke();
    } catch {
      // ignore invalid photo
    }
  }

  const infoStartY = photoDataUrl ? H * 0.495 : H * 0.39;
  ctx.fillStyle = '#1f2937';
  ctx.font = `bold ${Math.round(W * 0.023)}px Arial, sans-serif`;
  ctx.fillText(`Putra/i dari : ${parentName || '-'}`, centerX, infoStartY);
  ctx.fillText(`Aqiqah Day : ${formattedDate}`, centerX, infoStartY + H * 0.034);

  ctx.fillStyle = '#6d28d9';
  ctx.font = `bold ${Math.round(W * 0.024)}px Arial, sans-serif`;
  ctx.fillText('Aqiqah? Done with love!', centerX, infoStartY + H * 0.075);

  ctx.fillStyle = '#374151';
  ctx.font = `${Math.round(W * 0.0165)}px Arial, sans-serif`;
  const doa = customDoa || DEFAULT_CERT_DOA;
  const afterDoaY = wrapText(ctx, doa, centerX, infoStartY + H * 0.11, W * 0.38, Math.round(W * 0.023));

  ctx.fillStyle = '#4c1d95';
  ctx.font = `italic bold ${Math.round(W * 0.022)}px Arial, sans-serif`;
  ctx.fillText("Aamiin ya Rabbal 'Alamin.", centerX, afterDoaY + H * 0.01);

  return canvas.toDataURL('image/jpeg', 0.92);
};

const renderTasyakurVariantCanvas = async ({
  variant,
  childName,
  parentName,
  formattedDate,
  pilihKambingSendiri,
  pilihSembelihSendiri,
  customDoa,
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
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${Math.round(W * 0.03)}px Arial, sans-serif`;
    ctx.fillText('TASYAKURAN AQIQAH', W * 0.64, H * 0.19);

    ctx.fillStyle = '#1f2937';
    ctx.font = `600 ${Math.round(W * 0.023)}px Arial, sans-serif`;
    ctx.fillText('Yeay! Telah dilaksanakan Syukuran Aqiqah anak kami:', centerX, H * 0.29);

    ctx.fillStyle = '#5d0aa5';
    ctx.font = `bold ${Math.round(W * 0.036)}px Arial, sans-serif`;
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
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${Math.round(W * 0.028)}px Arial, sans-serif`;
    ctx.fillText('PENYEMBELIHAN KAMBING', W * 0.64, H * 0.19);

    ctx.fillStyle = '#5d0aa5';
    ctx.font = `bold ${Math.round(W * 0.038)}px Arial, sans-serif`;
    ctx.fillText((childName || 'NAMA ANAK').toUpperCase(), centerX, H * 0.38);

    ctx.fillStyle = '#111827';
    ctx.font = `bold ${Math.round(W * 0.025)}px Arial, sans-serif`;
    ctx.fillText(`Orang tua: ${parentName || '-'}`, centerX, H * 0.49);
    ctx.fillText(`Tanggal Acara: ${formattedDate}`, centerX, H * 0.57);

    const extraNotes = [];
    if (pilihKambingSendiri) extraNotes.push('Pilih kambing sendiri');
    if (pilihSembelihSendiri) extraNotes.push('Pilih & Sembelih kambing sendiri');
    if (extraNotes.length > 0) {
      ctx.fillStyle = '#b91c1c';
      ctx.font = `bold ${Math.round(W * 0.022)}px Arial, sans-serif`;
      ctx.fillText(`Catatan: ${extraNotes.join(' | ')}`, centerX, H * 0.65);
    }
  } else {
    // label produksi
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${Math.round(W * 0.032)}px Arial, sans-serif`;
    ctx.fillText('AQIQAH', W * 0.64, H * 0.19);

    ctx.fillStyle = '#5d0aa5';
    ctx.font = `bold ${Math.round(W * 0.038)}px Arial, sans-serif`;
    ctx.fillText((childName || 'NAMA ANAK').toUpperCase(), centerX, H * 0.38);

    ctx.fillStyle = '#111827';
    ctx.font = `bold ${Math.round(W * 0.025)}px Arial, sans-serif`;
    ctx.fillText(`Nama ortu: ${parentName || '-'}`, centerX, H * 0.49);
    ctx.fillText(`Tgl Acara: ${formattedDate}`, centerX, H * 0.57);
  }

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
  const [pilihKambingSendiri, setPilihKambingSendiri] = useState(false);
  const [pilihSembelihSendiri, setPilihSembelihSendiri] = useState(false);
  const [customCertDoa, setCustomCertDoa] = useState(DEFAULT_CERT_DOA);
  const [customTasyakurDoa, setCustomTasyakurDoa] = useState(DEFAULT_TASYAKUR_DOA);
  const [childName, setChildName] = useState('');
  const [parentName, setParentName] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState('');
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
    reader.onload = () => setPhotoDataUrl(reader.result);
    reader.readAsDataURL(file);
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

      // Lembar pertama: Faktur Pesanan jika pesanan dipilih
      if (selectedOrder?.order) {
        const ord = selectedOrder.order;
        nextPage('portrait');
        doc.setFontSize(16);
        doc.text(`FAKTUR / RINGKASAN PESANAN #${ord.id}`, 14, 20);
        doc.setFontSize(11);
        doc.text(`Pelanggan: ${ord.guest_customer_name || ord.customer_name || '-'}`, 14, 32);
        doc.text(`No. WA / Telp: ${ord.guest_wa_number_1 || ord.customer_phone || '-'}`, 14, 39);
        doc.text(`Tanggal Acara: ${ord.guest_event_date ? formatEventDateWithDay(String(ord.guest_event_date).slice(0, 10)) : formattedDate}`, 14, 46);
        doc.text(`Alamat: ${ord.delivery_address || '-'}`, 14, 53, { maxWidth: 180 });
        doc.text(`Total Tagihan: Rp ${formatRupiah(ord.final_amount || 0)} (${ord.payment_status || '-'})`, 14, 72);
        doc.text(`Data Desain: ${childName} | Ortu: ${parentName}`, 14, 82);
      }

      if (selected.sertifikat) {
        const img = await renderCertificateCanvas({
          childName,
          parentName,
          formattedDate,
          photoDataUrl,
          customDoa: customCertDoa,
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
          customDoa: customTasyakurDoa,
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
                onChange={(opt) => {
                  setSelectedOrder(opt);
                  if (opt?.order?.guest_event_date) {
                    setEventDate(String(opt.order.guest_event_date).slice(0, 10));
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
                <img
                  src={photoDataUrl}
                  alt="Preview Anak"
                  className="mt-2 w-20 h-20 object-cover rounded-full border-2 border-purple-400"
                />
              )}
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
              <p className="text-sm font-semibold text-gray-800">Edit Teks Doa Desain (Opsional):</p>
              {selected.sertifikat && (
                <div>
                  <label className="block text-xs text-gray-600 mb-1">Teks Doa Sertifikat Aqiqah</label>
                  <textarea
                    rows={3}
                    value={customCertDoa}
                    onChange={(e) => setCustomCertDoa(e.target.value)}
                    className="w-full px-2.5 py-1.5 border rounded-lg text-xs"
                  />
                </div>
              )}
              {selected.ucapan && (
                <div>
                  <label className="block text-xs text-gray-600 mb-1">Teks Doa Kartu Ucapan Tasyakuran</label>
                  <textarea
                    rows={3}
                    value={customTasyakurDoa}
                    onChange={(e) => setCustomTasyakurDoa(e.target.value)}
                    className="w-full px-2.5 py-1.5 border rounded-lg text-xs"
                  />
                </div>
              )}
            </div>

            <div className="flex flex-col gap-2 pt-2">
              {selectedOrder && (
                <button
                  type="button"
                  disabled={generating}
                  onClick={() => handleGenerate('save_order')}
                  className="w-full inline-flex items-center justify-center gap-2 bg-emerald-600 text-white py-2.5 px-4 rounded-lg hover:bg-emerald-700 font-semibold text-sm disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  {generating ? 'Menyimpan...' : `Simpan PDF ke Pesanan #${selectedOrder.value}`}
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
                disabled={generating}
                onClick={() => handleGenerate('preview')}
                className="w-full inline-flex items-center justify-center gap-2 bg-gray-100 text-gray-800 py-2 px-4 rounded-lg hover:bg-gray-200 font-medium text-sm disabled:opacity-50"
              >
                <Eye className="w-4 h-4" />
                Lihat Preview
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
    </DashboardLayout>
  );
};

export default AutoDesign;
