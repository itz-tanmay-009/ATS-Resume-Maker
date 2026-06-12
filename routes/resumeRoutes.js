const express = require("express");
const { randomUUID } = require("crypto");
const { query } = require("../database/db");

const router = express.Router();

const resumeFields = [
    "name",
    "title",
    "email",
    "phone",
    "location",
    "summary",
    "skills",
    "education",
    "experience",
    "projects",
    "certifications",
    "achievements",
    "linkedin",
    "github",
    "jobDescription",
    "template"
];

function normalizeText(value) {
    return typeof value === "string" ? value.trim() : "";
}

function normalizeResumePayload(body = {}) {
    const payload = {};

    resumeFields.forEach((field) => {
        payload[field] = normalizeText(body[field]);
    });

    payload.template = payload.template || "classic-template";

    return payload;
}

function toDbRecord(payload, id) {
    return [
        id,
        payload.name,
        payload.title,
        payload.email,
        payload.phone,
        payload.location,
        payload.summary,
        payload.skills,
        payload.education,
        payload.experience,
        payload.projects,
        payload.certifications,
        payload.achievements,
        payload.linkedin,
        payload.github,
        payload.jobDescription,
        payload.template
    ];
}

function toViewRecord(row) {
    if (!row) {
        return null;
    }

    return {
        achievements: row.achievements || "",
        certifications: row.certifications || "",
        education: row.education || "",
        email: row.email || "",
        experience: row.experience || "",
        github: row.github || "",
        jobDescription: row.job_description || "",
        linkedin: row.linkedin || "",
        location: row.location || "",
        name: row.name || "",
        phone: row.phone || "",
        projects: row.projects || "",
        resumeId: row.id || "",
        skills: row.skills || "",
        summary: row.summary || "",
        template: row.template || "classic-template",
        title: row.title || "",
        updatedAt: row.updated_at || null
    };
}

async function renderPreviewPage(res, resume, pageTitle) {
    return res.render("preview", {
        pageTitle,
        resume
    });
}

router.get("/preview", async (req, res) => {
    const resume = normalizeResumePayload(req.query || {});
    return renderPreviewPage(res, resume, "Resume Preview");
});

router.get("/resume/view/:id", async (req, res) => {
    try {
        const [rows] = await query("SELECT * FROM resumes WHERE id = ? LIMIT 1", [req.params.id]);
        const resume = toViewRecord(rows[0]);

        if (!resume) {
            return res.status(404).render("preview", {
                pageTitle: "Resume Not Found",
                resume: null
            });
        }

        return renderPreviewPage(res, resume, `Resume Preview | ${resume.name || "ATS Resume Maker"}`);
    } catch (error) {
        console.error("Preview lookup failed:", error);
        return res.status(503).render("preview", {
            pageTitle: "Resume Preview",
            resume: null
        });
    }
});

router.get("/resume/data/:id", async (req, res) => {
    try {
        const [rows] = await query("SELECT * FROM resumes WHERE id = ? LIMIT 1", [req.params.id]);
        const resume = toViewRecord(rows[0]);

        if (!resume) {
            return res.status(404).json({ error: "Resume not found." });
        }

        return res.json(resume);
    } catch (error) {
        console.error("Resume lookup failed:", error);
        return res.status(503).json({ error: "Database unavailable." });
    }
});

router.get("/resumes", async (req, res) => {
    try {
        const [rows] = await query(
            "SELECT id, name, title, template, updated_at FROM resumes ORDER BY updated_at DESC"
        );

        return res.json(
            rows.map((row) => ({
                id: row.id,
                name: row.name || "",
                template: row.template || "classic-template",
                title: row.title || "",
                updatedAt: row.updated_at || null
            }))
        );
    } catch (error) {
        console.error("Resume list failed:", error);
        return res.status(503).json({ error: "Database unavailable." });
    }
});

router.post("/resume/save", async (req, res) => {
    try {
        const payload = normalizeResumePayload(req.body || {});
        const resumeId = normalizeText(req.body && (req.body.resumeId || req.body.id)) || randomUUID();

        await query(
            `
            INSERT INTO resumes (
                id,
                name,
                title,
                email,
                phone,
                location,
                summary,
                skills,
                education,
                experience,
                projects,
                certifications,
                achievements,
                linkedin,
                github,
                job_description,
                template
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE
                name = VALUES(name),
                title = VALUES(title),
                email = VALUES(email),
                phone = VALUES(phone),
                location = VALUES(location),
                summary = VALUES(summary),
                skills = VALUES(skills),
                education = VALUES(education),
                experience = VALUES(experience),
                projects = VALUES(projects),
                certifications = VALUES(certifications),
                achievements = VALUES(achievements),
                linkedin = VALUES(linkedin),
                github = VALUES(github),
                job_description = VALUES(job_description),
                template = VALUES(template)
            `,
            toDbRecord(payload, resumeId)
        );

        return res.json({
            id: resumeId,
            success: true
        });
    } catch (error) {
        console.error("Resume save failed:", error);
        return res.status(503).json({ error: "Database unavailable." });
    }
});

router.post("/resume/edit/:id", async (req, res) => {
    try {
        const payload = normalizeResumePayload(req.body || {});
        const resumeId = req.params.id;
        const [existingRows] = await query("SELECT id FROM resumes WHERE id = ? LIMIT 1", [resumeId]);

        if (!existingRows.length) {
            return res.status(404).json({ error: "Resume not found." });
        }

        await query(
            `
            UPDATE resumes
            SET
                name = ?,
                title = ?,
                email = ?,
                phone = ?,
                location = ?,
                summary = ?,
                skills = ?,
                education = ?,
                experience = ?,
                projects = ?,
                certifications = ?,
                achievements = ?,
                linkedin = ?,
                github = ?,
                job_description = ?,
                template = ?
            WHERE id = ?
            `,
            [
                payload.name,
                payload.title,
                payload.email,
                payload.phone,
                payload.location,
                payload.summary,
                payload.skills,
                payload.education,
                payload.experience,
                payload.projects,
                payload.certifications,
                payload.achievements,
                payload.linkedin,
                payload.github,
                payload.jobDescription,
                payload.template,
                resumeId
            ]
        );

        return res.json({
            id: resumeId,
            success: true
        });
    } catch (error) {
        console.error("Resume edit failed:", error);
        return res.status(503).json({ error: "Database unavailable." });
    }
});

router.post("/resume/delete/:id", async (req, res) => {
    try {
        const [result] = await query("DELETE FROM resumes WHERE id = ?", [req.params.id]);

        if (!result.affectedRows) {
            return res.status(404).json({ error: "Resume not found." });
        }

        return res.json({ success: true });
    } catch (error) {
        console.error("Resume delete failed:", error);
        return res.status(503).json({ error: "Database unavailable." });
    }
});

module.exports = router;
