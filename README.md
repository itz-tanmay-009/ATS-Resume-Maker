ATS Resume Maker

Quick start

1. Install dependencies: `npm install`
2. Run the app: `npm start`
3. Open `http://localhost:3000/builder`

Scripts

- `npm start` runs the Express server.
- `npm run dev` starts the server with `nodemon`.

Main routes

- `/` landing page
- `/login` log in page
- `/register` register page
- `/builder` interactive resume builder
- `/preview` standalone preview page
- `/logout` clears the current session
- `/resume/save` save a resume record
- `/resume/view/:id` view a saved resume
- `/resume/edit/:id` update a saved resume
- `/resume/delete/:id` delete a saved resume
- `/resumes` list saved resume records

Features

- Live preview
- ATS score and JD match panel
- Resume analytics dashboard
- Resume library with load, duplicate, delete, and public preview links
- PDF export
- DOCX export
- JSON/PDF/DOCX import support
- JSON backup import and export
- Eleven visual template styles
- Simple account screens for login and registration
- Cover letter, interview prep, and portfolio snapshot generators

Database

The server includes a MySQL-backed resume route layer. Set these optional
environment variables if you want to use it:

- `DB_HOST`
- `DB_USER`
- `DB_PASSWORD`
- `DB_NAME`
- `DB_PORT`

If MySQL is not available, the builder still works locally with browser storage,
and the database routes return a service-unavailable response.
