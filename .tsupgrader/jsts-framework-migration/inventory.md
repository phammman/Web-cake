# Migration inventory

## Source
- Source framework: monolithic vanilla HTML/CSS/JavaScript on Express, with React loaded directly by scripts for only the contact section.
- Repository root: D:\web hiển thị ảnh
- Existing server: 1 Express/Node entry, 2 Mongoose models (Cake, Contact), Cloudinary, Multer, MongoDB, admin password middleware.
- Existing client: 1 HTML page (`public/index.html`) containing home, collection, contact and admin dialogs.
- Existing public assets: `public/styles.css`, `public/app.js`, `public/store-config.js`, `public/contact-page.js`, `public/admin-contacts.js`, `public/uploads/`.

## Existing units
- Pages: 1 customer page with sections `Trang chủ`, `Bộ sưu tập`, `Liên hệ`.
- Admin units: login, cake CRUD, contact list/detail, contact status update, contact delete.
- API: cake categories/list/create/update/delete, admin verification, contact create/list/stats/detail/status/delete.

## Existing contracts
| Contract | Source value | Target value | Approval |
|---|---|---|---|
| Customer dev URL | http://localhost:3000 | http://localhost:5173 | preserved by migrating server separately |
| Admin surface | dialogs in customer page | separate React app at http://localhost:5174 | approved full migration |
| API server | http://localhost:3000 | http://localhost:5000 | approved full migration |
| Runtime | Node.js CommonJS | Node.js ES modules | target requires ES module migration |
| Public behavior | One HTML page | React Router pages/layout preserving content | preserved |

## Baseline
Manual source baseline: Express homepage and contact API were verified before migration. MongoDB-backed CRUD and contact APIs were present; no automated test suite or existing eval plan existed.
