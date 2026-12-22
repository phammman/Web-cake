import { storeConfig } from "../../config/storeConfig";

export default function Footer() {
  return (
    <footer className="site-footer">
      <p>{storeConfig.name} · Bánh thủ công, nướng mới mỗi ngày.</p>
      {storeConfig.email && <a href={`mailto:${storeConfig.email}`}>{storeConfig.email} <span></span></a>}
    </footer>
  );
}
