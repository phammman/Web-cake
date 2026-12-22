import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { storeConfig } from "../config/storeConfig";

function AboutImage({ src, alt, caption, variant }) {
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setImageError(false);
  }, [src]);

  return (
    <figure className={`about-image-frame ${variant || ""}`}>
      {src && !imageError ? (
        <img src={src} alt={alt} loading="lazy" onError={() => setImageError(true)} />
      ) : (
        <div className="about-image-placeholder" role="img" aria-label={`Chưa có ${alt.toLowerCase()}`}>
          <svg viewBox="0 0 48 48" fill="none" aria-hidden="true">
            <rect x="6" y="9" width="36" height="30" rx="2" />
            <circle cx="18" cy="19" r="3" />
            <path d="m8 35 11-10 7 6 6-5 8 8" />
          </svg>
          <span>Ảnh sẽ được cập nhật</span>
        </div>
      )}
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

export default function AboutPage() {
  const directions = storeConfig.directionsUrl ||
    (storeConfig.mapQuery
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(storeConfig.mapQuery)}`
      : "");

  return (
    <section className="about-page">
      <nav className="breadcrumb about-breadcrumb" aria-label="Đường dẫn">
        <Link to="/">Trang chủ</Link>
        <span>/</span>
        <span aria-current="page">Giới thiệu</span>
      </nav>

      <header className="about-hero">
        <span className="eyebrow">CÂU CHUYỆN CỦA CHÚNG MÌNH</span>
        <h1>Hương vị thân quen,<br /><em>được làm bằng tất cả tâm huyết.</em></h1>
        <p>{storeConfig.name} trân trọng từng chiếc bánh thủ công, từng nguyên liệu được chọn lựa và từng khoảnh khắc ngọt ngào sẻ chia.</p>
      </header>

      <section className="about-story-grid" aria-labelledby="about-store-title">
        <div className="about-story-copy">
          <span className="eyebrow">VỀ CỬA HÀNG</span>
          <h2 id="about-store-title">Một chút ngọt ngào mỗi ngày</h2>
          <p>
            Tại {storeConfig.name}, chúng mình tin rằng một chiếc bánh ngon bắt đầu từ sự chăm chút.
            Mỗi ngày, cửa hàng chuẩn bị những món bánh tươi để bạn có thể dành tặng người thân
            hoặc tự thưởng cho mình một khoảnh khắc thật dịu dàng.
          </p>
          <p>
            Ghé thăm cửa hàng hoặc liên hệ với chúng mình để được tư vấn về sản phẩm và những
            chiếc bánh được làm theo yêu cầu.
          </p>
          <Link className="primary-link" to="/collection">Khám phá sản phẩm <span aria-hidden="true">→</span></Link>
        </div>
        <AboutImage
          src={storeConfig.storeImageUrl}
          alt="Không gian cửa hàng"
          caption={`Không gian ${storeConfig.name}`}
          variant="about-store-photo"
        />
      </section>

      <section className="about-owner-grid" aria-labelledby="about-owner-title">
        <AboutImage
          src={storeConfig.ownerImageUrl}
          alt="Chủ cửa hàng"
          caption={storeConfig.ownerName || "Người đứng sau những chiếc bánh"}
          variant="about-owner-photo"
        />
        <div className="about-story-copy about-owner-copy">
          <span className="eyebrow">NGƯỜI ĐỨNG SAU {storeConfig.name.toLocaleUpperCase("vi-VN")}</span>
          <h2 id="about-owner-title">{storeConfig.ownerName || "Tâm huyết trong từng chiếc bánh"}</h2>
          <p>
            Với tình yêu dành cho nghề bánh, {storeConfig.ownerName || "người sáng lập"} luôn gửi gắm
            sự tỉ mỉ và chỉn chu trong từng sản phẩm. Mong muốn của chúng mình là mang đến những
            chiếc bánh đẹp mắt, thơm ngon và phù hợp với những dịp đặc biệt của bạn.
          </p>
        </div>
      </section>

      <section className="about-details" aria-labelledby="about-details-title">
        <div className="about-details-heading">
          <span className="eyebrow">GHÉ THĂM CHÚNG MÌNH</span>
          <h2 id="about-details-title">Thông tin cửa hàng</h2>
        </div>
        <div className="about-details-grid">
          <article className="about-detail-card">
            <span className="about-detail-index">01</span>
            <h3>Địa chỉ</h3>
            <p>{storeConfig.address || "Địa chỉ đang được cập nhật."}</p>
            {directions && <a href={directions} target="_blank" rel="noopener noreferrer">Chỉ đường <span aria-hidden="true">↗</span></a>}
          </article>
          <article className="about-detail-card">
            <span className="about-detail-index">02</span>
            <h3>Liên hệ</h3>
            {storeConfig.phone && <a href={`tel:${storeConfig.phone.replace(/\s/g, "")}`}>{storeConfig.phone}</a>}
            {storeConfig.email && <a href={`mailto:${storeConfig.email}`}>{storeConfig.email}</a>}
            {!storeConfig.phone && !storeConfig.email && <p>Thông tin liên hệ đang được cập nhật.</p>}
          </article>
          <article className="about-detail-card">
            <span className="about-detail-index">03</span>
            <h3>Giờ mở cửa</h3>
            {storeConfig.hours.length ? (
              <ul>
                {storeConfig.hours.map((item) => <li key={item.day}><span>{item.day}</span><span>{item.time}</span></li>)}
              </ul>
            ) : <p>Vui lòng liên hệ để biết giờ hoạt động.</p>}
          </article>
        </div>
        <div className="about-map">
          {storeConfig.mapEmbedUrl ? (
            <iframe src={storeConfig.mapEmbedUrl} title={`Bản đồ ${storeConfig.name}`} loading="lazy" />
          ) : (
            <div className="about-map-placeholder">Bản đồ sẽ hiển thị sau khi cửa hàng cập nhật liên kết Google Maps.</div>
          )}
        </div>
      </section>

      <section className="about-contact-cta">
        <div>
          <span className="eyebrow">CHÚNG MÌNH LUÔN SẴN SÀNG</span>
          <h2>Bạn đang tìm một chiếc bánh thật đặc biệt?</h2>
        </div>
        <Link className="primary-link" to="/contact">Liên hệ với chúng mình <span aria-hidden="true">→</span></Link>
      </section>
    </section>
  );
}
