import { useRealtime } from "../services/realtime";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, adminHeaders } from "../services/api";

export default function DashboardPage() {
  const [cakes, setCakes] = useState([]);
  const [stats, setStats] = useState({ total: 0, pending: 0, processing: 0, resolved: 0 });
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

    async function loadDashboard(silent) {
      if (!silent) setLoading(true);
      setError("");
      try {
        const [cakesResponse, statsResponse, contactsResponse] = await Promise.all([
          api.get("/cakes"),
          api.get("/contacts/stats", { headers: adminHeaders() }),
          api.get("/contacts", { params: { page: 1, limit: 5 }, headers: adminHeaders() })
        ]);
        setCakes(cakesResponse.data.data || []);
        setStats(statsResponse.data.data);
        setContacts(contactsResponse.data.data || []);
      } catch (requestError) {
        setError(requestError.response?.data?.error || "Không thể tải dữ liệu bảng điều khiển.");
      } finally {
        setLoading(false);
      }
    }

  useEffect(() => { loadDashboard(); }, []);
  useRealtime(["cakes", "contacts"], () => loadDashboard(true));

  return (
    <section className="admin-page dashboard-page">
      <div className="admin-page-heading">
        <div>
          <span className="eyebrow">TỔNG QUAN</span>
          <h1>Bảng điều khiển</h1>
        </div>
      </div>

      {error && <p className="admin-error" role="alert">{error}</p>}
      {loading ? (
        <p className="admin-loading">Đang tải dữ liệu...</p>
      ) : (
        <>
          <div className="dashboard-stats">
            <article><span>Tổng sản phẩm</span><strong>{cakes.length}</strong><small>Bánh trong bộ sưu tập</small></article>
            <article><span>Tổng liên hệ</span><strong>{stats.total}</strong><small>Yêu cầu đã nhận</small></article>
            <article><span>Chưa xử lý</span><strong>{stats.pending}</strong><small>Cần phản hồi</small></article>
            <article><span>Đã xử lý</span><strong>{stats.resolved}</strong><small>Yêu cầu hoàn tất</small></article>
          </div>

          <div className="dashboard-grid">
            <section className="dashboard-panel">
              <div className="dashboard-panel-heading">
                <h2>Liên hệ mới nhất</h2>
                <Link to="/contacts">Xem tất cả</Link>
              </div>
              {contacts.length ? (
                <div className="dashboard-contact-list">
                  {contacts.map((contact) => (
                    <Link key={contact._id} to="/contacts" className="dashboard-contact-row">
                      <span className="dashboard-avatar">{contact.fullName.charAt(0).toUpperCase()}</span>
                      <span className="dashboard-contact-copy">
                        <strong>{contact.fullName}</strong>
                        <small>{contact.subject}</small>
                      </span>
                      <time>{new Date(contact.createdAt).toLocaleDateString("vi-VN")}</time>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="admin-empty">Chưa có yêu cầu liên hệ.</p>
              )}
            </section>

            <section className="dashboard-panel">
              <div className="dashboard-panel-heading">
                <h2>Bánh mới cập nhật</h2>
                <Link to="/cakes">Quản lý bánh</Link>
              </div>
              {cakes.length ? (
                <div className="dashboard-cake-list">
                  {cakes.slice(0, 5).map((cake) => (
                    <Link key={cake._id} to="/cakes" className="dashboard-cake-row">
                      <img src={cake.imageUrl} alt={cake.imageAlt || cake.name} />
                      <span><strong>{cake.name}</strong><small>{cake.category}</small></span>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="admin-empty">Chưa có sản phẩm bánh.</p>
              )}
            </section>
          </div>
        </>
      )}
    </section>
  );
}
