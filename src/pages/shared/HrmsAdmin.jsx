import { useEffect, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { jsPDF } from 'jspdf';
import {
  Users,
  Clock,
  DollarSign,
  FileText,
  Award,
  Gift,
  LayoutDashboard,
  Plus,
  CheckCircle2,
  XCircle,
  Download,
  History,
  AlertTriangle,
  Sparkles,
  Trash2,
  MapPin,
} from 'lucide-react';
import DashboardLayout from '../../components/DashboardLayout';
import OfficeLocationMap from '../../components/OfficeLocationMap';
import { useAuth } from '../../context/AuthContext';
import { hrmsAPI, userAPI } from '../../utils/api';
import { formatRupiah } from '../../utils/formatHelper';

const playWinSound = () => {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.15, ctx.currentTime + idx * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.12 + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.12);
      osc.stop(ctx.currentTime + idx * 0.12 + 0.35);
    });
  } catch {
    // ignore audio errors
  }
};

const HrmsAdmin = ({ role: propRole, section = 'dashboard' }) => {
  const { user } = useAuth();
  const effectiveRole = propRole || user?.role || 'admin';
  const [tab, setTab] = useState(section);

  useEffect(() => {
    setTab(section);
  }, [section]);

  const [dashboard, setDashboard] = useState({});
  const [employees, setEmployees] = useState([]);
  const [users, setUsers] = useState([]);
  const [attendances, setAttendances] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [payrolls, setPayrolls] = useState([]);
  const [performances, setPerformances] = useState([]);
  const [disciplinary, setDisciplinary] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [prizes, setPrizes] = useState([]);
  const [winners, setWinners] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [settings, setSettings] = useState({
    office_lat: -7.9666204,
    office_lng: 112.6326321,
    radius_meters: 500,
    working_days_per_month: 26,
    weekend_work_dates: '',
    announcement: '',
  });

  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());

  // Employee modal
  const [empModal, setEmpModal] = useState(false);
  const [editingEmp, setEditingEmp] = useState(null);
  const [empForm, setEmpForm] = useState({
    user_id: '',
    name: '',
    position_division: '',
    phone: '',
    bank_account: '',
    join_date: '',
    status: 'aktif',
    daily_base_salary: 100000,
    target_work_hours: 8,
    photo: null,
  });

  // History modal
  const [historyModal, setHistoryModal] = useState(null);
  const [leaderboardSort, setLeaderboardSort] = useState('score');

  // Performance form
  const [perfForm, setPerfForm] = useState({
    employee_id: '',
    attendance_score: 5,
    quality_score: 5,
    productivity_score: 5,
    teamwork_score: 5,
    customer_score: 5,
    cleanliness_score: 5,
    ethics_score: 5,
    sop_score: 5,
    evaluation: '',
    strengths: '',
    weaknesses: '',
    improvement_target: '',
  });

  // Disciplinary form
  const [discForm, setDiscForm] = useState({
    employee_id: '',
    stage: 'teguran_lisan',
    action_date: now.toISOString().slice(0, 10),
    reason: '',
    notes: '',
  });

  // Lottery
  const [prizeName, setPrizeName] = useState('');
  const [selectedPrize, setSelectedPrize] = useState('');
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const wheelCanvasRef = useRef(null);

  const loadAll = async () => {
    try {
      const [dRes, eRes, sRes, lRes, aRes, pRes, prRes, discRes, cRes, pzRes, wRes, lbRes] =
        await Promise.all([
          hrmsAPI.getDashboard(),
          hrmsAPI.getEmployees(),
          hrmsAPI.getSettings(),
          hrmsAPI.getLeaves(),
          hrmsAPI.getAttendance({ month, year }),
          hrmsAPI.getPayroll({ month, year }),
          hrmsAPI.getPerformance({ month, year }),
          hrmsAPI.getDisciplinary(),
          hrmsAPI.getCoupons(),
          hrmsAPI.getPrizes(),
          hrmsAPI.getWinners(),
          hrmsAPI.getLeaderboard(),
        ]);
      setDashboard(dRes.data || {});
      setEmployees(eRes.data || []);
      try {
        const uRes = await userAPI.getAll();
        setUsers(Array.isArray(uRes.data) ? uRes.data : []);
      } catch {
        // ignore if operasional doesn't have /admin/users access
      }
      if (sRes.data) setSettings(sRes.data);
      setLeaves(lRes.data || []);
      setAttendances(aRes.data || []);
      setPayrolls(pRes.data || []);
      setPerformances(prRes.data || []);
      setDisciplinary(discRes.data || []);
      setCoupons(cRes.data?.coupons || []);
      setPrizes(pzRes.data || []);
      setWinners(wRes.data || []);
      setLeaderboard(lbRes.data || []);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [month, year]);

  // Draw wheel
  useEffect(() => {
    const canvas = wheelCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const size = canvas.width;
    const cx = size / 2;
    const cy = size / 2;
    const r = cx - 8;
    ctx.clearRect(0, 0, size, size);

    if (coupons.length === 0) {
      ctx.fillStyle = '#e5e7eb';
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6b7280';
      ctx.font = 'bold 14px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('Belum ada kupon aktif', cx, cy);
      return;
    }

    const colors = ['#7c3aed', '#ec4899', '#3b82f6', '#10b981', '#f59e0b', '#ef4444'];
    const slice = (Math.PI * 2) / coupons.length;
    coupons.forEach((c, i) => {
      const start = i * slice;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, start, start + slice);
      ctx.closePath();
      ctx.fillStyle = colors[i % colors.length];
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(start + slice / 2);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px Arial';
      ctx.fillText(`${c.employee_name?.split(' ')[0]} (${c.coupon_code.slice(-4)})`, r - 12, 4);
      ctx.restore();
    });
  }, [coupons, tab]);

  const handleSaveEmployee = async (e) => {
    e.preventDefault();
    try {
      const fd = new FormData();
      Object.entries(empForm).forEach(([k, v]) => {
        if (v !== null && v !== undefined && v !== '') fd.append(k, v);
      });
      if (editingEmp) {
        await hrmsAPI.updateEmployee(editingEmp.id, fd);
        toast.success('Data karyawan diperbarui');
      } else {
        await hrmsAPI.createEmployee(fd);
        toast.success('Karyawan berhasil ditambahkan');
      }
      setEmpModal(false);
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal menyimpan karyawan');
    }
  };

  const handleOpenHistory = async (emp) => {
    try {
      const res = await hrmsAPI.getEmployeeHistory(emp.id);
      setHistoryModal({ employee: emp, data: res.data });
    } catch {
      toast.error('Gagal memuat riwayat karyawan');
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      await hrmsAPI.updateSettings(settings);
      toast.success('Pengaturan absensi & HRMS disimpan');
    } catch {
      toast.error('Gagal menyimpan pengaturan');
    }
  };

  const handleGeneratePayroll = async () => {
    try {
      const res = await hrmsAPI.generatePayroll({ month, year });
      toast.success(res.data?.message || 'Penggajian digenerate');
      loadAll();
    } catch {
      toast.error('Gagal generate penggajian');
    }
  };

  const handlePayPhase = async (id, phase) => {
    try {
      await hrmsAPI.payPayroll(id, phase);
      toast.success(`Pembayaran ${phase}% ditandai lunas`);
      loadAll();
    } catch {
      toast.error('Gagal memproses pembayaran');
    }
  };

  const handleExportSlipPdf = (p) => {
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text('SLIP GAJI KARYAWAN - AL-HAKIM CATERING', 14, 20);
    doc.setFontSize(11);
    doc.text(`Periode: ${p.month}/${p.year}`, 14, 30);
    doc.text(`Nama: ${p.employee_name}`, 14, 38);
    doc.text(`Jabatan/Divisi: ${p.position_division}`, 14, 45);
    doc.text(`Rekening: ${p.bank_account || '-'}`, 14, 52);
    doc.text(`Hari Hadir: ${p.present_days} / ${p.working_days} hari`, 14, 59);
    doc.line(14, 65, 196, 65);
    doc.text(`Gaji Pokok: Rp ${formatRupiah(p.base_salary)}`, 14, 75);
    doc.text(`Gaji Tambahan (Lembur/Extra): Rp ${formatRupiah(p.overtime_bonus)}`, 14, 83);
    doc.text(`Potongan (Kurang Jam + Absen): - Rp ${formatRupiah(Number(p.shortage_deduction) + Number(p.absent_deduction))}`, 14, 91);
    doc.setFontSize(13);
    doc.text(`Total Gaji Bersih: Rp ${formatRupiah(p.total_salary)}`, 14, 104);
    doc.setFontSize(11);
    doc.text(`Pembayaran 80% (Akhir Bulan): Rp ${formatRupiah(p.payment_80_amount)} [${p.payment_80_status}]`, 14, 115);
    doc.text(`Pembayaran 20% (Tgl 10 Bulan Berikutnya): Rp ${formatRupiah(p.payment_20_amount)} [${p.payment_20_status}]`, 14, 123);
    doc.save(`Slip-Gaji-${p.employee_name}-${p.month}-${p.year}.pdf`);
  };

  const handleExportPayrollCsv = () => {
    const header = 'Nama,Gaji Pokok,Gaji Tambahan,Potongan,Total Gaji,Pembayaran 80%,Status 80%,Pembayaran 20%,Status 20%\n';
    const rows = payrolls
      .map((p) => {
        const pot = Number(p.shortage_deduction || 0) + Number(p.absent_deduction || 0);
        return `"${p.employee_name}",${p.base_salary},${p.overtime_bonus},${pot},${p.total_salary},${p.payment_80_amount},${p.payment_80_status},${p.payment_20_amount},${p.payment_20_status}`;
      })
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Penggajian-${month}-${year}.csv`;
    a.click();
  };

  const handleSavePerformance = async (e) => {
    e.preventDefault();
    if (!perfForm.employee_id) return toast.error('Pilih karyawan terlebih dahulu');
    try {
      const res = await hrmsAPI.savePerformance({ ...perfForm, month, year });
      toast.success(`Penilaian disimpan! Nilai: ${res.data.final_score} (${res.data.predicate})`);
      if (res.data.low_score_warning) {
        toast.warning('PERINGATAN: Karyawan ini memiliki nilai < 70 sebanyak >= 3 kali dalam 6 bulan terakhir!');
      }
      loadAll();
    } catch {
      toast.error('Gagal menyimpan penilaian');
    }
  };

  const handleApprovePerf = async (id) => {
    try {
      const res = await hrmsAPI.approvePerformance(id);
      toast.success(res.data?.message || 'Disahkan');
      loadAll();
    } catch {
      toast.error('Gagal mengesahkan penilaian');
    }
  };

  const handleSaveDisciplinary = async (e) => {
    e.preventDefault();
    if (!discForm.employee_id || !discForm.reason) return toast.error('Lengkapi data teguran/SP');
    try {
      const fd = new FormData();
      Object.entries(discForm).forEach(([k, v]) => fd.append(k, v));
      await hrmsAPI.createDisciplinary(fd);
      toast.success('Catatan pembinaan/SP disimpan');
      setDiscForm({ ...discForm, reason: '', notes: '' });
      loadAll();
    } catch {
      toast.error('Gagal menyimpan catatan pembinaan');
    }
  };

  const handleStartLottery = () => {
    if (coupons.length === 0) return toast.error('Belum ada kupon aktif untuk diundi');
    if (spinning) return;
    setSpinning(true);
    const winnerIndex = Math.floor(Math.random() * coupons.length);
    const sliceDeg = 360 / coupons.length;
    const targetAngle = 360 * 5 + (360 - (winnerIndex * sliceDeg + sliceDeg / 2));
    setRotation((prev) => prev + targetAngle);

    setTimeout(async () => {
      setSpinning(false);
      playWinSound();
      const winCoupon = coupons[winnerIndex];
      try {
        const res = await hrmsAPI.drawLottery({
          coupon_id: winCoupon.id,
          prize_name: selectedPrize || prizes[0]?.name || 'Hadiah Utama',
        });
        toast.success(res.data?.message || `Pemenang: ${winCoupon.employee_name}`);
        loadAll();
      } catch {
        toast.error('Gagal menyimpan pemenang');
      }
    }, 3500);
  };

  const sectionTitles = {
    dashboard: 'Dashboard HRMS',
    employees: 'Manajemen Karyawan',
    attendance: 'Absensi & Pengaturan Radius Lokasi',
    payroll: 'Sistem Penggajian (26 Hari Kerja)',
    leaves: 'Pengajuan Izin, Sakit & Cuti',
    performance: 'Penilaian Kinerja & Pembinaan (SP)',
    lottery: 'Roda Pengundian Hadiah & Leaderboard',
  };

  return (
    <DashboardLayout role={effectiveRole}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              {sectionTitles[tab] || 'HRMS - Manajemen SDM'}
            </h1>
            <p className="text-sm text-gray-600">
              Karyawan, Absensi Selfie+GPS, Penggajian 80%/20%, Kinerja, Reward Kupon &amp; Undian
            </p>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
              className="px-3 py-1.5 border rounded-lg text-sm bg-white"
            >
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i + 1} value={i + 1}>
                  Bulan {i + 1}
                </option>
              ))}
            </select>
            <input
              type="number"
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="w-24 px-3 py-1.5 border rounded-lg text-sm bg-white"
            />
          </div>
        </div>

        {/* TAB 1: DASHBOARD */}
        {tab === 'dashboard' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-xl shadow p-4 border-l-4 border-purple-600">
                <p className="text-xs text-gray-500 uppercase">Karyawan Aktif</p>
                <p className="text-2xl font-bold mt-1">{dashboard.total_active_employees || 0}</p>
                <p className="text-xs text-green-600 mt-1">Hadir hari ini: {dashboard.present_today || 0}</p>
              </div>
              <div className="bg-white rounded-xl shadow p-4 border-l-4 border-blue-600">
                <p className="text-xs text-gray-500 uppercase">Sedang Bekerja / Belum Absen</p>
                <p className="text-2xl font-bold mt-1">
                  {dashboard.currently_working || 0} / {dashboard.not_clocked_in_today || 0}
                </p>
                <p className="text-xs text-gray-500 mt-1">Jam kerja bulan ini: {dashboard.total_work_hours_month || 0} jam</p>
              </div>
              <div className="bg-white rounded-xl shadow p-4 border-l-4 border-emerald-600">
                <p className="text-xs text-gray-500 uppercase">Gaji Terbayar / Tunggakan</p>
                <p className="text-lg font-bold text-emerald-700 mt-1">
                  Rp {formatRupiah(dashboard.payroll_paid_total || 0)}
                </p>
                <p className="text-xs text-red-600 mt-1">
                  Belum dibayar: Rp {formatRupiah(dashboard.payroll_unpaid_total || 0)}
                </p>
              </div>
              <div className="bg-white rounded-xl shadow p-4 border-l-4 border-amber-500">
                <p className="text-xs text-gray-500 uppercase">Rata-rata Kinerja &amp; Kupon</p>
                <p className="text-2xl font-bold mt-1">{dashboard.avg_performance_score || 0}</p>
                <p className="text-xs text-purple-700 mt-1">
                  Kupon aktif: {dashboard.active_coupons || 0} | Izin pending: {dashboard.pending_leaves || 0}
                </p>
              </div>
            </div>
            <div className="bg-white rounded-xl shadow p-6 space-y-4">
              <h2 className="text-base font-semibold text-gray-900">
                Grafik Ringkasan Absensi, Jam Kerja, Gaji &amp; Kinerja
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                <div className="space-y-2">
                  <p className="font-semibold text-gray-700">Kehadiran Hari Ini</p>
                  {[
                    ['Hadir', dashboard.present_today || 0, 'bg-green-500'],
                    ['Sedang Bekerja', dashboard.currently_working || 0, 'bg-blue-500'],
                    ['Belum Absen', dashboard.not_clocked_in_today || 0, 'bg-amber-500'],
                  ].map(([label, val, color]) => {
                    const max = Math.max(1, dashboard.total_active_employees || 1);
                    const pct = Math.min(100, Math.round((val / max) * 100));
                    return (
                      <div key={label} className="space-y-1">
                        <div className="flex justify-between">
                          <span>{label}</span>
                          <span className="font-semibold">{val} org ({pct}%)</span>
                        </div>
                        <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
                          <div className={`h-full ${color}`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="space-y-2">
                  <p className="font-semibold text-gray-700">Pengeluaran vs Tunggakan Gaji</p>
                  {[
                    ['Sudah Dibayar', dashboard.payroll_paid_total || 0, 'bg-emerald-600'],
                    ['Belum Dibayar', dashboard.payroll_unpaid_total || 0, 'bg-red-500'],
                  ].map(([label, val, color]) => {
                    const total = Math.max(
                      1,
                      (dashboard.payroll_paid_total || 0) + (dashboard.payroll_unpaid_total || 0)
                    );
                    const pct = Math.min(100, Math.round((val / total) * 100));
                    return (
                      <div key={label} className="space-y-1">
                        <div className="flex justify-between">
                          <span>{label}</span>
                          <span className="font-semibold">Rp {formatRupiah(val)} ({pct}%)</span>
                        </div>
                        <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
                          <div className={`h-full ${color}`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: EMPLOYEES */}
        {tab === 'employees' && (
          <div className="bg-white rounded-xl shadow p-6 space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-semibold">Daftar Karyawan</h2>
              <button
                type="button"
                onClick={() => {
                  setEditingEmp(null);
                  setEmpForm({
                    user_id: '',
                    name: '',
                    position_division: '',
                    phone: '',
                    bank_account: '',
                    join_date: '',
                    status: 'aktif',
                    daily_base_salary: 100000,
                    target_work_hours: 8,
                    photo: null,
                  });
                  setEmpModal(true);
                }}
                className="inline-flex items-center gap-1.5 bg-purple-700 text-white px-4 py-2 rounded-lg text-sm font-medium"
              >
                <Plus className="w-4 h-4" /> Tambah Karyawan
              </button>
            </div>

            <div className="overflow-x-auto border rounded-lg">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-xs uppercase text-gray-600">
                  <tr>
                    <th className="px-4 py-3 text-left">Nama &amp; Divisi</th>
                    <th className="px-4 py-3 text-left">Kontak &amp; Rekening</th>
                    <th className="px-4 py-3 text-right">Gaji Harian</th>
                    <th className="px-4 py-3 text-center">Target Jam</th>
                    <th className="px-4 py-3 text-center">Status</th>
                    <th className="px-4 py-3 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {employees.map((emp) => (
                    <tr key={emp.id}>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-gray-900">{emp.name}</div>
                        <div className="text-xs text-gray-500">{emp.position_division}</div>
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-600">
                        <div>HP: {emp.phone || '-'}</div>
                        <div>Rek: {emp.bank_account || '-'}</div>
                      </td>
                      <td className="px-4 py-3 text-right font-medium">
                        Rp {formatRupiah(emp.daily_base_salary)}
                      </td>
                      <td className="px-4 py-3 text-center">{emp.target_work_hours} jam</td>
                      <td className="px-4 py-3 text-center">
                        <span className="px-2 py-0.5 text-xs rounded-full bg-green-100 text-green-800 capitalize">
                          {emp.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center space-x-2">
                        <button
                          type="button"
                          onClick={() => handleOpenHistory(emp)}
                          className="text-xs text-blue-700 hover:underline inline-flex items-center gap-1"
                        >
                          <History className="w-3.5 h-3.5" /> Riwayat
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingEmp(emp);
                            setEmpForm({
                              user_id: emp.user_id || '',
                              name: emp.name,
                              position_division: emp.position_division,
                              phone: emp.phone || '',
                              bank_account: emp.bank_account || '',
                              join_date: emp.join_date ? String(emp.join_date).slice(0, 10) : '',
                              status: emp.status,
                              daily_base_salary: emp.daily_base_salary,
                              target_work_hours: emp.target_work_hours,
                              photo: null,
                            });
                            setEmpModal(true);
                          }}
                          className="text-xs text-purple-700 hover:underline"
                        >
                          Edit
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="bg-white rounded-xl shadow p-6 space-y-4">
              <h2 className="text-base font-semibold text-gray-900">
                Grafik Ringkasan Absensi, Jam Kerja, Gaji &amp; Kinerja
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                <div className="space-y-2">
                  <p className="font-semibold text-gray-700">Kehadiran Hari Ini</p>
                  {[
                    ['Hadir', dashboard.present_today || 0, 'bg-green-500'],
                    ['Sedang Bekerja', dashboard.currently_working || 0, 'bg-blue-500'],
                    ['Belum Absen', dashboard.not_clocked_in_today || 0, 'bg-amber-500'],
                  ].map(([label, val, color]) => {
                    const max = Math.max(1, dashboard.total_active_employees || 1);
                    const pct = Math.min(100, Math.round((val / max) * 100));
                    return (
                      <div key={label} className="space-y-1">
                        <div className="flex justify-between">
                          <span>{label}</span>
                          <span className="font-semibold">{val} org ({pct}%)</span>
                        </div>
                        <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
                          <div className={`h-full ${color}`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="space-y-2">
                  <p className="font-semibold text-gray-700">Pengeluaran vs Tunggakan Gaji</p>
                  {[
                    ['Sudah Dibayar', dashboard.payroll_paid_total || 0, 'bg-emerald-600'],
                    ['Belum Dibayar', dashboard.payroll_unpaid_total || 0, 'bg-red-500'],
                  ].map(([label, val, color]) => {
                    const total = Math.max(
                      1,
                      (dashboard.payroll_paid_total || 0) + (dashboard.payroll_unpaid_total || 0)
                    );
                    const pct = Math.min(100, Math.round((val / total) * 100));
                    return (
                      <div key={label} className="space-y-1">
                        <div className="flex justify-between">
                          <span>{label}</span>
                          <span className="font-semibold">Rp {formatRupiah(val)} ({pct}%)</span>
                        </div>
                        <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
                          <div className={`h-full ${color}`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: ATTENDANCE & SETTINGS */}
        {tab === 'attendance' && (
          <div className="space-y-6">
            <form onSubmit={handleSaveSettings} className="bg-white rounded-xl shadow p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-semibold">Pengaturan Lokasi Radius Absensi &amp; Pengumuman</h2>
                <button
                  type="button"
                  onClick={() => {
                    if (!navigator.geolocation) {
                      return toast.error('Browser tidak mendukung GPS');
                    }
                    navigator.geolocation.getCurrentPosition(
                      (pos) => {
                        setSettings((prev) => ({
                          ...prev,
                          office_lat: Number(pos.coords.latitude.toFixed(7)),
                          office_lng: Number(pos.coords.longitude.toFixed(7)),
                        }));
                        toast.success('Lokasi kantor berhasil diambil dari GPS');
                      },
                      () => toast.error('Gagal mengambil lokasi GPS. Pastikan izin lokasi aktif.')
                    );
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 text-white rounded-lg text-xs font-semibold hover:bg-blue-700"
                >
                  <MapPin className="w-4 h-4" /> Get Lokasi Kantor (GPS)
                </button>
              </div>
              <OfficeLocationMap
                lat={settings.office_lat}
                lng={settings.office_lng}
                radius={settings.radius_meters}
                onChange={(newLat, newLng) =>
                  setSettings((prev) => ({ ...prev, office_lat: newLat, office_lng: newLng }))
                }
              />
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Latitude Kantor</label>
                  <input
                    type="text"
                    value={settings.office_lat || ''}
                    onChange={(e) => setSettings({ ...settings, office_lat: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Longitude Kantor</label>
                  <input
                    type="text"
                    value={settings.office_lng || ''}
                    onChange={(e) => setSettings({ ...settings, office_lng: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Radius (Meter)</label>
                  <input
                    type="number"
                    value={settings.radius_meters || 200}
                    onChange={(e) => setSettings({ ...settings, radius_meters: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Weekend Kerja (YYYY-MM-DD, koma)</label>
                  <input
                    type="text"
                    value={settings.weekend_work_dates || ''}
                    onChange={(e) => setSettings({ ...settings, weekend_work_dates: e.target.value })}
                    placeholder="2026-12-13,2026-12-20"
                    className="w-full px-3 py-2 border rounded-lg text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Pengumuman Perusahaan</label>
                <textarea
                  rows={2}
                  value={settings.announcement || ''}
                  onChange={(e) => setSettings({ ...settings, announcement: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                />
              </div>
              <button type="submit" className="bg-purple-700 text-white px-4 py-2 rounded-lg text-sm font-medium">
                Simpan Pengaturan
              </button>
            </form>

            <div className="bg-white rounded-xl shadow p-6 space-y-4">
              <h2 className="text-lg font-semibold">Riwayat Absensi &amp; Jam Kerja</h2>
              <div className="overflow-x-auto border rounded-lg">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 text-xs uppercase text-gray-600">
                    <tr>
                      <th className="px-4 py-3 text-left">Tanggal</th>
                      <th className="px-4 py-3 text-left">Karyawan</th>
                      <th className="px-4 py-3 text-center">Masuk / Pulang</th>
                      <th className="px-4 py-3 text-center">Durasi</th>
                      <th className="px-4 py-3 text-center">Kurang / Lembur</th>
                      <th className="px-4 py-3 text-right">Penyesuaian Gaji</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {attendances.map((a) => (
                      <tr key={a.id}>
                        <td className="px-4 py-3">{new Date(a.attendance_date).toLocaleDateString('id-ID')}</td>
                        <td className="px-4 py-3 font-medium">{a.employee_name}</td>
                        <td className="px-4 py-3 text-center text-xs">
                          {a.clock_in_time ? new Date(a.clock_in_time).toLocaleTimeString('id-ID') : '-'} /{' '}
                          {a.clock_out_time ? new Date(a.clock_out_time).toLocaleTimeString('id-ID') : '-'}
                        </td>
                        <td className="px-4 py-3 text-center">{a.work_minutes} mnt</td>
                        <td className="px-4 py-3 text-center text-xs">
                          {a.shortage_minutes > 0 && <span className="text-red-600">-{a.shortage_minutes}m</span>}
                          {a.overtime_minutes > 0 && <span className="text-green-600">+{a.overtime_minutes}m</span>}
                          {a.shortage_minutes === 0 && a.overtime_minutes === 0 && '-'}
                        </td>
                        <td className="px-4 py-3 text-right font-medium">
                          {Number(a.daily_adjustment_amount) >= 0 ? (
                            <span className="text-green-700">+Rp {formatRupiah(a.daily_adjustment_amount)}</span>
                          ) : (
                            <span className="text-red-600">-Rp {formatRupiah(Math.abs(a.daily_adjustment_amount))}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="bg-white rounded-xl shadow p-6 space-y-4">
              <h2 className="text-base font-semibold text-gray-900">
                Grafik Ringkasan Absensi, Jam Kerja, Gaji &amp; Kinerja
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                <div className="space-y-2">
                  <p className="font-semibold text-gray-700">Kehadiran Hari Ini</p>
                  {[
                    ['Hadir', dashboard.present_today || 0, 'bg-green-500'],
                    ['Sedang Bekerja', dashboard.currently_working || 0, 'bg-blue-500'],
                    ['Belum Absen', dashboard.not_clocked_in_today || 0, 'bg-amber-500'],
                  ].map(([label, val, color]) => {
                    const max = Math.max(1, dashboard.total_active_employees || 1);
                    const pct = Math.min(100, Math.round((val / max) * 100));
                    return (
                      <div key={label} className="space-y-1">
                        <div className="flex justify-between">
                          <span>{label}</span>
                          <span className="font-semibold">{val} org ({pct}%)</span>
                        </div>
                        <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
                          <div className={`h-full ${color}`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="space-y-2">
                  <p className="font-semibold text-gray-700">Pengeluaran vs Tunggakan Gaji</p>
                  {[
                    ['Sudah Dibayar', dashboard.payroll_paid_total || 0, 'bg-emerald-600'],
                    ['Belum Dibayar', dashboard.payroll_unpaid_total || 0, 'bg-red-500'],
                  ].map(([label, val, color]) => {
                    const total = Math.max(
                      1,
                      (dashboard.payroll_paid_total || 0) + (dashboard.payroll_unpaid_total || 0)
                    );
                    const pct = Math.min(100, Math.round((val / total) * 100));
                    return (
                      <div key={label} className="space-y-1">
                        <div className="flex justify-between">
                          <span>{label}</span>
                          <span className="font-semibold">Rp {formatRupiah(val)} ({pct}%)</span>
                        </div>
                        <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
                          <div className={`h-full ${color}`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: PAYROLL */}
        {tab === 'payroll' && (
          <div className="bg-white rounded-xl shadow p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold">Sistem Penggajian (26 Hari Kerja, 80% / 20%)</h2>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleExportPayrollCsv}
                  className="inline-flex items-center gap-1.5 px-3 py-2 border border-gray-300 rounded-lg text-sm hover:bg-gray-50"
                >
                  <Download className="w-4 h-4" /> Ekspor Excel/CSV
                </button>
                <button
                  type="button"
                  onClick={handleGeneratePayroll}
                  className="inline-flex items-center gap-1.5 bg-purple-700 text-white px-4 py-2 rounded-lg text-sm font-medium"
                >
                  <Sparkles className="w-4 h-4" /> Generate Gaji Bulan {month}/{year}
                </button>
              </div>
            </div>

            <div className="overflow-x-auto border rounded-lg">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-xs uppercase text-gray-600">
                  <tr>
                    <th className="px-3 py-3 text-left">Nama</th>
                    <th className="px-3 py-3 text-right">Gaji Pokok</th>
                    <th className="px-3 py-3 text-right">Gaji Tambahan</th>
                    <th className="px-3 py-3 text-right">Potongan</th>
                    <th className="px-3 py-3 text-right">Total Gaji</th>
                    <th className="px-3 py-3 text-right">Pembayaran 80%</th>
                    <th className="px-3 py-3 text-right">Pembayaran 20%</th>
                    <th className="px-3 py-3 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {payrolls.map((p) => {
                    const potongan = Number(p.shortage_deduction || 0) + Number(p.absent_deduction || 0);
                    return (
                      <tr key={p.id}>
                        <td className="px-3 py-3 font-medium">
                          {p.employee_name}
                          <div className="text-xs text-gray-500">{p.present_days}/{p.working_days} hari</div>
                        </td>
                        <td className="px-3 py-3 text-right">Rp {formatRupiah(p.base_salary)}</td>
                        <td className="px-3 py-3 text-right text-green-700">+Rp {formatRupiah(p.overtime_bonus)}</td>
                        <td className="px-3 py-3 text-right text-red-600">-Rp {formatRupiah(potongan)}</td>
                        <td className="px-3 py-3 text-right font-bold">Rp {formatRupiah(p.total_salary)}</td>
                        <td className="px-3 py-3 text-right">
                          <div>Rp {formatRupiah(p.payment_80_amount)}</div>
                          <span className={`text-xs ${p.payment_80_status === 'paid' ? 'text-green-700 font-semibold' : 'text-amber-600'}`}>
                            {p.payment_80_status === 'paid' ? 'Lunas' : 'Pending'}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-right">
                          <div>Rp {formatRupiah(p.payment_20_amount)}</div>
                          <span className={`text-xs ${p.payment_20_status === 'paid' ? 'text-green-700 font-semibold' : 'text-amber-600'}`}>
                            {p.payment_20_status === 'paid' ? 'Lunas' : 'Pending'}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-center whitespace-nowrap space-x-1">
                          {p.payment_80_status !== 'paid' && (
                            <button
                              type="button"
                              onClick={() => handlePayPhase(p.id, '80')}
                              className="px-2 py-1 text-xs bg-emerald-600 text-white rounded"
                            >
                              Bayar 80%
                            </button>
                          )}
                          {p.payment_20_status !== 'paid' && (
                            <button
                              type="button"
                              onClick={() => handlePayPhase(p.id, '20')}
                              className="px-2 py-1 text-xs bg-blue-600 text-white rounded"
                            >
                              Bayar 20%
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleExportSlipPdf(p)}
                            className="px-2 py-1 text-xs bg-purple-100 text-purple-800 rounded"
                          >
                            Slip PDF
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="bg-white rounded-xl shadow p-6 space-y-4">
              <h2 className="text-base font-semibold text-gray-900">
                Grafik Ringkasan Absensi, Jam Kerja, Gaji &amp; Kinerja
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                <div className="space-y-2">
                  <p className="font-semibold text-gray-700">Kehadiran Hari Ini</p>
                  {[
                    ['Hadir', dashboard.present_today || 0, 'bg-green-500'],
                    ['Sedang Bekerja', dashboard.currently_working || 0, 'bg-blue-500'],
                    ['Belum Absen', dashboard.not_clocked_in_today || 0, 'bg-amber-500'],
                  ].map(([label, val, color]) => {
                    const max = Math.max(1, dashboard.total_active_employees || 1);
                    const pct = Math.min(100, Math.round((val / max) * 100));
                    return (
                      <div key={label} className="space-y-1">
                        <div className="flex justify-between">
                          <span>{label}</span>
                          <span className="font-semibold">{val} org ({pct}%)</span>
                        </div>
                        <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
                          <div className={`h-full ${color}`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="space-y-2">
                  <p className="font-semibold text-gray-700">Pengeluaran vs Tunggakan Gaji</p>
                  {[
                    ['Sudah Dibayar', dashboard.payroll_paid_total || 0, 'bg-emerald-600'],
                    ['Belum Dibayar', dashboard.payroll_unpaid_total || 0, 'bg-red-500'],
                  ].map(([label, val, color]) => {
                    const total = Math.max(
                      1,
                      (dashboard.payroll_paid_total || 0) + (dashboard.payroll_unpaid_total || 0)
                    );
                    const pct = Math.min(100, Math.round((val / total) * 100));
                    return (
                      <div key={label} className="space-y-1">
                        <div className="flex justify-between">
                          <span>{label}</span>
                          <span className="font-semibold">Rp {formatRupiah(val)} ({pct}%)</span>
                        </div>
                        <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
                          <div className={`h-full ${color}`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: LEAVES */}
        {tab === 'leaves' && (
          <div className="bg-white rounded-xl shadow p-6 space-y-4">
            <h2 className="text-lg font-semibold">Pengajuan Izin, Sakit &amp; Cuti</h2>
            <div className="overflow-x-auto border rounded-lg">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-xs uppercase text-gray-600">
                  <tr>
                    <th className="px-4 py-3 text-left">Karyawan</th>
                    <th className="px-4 py-3 text-left">Jenis &amp; Tanggal</th>
                    <th className="px-4 py-3 text-left">Alasan</th>
                    <th className="px-4 py-3 text-center">Status</th>
                    <th className="px-4 py-3 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {leaves.map((l) => (
                    <tr key={l.id}>
                      <td className="px-4 py-3 font-medium">{l.employee_name}</td>
                      <td className="px-4 py-3 text-xs">
                        <div className="font-semibold uppercase">{l.leave_type?.replace('_', ' ')}</div>
                        <div>
                          {new Date(l.start_date).toLocaleDateString('id-ID')} -{' '}
                          {new Date(l.end_date).toLocaleDateString('id-ID')}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs">{l.reason}</td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={`px-2 py-0.5 text-xs rounded-full font-medium ${
                            l.status === 'approved'
                              ? 'bg-green-100 text-green-800'
                              : l.status === 'rejected'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {l.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center space-x-2">
                        {l.status === 'pending' && (
                          <>
                            <button
                              type="button"
                              onClick={() => hrmsAPI.reviewLeave(l.id, { status: 'approved' }).then(loadAll)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-green-600 text-white rounded text-xs"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" /> Setujui
                            </button>
                            <button
                              type="button"
                              onClick={() => hrmsAPI.reviewLeave(l.id, { status: 'rejected' }).then(loadAll)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-red-600 text-white rounded text-xs"
                            >
                              <XCircle className="w-3.5 h-3.5" /> Tolak
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="bg-white rounded-xl shadow p-6 space-y-4">
              <h2 className="text-base font-semibold text-gray-900">
                Grafik Ringkasan Absensi, Jam Kerja, Gaji &amp; Kinerja
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                <div className="space-y-2">
                  <p className="font-semibold text-gray-700">Kehadiran Hari Ini</p>
                  {[
                    ['Hadir', dashboard.present_today || 0, 'bg-green-500'],
                    ['Sedang Bekerja', dashboard.currently_working || 0, 'bg-blue-500'],
                    ['Belum Absen', dashboard.not_clocked_in_today || 0, 'bg-amber-500'],
                  ].map(([label, val, color]) => {
                    const max = Math.max(1, dashboard.total_active_employees || 1);
                    const pct = Math.min(100, Math.round((val / max) * 100));
                    return (
                      <div key={label} className="space-y-1">
                        <div className="flex justify-between">
                          <span>{label}</span>
                          <span className="font-semibold">{val} org ({pct}%)</span>
                        </div>
                        <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
                          <div className={`h-full ${color}`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="space-y-2">
                  <p className="font-semibold text-gray-700">Pengeluaran vs Tunggakan Gaji</p>
                  {[
                    ['Sudah Dibayar', dashboard.payroll_paid_total || 0, 'bg-emerald-600'],
                    ['Belum Dibayar', dashboard.payroll_unpaid_total || 0, 'bg-red-500'],
                  ].map(([label, val, color]) => {
                    const total = Math.max(
                      1,
                      (dashboard.payroll_paid_total || 0) + (dashboard.payroll_unpaid_total || 0)
                    );
                    const pct = Math.min(100, Math.round((val / total) * 100));
                    return (
                      <div key={label} className="space-y-1">
                        <div className="flex justify-between">
                          <span>{label}</span>
                          <span className="font-semibold">Rp {formatRupiah(val)} ({pct}%)</span>
                        </div>
                        <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
                          <div className={`h-full ${color}`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 6: PERFORMANCE & DISCIPLINARY */}
        {tab === 'performance' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form onSubmit={handleSavePerformance} className="bg-white rounded-xl shadow p-6 space-y-3">
              <h2 className="text-lg font-semibold">Input Penilaian Kinerja Bulanan (Skala 1–5)</h2>
              <select
                value={perfForm.employee_id}
                onChange={(e) => setPerfForm({ ...perfForm, employee_id: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm"
                required
              >
                <option value="">-- Pilih Karyawan --</option>
                {employees.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name} ({e.position_division})
                  </option>
                ))}
              </select>

              <div className="grid grid-cols-2 gap-3 text-xs">
                {[
                  ['attendance_score', 'Kehadiran & Disiplin (20%)'],
                  ['quality_score', 'Kualitas Kerja (15%)'],
                  ['productivity_score', 'Produktivitas (20%)'],
                  ['teamwork_score', 'Kerja Tim (10%)'],
                  ['customer_score', 'Kepuasan Pelanggan (10%)'],
                  ['cleanliness_score', 'Kebersihan (10%)'],
                  ['ethics_score', 'Sikap & Etika (10%)'],
                  ['sop_score', 'Kepatuhan SOP (5%)'],
                ].map(([field, label]) => (
                  <div key={field}>
                    <label className="block font-medium text-gray-700 mb-1">{label}</label>
                    <input
                      type="number"
                      min="1"
                      max="5"
                      step="0.5"
                      value={perfForm[field]}
                      onChange={(e) => setPerfForm({ ...perfForm, [field]: e.target.value })}
                      className="w-full px-2.5 py-1.5 border rounded"
                    />
                  </div>
                ))}
              </div>

              <input
                type="text"
                placeholder="Kelebihan"
                value={perfForm.strengths}
                onChange={(e) => setPerfForm({ ...perfForm, strengths: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm"
              />
              <input
                type="text"
                placeholder="Kekurangan"
                value={perfForm.weaknesses}
                onChange={(e) => setPerfForm({ ...perfForm, weaknesses: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm"
              />
              <input
                type="text"
                placeholder="Target Perbaikan"
                value={perfForm.improvement_target}
                onChange={(e) => setPerfForm({ ...perfForm, improvement_target: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm"
              />
              <button type="submit" className="w-full bg-purple-700 text-white py-2 rounded-lg text-sm font-semibold">
                Simpan Penilaian Kinerja
              </button>

              <div className="pt-4 border-t space-y-2">
                <h3 className="text-sm font-semibold">Daftar Penilaian Bulan {month}/{year}</h3>
                {performances.map((pr) => (
                  <div key={pr.id} className="p-3 border rounded-lg flex items-center justify-between text-xs">
                    <div>
                      <div className="font-bold">{pr.employee_name} — {pr.final_score} ({pr.predicate})</div>
                      <div className="text-gray-500">Kupon: {pr.coupons_earned} | {pr.punishment_note}</div>
                    </div>
                    {pr.is_approved ? (
                      <span className="px-2 py-1 bg-green-100 text-green-800 rounded font-semibold">Disahkan</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleApprovePerf(pr.id)}
                        className="px-3 py-1.5 bg-purple-700 text-white rounded font-semibold"
                      >
                        Sahkan &amp; Terbitkan Kupon
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </form>

            <div className="bg-white rounded-xl shadow p-6 space-y-4">
              <h2 className="text-lg font-semibold">Tahapan Teguran &amp; SP (Lisan, Tertulis, SP1–SP3)</h2>
              <form onSubmit={handleSaveDisciplinary} className="space-y-3">
                <select
                  value={discForm.employee_id}
                  onChange={(e) => setDiscForm({ ...discForm, employee_id: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                  required
                >
                  <option value="">-- Pilih Karyawan --</option>
                  {employees.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.name}
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={discForm.stage}
                    onChange={(e) => setDiscForm({ ...discForm, stage: e.target.value })}
                    className="px-3 py-2 border rounded-lg text-sm"
                  >
                    <option value="teguran_lisan">Teguran Lisan</option>
                    <option value="teguran_tertulis">Teguran Tertulis</option>
                    <option value="sp1">SP 1</option>
                    <option value="sp2">SP 2</option>
                    <option value="sp3">SP 3</option>
                  </select>
                  <input
                    type="date"
                    value={discForm.action_date}
                    onChange={(e) => setDiscForm({ ...discForm, action_date: e.target.value })}
                    className="px-3 py-2 border rounded-lg text-sm"
                  />
                </div>
                <textarea
                  rows={2}
                  placeholder="Alasan / Pelanggaran..."
                  value={discForm.reason}
                  onChange={(e) => setDiscForm({ ...discForm, reason: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                  required
                />
                <button type="submit" className="bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-medium">
                  Catat Teguran / SP
                </button>
              </form>

              <div className="space-y-2 pt-3 border-t max-h-72 overflow-y-auto">
                {disciplinary.map((d) => (
                  <div key={d.id} className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs">
                    <div className="font-bold text-red-900 uppercase">
                      {d.stage.replace('_', ' ')} — {d.employee_name}
                    </div>
                    <div className="text-gray-700 mt-0.5">{d.reason}</div>
                    <div className="text-gray-500 mt-0.5">{new Date(d.action_date).toLocaleDateString('id-ID')}</div>
                  </div>
                ))}
              </div>
            </div>
            <div className="bg-white rounded-xl shadow p-6 space-y-4">
              <h2 className="text-base font-semibold text-gray-900">
                Grafik Ringkasan Absensi, Jam Kerja, Gaji &amp; Kinerja
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                <div className="space-y-2">
                  <p className="font-semibold text-gray-700">Kehadiran Hari Ini</p>
                  {[
                    ['Hadir', dashboard.present_today || 0, 'bg-green-500'],
                    ['Sedang Bekerja', dashboard.currently_working || 0, 'bg-blue-500'],
                    ['Belum Absen', dashboard.not_clocked_in_today || 0, 'bg-amber-500'],
                  ].map(([label, val, color]) => {
                    const max = Math.max(1, dashboard.total_active_employees || 1);
                    const pct = Math.min(100, Math.round((val / max) * 100));
                    return (
                      <div key={label} className="space-y-1">
                        <div className="flex justify-between">
                          <span>{label}</span>
                          <span className="font-semibold">{val} org ({pct}%)</span>
                        </div>
                        <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
                          <div className={`h-full ${color}`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="space-y-2">
                  <p className="font-semibold text-gray-700">Pengeluaran vs Tunggakan Gaji</p>
                  {[
                    ['Sudah Dibayar', dashboard.payroll_paid_total || 0, 'bg-emerald-600'],
                    ['Belum Dibayar', dashboard.payroll_unpaid_total || 0, 'bg-red-500'],
                  ].map(([label, val, color]) => {
                    const total = Math.max(
                      1,
                      (dashboard.payroll_paid_total || 0) + (dashboard.payroll_unpaid_total || 0)
                    );
                    const pct = Math.min(100, Math.round((val / total) * 100));
                    return (
                      <div key={label} className="space-y-1">
                        <div className="flex justify-between">
                          <span>{label}</span>
                          <span className="font-semibold">Rp {formatRupiah(val)} ({pct}%)</span>
                        </div>
                        <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
                          <div className={`h-full ${color}`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 7: LOTTERY & LEADERBOARD */}
        {tab === 'lottery' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl shadow p-6 space-y-4">
              <div className="flex justify-between items-center">
                <h2 className="text-lg font-semibold">Roda Pengundian Hadiah ({coupons.length} Kupon)</h2>
                <button
                  type="button"
                  onClick={() => hrmsAPI.resetLottery().then(() => { toast.success('Periode direset'); loadAll(); })}
                  className="text-xs px-3 py-1.5 border border-red-300 text-red-700 rounded-lg"
                >
                  Reset Periode
                </button>
              </div>

              <div className="flex flex-col items-center space-y-4">
                <div className="relative">
                  <div className="w-0 h-0 border-l-[10px] border-l-transparent border-r-[10px] border-r-transparent border-t-[18px] border-t-red-600 mx-auto -mb-2 z-10 relative" />
                  <canvas
                    ref={wheelCanvasRef}
                    width={280}
                    height={280}
                    style={{
                      transform: `rotate(${rotation}deg)`,
                      transition: 'transform 3.5s cubic-bezier(0.17, 0.67, 0.12, 0.99)',
                    }}
                  />
                </div>

                <div className="flex gap-2 w-full">
                  <select
                    value={selectedPrize}
                    onChange={(e) => setSelectedPrize(e.target.value)}
                    className="flex-1 px-3 py-2 border rounded-lg text-sm"
                  >
                    <option value="">-- Pilih Hadiah --</option>
                    {prizes.map((pz) => (
                      <option key={pz.id} value={pz.name}>{pz.name}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={spinning}
                    onClick={handleStartLottery}
                    className="bg-purple-700 text-white px-5 py-2 rounded-lg text-sm font-bold disabled:opacity-50"
                  >
                    {spinning ? 'Memutar...' : 'Mulai Undian!'}
                  </button>
                </div>
              </div>

              <div className="pt-4 border-t space-y-2">
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Tambah nama hadiah..."
                    value={prizeName}
                    onChange={(e) => setPrizeName(e.target.value)}
                    className="flex-1 px-3 py-1.5 border rounded-lg text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!prizeName.trim()) return;
                      hrmsAPI.createPrize({ name: prizeName }).then(() => { setPrizeName(''); loadAll(); });
                    }}
                    className="px-3 py-1.5 bg-gray-800 text-white rounded-lg text-xs"
                  >
                    Tambah
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {prizes.map((pz) => (
                    <span key={pz.id} className="inline-flex items-center gap-1 px-2.5 py-1 bg-purple-50 text-purple-800 rounded-full text-xs">
                      {pz.name}
                      <button type="button" onClick={() => hrmsAPI.deletePrize(pz.id).then(loadAll)}>
                        <Trash2 className="w-3 h-3 text-red-500" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <div className="bg-white rounded-xl shadow p-6 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-lg font-semibold">Leaderboard Karyawan</h2>
                  <div className="flex flex-wrap gap-1">
                    {[
                      ['score', 'Nilai'],
                      ['coupons', 'Kupon'],
                      ['attendance', 'Kehadiran'],
                      ['productivity', 'Produktivitas'],
                    ].map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setLeaderboardSort(key)}
                        className={`px-2.5 py-1 rounded text-xs font-medium ${
                          leaderboardSort === key
                            ? 'bg-purple-700 text-white'
                            : 'bg-gray-100 text-gray-700'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  {[...leaderboard]
                    .sort((a, b) => {
                      if (leaderboardSort === 'coupons') return Number(b.total_coupons) - Number(a.total_coupons);
                      if (leaderboardSort === 'attendance') return Number(b.attendance_score) - Number(a.attendance_score);
                      if (leaderboardSort === 'productivity') return Number(b.productivity_score) - Number(a.productivity_score);
                      return Number(b.last_score) - Number(a.last_score);
                    })
                    .map((lb, idx) => (
                    <div key={lb.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center gap-3">
                        <span className="w-7 h-7 rounded-full bg-purple-100 text-purple-800 font-bold flex items-center justify-center text-xs">
                          #{idx + 1}
                        </span>
                        <div>
                          <div className="font-semibold text-sm">{lb.name}</div>
                          <div className="text-xs text-gray-500">
                            {lb.position_division} • {lb.total_work_hours} jam • {lb.last_predicate}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-purple-700">{lb.last_score}</div>
                        <div className="text-xs text-amber-600">{lb.total_coupons} kupon</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-xl shadow p-6 space-y-3">
                <h2 className="text-lg font-semibold">Riwayat Pemenang Undian</h2>
                {winners.map((w) => (
                  <div key={w.id} className="p-2.5 bg-green-50 border border-green-200 rounded-lg text-xs flex justify-between">
                    <span><strong>{w.employee_name}</strong> ({w.coupon_code})</span>
                    <span className="font-bold text-green-800">{w.prize_name}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="bg-white rounded-xl shadow p-6 space-y-4">
              <h2 className="text-base font-semibold text-gray-900">
                Grafik Ringkasan Absensi, Jam Kerja, Gaji &amp; Kinerja
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                <div className="space-y-2">
                  <p className="font-semibold text-gray-700">Kehadiran Hari Ini</p>
                  {[
                    ['Hadir', dashboard.present_today || 0, 'bg-green-500'],
                    ['Sedang Bekerja', dashboard.currently_working || 0, 'bg-blue-500'],
                    ['Belum Absen', dashboard.not_clocked_in_today || 0, 'bg-amber-500'],
                  ].map(([label, val, color]) => {
                    const max = Math.max(1, dashboard.total_active_employees || 1);
                    const pct = Math.min(100, Math.round((val / max) * 100));
                    return (
                      <div key={label} className="space-y-1">
                        <div className="flex justify-between">
                          <span>{label}</span>
                          <span className="font-semibold">{val} org ({pct}%)</span>
                        </div>
                        <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
                          <div className={`h-full ${color}`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="space-y-2">
                  <p className="font-semibold text-gray-700">Pengeluaran vs Tunggakan Gaji</p>
                  {[
                    ['Sudah Dibayar', dashboard.payroll_paid_total || 0, 'bg-emerald-600'],
                    ['Belum Dibayar', dashboard.payroll_unpaid_total || 0, 'bg-red-500'],
                  ].map(([label, val, color]) => {
                    const total = Math.max(
                      1,
                      (dashboard.payroll_paid_total || 0) + (dashboard.payroll_unpaid_total || 0)
                    );
                    const pct = Math.min(100, Math.round((val / total) * 100));
                    return (
                      <div key={label} className="space-y-1">
                        <div className="flex justify-between">
                          <span>{label}</span>
                          <span className="font-semibold">Rp {formatRupiah(val)} ({pct}%)</span>
                        </div>
                        <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
                          <div className={`h-full ${color}`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Employee Add/Edit Modal */}
        {empModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <form onSubmit={handleSaveEmployee} className="bg-white rounded-xl max-w-md w-full p-6 space-y-3">
              <h3 className="text-lg font-bold">{editingEmp ? 'Edit Karyawan' : 'Tambah Karyawan'}</h3>
              <div>
                <label className="block text-xs text-gray-600 mb-1">Hubungkan Akun Login (User)</label>
                <select
                  value={empForm.user_id || ''}
                  onChange={(e) => {
                    const uid = e.target.value;
                    const found = users.find((u) => String(u.id) === String(uid));
                    setEmpForm((prev) => ({
                      ...prev,
                      user_id: uid,
                      name: prev.name || found?.name || '',
                      phone: prev.phone || found?.phone || '',
                      position_division: prev.position_division || found?.role || '',
                    }));
                  }}
                  className="w-full px-3 py-2 border rounded-lg text-sm bg-white"
                >
                  <option value="">-- Tidak dihubungkan / Pilih User --</option>
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.role}) - {u.email}
                    </option>
                  ))}
                </select>
              </div>
              <input
                type="text"
                placeholder="Nama Lengkap *"
                value={empForm.name}
                onChange={(e) => setEmpForm({ ...empForm, name: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm"
                required
              />
              <input
                type="text"
                placeholder="Jabatan / Divisi *"
                value={empForm.position_division}
                onChange={(e) => setEmpForm({ ...empForm, position_division: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm"
                required
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="No HP"
                  value={empForm.phone}
                  onChange={(e) => setEmpForm({ ...empForm, phone: e.target.value })}
                  className="px-3 py-2 border rounded-lg text-sm"
                />
                <input
                  type="text"
                  placeholder="No Rekening"
                  value={empForm.bank_account}
                  onChange={(e) => setEmpForm({ ...empForm, bank_account: e.target.value })}
                  className="px-3 py-2 border rounded-lg text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  placeholder="Gaji Pokok Harian"
                  value={empForm.daily_base_salary}
                  onChange={(e) => setEmpForm({ ...empForm, daily_base_salary: e.target.value })}
                  className="px-3 py-2 border rounded-lg text-sm"
                />
                <input
                  type="number"
                  placeholder="Target Jam Kerja"
                  value={empForm.target_work_hours}
                  onChange={(e) => setEmpForm({ ...empForm, target_work_hours: e.target.value })}
                  className="px-3 py-2 border rounded-lg text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs text-gray-600 mb-1">Tanggal Bergabung</label>
                  <input
                    type="date"
                    value={empForm.join_date}
                    onChange={(e) => setEmpForm({ ...empForm, join_date: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-600 mb-1">Status</label>
                  <select
                    value={empForm.status}
                    onChange={(e) => setEmpForm({ ...empForm, status: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg text-sm"
                  >
                    <option value="aktif">Aktif</option>
                    <option value="cuti">Cuti</option>
                    <option value="nonaktif">Nonaktif</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs text-gray-600 mb-1">Foto Karyawan</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setEmpForm({ ...empForm, photo: e.target.files?.[0] || null })}
                  className="w-full text-xs"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setEmpModal(false)} className="px-4 py-2 border rounded-lg text-sm">
                  Batal
                </button>
                <button type="submit" className="px-4 py-2 bg-purple-700 text-white rounded-lg text-sm font-medium">
                  Simpan
                </button>
              </div>
            </form>
            <div className="bg-white rounded-xl shadow p-6 space-y-4">
              <h2 className="text-base font-semibold text-gray-900">
                Grafik Ringkasan Absensi, Jam Kerja, Gaji &amp; Kinerja
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                <div className="space-y-2">
                  <p className="font-semibold text-gray-700">Kehadiran Hari Ini</p>
                  {[
                    ['Hadir', dashboard.present_today || 0, 'bg-green-500'],
                    ['Sedang Bekerja', dashboard.currently_working || 0, 'bg-blue-500'],
                    ['Belum Absen', dashboard.not_clocked_in_today || 0, 'bg-amber-500'],
                  ].map(([label, val, color]) => {
                    const max = Math.max(1, dashboard.total_active_employees || 1);
                    const pct = Math.min(100, Math.round((val / max) * 100));
                    return (
                      <div key={label} className="space-y-1">
                        <div className="flex justify-between">
                          <span>{label}</span>
                          <span className="font-semibold">{val} org ({pct}%)</span>
                        </div>
                        <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
                          <div className={`h-full ${color}`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="space-y-2">
                  <p className="font-semibold text-gray-700">Pengeluaran vs Tunggakan Gaji</p>
                  {[
                    ['Sudah Dibayar', dashboard.payroll_paid_total || 0, 'bg-emerald-600'],
                    ['Belum Dibayar', dashboard.payroll_unpaid_total || 0, 'bg-red-500'],
                  ].map(([label, val, color]) => {
                    const total = Math.max(
                      1,
                      (dashboard.payroll_paid_total || 0) + (dashboard.payroll_unpaid_total || 0)
                    );
                    const pct = Math.min(100, Math.round((val / total) * 100));
                    return (
                      <div key={label} className="space-y-1">
                        <div className="flex justify-between">
                          <span>{label}</span>
                          <span className="font-semibold">Rp {formatRupiah(val)} ({pct}%)</span>
                        </div>
                        <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
                          <div className={`h-full ${color}`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* History Modal */}
        {historyModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl max-w-lg w-full p-6 space-y-4 max-h-[85vh] overflow-y-auto">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-bold">Riwayat &amp; Evaluasi: {historyModal.employee.name}</h3>
                <button type="button" onClick={() => setHistoryModal(null)} className="text-sm text-gray-500">Tutup</button>
              </div>
              {historyModal.data.evaluation_warning && (
                <div className="p-3 bg-red-50 border border-red-300 rounded-lg text-xs text-red-800 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                  Nilai di bawah 70 sebanyak {historyModal.data.low_score_count_6m}x dalam 6 bulan terakhir. Perlu evaluasi kelayakan kerja!
                </div>
              )}
              <div className="text-xs space-y-2">
                <p className="font-semibold">Nilai Kinerja 6 Bulan Terakhir:</p>
                {historyModal.data.reviews?.map((r) => (
                  <div key={r.id} className="p-2 border rounded flex justify-between">
                    <span>{r.month}/{r.year} — {r.predicate}</span>
                    <span className="font-bold">{r.final_score}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="bg-white rounded-xl shadow p-6 space-y-4">
              <h2 className="text-base font-semibold text-gray-900">
                Grafik Ringkasan Absensi, Jam Kerja, Gaji &amp; Kinerja
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                <div className="space-y-2">
                  <p className="font-semibold text-gray-700">Kehadiran Hari Ini</p>
                  {[
                    ['Hadir', dashboard.present_today || 0, 'bg-green-500'],
                    ['Sedang Bekerja', dashboard.currently_working || 0, 'bg-blue-500'],
                    ['Belum Absen', dashboard.not_clocked_in_today || 0, 'bg-amber-500'],
                  ].map(([label, val, color]) => {
                    const max = Math.max(1, dashboard.total_active_employees || 1);
                    const pct = Math.min(100, Math.round((val / max) * 100));
                    return (
                      <div key={label} className="space-y-1">
                        <div className="flex justify-between">
                          <span>{label}</span>
                          <span className="font-semibold">{val} org ({pct}%)</span>
                        </div>
                        <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
                          <div className={`h-full ${color}`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="space-y-2">
                  <p className="font-semibold text-gray-700">Pengeluaran vs Tunggakan Gaji</p>
                  {[
                    ['Sudah Dibayar', dashboard.payroll_paid_total || 0, 'bg-emerald-600'],
                    ['Belum Dibayar', dashboard.payroll_unpaid_total || 0, 'bg-red-500'],
                  ].map(([label, val, color]) => {
                    const total = Math.max(
                      1,
                      (dashboard.payroll_paid_total || 0) + (dashboard.payroll_unpaid_total || 0)
                    );
                    const pct = Math.min(100, Math.round((val / total) * 100));
                    return (
                      <div key={label} className="space-y-1">
                        <div className="flex justify-between">
                          <span>{label}</span>
                          <span className="font-semibold">Rp {formatRupiah(val)} ({pct}%)</span>
                        </div>
                        <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
                          <div className={`h-full ${color}`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default HrmsAdmin;
