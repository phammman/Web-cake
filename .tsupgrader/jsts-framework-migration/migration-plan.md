# Migration plan

| Status | Item | Source evidence | Target design | Validation |
|---|---|---|---|---|
| done | Shared foundation | root package and monolith server | root scripts plus 3 independent packages | npm builds passed |
| done | Server modularization | server.js + root models/routes/middlewares | ES modules under server/src MVC layout | API probes passed |
| done | Client migration | public/index.html + public/app.js | Vite React pages/components/services | build and route probes passed |
| done | Admin migration | public admin dialogs + admin-contacts.js | separate Vite React app | build and API CRUD passed |
| done | Cross-cutting config | .env, CORS absent, server port 3000 | server 5000, CORS origins, env example | startup and API headers verified |
| done | Cutover | old public/ and monolith server | old source removed after target validation | clean build and concurrent startup passed |

## Contract changes
| Contract | Source | Target | Why required | Alternatives | Validation | Approval |
|---|---|---|---|---|---|---|
| Development ports | 3000 | 5000 server, 5173 client, 5174 admin | independent apps require isolated ports | reverse proxy | startup probes | preserved public UI, approved architecture |
| Backend module system | CommonJS | ES Modules | consistent JavaScript across server | keep CommonJS | startup and API | target migration |
