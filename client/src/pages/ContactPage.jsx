import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../services/api";
import { loadStoreSettings, storeConfig } from "../config/storeConfig";
import facebookIcon from "../assets/icons/facebook.png";
import messengerIcon from "../assets/icons/messenger.png";
import zaloIcon from "../assets/icons/zalo.png";
import tiktokIcon from "../assets/icons/tiktok.png";

function Icon({ name }) {
  const iconPaths = {
    phone: "M22 16.92v3a2 2 0 0 1-2.18 2A19.79 19.79 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.9.33 1.78.62 2.63a2 2 0 0 1-.45 2.11L8 9.73a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.85.29 1.73.5 2.63.62A2 2 0 0 1 22 16.92z",
    mail: "M3 5h18v14H3zM3 7l9 6 9-6",
    pin: "M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0zM12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
    clock: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 4v5l3 2"
  };
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={iconPaths[name]} />
    </svg>
  );
}

function SocialIcon({ name }) {
  const icons = {
    facebook: facebookIcon,
    messenger: messengerIcon,
    zalo: zaloIcon,
    tiktok: tiktokIcon
  };
  return (
    <img
      className={`social-icon-img social-icon-${name}`}
      src={icons[name]}
      alt=""
      aria-hidden="true"
    />
  );
}

function ContactCard({ icon, title, value, action, actionLabel }) {
  return (
    <article className="contact-card">
      <div className="contact-card-icon"><Icon name={icon} /></div>
      <div className="contact-card-copy">
        <h3>{title}</h3>
        <div className="contact-card-value">{value}</div>
        {action && <a className="card-action-link" href={action}>{actionLabel}</a>}
      </div>
    </article>
  );
}

export default function ContactPage() {
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState("");
  const [statusType, setStatusType] = useState("");
  const [loading, setLoading] = useState(false);
  const [social, setSocial] = useState(() => ({ ...storeConfig.social }));

  useEffect(() => {
    let active = true;
    const refreshSocial = () => {
      loadStoreSettings().then((settings) => {
        if (active) setSocial({ ...settings.social });
      });
    };
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") refreshSocial();
    };

    refreshSocial();
    window.addEventListener("focus", refreshSocial);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    return () => {
      active = false;
      window.removeEventListener("focus", refreshSocial);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, []);

  function validate(form) {
    const data = new FormData(form);
    const next = {};
    if (!String(data.get("fullName") || "").trim()) next.fullName = "Vui lòng nhập họ và tên.";
    const phone = String(data.get("phone") || "").trim();
    if (!phone) next.phone = "Vui lòng nhập số điện thoại.";
    else if (!/^[0-9+().\s-]{8,20}$/.test(phone)) next.phone = "Số điện thoại chưa đúng định dạng.";
    const email = String(data.get("email") || "").trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = "Email chưa đúng định dạng.";
    if (!String(data.get("message") || "").trim()) next.message = "Vui lòng nhập nội dung cần tư vấn.";
    if (String(data.get("message") || "").trim().length > 2000) next.message = "Nội dung liên hệ không được dài quá 2000 ký tự.";
    return next;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const next = validate(form);
    setErrors(next);
    setStatus("");
    setStatusType("");
    if (Object.keys(next).length) {
      form.querySelector(`[name="${Object.keys(next)[0]}"]`)?.focus();
      return;
    }
    setLoading(true);
    try {
      const data = new FormData(form);
      const response = await api.post("/contacts", {
        fullName: data.get("fullName"),
        phone: data.get("phone"),
        email: data.get("email"),
        subject: data.get("subject"),
        message: data.get("message")
      });
      setStatus(response.data.message);
      setStatusType("success");
      form.reset();
    } catch (error) {
      setStatus(error.response?.data?.error || "Không thể kết nối máy chủ. Vui lòng kiểm tra mạng và thử lại.");
      setStatusType("error");
    } finally {
      setLoading(false);
    }
  }

  const directions =
    storeConfig.directionsUrl ||
    (storeConfig.mapQuery
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(storeConfig.mapQuery)}`
      : "");

  return (
    <div className="contact-page">
      <section className="contact-banner" aria-labelledby="contact-page-title">
        <div className="contact-banner-copy">
          <nav className="breadcrumb" aria-label="Đường dẫn">
            <Link to="/">Trang chủ</Link>
            <span>/</span>
            <span aria-current="page">Liên hệ</span>
          </nav>
          <span className="eyebrow">CHÚNG MÌNH LUÔN SẴN SÀNG</span>
          <h1 id="contact-page-title">Liên hệ <em>với chúng tôi</em></h1>
        </div>
        <div className="contact-banner-note">
          <p>Bạn cần tư vấn sản phẩm hoặc đặt bánh theo yêu cầu? Hãy để lại lời nhắn và chúng mình sẽ hỗ trợ bạn.</p>
        </div>
      </section>

      <div className="contact-content">
        <section className="contact-information" aria-label="Thông tin liên hệ">
          <ContactCard
            icon="phone"
            title="Số điện thoại"
            value={storeConfig.phone || "Đang cập nhật hotline"}
            action={storeConfig.phone ? `tel:${storeConfig.phone.replace(/\s/g, "")}` : ""}
            actionLabel="Gọi ngay"
          />
          <ContactCard
            icon="mail"
            title="Email"
            value={storeConfig.email || "Đang cập nhật email"}
            action={storeConfig.email ? `mailto:${storeConfig.email}` : ""}
            actionLabel="Gửi email"
          />
          <ContactCard
            icon="pin"
            title="Địa chỉ"
            value={storeConfig.address || "Đang cập nhật địa chỉ cửa hàng"}
            action={directions}
            actionLabel="Xem bản đồ"
          />
          <ContactCard
            icon="clock"
            title="Giờ mở cửa"
            value={
              storeConfig.hours.length
                ? storeConfig.hours.map((item) => `${item.day}: ${item.time}`).join(" · ")
                : "Vui lòng liên hệ để biết giờ hoạt động."
            }
          />
        </section>

        <section className="contact-form-layout" aria-label="Gửi yêu cầu liên hệ">
          <div className="contact-form-heading">
            <span className="eyebrow">GỬI YÊU CẦU</span>
            <h2>Hãy kể cho chúng mình biết</h2>
            <p>Điền thông tin bên dưới. Thông tin có dấu * là bắt buộc.</p>
          </div>
          <form className="contact-form" noValidate onSubmit={handleSubmit}>
            <div className="form-grid">
              {[
                ["fullName", "Họ và tên", "text", "name", "Nhập họ và tên", true],
                ["phone", "Số điện thoại", "tel", "tel", "Nhập số điện thoại", true],
                ["email", "Email", "email", "email", "email@vidu.com", false]
              ].map(([name, label, type, autoComplete, placeholder, required]) => (
                <div className="form-field" key={name}>
                  <label htmlFor={`contact-${name}`}>{label}{required && " *"}</label>
                  <input
                    id={`contact-${name}`}
                    name={name}
                    type={type}
                    autoComplete={autoComplete}
                    placeholder={placeholder}
                    aria-invalid={Boolean(errors[name])}
                  />
                  {errors[name] && <span className="field-error" role="alert">{errors[name]}</span>}
                </div>
              ))}
              <div className="form-field">
                <label htmlFor="contact-subject">Chủ đề liên hệ</label>
                <select id="contact-subject" name="subject" defaultValue="Tư vấn sản phẩm">
                  {[
                    "Tư vấn sản phẩm",
                    "Đặt bánh sinh nhật",
                    "Đặt bánh theo yêu cầu",
                    "Hỏi về giá sản phẩm",
                    "Các vấn đề khác"
                  ].map((subject) => (
                    <option key={subject}>{subject}</option>
                  ))}
                </select>
              </div>
              <div className="form-field form-field-full">
                <label htmlFor="contact-message">Nội dung tin nhắn *</label>
                <textarea
                  id="contact-message"
                  name="message"
                  rows="5"
                  maxLength="2000"
                  placeholder="Bạn đang cần tư vấn hoặc đặt bánh gì?"
                  aria-invalid={Boolean(errors.message)}
                />
                {errors.message && <span className="field-error" role="alert">{errors.message}</span>}
              </div>
            </div>
            <button className="contact-submit" type="submit" disabled={loading}>
              {loading ? "Đang xử lý..." : "Gửi yêu cầu"}
            </button>
            {status && (
              <p className={`contact-status ${statusType}`} role={statusType === "error" ? "alert" : "status"}>
                {status}
              </p>
            )}
          </form>
        </section>

        {(social.facebook || social.messenger || social.zalo || social.tiktok) && (
          <section className="social-section" aria-label="Kết nối mạng xã hội">
            <div>
              <span className="eyebrow">THEO DÕI GLU CAKE</span>
              <h2>Kết nối cùng chúng mình</h2>
            </div>
            <div className="social-links">
              {[
                ["facebook", "Facebook"],
                ["messenger", "Messenger"],
                ["zalo", "Zalo"],
                ["tiktok", "Tiktok"]
              ].map(
                ([key, label]) =>
                  social[key] && (
                    <a
                      key={key}
                      className={`social-link social-link-${key}`}
                      href={social[key]}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={label}
                    >
                      <SocialIcon name={key} />
                      <span className="social-link-label">{label}</span>
                    </a>
                  )
              )}
            </div>
          </section>
        )}

        <section className="store-map-section" aria-labelledby="map-title">
          <div className="store-map-heading">
            <div>
              <span className="eyebrow">GHÉ THĂM CỬA HÀNG</span>
              <h2 id="map-title">Tìm đường đến Glu Cake</h2>
            </div>
            {directions && (
              <a className="directions-link" href={directions} target="_blank" rel="noopener noreferrer">
                Chỉ đường
              </a>
            )}
          </div>
          <div className="store-map">
            {storeConfig.mapEmbedUrl ? (
              <iframe
                src={storeConfig.mapEmbedUrl}
                title="Bản đồ vị trí cửa hàng"
                loading="lazy"
              />
            ) : (
              <div className="map-placeholder">
                <strong>Bản đồ đang được cập nhật</strong>
                <span>Vị trí cửa hàng sẽ hiển thị tại đây khi có địa chỉ thực tế.</span>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}