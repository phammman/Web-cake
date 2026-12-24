import { useRealtime } from "../services/realtime";
import { useEffect, useState } from "react";
import { api, adminHeaders } from "../services/api";

const labels = { pending: "Chưa xử lý", processing: "Đang xử lý", resolved: "Đã xử lý" };

export default function ContactsPage() {
  const [stats, setStats] = useState({ total: 0, pending: 0, processing: 0, resolved: 0 });
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [selected, setSelected] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);

  async function load(page = pagination.page, silent = false) {
    if (!silent) {
      setLoading(true);
      setMessage("");
    }
    try {
      const params = { page, limit: 10, search, status };
      if (from) params.from = from;
      if (to) params.to = to;
      const [listResponse, statsResponse] = await Promise.all([
        api.get("/contacts", { params, headers: adminHeaders() }),
        api.get("/contacts/stats", { headers: adminHeaders() })
      ]);
      setItems(listResponse.data.data || []);
      setPagination(listResponse.data.pagination);
      setStats(statsResponse.data.data);
    } catch (error) {
      setMessage(error.response?.data?.error || "Không thể tải dữ liệu liên hệ.");
    } finally { setLoading(false); }
  }

  useEffect(() => { const timer = setTimeout(() => load(1), 250); return () => clearTimeout(timer); }, [search, status, from, to]);

  useRealtime(["contacts"], () => load(pagination.page, true));

  async function openDetail(contact) {
    try {
      const response = await api.get(`/contacts/${contact._id}`, { headers: adminHeaders() });
      setSelected(response.data.data);
    } catch (error) { setMessage(error.response?.data?.error || "Không thể tải chi tiết."); }
  }

  async function updateStatus() {
    try {
      await api.patch(`/contacts/${selected._id}/status`, { status: selected.status }, { headers: adminHeaders() });
      setMessage("Đã cập nhật trạng thái.");
      await load(pagination.page);
    } catch (error) { setMessage(error.response?.data?.error || "Không thể cập nhật trạng thái."); }
  }

  async function removeContact() {
    try {
      await api.delete(`/contacts/${deleteId}`, { headers: adminHeaders() });
      setDeleteId(null);
      setSelected(null);
      setMessage("Đã xóa yêu cầu liên hệ.");
      await load(pagination.page);
    } catch (error) { setMessage(error.response?.data?.error || "Không thể xóa yêu cầu."); }
  }

  return (
    <section className="admin-page">
      <div className="admin-page-heading"><div><span className="eyebrow">TRUNG TÂM HỖ TRỢ</span><h1>Quản lý liên hệ</h1></div></div>
      <div className="contact-stats">
        <article><span>Tổng yêu cầu</span><strong>{stats.total}</strong></article>
        <article><span>Chưa xử lý</span><strong>{stats.pending}</strong></article>
        <article><span>Đang xử lý</span><strong>{stats.processing}</strong></article>
        <article><span>Đã xử lý</span><strong>{stats.resolved}</strong></article>
      </div>
      {message && <p className="admin-message" role="status">{message}</p>}
      <div className="contact-admin-toolbar">
        <label>Tìm kiếm<input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Tên hoặc số điện thoại" /></label>
        <label>Trạng thái<select value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">Tất cả trạng thái</option><option value="pending">Chưa xử lý</option><option value="processing">Đang xử lý</option><option value="resolved">Đã xử lý</option></select></label>
        <label>Từ ngày<input type="date" value={from} onChange={(event) => setFrom(event.target.value)} /></label>
        <label>Đến ngày<input type="date" value={to} onChange={(event) => setTo(event.target.value)} /></label>
      </div>
      {loading ? <p className="admin-loading">Đang tải dữ liệu...</p> : (
        <div className="contact-admin-table-wrap">
          <table className="contact-admin-table">
            <thead><tr><th>STT</th><th>Họ và tên</th><th>Điện thoại</th><th>Email</th><th>Chủ đề</th><th>Thời gian</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
            <tbody>
              {items.map((contact, index) => (
                <tr key={contact._id}>
                  <td data-label="STT">{(pagination.page - 1) * 10 + index + 1}</td><td data-label="Họ và tên"><strong>{contact.fullName}</strong></td><td data-label="Điện thoại">{contact.phone}</td><td data-label="Email">{contact.email || "-"}</td><td data-label="Chủ đề">{contact.subject}</td><td data-label="Thời gian">{new Date(contact.createdAt).toLocaleString("vi-VN")}</td>
                  <td data-label="Trạng thái"><span className={`status-badge ${contact.status}`}>{labels[contact.status]}</span></td>
                  <td><button type="button" onClick={() => openDetail(contact)}>Xem</button><button type="button" className="danger" onClick={() => setDeleteId(contact._id)}>Xóa</button></td>
                </tr>
              ))}
            </tbody>
          </table>
          {items.length === 0 && <p className="admin-empty">Chưa có yêu cầu liên hệ phù hợp.</p>}
        </div>
      )}
      <div className="admin-pagination"><button type="button" disabled={pagination.page <= 1} onClick={() => load(pagination.page - 1)}>Trước</button><span>Trang {pagination.page}/{Math.max(1, pagination.totalPages)} · {pagination.total} yêu cầu</span><button type="button" disabled={pagination.page >= pagination.totalPages} onClick={() => load(pagination.page + 1)}>Sau</button></div>

      {selected && (
        <div className="admin-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelected(null); }}>
          <section className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="detail-title">
            <button className="dialog-close" type="button" aria-label="Đóng" onClick={() => setSelected(null)}>×</button>
            <span className="eyebrow">CHI TIẾT YÊU CẦU</span><h2 id="detail-title">{selected.fullName}</h2>
            <dl><dt>Số điện thoại</dt><dd>{selected.phone}</dd><dt>Email</dt><dd>{selected.email || "Không cung cấp"}</dd><dt>Chủ đề</dt><dd>{selected.subject}</dd><dt>Thời gian gửi</dt><dd>{new Date(selected.createdAt).toLocaleString("vi-VN")}</dd></dl>
            <div className="contact-detail-message"><strong>Nội dung</strong><p>{selected.message}</p></div>
            <label>Trạng thái xử lý<select value={selected.status} onChange={(event) => setSelected({ ...selected, status: event.target.value })}><option value="pending">Chưa xử lý</option><option value="processing">Đang xử lý</option><option value="resolved">Đã xử lý</option></select></label>
            <div className="admin-modal-actions"><a href={`tel:${selected.phone.replace(/\s/g, "")}`}>Gọi điện</a>{selected.email && <a href={`mailto:${selected.email}`}>Gửi email</a>}<button type="button" onClick={updateStatus}>Cập nhật trạng thái</button></div>
          </section>
        </div>
      )}
      {deleteId && (
        <div className="admin-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setDeleteId(null); }}>
          <section className="admin-confirm" role="dialog" aria-modal="true" aria-labelledby="confirm-title"><span className="eyebrow">XÁC NHẬN</span><h2 id="confirm-title">Xóa yêu cầu liên hệ?</h2><p>Yêu cầu này sẽ bị xóa vĩnh viễn khỏi hệ thống.</p><div><button type="button" onClick={() => setDeleteId(null)}>Hủy</button><button type="button" className="danger" onClick={removeContact}>Xóa yêu cầu</button></div></section>
        </div>
      )}
    </section>
  );
}
