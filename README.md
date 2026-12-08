# Activity-ISA-university

## Development

Install dependencies once from the repository root:

```sh
npm install
```

Create `backend/.env` by copying `backend/.env.example`. If Compass uses a different MongoDB connection, set `MONGODB_URI` in that file to the connection URI from Compass and use the database name `activity_isa_university`. Keep credentials private; do not put the URI in frontend code or commit `backend/.env`.

Students and teachers can register and select an available department. The first backend startup creates the default BSCS and BSIT departments and preserves any departments already assigned to legacy accounts. Administrators can add, rename, and delete departments; departments with assigned records cannot be deleted, and at least one department must remain.

Courses are registered per department and are selected from the course catalog during student registration and profile changes. Administrators can manage courses across departments, while teachers can manage courses in their own department. Existing student course names are imported into the catalog on backend startup; year and section assignments remain managed separately.

Create an administrator privately from the backend terminal after configuring the database:

```sh
npm run create-admin --workspace=backend
```

The command prompts for the administrator's name, email, and password (the password is not echoed). Admins can manage student and teacher accounts across departments, manage departments, review all profile-change requests, target announcements to a department or everyone, export reports, and review audit history. There is no public admin registration.

Students can view classmates' names and courses and teacher profiles only within their department. Profile edits are submitted as requests; the student can follow their status, and a teacher in that department or an administrator can approve or reject them. Teachers can manage student records in their own department, view faculty profiles there, and edit only their own name and age. Students and teachers see announcements for their own department and university-wide notices; announcements can be marked as read.

Directories support search and pagination. Teachers can export records from their department, while administrators can export all records or filter by department. CSV exports omit passwords and contact details. Administrators can review a paginated audit history of account changes, profile request decisions, announcement actions, and department and course catalog changes.

Existing students with no department are assigned to BSCS, and existing IT teacher accounts are mapped to BSIT by `npm run migrate:departments --workspace=backend`. Passwords are stored as salted hashes. Set `SESSION_SECRET` to a long, random value in `backend/.env` so sessions remain valid across backend restarts. Teacher self-registration is intended for this project demo; a real university should verify teacher accounts before granting access.

To remove demo/test records from all data collections:

```sh
npm run seed --workspace=backend
```

Run the backend and frontend in separate terminals from the repository root:

```sh
npm run dev:backend
```

```sh
npm run dev
```

The frontend proxies `/api` requests to the backend on port `3000`. You can also run `npm run build` or `npm run lint` from the root.