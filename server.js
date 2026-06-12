const express = require("express");
const bodyParser = require("body-parser");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");
const { zipSync, strToU8 } = require("fflate");
const { attachAuthContext, router: authRoutes } = require("./routes/authRoutes");
const resumeRoutes = require("./routes/resumeRoutes");

const app = express();

app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.json({ limit: "15mb" }));
app.use(express.static("public"));
app.use(attachAuthContext);
app.use(authRoutes);
app.use(resumeRoutes);

app.set("view engine", "ejs");

function normalizeText(value) {
    return typeof value === "string" ? value.trim() : "";
}

function escapeXml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&apos;");
}

function sanitizeFilename(value, fallback = "ATS_Resume") {
    const safeName = String(value ?? "")
        .replace(/[^\w\s-]/g, "")
        .trim()
        .replace(/\s+/g, "_");

    return safeName || fallback;
}

function paragraphXml(text, options = {}) {
    const {
        align,
        bold = false,
        color = "334155",
        italic = false,
        size = 22,
        spacingAfter = 120,
        spacingBefore = 0
    } = options;

    const paragraphProps = [];
    const runProps = [`<w:sz w:val="${size}"/>`, `<w:color w:val="${color}"/>`];

    if (align) {
        paragraphProps.push(`<w:jc w:val="${align}"/>`);
    }

    if (spacingBefore || spacingAfter) {
        paragraphProps.push(`<w:spacing w:before="${spacingBefore}" w:after="${spacingAfter}"/>`);
    }

    if (bold) {
        runProps.push("<w:b/>");
    }

    if (italic) {
        runProps.push("<w:i/>");
    }

    return [
        "<w:p>",
        paragraphProps.length ? `<w:pPr>${paragraphProps.join("")}</w:pPr>` : "",
        "<w:r>",
        `<w:rPr>${runProps.join("")}</w:rPr>`,
        `<w:t xml:space="preserve">${escapeXml(text)}</w:t>`,
        "</w:r>",
        "</w:p>"
    ].join("");
}

function splitItems(value) {
    return normalizeText(value)
        .replace(/\r\n/g, "\n")
        .split(/[\n,;]+/)
        .map((item) => item.trim())
        .filter(Boolean);
}

function splitLines(value) {
    return normalizeText(value)
        .replace(/\r\n/g, "\n")
        .split("\n")
        .map((item) => item.trim())
        .filter(Boolean);
}

function buildResumeDocx(resume) {
    const name = normalizeText(resume.name) || "ATS Resume";
    const title = normalizeText(resume.title);
    const email = normalizeText(resume.email);
    const phone = normalizeText(resume.phone);
    const location = normalizeText(resume.location);
    const linkedin = normalizeText(resume.linkedin);
    const github = normalizeText(resume.github);

    const contactParts = [email, phone, location, linkedin, github].filter(Boolean);

    const body = [];
    body.push(paragraphXml(name, { align: "center", bold: true, color: "1d4ed8", size: 34, spacingAfter: 60 }));

    if (title) {
        body.push(paragraphXml(title, { align: "center", bold: true, color: "475569", size: 22, spacingAfter: 60 }));
    }

    if (contactParts.length) {
        body.push(paragraphXml(contactParts.join(" | "), { align: "center", color: "475569", size: 18, spacingAfter: 180 }));
    }

    const sections = [
        ["Professional Summary", splitLines(resume.summary)],
        ["Skills", splitItems(resume.skills)],
        ["Education", splitLines(resume.education)],
        ["Experience", splitLines(resume.experience)],
        ["Projects", splitLines(resume.projects)],
        ["Certifications", splitLines(resume.certifications)],
        ["Achievements", splitLines(resume.achievements)]
    ];

    sections.forEach(([heading, items]) => {
        if (!items.length) {
            return;
        }

        body.push(paragraphXml(heading, { bold: true, color: "0f172a", size: 24, spacingAfter: 70, spacingBefore: 140 }));

        if (heading === "Skills") {
            body.push(paragraphXml(items.join(" | "), { color: "334155", size: 20, spacingAfter: 90 }));
            return;
        }

        items.forEach((item, index) => {
            const text = item.replace(/^\s*[-*]\s*/, "");
            const prefix = items.length > 1 ? "- " : "";
            body.push(paragraphXml(`${prefix}${text}`, {
                color: "334155",
                size: 20,
                spacingAfter: index === items.length - 1 ? 90 : 45
            }));
        });
    });

    const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <w:body>
    ${body.join("")}
    <w:sectPr>
      <w:pgSz w:w="11906" w:h="16838"/>
      <w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="708" w:footer="708" w:gutter="0"/>
    </w:sectPr>
  </w:body>
</w:document>`;

    const now = new Date().toISOString();
    const displayName = escapeXml(name);

    const coreXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:dcmitype="http://purl.org/dc/dcmitype/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
  <dc:title>${displayName}</dc:title>
  <dc:creator>ATS Resume Maker</dc:creator>
  <cp:lastModifiedBy>ATS Resume Maker</cp:lastModifiedBy>
  <dcterms:created xsi:type="dcterms:W3CDTF">${now}</dcterms:created>
  <dcterms:modified xsi:type="dcterms:W3CDTF">${now}</dcterms:modified>
</cp:coreProperties>`;

    const appXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties" xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes">
  <Application>ATS Resume Maker</Application>
  <DocSecurity>0</DocSecurity>
  <ScaleCrop>false</ScaleCrop>
  <HeadingPairs>
    <vt:vector size="2" baseType="variant">
      <vt:variant><vt:lpstr>Title</vt:lpstr></vt:variant>
      <vt:variant><vt:i4>1</vt:i4></vt:variant>
    </vt:vector>
  </HeadingPairs>
  <TitlesOfParts>
    <vt:vector size="1" baseType="lpstr">
      <vt:lpstr>${displayName}</vt:lpstr>
    </vt:vector>
  </TitlesOfParts>
  <Company></Company>
  <LinksUpToDate>false</LinksUpToDate>
  <SharedDoc>false</SharedDoc>
  <HyperlinksChanged>false</HyperlinksChanged>
  <AppVersion>16.0000</AppVersion>
</Properties>`;

    const relsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>
</Relationships>`;

    const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>
  <Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>
</Types>`;

    const archive = zipSync({
        "[Content_Types].xml": strToU8(contentTypesXml),
        "_rels/.rels": strToU8(relsXml),
        "docProps/app.xml": strToU8(appXml),
        "docProps/core.xml": strToU8(coreXml),
        "word/document.xml": strToU8(documentXml)
    });

    return Buffer.from(archive);
}

const SECTION_ALIASES = {
    achievements: ["achievements", "achievement", "awards", "honors", "accomplishments"],
    certifications: ["certifications", "certification", "awards certifications", "training", "courses"],
    education: ["education", "academic profile", "academic qualification", "academic details", "academics"],
    experience: ["experience", "work experience", "professional experience", "employment history", "employment"],
    projects: ["projects", "project", "project work"],
    skills: ["skills", "technical skills", "software skills", "core skills", "skill set"],
    summary: ["summary", "professional summary", "career objective", "objective", "profile"],
};

const ALL_HEADING_ALIASES = new Set([
    "area of interest",
    "career objective",
    "declaration",
    "education",
    "employment history",
    "experience",
    "hobbies",
    "objective",
    "personal details",
    "personal profile",
    "profile",
    "project",
    "project work",
    "projects",
    "professional experience",
    "professional summary",
    "skills",
    "software skills",
    "summary",
    "technical skills",
    "work experience",
    "academic profile",
    "academic details",
    "achievements",
    "awards",
    "certifications",
    "certification",
    "awards certifications",
    "training",
    "courses",
]);

function normalizeHeading(value) {
    return normalizeText(value)
        .toLowerCase()
        .replace(/[^a-z]+/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

function isHeadingLine(value) {
    const normalized = normalizeHeading(value);

    if (!normalized) {
        return false;
    }

    if (ALL_HEADING_ALIASES.has(normalized)) {
        return true;
    }

    return normalized.length <= 28 && /^[a-z ]+$/.test(normalized) && /^[A-Z0-9 .&/:-]+$/.test(String(value).trim());
}

function findSectionStart(lines, candidates) {
    const normalizedCandidates = candidates.map(normalizeHeading);

    for (let index = 0; index < lines.length; index += 1) {
        if (normalizedCandidates.includes(normalizeHeading(lines[index]))) {
            return index;
        }
    }

    return -1;
}

function extractSectionText(lines, candidates) {
    const startIndex = findSectionStart(lines, candidates);

    if (startIndex < 0) {
        return "";
    }

    let endIndex = lines.length;

    for (let index = startIndex + 1; index < lines.length; index += 1) {
        if (isHeadingLine(lines[index])) {
            endIndex = index;
            break;
        }
    }

    return lines.slice(startIndex + 1, endIndex).join("\n").trim();
}

function cleanInlineLabel(value) {
    return normalizeText(value).replace(/^name\s*[:\-]\s*/i, "").trim();
}

function inferContactValue(text, regexes) {
    for (const regex of regexes) {
        const match = text.match(regex);
        if (match) {
            return match[1] || match[0];
        }
    }

    return "";
}

function looksLikeNameLine(value) {
    const cleaned = cleanInlineLabel(value);

    if (!cleaned || cleaned.length < 5 || cleaned.length > 60) {
        return false;
    }

    if (/\d/.test(cleaned) || /@|http|www|resume|curriculum/i.test(cleaned)) {
        return false;
    }

    const words = cleaned.split(/\s+/).filter(Boolean);
    return words.length >= 2 && words.length <= 5;
}

function inferName(lines) {
    const explicit = lines.find((line) => /^name\s*[:\-]/i.test(line));

    if (explicit) {
        return cleanInlineLabel(explicit);
    }

    const candidate = lines.find((line) => looksLikeNameLine(line) && !isHeadingLine(line));
    return cleanInlineLabel(candidate || "");
}

function inferTitle(lines, nameIndex) {
    const roleHints = [
        "developer",
        "engineer",
        "designer",
        "manager",
        "analyst",
        "executive",
        "student",
        "intern",
        "consultant",
        "specialist",
        "officer",
        "associate",
        "lead"
    ];

    for (let index = Math.max(0, nameIndex + 1); index < Math.min(lines.length, nameIndex + 5); index += 1) {
        const value = cleanInlineLabel(lines[index]);

        if (!value || isHeadingLine(value) || /@|http|www|\d{6,}/i.test(value)) {
            continue;
        }

        if (roleHints.some((hint) => value.toLowerCase().includes(hint)) || value.split(/\s+/).length <= 8) {
            return value;
        }
    }

    return "";
}

function inferLocation(lines, text) {
    const listCandidate = lines.find((line) => {
        const cleaned = cleanInlineLabel(line);
        return cleaned && cleaned.length <= 80 && /,/.test(cleaned) && !/@|http|www/i.test(cleaned) && !isHeadingLine(cleaned);
    });

    if (listCandidate) {
        return cleanInlineLabel(listCandidate);
    }

    const textCandidate = text.match(/(?:location|address)\s*[:\-]\s*([^\n]+)/i);
    return textCandidate ? textCandidate[1].trim() : "";
}

function inferResumeFromText(text, fileName = "") {
    const normalizedText = normalizeText(text).replace(/\r\n/g, "\n");
    const lines = normalizedText
        .split("\n")
        .map((line) => line.replace(/\s+/g, " ").trim())
        .filter(Boolean);

    const name = inferName(lines);
    const nameIndex = name ? lines.findIndex((line) => cleanInlineLabel(line) === name) : -1;
    const title = inferTitle(lines, nameIndex);

    const email = inferContactValue(normalizedText, [
        /([A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})/i
    ]);
    const phone = inferContactValue(normalizedText, [
        /(\+?\d[\d\s().-]{7,}\d)/
    ]);
    const linkedin = inferContactValue(normalizedText, [
        /(https?:\/\/(?:www\.)?linkedin\.com\/[^\s)]+|www\.linkedin\.com\/[^\s)]+|linkedin\.com\/[^\s)]+)/i
    ]);
    const github = inferContactValue(normalizedText, [
        /(https?:\/\/(?:www\.)?github\.com\/[^\s)]+|www\.github\.com\/[^\s)]+|github\.com\/[^\s)]+)/i
    ]);
    const location = inferLocation(lines, normalizedText);

    const summary = extractSectionText(lines, SECTION_ALIASES.summary);
    const skills = extractSectionText(lines, SECTION_ALIASES.skills);
    const education = extractSectionText(lines, SECTION_ALIASES.education);
    const experience = extractSectionText(lines, SECTION_ALIASES.experience);
    const projects = extractSectionText(lines, SECTION_ALIASES.projects);
    const certifications = extractSectionText(lines, SECTION_ALIASES.certifications);
    const achievements = extractSectionText(lines, SECTION_ALIASES.achievements);

    return {
        achievements,
        certifications,
        education,
        email,
        experience,
        github,
        jobDescription: "",
        linkedin,
        location,
        name,
        phone,
        projects,
        skills,
        summary,
        template: "classic-template",
        title,
        sourceFile: fileName
    };
}

function pickPythonBinary() {
    const bundledPython = "C:\\Users\\malli\\.cache\\codex-runtimes\\codex-primary-runtime\\dependencies\\python\\python.exe";
    const candidates = [bundledPython, process.env.PYTHON, "python", "py", "python3"].filter(Boolean);

    for (const command of candidates) {
        const probe = spawnSync(command, ["--version"], { encoding: "utf8" });

        if (!probe.error && probe.status === 0) {
            return command;
        }
    }

    return "";
}

function extractTextFromUploadedBuffer(buffer, fileName = "", mimeType = "") {
    const extension = path.extname(fileName || "").toLowerCase();
    const safeMime = String(mimeType || "").toLowerCase();
    const mode = safeMime.includes("pdf") || extension === ".pdf"
        ? "pdf"
        : safeMime.includes("word") || safeMime.includes("docx") || extension === ".docx"
            ? "docx"
            : "text";

    if (mode === "text") {
        return buffer.toString("utf8");
    }

    const python = pickPythonBinary();

    if (!python) {
        throw new Error("Python is required for PDF/DOCX imports.");
    }

    const tempName = `ats-import-${Date.now()}-${Math.random().toString(16).slice(2)}${extension || (mode === "pdf" ? ".pdf" : ".docx")}`;
    const tempPath = path.join(os.tmpdir(), tempName);
    fs.writeFileSync(tempPath, buffer);

    const pythonCode = `
import pathlib
import sys
import zipfile
import xml.etree.ElementTree as ET

file_path = pathlib.Path(sys.argv[1])
mode = sys.argv[2]

if mode == "pdf":
    from pypdf import PdfReader
    reader = PdfReader(str(file_path))
    text = "\\n".join((page.extract_text() or "") for page in reader.pages)
elif mode == "docx":
    with zipfile.ZipFile(str(file_path), "r") as archive:
        xml = archive.read("word/document.xml")

    root = ET.fromstring(xml)
    namespace = {"w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main"}
    text = "\\n".join(node.text for node in root.findall(".//w:t", namespace) if node.text)
else:
    text = file_path.read_text(encoding="utf-8", errors="ignore")

sys.stdout.buffer.write(text.encode("utf-8", errors="ignore"))
`;

    try {
        const result = spawnSync(python, ["-c", pythonCode, tempPath, mode], {
            encoding: "utf8",
            maxBuffer: 10 * 1024 * 1024
        });

        if (result.error) {
            throw result.error;
        }

        if (result.status !== 0) {
            throw new Error(result.stderr || "Unable to extract resume text.");
        }

        return result.stdout || "";
    } finally {
        try {
            fs.unlinkSync(tempPath);
        } catch (error) {
            // Ignore cleanup failures.
        }
    }
}

app.get("/", (req, res) => {
    res.render("index");
});

app.get("/builder", (req, res) => {
    res.render("builder");
});

app.post("/api/export-docx", (req, res) => {
    try {
        const payload = req.body && typeof req.body === "object" ? req.body : {};
        const docx = buildResumeDocx(payload);
        const filename = `${sanitizeFilename(payload.name)}.docx`;

        res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
        res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
        res.setHeader("Content-Length", docx.length);
        res.send(docx);
    } catch (error) {
        console.error("DOCX export failed:", error);
        res.status(500).json({ error: "Unable to generate DOCX right now." });
    }
});

app.post("/api/import-resume", (req, res) => {
    try {
        const body = req.body && typeof req.body === "object" ? req.body : {};
        const dataUrl = typeof body.data === "string" ? body.data : "";
        const fileName = typeof body.fileName === "string" ? body.fileName : "resume";
        const mimeType = typeof body.mimeType === "string" ? body.mimeType : "";

        if (!dataUrl) {
            return res.status(400).json({ error: "No file data provided." });
        }

        const base64 = dataUrl.includes(",") ? dataUrl.split(",").pop() : dataUrl;
        const buffer = Buffer.from(base64, "base64");
        const text = extractTextFromUploadedBuffer(buffer, fileName, mimeType);
        const resume = inferResumeFromText(text, fileName);

        return res.json({
            resume,
            success: true
        });
    } catch (error) {
        console.error("Resume import failed:", error);
        return res.status(500).json({ error: "Unable to import that file right now." });
    }
});

app.listen(3000, () => {
    console.log("Server running on http://localhost:3000");
});
