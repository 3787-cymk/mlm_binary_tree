# MLM Binary Tree Backend (Node.js + Express + MongoDB)

Quick start:
1. Copy `.env.example` to `.env` and fill values.
2. `npm install`
3. `npm run dev` or `npm start`

API endpoints:

- `POST /api/members/join` - member joining form (see sample body)
- `POST /api/auth/login` - login with email/password -> returns JWT
- `GET /api/members/profile` - protected; get your profile (Authorization: Bearer <token>)
- `GET /api/members/downline/:member_code` - get left/right counts and immediate children

Notes:
- If `password` is not provided during join, member's password defaults to their `mobile` (for convenience).
- Member codes are auto-generated short unique strings.
- Spill logic: if chosen position occupied, registration spills recursively down that side to the first empty slot.
