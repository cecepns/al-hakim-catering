import { useEffect, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { jsPDF } from 'jspdf';
import { Camera, MapPin, Clock, FileText, DollarSign, Award, Trophy, Megaphone, Gift } from 'lucide-react';
import DashboardLayout from '../../components/DashboardLayout';
import { useAuth } from '../../context/AuthContext';
import { hrmsAPI } from '../../utils/api';
import { formatRupiah } from '../../utils/formatHelper';

const HrmsEmployee = ({ role: propRole }) => {
  const { user } = useAuth();
  const effectiveRole = propRole || user?.role || 'dapur';

  const [emp, setEmp] = useState(null);
  const [announcement, setAnnouncement] = useState('');
  const [attendances, setAttendances] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [payrolls, setPayrolls] = useState([]);
  const [performances, setPerformances] = useState([]);
  const [disciplinary, setDisciplinary] = useState([]);
  const [myMonthCoupons, setMyMonthCoupons] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [myCouponsCount, setMyCouponsCount] = useState(0);
  const [allCoupons, setAllCoupons] = useState([]);
  const [liveSpin, setLiveSpin] = useState({ spun_at: null, winner_name: '', prize_name: '' });
  const [wheelRotation, setWheelRotation] = useState(0);
  const lastSpunRef = useRef(null);
  const wheelCanvasRef = useRef(null);

  const [photo, setPhoto] = useState(null);
  const [coords, setCoords] = useState({ lat: '', lng: '' });
  const [submitting, setSubmitting] = useState(false);
  const [liveElapsed, setLiveElapsed] = useState('00:00:00');

  const [leaveForm, setLeaveForm] = useState({
    leave_type: 'izin_pribadi',
    start_date: new Date().toISOString().slice(0, 10),
    end_date: new Date().toISOString().slice(0, 10),
    reason: '',
    attachment: null,
  });

  const loadData = async () => {
    try {
      const empRes = await hrmsAPI.getMyEmployee();
      const myEmp = empRes.data;
      setEmp(myEmp);

      const [dashRes, lbRes, cRes] = await Promise.all([
        hrmsAPI.getDashboard(),
        hrmsAPI.getLeaderboard(),
        hrmsAPI.getCoupons(),
      ]);
      setAnnouncement(dashRes.data?.announcement || '');
      setLeaderboard(lbRes.data || []);
      setAllCoupons(cRes.data?.coupons || []);

      if (myEmp?.id) {
        const [attRes, lvRes, payRes, perfRes, discRes, histRes] = await Promise.all([
          hrmsAPI.getAttendance({ employee_id: myEmp.id }),
          hrmsAPI.getLeaves({ employee_id: myEmp.id }),
          hrmsAPI.getPayroll({ employee_id: myEmp.id }),
          hrmsAPI.getPerformance({ employee_id: myEmp.id }),
          hrmsAPI.getDisciplinary({ employee_id: myEmp.id }),
          hrmsAPI.getEmployeeHistory(myEmp.id),
        ]);
        setAttendances(attRes.data || []);
        setLeaves(lvRes.data || []);
        setPayrolls(payRes.data || []);
        setPerformances(perfRes.data || []);
        setDisciplinary(discRes.data || []);
        const nowMonth = new Date().getMonth() + 1;
        const nowYear = new Date().getFullYear();
        const myActiveCoupons = (cRes.data?.coupons || []).filter((c) => Number(c.employee_id) === Number(myEmp.id));
        setMyCouponsCount(myActiveCoupons.length);
        const allMyCoupons = histRes.data?.coupons || [];
        setMyMonthCoupons(allMyCoupons.filter((c) => Number(c.month) === nowMonth && Number(c.year) === nowYear));
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadData();
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => {}
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const todayStr = new Date().toLocaleDateString('en-CA');
  const todayAtt = attendances.find((a) => {
    if (!a.attendance_date) return false;
    const d = new Date(a.attendance_date);
    const localAttDate = Number.isNaN(d.getTime())
      ? String(a.attendance_date).slice(0, 10)
      : d.toLocaleDateString('en-CA');
    return localAttDate === todayStr;
  });

  useEffect(() => {
    if (!todayAtt?.clock_in_time) {
      setLiveElapsed('00:00:00');
      return;
    }
    const startMs = new Date(todayAtt.clock_in_time).getTime();
    const formatDuration = (ms) => {
      const totalSec = Math.max(0, Math.floor(ms / 1000));
      const h = String(Math.floor(totalSec / 3600)).padStart(2, '0');
      const m = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
      const s = String(totalSec % 60).padStart(2, '0');
      return `${h}:${m}:${s}`;
    };

    if (todayAtt.clock_out_time) {
      const endMs = new Date(todayAtt.clock_out_time).getTime();
      setLiveElapsed(formatDuration(endMs - startMs));
      return;
    }

    setLiveElapsed(formatDuration(Date.now() - startMs));
    const timer = setInterval(() => {
      setLiveElapsed(formatDuration(Date.now() - startMs));
    }, 1000);
    return () => clearInterval(timer);
  }, [todayAtt?.clock_in_time, todayAtt?.clock_out_time]);

  // Polling live roda undian dari admin
  useEffect(() => {
    const poll = async () => {
      try {
        const res = await hrmsAPI.getLotteryLiveState();
        const st = res.data;
        if (st?.spun_at && st.spun_at !== lastSpunRef.current) {
          lastSpunRef.current = st.spun_at;
          setLiveSpin(st);
          setWheelRotation((prev) => prev + 360 * 5 + Math.floor(Math.random() * 360));
          toast.info(`Undian Diputar! Pemenang: ${st.winner_name} (${st.prize_name})`);
          loadData();
        }
      } catch {
        // ignore polling error
      }
    };
    const iv = setInterval(poll, 3000);
    return () => clearInterval(iv);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Draw read-only wheel
  useEffect(() => {
    const canvas = wheelCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const size = canvas.width;
    const cx = size / 2;
    const cy = size / 2;
    const r = cx - 8;
    ctx.clearRect(0, 0, size, size);
    if (allCoupons.length === 0) {
      ctx.fillStyle = '#e5e7eb';
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6b7280';
      ctx.font = 'bold 12px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('Menunggu kupon aktif', cx, cy);
      return;
    }
    const colors = ['#7c3aed', '#ec4899', '#3b82f6', '#10b981', '#f59e0b', '#ef4444'];
    const slice = (Math.PI * 2) / allCoupons.length;
    allCoupons.forEach((c, i) => {
      const start = i * slice;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, start, start + slice);
      ctx.closePath();
      ctx.fillStyle = colors[i % colors.length];
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();
    });
  }, [allCoupons]);

  const handleExportSlipPdf = (p) => {
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text('SLIP GAJI KARYAWAN - AL-HAKIM CATERING', 14, 20);
    doc.setFontSize(11);
    doc.text(`Periode: ${p.month}/${p.year}`, 14, 30);
    doc.text(`Nama: ${emp?.name || '-'}`, 14, 38);
    doc.text(`Jabatan/Divisi: ${emp?.position_division || '-'}`, 14, 45);
    doc.text(`Gaji Pokok: Rp ${formatRupiah(p.base_salary)}`, 14, 58);
    doc.text(`Gaji Tambahan (Akumulasi Absen): Rp ${formatRupiah(p.overtime_bonus)}`, 14, 66);
    doc.text(`Potongan: - Rp ${formatRupiah(Number(p.shortage_deduction || 0) + Number(p.absent_deduction || 0))}`, 14, 74);
    doc.text(`Total Gaji: Rp ${formatRupiah(p.total_salary)}`, 14, 84);
    doc.text(`Pembayaran 80%: Rp ${formatRupiah(p.payment_80_amount)} [${p.payment_80_status}]`, 14, 94);
    doc.text(`Pembayaran 20%: Rp ${formatRupiah(p.payment_20_amount)} [${p.payment_20_status}]`, 14, 102);
    doc.save(`Slip-Gaji-${emp?.name || 'Karyawan'}-${p.month}-${p.year}.pdf`);
  };

  const handleClock = async (type) => {
    if (!emp?.id) return toast.error('Profil karyawan belum siap');
    if (!photo) return toast.error('Ambil foto selfie terlebih dahulu');
    try {
      setSubmitting(true);
      const fd = new FormData();
      fd.append('employee_id', emp.id);
      fd.append('photo', photo);
      if (coords.lat) fd.append('lat', coords.lat);
      if (coords.lng) fd.append('lng', coords.lng);
      fd.append('address', coords.lat ? `GPS: ${Number(coords.lat).toFixed(5)}, ${Number(coords.lng).toFixed(5)}` : 'Lokasi Perangkat');

      const res = type === 'in' ? await hrmsAPI.clockIn(fd) : await hrmsAPI.clockOut(fd);
      toast.success(res.data?.message || 'Absensi berhasil');
      setPhoto(null);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal mencatat absensi');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitLeave = async (e) => {
    e.preventDefault();
    if (!emp?.id) return;
    try {
      const fd = new FormData();
      fd.append('employee_id', emp.id);
      fd.append('leave_type', leaveForm.leave_type);
      fd.append('start_date', leaveForm.start_date);
      fd.append('end_date', leaveForm.end_date);
      fd.append('reason', leaveForm.reason);
      if (leaveForm.attachment) fd.append('attachment', leaveForm.attachment);
      await hrmsAPI.createLeave(fd);
      toast.success('Pengajuan izin berhasil dikirim');
      setLeaveForm({ ...leaveForm, reason: '', attachment: null });
      loadData();
    } catch {
      toast.error('Gagal mengirim pengajuan izin');
    }
  };

  return (
    <DashboardLayout role={effectiveRole}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Portal Karyawan (HRMS)</h1>
          <p className="text-sm text-gray-600">
            {emp ? `${emp.name} — ${emp.position_division} (Target: ${emp.target_work_hours} jam/hari)` : 'Memuat profil...'}
          </p>
        </div>

        {announcement && (
          <div className="bg-purple-50 border-l-4 border-purple-700 p-4 rounded-lg flex items-start gap-3">
            <Megaphone className="w-5 h-5 text-purple-700 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-bold text-purple-900 uppercase">Pengumuman Perusahaan</p>
              <p className="text-sm text-purple-800 mt-0.5">{announcement}</p>
            </div>
          </div>
        )}

        {/* Absensi Selfie + GPS */}
        <div className="bg-white rounded-xl shadow p-6 space-y-4">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Clock className="w-5 h-5 text-purple-700" />
            Absensi Masuk &amp; Pulang (Selfie + GPS)
          </h2>

          {todayAtt?.clock_in_time && (
            <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-purple-50 border border-purple-200">
              <div>
                <p className="text-xs font-semibold text-purple-800 uppercase">
                  {todayAtt.clock_out_time ? 'Total Durasi Kerja Hari Ini (Selesai)' : 'Durasi Kerja Berjalan (Live)'}
                </p>
                <p className="text-xs text-gray-600 mt-0.5">
                  Masuk: {new Date(todayAtt.clock_in_time).toLocaleTimeString('id-ID')}
                  {todayAtt.clock_out_time ? ` • Pulang: ${new Date(todayAtt.clock_out_time).toLocaleTimeString('id-ID')}` : ''}
                </p>
              </div>
              <div className="text-2xl font-mono font-bold text-purple-900 tracking-wider">
                {liveElapsed}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-2 px-4 py-2.5 border border-dashed border-purple-400 rounded-lg cursor-pointer hover:bg-purple-50 text-sm text-purple-800 font-medium">
              <Camera className="w-4 h-4" />
              <span>{photo ? photo.name : 'Ambil Selfie Kamera'}</span>
              <input
                type="file"
                accept="image/*"
                capture="user"
                onChange={(e) => setPhoto(e.target.files?.[0] || null)}
                className="hidden"
              />
            </label>

            <div className="text-xs text-gray-600 flex items-center gap-1">
              <MapPin className="w-4 h-4 text-red-500" />
              {coords.lat ? `${Number(coords.lat).toFixed(5)}, ${Number(coords.lng).toFixed(5)}` : 'Mengambil GPS...'}
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleClock('in')}
              className="px-5 py-2.5 bg-green-600 text-white rounded-lg font-semibold text-sm hover:bg-green-700 disabled:opacity-50"
            >
              Absen Masuk
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleClock('out')}
              className="px-5 py-2.5 bg-purple-700 text-white rounded-lg font-semibold text-sm hover:bg-purple-800 disabled:opacity-50"
            >
              Absen Pulang
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Pengajuan Izin */}
          <form onSubmit={handleSubmitLeave} className="bg-white rounded-xl shadow p-6 space-y-3">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <FileText className="w-5 h-5 text-purple-700" />
              Pengajuan Izin / Sakit / Cuti
            </h2>
            <select
              value={leaveForm.leave_type}
              onChange={(e) => setLeaveForm({ ...leaveForm, leave_type: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg text-sm"
            >
              <option value="izin_pribadi">Izin Pribadi</option>
              <option value="sakit">Sakit</option>
              <option value="cuti">Cuti</option>
              <option value="lainnya">Keperluan Lainnya</option>
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                value={leaveForm.start_date}
                onChange={(e) => setLeaveForm({ ...leaveForm, start_date: e.target.value })}
                className="px-3 py-2 border rounded-lg text-sm"
              />
              <input
                type="date"
                value={leaveForm.end_date}
                onChange={(e) => setLeaveForm({ ...leaveForm, end_date: e.target.value })}
                className="px-3 py-2 border rounded-lg text-sm"
              />
            </div>
            <textarea
              rows={2}
              placeholder="Alasan izin..."
              value={leaveForm.reason}
              onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg text-sm"
              required
            />
            <input
              type="file"
              onChange={(e) => setLeaveForm({ ...leaveForm, attachment: e.target.files?.[0] || null })}
              className="text-xs"
            />
            <button type="submit" className="bg-purple-700 text-white px-4 py-2 rounded-lg text-sm font-medium">
              Kirim Pengajuan
            </button>

            <div className="pt-3 border-t space-y-1.5 max-h-40 overflow-y-auto">
              {leaves.map((l) => (
                <div key={l.id} className="text-xs flex justify-between p-2 bg-gray-50 rounded">
                  <span>{l.leave_type} ({new Date(l.start_date).toLocaleDateString('id-ID')})</span>
                  <span className="font-semibold capitalize">{l.status}</span>
                </div>
              ))}
            </div>
          </form>

          {/* Rincian Gaji & Penilaian */}
          <div className="space-y-6">
            <div className="bg-white rounded-xl shadow p-6 space-y-3">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-emerald-600" />
                Rincian &amp; Riwayat Gaji
              </h2>
              {payrolls.length === 0 ? (
                <p className="text-xs text-gray-500">Belum ada data penggajian.</p>
              ) : (
                <div className="overflow-x-auto border rounded-lg">
                  <table className="w-full text-xs">
                    <thead className="bg-gray-50 uppercase text-gray-600">
                      <tr>
                        <th className="px-2 py-2 text-left">Periode</th>
                        <th className="px-2 py-2 text-right">Pokok</th>
                        <th className="px-2 py-2 text-right">Tambahan</th>
                        <th className="px-2 py-2 text-right">Potongan</th>
                        <th className="px-2 py-2 text-right">Total</th>
                        <th className="px-2 py-2 text-right">80% / 20%</th>
                        <th className="px-2 py-2 text-center">Slip</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {payrolls.map((p) => {
                        const pot = Number(p.shortage_deduction || 0) + Number(p.absent_deduction || 0);
                        return (
                          <tr key={p.id}>
                            <td className="px-2 py-2 font-semibold">{p.month}/{p.year}</td>
                            <td className="px-2 py-2 text-right">Rp {formatRupiah(p.base_salary)}</td>
                            <td className="px-2 py-2 text-right text-green-700">+Rp {formatRupiah(p.overtime_bonus)}</td>
                            <td className="px-2 py-2 text-right text-red-600">-Rp {formatRupiah(pot)}</td>
                            <td className="px-2 py-2 text-right font-bold">Rp {formatRupiah(p.total_salary)}</td>
                            <td className="px-2 py-2 text-right">
                              <div>Rp {formatRupiah(p.payment_80_amount)} ({p.payment_80_status})</div>
                              <div>Rp {formatRupiah(p.payment_20_amount)} ({p.payment_20_status})</div>
                            </td>
                            <td className="px-2 py-2 text-center">
                              <button
                                type="button"
                                onClick={() => handleExportSlipPdf(p)}
                                className="px-2 py-1 bg-purple-100 text-purple-800 rounded font-semibold"
                              >
                                PDF
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="bg-white rounded-xl shadow p-6 space-y-3">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <Award className="w-5 h-5 text-amber-500" />
                Penilaian &amp; Kupon Saya ({myCouponsCount} Kupon Aktif)
              </h2>
              {performances.map((pr) => (
                <div key={pr.id} className="p-3 border rounded-lg text-xs space-y-2">
                  <div className="font-bold text-sm text-purple-900">
                    {pr.month}/{pr.year}: {pr.final_score} ({pr.predicate})
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 text-[11px] bg-gray-50 p-2 rounded">
                    <span>Kehadiran (20%): <strong>{pr.attendance_score}</strong></span>
                    <span>Kualitas (15%): <strong>{pr.quality_score}</strong></span>
                    <span>Produktivitas (20%): <strong>{pr.productivity_score}</strong></span>
                    <span>Kerja Tim (10%): <strong>{pr.teamwork_score}</strong></span>
                    <span>Kepuasan (10%): <strong>{pr.customer_score}</strong></span>
                    <span>Kebersihan (10%): <strong>{pr.cleanliness_score}</strong></span>
                    <span>Sikap &amp; Etika (10%): <strong>{pr.ethics_score}</strong></span>
                    <span>Kepatuhan SOP (5%): <strong>{pr.sop_score}</strong></span>
                  </div>
                  <div className="space-y-0.5 text-gray-700">
                    <div><strong>Kelebihan:</strong> {pr.strengths || '-'}</div>
                    <div><strong>Kekurangan:</strong> {pr.weaknesses || '-'}</div>
                    <div><strong>Target Perbaikan:</strong> {pr.improvement_target || '-'}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Riwayat Absensi & Leaderboard */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl shadow p-6 space-y-3">
            <h2 className="text-lg font-semibold">Riwayat Absensi Saya</h2>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {attendances.map((a) => (
                <div key={a.id} className="p-2.5 border rounded-lg text-xs flex justify-between">
                  <div>
                    <div className="font-semibold">{new Date(a.attendance_date).toLocaleDateString('id-ID')}</div>
                    <div className="text-gray-500">Durasi: {a.work_minutes} menit</div>
                  </div>
                  <div className="text-right font-semibold">
                    <span className="text-green-700">
                      +Rp {formatRupiah(Math.abs(Number(a.daily_adjustment_amount) || 0))}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-xl shadow p-6 space-y-3">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-500" />
              Leaderboard Karyawan
            </h2>
            <div className="space-y-2">
              {leaderboard.slice(0, 5).map((lb, idx) => (
                <div key={lb.id} className="p-2.5 border rounded-lg text-xs flex justify-between">
                  <span><strong>#{idx + 1} {lb.name}</strong> ({lb.position_division})</span>
                  <span className="font-bold text-purple-700">{lb.last_score} ({lb.total_coupons} kupon)</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Reward & Punishment */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl shadow p-6 space-y-3 border-t-4 border-emerald-500">
            <h2 className="text-lg font-semibold text-gray-900">Reward — Kupon Bulan Ini</h2>
            <p className="text-2xl font-bold text-emerald-700">{myMonthCoupons.length} Kupon</p>
            {myMonthCoupons.length === 0 ? (
              <p className="text-xs text-gray-500">Belum ada kupon yang diterbitkan bulan ini.</p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {myMonthCoupons.map((c) => (
                  <span key={c.id} className="px-2.5 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-full text-xs font-semibold">
                    {c.coupon_code}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-xl shadow p-6 space-y-3 border-t-4 border-red-500">
            <h2 className="text-lg font-semibold text-gray-900">Punishment — Status Teguran / SP</h2>
            {disciplinary.length === 0 ? (
              <p className="text-xs text-green-700 font-medium">Tidak ada catatan teguran atau SP.</p>
            ) : (
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {disciplinary.map((d) => (
                  <div key={d.id} className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-xs">
                    <div className="font-bold text-red-800 uppercase">
                      {d.stage.replace('_', ' ')} — {new Date(d.action_date).toLocaleDateString('id-ID')}
                    </div>
                    <div className="text-gray-700 mt-0.5">{d.reason}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Roda Pengundian Live (Read-Only) */}
        <div className="bg-white rounded-xl shadow p-6 space-y-4">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Gift className="w-5 h-5 text-purple-700" />
            Roda Pengundian Hadiah Live ({allCoupons.length} Kupon Aktif)
          </h2>
          <p className="text-xs text-gray-500">
            Roda ini akan berputar otomatis secara live saat Admin memulai pengundian.
          </p>
          <div className="flex flex-col items-center space-y-3">
            <div className="w-0 h-0 border-l-[10px] border-l-transparent border-r-[10px] border-r-transparent border-t-[16px] border-t-red-600 -mb-2 z-10 relative" />
            <canvas
              ref={wheelCanvasRef}
              width={240}
              height={240}
              style={{
                transform: `rotate(${wheelRotation}deg)`,
                transition: 'transform 3.5s cubic-bezier(0.17, 0.67, 0.12, 0.99)',
              }}
            />
            {liveSpin.winner_name && (
              <div className="px-4 py-2 bg-green-50 border border-green-200 rounded-lg text-xs text-green-800 font-semibold">
                Pemenang Terakhir: {liveSpin.winner_name} — {liveSpin.prize_name}
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default HrmsEmployee;
