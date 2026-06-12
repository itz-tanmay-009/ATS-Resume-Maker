(() => {
            const STORAGE_KEY = "ats-resume-maker.resume";
            const resumePaper = document.getElementById("resumePaper");

            if (!resumePaper) {
                return;
            }

            const fields = {
                achievements: document.getElementById("achievements"),
                certifications: document.getElementById("certifications"),
                education: document.getElementById("education"),
                email: document.getElementById("email"),
                experience: document.getElementById("experience"),
                github: document.getElementById("github"),
                linkedin: document.getElementById("linkedin"),
                location: document.getElementById("location"),
                name: document.getElementById("name"),
                phone: document.getElementById("phone"),
                projects: document.getElementById("projects"),
                skills: document.getElementById("skills"),
                summary: document.getElementById("summary"),
                title: document.getElementById("title")
            };

            const preview = {
                achievements: document.getElementById("previewAchievements"),
                certifications: document.getElementById("previewCertifications"),
                education: document.getElementById("previewEducation"),
                email: document.getElementById("previewEmail"),
                experience: document.getElementById("previewExperience"),
                github: document.getElementById("previewGithub"),
                linkedin: document.getElementById("previewLinkedin"),
                location: document.getElementById("previewLocation"),
                name: document.getElementById("previewName"),
                phone: document.getElementById("previewPhone"),
                projects: document.getElementById("previewProjects"),
                skills: document.getElementById("previewSkills"),
                summary: document.getElementById("previewSummary"),
                title: document.getElementById("previewTitle")
            };

            const templateButtons = Array.from(document.querySelectorAll(".template-select"));
            const analysisGrid = document.getElementById("analysisGrid");
            const analysisSuggestions = document.getElementById("analysisSuggestions");
            const atsScoreCard = document.getElementById("atsScoreCard");
            const resumeGradeCard = document.getElementById("resumeGradeCard");
            const completionPercent = document.getElementById("completionPercent");
            const completionBar = document.getElementById("completionBar");
            const completionHint = document.getElementById("completionHint");
            const profileStrengthLabel = document.getElementById("profileStrengthLabel");
            const profileStrengthHint = document.getElementById("profileStrengthHint");
            const keywordCoveragePercent = document.getElementById("keywordCoveragePercent");
            const keywordCoverageHint = document.getElementById("keywordCoverageHint");
            const atsReadinessPercent = document.getElementById("atsReadinessPercent");
            const atsReadinessHint = document.getElementById("atsReadinessHint");
            const sectionScoreGrid = document.getElementById("sectionScoreGrid");
            const saveStateCard = document.getElementById("saveStateCard");
            const saveStateHint = document.getElementById("saveStateHint");
            const createNewResumeButton = document.getElementById("createNewResumeButton");
            const refreshResumeListButton = document.getElementById("refreshResumeListButton");
            const resumeList = document.getElementById("resumeList");
            const shareLinkInput = document.getElementById("shareLinkInput");
            const copyShareLinkButton = document.getElementById("copyShareLinkButton");
            const activeResumeLabel = document.getElementById("activeResumeLabel");
            const resumeCountLabel = document.getElementById("resumeCountLabel");
            const shareHint = document.getElementById("shareHint");
            const generateCoverLetterButton = document.getElementById("generateCoverLetterButton");
            const downloadCoverLetterButton = document.getElementById("downloadCoverLetterButton");
            const coverLetterOutput = document.getElementById("coverLetterOutput");
            const generateInterviewButton = document.getElementById("generateInterviewButton");
            const interviewQuestions = document.getElementById("interviewQuestions");
            const generatePortfolioButton = document.getElementById("generatePortfolioButton");
            const downloadPortfolioButton = document.getElementById("downloadPortfolioButton");
            const portfolioOutput = document.getElementById("portfolioOutput");
            const builderStatus = document.getElementById("builderStatus");
            const jobDescription = document.getElementById("jobDescription");
            const jdMatchCard = document.getElementById("jdMatchCard");
            const jdMatchHint = document.getElementById("jdMatchHint");
            const matchedKeywordPills = document.getElementById("matchedKeywordPills");
            const missingKeywordPills = document.getElementById("missingKeywordPills");
            const selectedTemplateLabel = document.getElementById("selectedTemplateLabel");
            const calculateAtsButton = document.getElementById("calculateAtsButton");
            const downloadPdfButton = document.getElementById("downloadPdfButton");
            const downloadDocxButton = document.getElementById("downloadDocxButton");
            const exportBackupButton = document.getElementById("exportBackupButton");
            const importResumeButton = document.getElementById("importResumeButton");
            const resumeImportInput = document.getElementById("resumeImportInput");
            const saveResumeButton = document.getElementById("saveResumeButton");

            const defaults = {
                achievements: "Achievements",
                certifications: "Certifications",
                education: "Education",
                email: "Email",
                experience: "Experience",
                github: "GitHub",
                linkedin: "LinkedIn",
                location: "Location",
                name: "Profile",
                phone: "Phone",
                projects: "Projects",
                skills: "Skills",
                summary: "Summary",
                title: "Role"
            };

            const templateLabels = {
                "classic-template": "Classic ATS",
                "clean-ats-template": "Clean ATS",
                "academic-profile-template": "Academic Profile",
                "creative-template": "Creative",
                "developer-template": "Developer",
                "executive-template": "Executive",
                "international-template": "International CV",
                "minimal-template": "Minimal",
                "modern-template": "Modern ATS",
                "professional-template": "Professional",
                "student-template": "Student"
            };

            const sectionLabels = [
                "Profile",
                "Professional role",
                "Email",
                "Phone",
                "Location",
                "Summary",
                "Skills",
                "Education",
                "Experience",
                "Projects",
                "Certifications",
                "Achievements",
                "LinkedIn",
                "GitHub"
            ];

            let currentTemplate = "classic-template";
            let currentResumeId = "";

            const STOP_WORDS = new Set([
                "a",
                "an",
                "and",
                "are",
                "as",
                "at",
                "be",
                "by",
                "for",
                "from",
                "have",
                "has",
                "had",
                "in",
                "into",
                "is",
                "job",
                "may",
                "must",
                "of",
                "on",
                "or",
                "our",
                "position",
                "role",
                "resume",
                "should",
                "skills",
                "skill",
                "team",
                "teams",
                "that",
                "the",
                "their",
                "this",
                "to",
                "use",
                "using",
                "with",
                "will",
                "you",
                "your"
            ]);

            function safeParse(value) {
                try {
                    return JSON.parse(value);
                } catch (error) {
                    return null;
                }
            }

            function normalizeUrl(value) {
                if (!value) {
                    return "";
                }

                return /^https?:\/\//i.test(value) ? value : `https://${value}`;
            }

            function formatPhoneHref(value) {
                const cleaned = value.replace(/[^\d+]/g, "");
                return cleaned ? `tel:${cleaned}` : "";
            }

            function normalizeForMatch(value) {
                return value
                    .toLowerCase()
                    .replace(/[^a-z0-9+#.\s/-]/g, " ")
                    .replace(/\s+/g, " ")
                    .trim();
            }

            function escapeHtml(value) {
                return value
                    .replace(/&/g, "&amp;")
                    .replace(/</g, "&lt;")
                    .replace(/>/g, "&gt;")
                    .replace(/"/g, "&quot;")
                    .replace(/'/g, "&#39;");
            }

            function titleCase(value) {
                return value
                    .split(" ")
                    .filter(Boolean)
                    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
                    .join(" ");
            }

            function formatKeyword(value) {
                return titleCase(value.replace(/\s+/g, " ").trim());
            }

            function formatKeywordList(list) {
                if (!list.length) {
                    return "";
                }

                if (list.length === 1) {
                    return formatKeyword(list[0]);
                }

                if (list.length === 2) {
                    return `${formatKeyword(list[0])} and ${formatKeyword(list[1])}`;
                }

                const head = list.slice(0, -1).map(formatKeyword).join(", ");
                return `${head}, and ${formatKeyword(list[list.length - 1])}`;
            }

            function splitItems(value) {
                return String(value || "")
                    .replace(/\r\n/g, "\n")
                    .split(/[\n,;]+/)
                    .map((item) => item.trim())
                    .filter(Boolean);
            }

            function splitLines(value) {
                return String(value || "")
                    .replace(/\r\n/g, "\n")
                    .split("\n")
                    .map((item) => item.trim())
                    .filter(Boolean);
            }

            function extractKeywords(text, limit = 12) {
                const normalized = normalizeForMatch(text);

                if (!normalized) {
                    return [];
                }

                const seen = new Set();
                const keywords = [];

                const pushKeyword = (value) => {
                    const keyword = value.trim();

                    if (!keyword || keyword.length < 3 || seen.has(keyword) || STOP_WORDS.has(keyword)) {
                        return;
                    }

                    seen.add(keyword);
                    keywords.push(keyword);
                };

                normalized
                    .split(/[\n,;|/]+/)
                    .map((chunk) => chunk.trim())
                    .filter(Boolean)
                    .forEach((chunk) => {
                        pushKeyword(chunk);

                        chunk
                            .split(" ")
                            .map((word) => word.trim())
                            .filter((word) => word.length > 3 && !STOP_WORDS.has(word))
                            .slice(0, 3)
                            .forEach(pushKeyword);
                    });

                if (!keywords.length) {
                    normalized
                        .split(" ")
                        .filter((word) => word.length > 3 && !STOP_WORDS.has(word))
                        .forEach(pushKeyword);
                }

                return keywords.slice(0, limit);
            }

            function renderKeywordPills(container, keywords, emptyLabel) {
                if (!container) {
                    return;
                }

                if (!keywords.length) {
                    container.innerHTML = `<span class="keyword-pill keyword-pill--empty">${escapeHtml(emptyLabel)}</span>`;
                    return;
                }

                container.innerHTML = keywords
                    .map((keyword) => `<span class="keyword-pill">${escapeHtml(formatKeyword(keyword))}</span>`)
                    .join("");
            }

            function computeJobMatch(resumeData, jdText) {
                const keywords = extractKeywords(jdText, 14);

                if (!keywords.length) {
                    return { keywords, matched: [], missing: [], score: 0 };
                }

                const resumeText = normalizeForMatch(Object.values(resumeData).join(" "));
                const matched = keywords.filter((keyword) => resumeText.includes(keyword));
                const missing = keywords.filter((keyword) => !resumeText.includes(keyword));

                return {
                    keywords,
                    matched,
                    missing,
                    score: Math.min(100, Math.round((matched.length / keywords.length) * 100))
                };
            }

            function buildSuggestions(result, jobMatch) {
                const suggestions = [];
                const missingSections = result.items.filter((item) => !item.passed);

                if (!jobMatch.keywords.length) {
                    suggestions.push({
                        tone: "info",
                        title: "Paste a job description",
                        body: "The JD panel compares your resume to the role requirements and highlights the missing keywords automatically."
                    });
                } else if (jobMatch.missing.length) {
                    suggestions.push({
                        tone: "warning",
                        title: "Mirror the role language",
                        body: `Your resume does not yet mention ${formatKeywordList(jobMatch.missing.slice(0, 3))}. Add these terms naturally in the summary, skills, or experience sections.`
                    });
                }

                if (missingSections.length) {
                    suggestions.push({
                        tone: "warning",
                        title: "Strengthen the weakest sections",
                        body: missingSections
                            .slice(0, 3)
                            .map((item) => item.message)
                            .join(" ")
                    });
                }

                if (result.score >= 80) {
                    suggestions.push({
                        tone: "success",
                        title: "Strong resume foundation",
                        body: "You already have the core sections in place. Tighten bullet points with results, numbers, and job-specific wording."
                    });
                } else {
                    suggestions.push({
                        tone: "info",
                        title: "Boost the ATS score",
                        body: "Add a concise summary, stronger impact bullets, and a few more role keywords to improve the fit."
                    });
                }

                return suggestions.slice(0, 3);
            }

            function readData() {
                return Object.fromEntries(
                    Object.entries(fields).map(([key, element]) => [key, element.value.trim()])
                );
            }

            function serializeResume() {
                return {
                    ...readData(),
                    jobDescription: jobDescription ? jobDescription.value.trim() : "",
                    resumeId: currentResumeId,
                    template: currentTemplate
                };
            }

            function resolveTemplate(template) {
                return templateLabels[template] ? template : "classic-template";
            }

            function updateStatusMessage(message) {
                builderStatus.textContent = message;
            }

            function triggerDownload(blob, filename) {
                const url = URL.createObjectURL(blob);
                const link = document.createElement("a");
                link.href = url;
                link.download = filename;
                document.body.appendChild(link);
                link.click();
                link.remove();
                window.setTimeout(() => URL.revokeObjectURL(url), 1000);
            }

            function importResumePayload(payload) {
                Object.entries(fields).forEach(([key, element]) => {
                    element.value = typeof payload[key] === "string" ? payload[key] : "";
                });

                currentResumeId = typeof payload.resumeId === "string"
                    ? payload.resumeId
                    : typeof payload.id === "string"
                        ? payload.id
                        : currentResumeId;

                if (jobDescription) {
                    jobDescription.value = typeof payload.jobDescription === "string" ? payload.jobDescription : "";
                }

                setTemplate(resolveTemplate(payload.template));
                renderPreview();
                updateScoreboard();
                renderGeneratedTools();
                updateSharePanel();
            }

            function safeFilename(value, fallback = "ATS_Resume") {
                const sanitized = String(value ?? "")
                    .replace(/[^\w\s-]/g, "")
                    .trim()
                    .replace(/\s+/g, "_");

                return sanitized || fallback;
            }

            function setText(element, value, fallback) {
                element.textContent = value || fallback;
                element.classList.toggle("is-placeholder", !value);
            }

            function setLink(element, value, fallback, hrefResolver) {
                const display = value || fallback;
                const href = value ? hrefResolver(value) : "";

                element.textContent = display;
                element.classList.toggle("is-placeholder", !value);

                if (href) {
                    element.setAttribute("href", href);
                } else {
                    element.removeAttribute("href");
                }

                if (href.startsWith("http")) {
                    element.setAttribute("target", "_blank");
                    element.setAttribute("rel", "noreferrer");
                } else {
                    element.removeAttribute("target");
                    element.removeAttribute("rel");
                }
            }

            function renderPreview() {
                const data = readData();

                setText(preview.name, data.name, defaults.name);
                setText(preview.title, data.title, defaults.title);
                setText(preview.location, data.location, defaults.location);
                setText(preview.summary, data.summary, defaults.summary);
                setText(preview.skills, data.skills, defaults.skills);
                setText(preview.education, data.education, defaults.education);
                setText(preview.experience, data.experience, defaults.experience);
                setText(preview.projects, data.projects, defaults.projects);
                setText(preview.certifications, data.certifications, defaults.certifications);
                setText(preview.achievements, data.achievements, defaults.achievements);

                setLink(preview.email, data.email, defaults.email, (value) => `mailto:${value}`);
                setLink(preview.phone, data.phone, defaults.phone, formatPhoneHref);
                setLink(preview.linkedin, data.linkedin, defaults.linkedin, normalizeUrl);
                setLink(preview.github, data.github, defaults.github, normalizeUrl);
            }

            function gradeFromScore(score) {
                if (score >= 90) return "A+";
                if (score >= 80) return "A";
                if (score >= 70) return "B";
                if (score >= 60) return "C";
                if (score >= 45) return "D";
                return "E";
            }

            function scoreResume() {
                const data = readData();

                const checks = [
                    { key: "name", message: "Add a clear full name.", ready: "Full name is present.", weight: 10 },
                    { key: "title", message: "Add a role-specific professional title.", ready: "Professional title is present.", weight: 8 },
                    { key: "email", message: "Add an email address recruiters can use.", ready: "Email address is present.", weight: 8 },
                    { key: "phone", message: "Add a phone number for direct contact.", ready: "Phone number is present.", weight: 8 },
                    { key: "location", message: "Add your city or preferred location.", ready: "Location information is present.", weight: 5 },
                    { key: "summary", message: "Expand the summary so it explains your strengths.", ready: "Summary is detailed enough for screening.", weight: 12, test: (value) => value.length >= 60 },
                    { key: "skills", message: "List core technical and soft skills.", ready: "Skills section has enough detail.", weight: 10, test: (value) => value.length >= 25 },
                    { key: "education", message: "Add degree, institute, and years in education.", ready: "Education section is present.", weight: 10, test: (value) => value.length >= 20 },
                    { key: "experience", message: "Add work experience or internship impact.", ready: "Experience section has usable detail.", weight: 12, test: (value) => value.length >= 40 },
                    { key: "projects", message: "Add projects that show practical skills.", ready: "Projects section is present.", weight: 10, test: (value) => value.length >= 30 },
                    { key: "certifications", message: "Include certifications if they strengthen the role fit.", ready: "Certifications section is present.", weight: 4 },
                    { key: "achievements", message: "Show recognitions, awards, or measurable wins.", ready: "Achievements section is present.", weight: 5 },
                    { key: "linkedin", message: "Add a LinkedIn profile for credibility.", ready: "LinkedIn profile is present.", weight: 3 },
                    { key: "github", message: "Add a GitHub profile for technical roles.", ready: "GitHub profile is present.", weight: 3 }
                ];

                const items = checks.map((check) => {
                    const value = data[check.key];
                    const passed = check.test ? check.test(value) : Boolean(value);
                    return {
                        message: passed ? check.ready : check.message,
                        passed,
                        weight: check.weight
                    };
                });

                const score = Math.min(100, Math.round(items.reduce((total, item) => total + (item.passed ? item.weight : 0), 0)));

                return {
                    grade: gradeFromScore(score),
                    items,
                    score
                };
            }

            function strengthLabelFromScore(score) {
                if (score >= 90) return "Excellent";
                if (score >= 80) return "Strong";
                if (score >= 65) return "Ready";
                if (score >= 45) return "Growing";
                return "Needs work";
            }

            function buildSectionInsights(data) {
                const definitions = [
                    { key: "name", label: "Full name", weight: 10, minLength: 5 },
                    { key: "title", label: "Professional title", weight: 8, minLength: 4 },
                    { key: "email", label: "Email", weight: 8 },
                    { key: "phone", label: "Phone", weight: 8 },
                    { key: "location", label: "Location", weight: 5 },
                    { key: "summary", label: "Summary", weight: 12, minLength: 60 },
                    { key: "skills", label: "Skills", weight: 10, minLength: 25 },
                    { key: "education", label: "Education", weight: 10, minLength: 20 },
                    { key: "experience", label: "Experience", weight: 12, minLength: 40 },
                    { key: "projects", label: "Projects", weight: 10, minLength: 30 },
                    { key: "certifications", label: "Certifications", weight: 4 },
                    { key: "achievements", label: "Achievements", weight: 5 },
                    { key: "linkedin", label: "LinkedIn", weight: 3 },
                    { key: "github", label: "GitHub", weight: 3 }
                ];

                return definitions.map((item) => {
                    const value = data[item.key] || "";
                    const lengthScore = item.minLength
                        ? Math.min(100, Math.round((value.length / item.minLength) * 100))
                        : (value ? 100 : 0);
                    const score = value ? Math.max(45, Math.min(100, lengthScore)) : 0;
                    const passed = item.minLength ? value.length >= item.minLength : Boolean(value);

                    return {
                        label: item.label,
                        message: passed
                            ? `${item.label} is ready.`
                            : `Add more detail to the ${item.label.toLowerCase()} section.`,
                        passed,
                        score,
                        weight: item.weight
                    };
                });
            }

            function renderSectionInsights(insights) {
                if (!sectionScoreGrid) {
                    return;
                }

                sectionScoreGrid.innerHTML = insights
                    .map((item) => {
                        const stateClass = item.passed ? "success" : "warning";

                        return `
                            <article class="section-score-card ${stateClass}">
                                <div class="section-score-card__head">
                                    <span>${escapeHtml(item.label)}</span>
                                    <strong>${item.score}%</strong>
                                </div>
                                <div class="meter-track">
                                    <div class="meter-fill" style="width: ${item.score}%"></div>
                                </div>
                                <p>${escapeHtml(item.message)}</p>
                            </article>
                        `;
                    })
                    .join("");
            }

            function buildAnalyticsSnapshot(result, jobMatch) {
                const data = readData();
                const completion = result.score;
                const keywordCoverage = jobMatch.score;
                const readiness = Math.min(100, Math.round((completion * 0.65) + (keywordCoverage * 0.35)));
                const passedCount = result.items.filter((item) => item.passed).length;
                const insights = buildSectionInsights(data);

                if (completionPercent) {
                    completionPercent.textContent = `${completion}%`;
                }

                if (completionBar) {
                    completionBar.style.width = `${completion}%`;
                }

                if (completionHint) {
                    completionHint.textContent = `${passedCount} of ${result.items.length} core fields are complete.`;
                }

                const strength = strengthLabelFromScore(completion);
                if (profileStrengthLabel) {
                    profileStrengthLabel.textContent = strength;
                }

                if (profileStrengthHint) {
                    profileStrengthHint.textContent = strength === "Excellent"
                        ? "The resume is detailed, readable, and ready for strong applications."
                        : strength === "Strong"
                            ? "The resume is close to ready. Fine-tune your bullets and keywords."
                            : strength === "Ready"
                                ? "The structure is solid. Add more detail for stronger screening."
                                : "Keep building the core sections to improve the profile.";
                }

                if (keywordCoveragePercent) {
                    keywordCoveragePercent.textContent = `${keywordCoverage}%`;
                }

                if (keywordCoverageHint) {
                    keywordCoverageHint.textContent = jobMatch.keywords.length
                        ? `${jobMatch.matched.length} of ${jobMatch.keywords.length} job keywords are represented.`
                        : "Paste a job description to measure keyword coverage.";
                }

                if (atsReadinessPercent) {
                    atsReadinessPercent.textContent = `${readiness}%`;
                }

                if (atsReadinessHint) {
                    atsReadinessHint.textContent = readiness >= 80
                        ? "This resume is ATS-ready for most roles."
                        : readiness >= 65
                            ? "A few stronger bullets or keywords will improve the fit."
                            : "More detail and role language will improve the readiness score.";
                }

                renderSectionInsights(insights);
                updateSharePanel();
                updateManagerSummary();
            }

            function getShareUrl(resumeId = currentResumeId) {
                return resumeId ? `${window.location.origin}/resume/view/${resumeId}` : "";
            }

            function updateSharePanel() {
                if (!shareLinkInput) {
                    return;
                }

                const shareUrl = getShareUrl();
                shareLinkInput.value = shareUrl;

                if (shareHint) {
                    shareHint.textContent = shareUrl
                        ? "This link opens the public preview page for the current saved resume."
                        : "Save a resume to generate a public preview link.";
                }
            }

            function updateManagerSummary(count = null) {
                const data = readData();

                if (activeResumeLabel) {
                    activeResumeLabel.textContent = currentResumeId
                        ? (data.name || "Saved resume")
                        : "Draft";
                }

                if (resumeCountLabel && count !== null) {
                    resumeCountLabel.textContent = String(count);
                }
            }

            function renderResumeList(resumes) {
                if (!resumeList) {
                    return;
                }

                if (!resumes.length) {
                    resumeList.innerHTML = `
                        <article class="resume-list-empty">
                            <strong>No saved resumes yet</strong>
                            <p>Save the current draft to start building a resume library.</p>
                        </article>
                    `;
                    updateManagerSummary(0);
                    return;
                }

                resumeList.innerHTML = resumes
                    .map((resume) => {
                        const updatedAt = resume.updatedAt ? new Date(resume.updatedAt).toLocaleString() : "Recently";
                        const label = templateLabels[resume.template] || "Classic ATS";

                        return `
                            <article class="resume-list-item" data-resume-id="${escapeHtml(resume.id)}">
                                <div class="resume-list-item__copy">
                                    <strong>${escapeHtml(resume.name || "Untitled resume")}</strong>
                                    <p>${escapeHtml(resume.title || "No title yet")} · ${escapeHtml(label)}</p>
                                    <span>${escapeHtml(updatedAt)}</span>
                                </div>
                                <div class="resume-list-item__actions">
                                    <button type="button" data-action="load" data-id="${escapeHtml(resume.id)}">Load</button>
                                    <button type="button" class="ghost-button" data-action="duplicate" data-id="${escapeHtml(resume.id)}">Duplicate</button>
                                    <button type="button" class="ghost-button" data-action="delete" data-id="${escapeHtml(resume.id)}">Delete</button>
                                    <a class="ghost-link" href="/resume/view/${encodeURIComponent(resume.id)}" target="_blank" rel="noreferrer">View</a>
                                </div>
                            </article>
                        `;
                    })
                    .join("");

                updateManagerSummary(resumes.length);
            }

            async function fetchResumeList() {
                if (!resumeList) {
                    return;
                }

                try {
                    const response = await fetch("/resumes");
                    if (!response.ok) {
                        throw new Error("Unable to load resume list");
                    }

                    const resumes = await response.json();
                    renderResumeList(Array.isArray(resumes) ? resumes : []);
                } catch (error) {
                    console.warn("Resume list unavailable:", error);
                    resumeList.innerHTML = `
                        <article class="resume-list-empty">
                            <strong>Resume list unavailable</strong>
                            <p>Saved resume records will appear here when the server is reachable.</p>
                        </article>
                    `;
                    updateManagerSummary(0);
                }
            }

            async function loadResumeById(resumeId) {
                if (!resumeId) {
                    return;
                }

                try {
                    const response = await fetch(`/resume/data/${encodeURIComponent(resumeId)}`);
                    if (!response.ok) {
                        throw new Error("Resume not found");
                    }

                    const resume = await response.json();
                    importResumePayload(resume);
                    setDraftState("Resume loaded from the library.", true);
                } catch (error) {
                    updateStatusMessage("Unable to load that saved resume right now.");
                }
            }

            async function duplicateResumeById(resumeId) {
                if (!resumeId) {
                    return;
                }

                try {
                    const response = await fetch(`/resume/data/${encodeURIComponent(resumeId)}`);
                    if (!response.ok) {
                        throw new Error("Resume not found");
                    }

                    const resume = await response.json();
                    importResumePayload({
                        ...resume,
                        resumeId: ""
                    });
                    await saveResume();
                    updateStatusMessage("A duplicate copy was created from the selected resume.");
                } catch (error) {
                    updateStatusMessage("Unable to duplicate that resume right now.");
                }
            }

            async function deleteResumeById(resumeId) {
                if (!resumeId || !window.confirm("Delete this saved resume?")) {
                    return;
                }

                try {
                    const response = await fetch(`/resume/delete/${encodeURIComponent(resumeId)}`, {
                        method: "POST"
                    });

                    if (!response.ok) {
                        throw new Error("Delete failed");
                    }

                    if (currentResumeId === resumeId) {
                        currentResumeId = "";
                    }

                    await fetchResumeList();
                    updateSharePanel();
                    setDraftState("The selected resume was deleted.", false);
                } catch (error) {
                    updateStatusMessage("Unable to delete that resume right now.");
                }
            }

            function createNewResume() {
                Object.values(fields).forEach((field) => {
                    field.value = "";
                });

                if (jobDescription) {
                    jobDescription.value = "";
                }

                currentResumeId = "";
                setTemplate("classic-template");
                renderPreview();
                updateScoreboard();
                renderGeneratedTools();
                updateSharePanel();
                fetchResumeList();
                setDraftState("New blank resume created.", false);
            }

            async function copyShareLink() {
                const shareUrl = getShareUrl();

                if (!shareUrl) {
                    updateStatusMessage("Save a resume first to create a share link.");
                    return;
                }

                try {
                    await navigator.clipboard.writeText(shareUrl);
                    updateStatusMessage("Share link copied to the clipboard.");
                } catch (error) {
                    if (shareLinkInput) {
                        shareLinkInput.focus();
                        shareLinkInput.select();
                    }
                    updateStatusMessage("Copy the link manually from the field.");
                }
            }

            function createCoverLetterText() {
                const data = readData();
                const role = data.title || "the role";
                const skills = formatKeywordList(extractKeywords(data.skills || jobDescription?.value || "", 4));
                const projects = formatKeywordList(extractKeywords(data.projects || "", 3));
                const summary = data.summary || "I bring practical experience, dependable execution, and a strong willingness to learn.";
                const openingName = data.name || "Hiring Manager";

                return [
                    `Dear ${openingName.includes("Manager") ? openingName : "Hiring Manager"},`,
                    `I am writing to express my interest in ${role}. My background combines ${summary.replace(/\s+/g, " ").replace(/\.$/, ".")}`,
                    skills
                        ? `I bring strengths in ${skills}, which help me contribute quickly and thoughtfully to a team.`
                        : "I bring a practical mindset, strong communication, and a willingness to learn new tools quickly.",
                    projects
                        ? `Recent work such as ${projects} reflects my ability to turn ideas into useful outcomes.`
                        : "My recent work reflects my ability to turn ideas into useful outcomes through clear execution.",
                    "I would welcome the opportunity to discuss how I can contribute to your team.",
                    "Sincerely,"
                ].join("\n\n");
            }

            function renderInterviewQuestions() {
                if (!interviewQuestions) {
                    return;
                }

                const data = readData();
                const jobKeywords = computeJobMatch(data, jobDescription ? jobDescription.value : "").matched.slice(0, 4);
                const skillKeywords = extractKeywords(data.skills || "", 4);
                const role = data.title || "this role";

                const questions = [
                    `Tell me how your experience as ${role} prepares you for this position.`,
                    skillKeywords.length
                        ? `Which of your skills in ${formatKeywordList(skillKeywords.slice(0, 3))} will help you succeed here?`
                        : "Which skills do you rely on most when solving a new problem?",
                    data.projects
                        ? "Which project best demonstrates the value you can bring to a new team?"
                        : "Can you share an example of a project or challenge that shaped your approach?",
                    jobKeywords.length
                        ? `How have you used ${formatKeywordList(jobKeywords)} in real work or learning situations?`
                        : "How do you keep your technical knowledge current?",
                    "Describe a time you had to solve a problem under pressure.",
                    "What would you improve in your resume after this interview?"
                ];

                interviewQuestions.innerHTML = questions
                    .map((question) => `<li>${escapeHtml(question)}</li>`)
                    .join("");
            }

            function buildPortfolioHtml() {
                const data = readData();
                const skills = splitItems(data.skills).slice(0, 8);
                const projects = splitLines(data.projects).slice(0, 6);
                const experience = splitLines(data.experience).slice(0, 6);

                return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${escapeHtml(data.name || "Portfolio Snapshot")}</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 0; background: #0f172a; color: #e2e8f0; }
        main { max-width: 960px; margin: 0 auto; padding: 48px 24px; }
        .hero { background: linear-gradient(135deg, #1d4ed8, #0f766e); padding: 32px; border-radius: 24px; }
        .grid { display: grid; gap: 20px; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); margin-top: 24px; }
        .card { background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.12); border-radius: 20px; padding: 20px; }
        h1, h2, h3 { margin: 0 0 12px; }
        p { line-height: 1.7; }
        ul { padding-left: 20px; }
        a { color: #93c5fd; }
    </style>
</head>
<body>
    <main>
        <section class="hero">
            <h1>${escapeHtml(data.name || "Resume Profile")}</h1>
            <p>${escapeHtml(data.title || "Professional Role")}</p>
            <p>${escapeHtml(data.summary || "A concise portfolio snapshot generated from resume content.")}</p>
        </section>

        <div class="grid">
            <section class="card">
                <h2>About</h2>
                <p><strong>Email:</strong> ${escapeHtml(data.email || "Email")}</p>
                <p><strong>Phone:</strong> ${escapeHtml(data.phone || "Phone")}</p>
                <p><strong>Location:</strong> ${escapeHtml(data.location || "Location")}</p>
            </section>

            <section class="card">
                <h2>Skills</h2>
                <ul>${skills.map((item) => `<li>${escapeHtml(formatKeyword(item))}</li>`).join("")}</ul>
            </section>

            <section class="card">
                <h2>Projects</h2>
                <ul>${projects.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
            </section>

            <section class="card">
                <h2>Experience</h2>
                <ul>${experience.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
            </section>
        </div>
    </main>
</body>
</html>`;
            }

            function renderGeneratedTools() {
                if (coverLetterOutput) {
                    coverLetterOutput.value = createCoverLetterText();
                }

                if (portfolioOutput) {
                    portfolioOutput.value = buildPortfolioHtml();
                }

                renderInterviewQuestions();
            }

            function downloadTextFile(content, filename, mimeType = "text/plain") {
                triggerDownload(new Blob([content], { type: mimeType }), filename);
            }

            function renderAnalysis(result, jobMatch) {
                analysisGrid.innerHTML = result.items
                    .map((item) => {
                        const stateClass = item.passed ? "success" : "warning";
                        const stateLabel = item.passed ? "Ready" : "Action needed";

                        return `
                            <article class="analysis-item ${stateClass}">
                                <strong>${stateLabel}</strong>
                                <span>${item.message}</span>
                            </article>
                        `;
                    })
                    .join("");

                if (jdMatchCard) {
                    jdMatchCard.textContent = `${jobMatch.score}%`;
                }

                if (jdMatchHint) {
                    jdMatchHint.textContent = jobMatch.keywords.length
                        ? `${jobMatch.matched.length} of ${jobMatch.keywords.length} keywords overlap with your resume.`
                        : "Paste a job description to see the match score.";
                }

                renderKeywordPills(
                    matchedKeywordPills,
                    jobMatch.matched,
                    jobMatch.keywords.length ? "No keywords matched yet." : "Waiting for a job description."
                );

                renderKeywordPills(
                    missingKeywordPills,
                    jobMatch.missing,
                    jobMatch.keywords.length ? "All parsed keywords are already represented." : "Waiting for a job description."
                );

                if (analysisSuggestions) {
                    analysisSuggestions.innerHTML = buildSuggestions(result, jobMatch)
                        .map((item) => {
                            return `
                                <article class="analysis-suggestion analysis-suggestion--${item.tone}">
                                    <h4>${escapeHtml(item.title)}</h4>
                                    <p>${escapeHtml(item.body)}</p>
                                </article>
                            `;
                        })
                        .join("");
                }
            }

            function updateScoreboard() {
                const result = scoreResume();
                const jobMatch = computeJobMatch(readData(), jobDescription ? jobDescription.value : "");
                atsScoreCard.textContent = `${result.score}%`;
                resumeGradeCard.textContent = result.grade;
                renderAnalysis(result, jobMatch);
                buildAnalyticsSnapshot(result, jobMatch);
            }

            function setTemplate(templateClass) {
                currentTemplate = templateClass;
                resumePaper.className = `resume-paper ${templateClass}`;
                resumePaper.dataset.template = templateClass;
                selectedTemplateLabel.textContent = templateLabels[templateClass] || "Classic ATS";

                templateButtons.forEach((button) => {
                    const isSelected = button.dataset.template === templateClass;
                    button.textContent = isSelected ? "Selected" : "Use this template";
                    button.setAttribute("aria-pressed", String(isSelected));
                    button.closest(".template-card")?.classList.toggle("is-active", isSelected);
                });
            }

            function setDraftState(message, saved) {
                saveStateCard.textContent = saved ? "Saved" : "Draft";
                saveStateHint.textContent = saved
                    ? "Latest draft saved in this browser"
                    : "Stored in your browser after you save";
                builderStatus.textContent = message;
            }

            async function syncResumeToServer(payload) {
                try {
                    const response = await fetch("/resume/save", {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify(payload)
                    });

                    if (!response.ok) {
                        return null;
                    }

                    const result = await response.json();

                    if (result && typeof result.id === "string") {
                        currentResumeId = result.id;
                        localStorage.setItem(STORAGE_KEY, JSON.stringify({
                            ...payload,
                            resumeId: currentResumeId
                        }));
                        updateSharePanel();
                        updateManagerSummary();
                    }

                    return result;
                } catch (error) {
                    console.warn("Server save skipped:", error);
                    return null;
                }
            }

            async function saveResume() {
                const payload = serializeResume();
                localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
                setDraftState("Resume saved locally in this browser.", true);

                const result = await syncResumeToServer(payload);
                if (result && result.id) {
                    updateStatusMessage("Resume saved locally and synced to the server.");
                    await fetchResumeList();
                    updateSharePanel();
                }
            }

            function loadResume() {
                const saved = safeParse(localStorage.getItem(STORAGE_KEY));

                if (!saved) {
                    renderPreview();
                    updateScoreboard();
                    renderGeneratedTools();
                    updateSharePanel();
                    fetchResumeList();
                    return;
                }

                currentResumeId = typeof saved.resumeId === "string"
                    ? saved.resumeId
                    : typeof saved.id === "string"
                        ? saved.id
                        : "";

                importResumePayload(saved);
                setDraftState("Loaded the most recently saved resume from this browser.", true);
                fetchResumeList();
            }

            async function downloadPDF() {
                if (!window.html2canvas || !window.jspdf) {
                    setDraftState("PDF libraries did not load correctly. Reload the page and try again.", false);
                    return;
                }

                downloadPdfButton.disabled = true;
                downloadPdfButton.textContent = "Preparing PDF...";

                try {
                    const canvas = await window.html2canvas(resumePaper, {
                        backgroundColor: "#ffffff",
                        scale: 2,
                        useCORS: true
                    });

                    const { jsPDF } = window.jspdf;
                    const pdf = new jsPDF("p", "mm", "a4");
                    const pageWidth = pdf.internal.pageSize.getWidth();
                    const pageHeight = pdf.internal.pageSize.getHeight();
                    const imageWidth = pageWidth;
                    const imageHeight = (canvas.height * imageWidth) / canvas.width;
                    const imageData = canvas.toDataURL("image/png");

                    let heightLeft = imageHeight;
                    let position = 0;

                    pdf.addImage(imageData, "PNG", 0, position, imageWidth, imageHeight);
                    heightLeft -= pageHeight;

                    while (heightLeft > 0) {
                        position = heightLeft - imageHeight;
                        pdf.addPage();
                        pdf.addImage(imageData, "PNG", 0, position, imageWidth, imageHeight);
                        heightLeft -= pageHeight;
                    }

                    const safeName = (fields.name.value.trim() || "ATS_Resume")
                        .replace(/[^\w\s-]/g, "")
                        .trim()
                        .replace(/\s+/g, "_");

                    pdf.save(`${safeName || "ATS_Resume"}.pdf`);
                    setDraftState("PDF downloaded successfully.", true);
                } catch (error) {
                    console.error(error);
                    setDraftState("Unable to generate the PDF right now. Please try again.", false);
                } finally {
                    downloadPdfButton.disabled = false;
                    downloadPdfButton.textContent = "Download PDF";
                }
            }

            function downloadBackup() {
                const backup = new Blob([JSON.stringify(serializeResume(), null, 2)], { type: "application/json" });
                const filename = `${safeFilename(fields.name.value || "ATS_Resume")}-backup.json`;

                triggerDownload(backup, filename);
                updateStatusMessage("JSON backup downloaded successfully.");
            }

            async function downloadDocx() {
                if (!downloadDocxButton) {
                    return;
                }

                downloadDocxButton.disabled = true;
                downloadDocxButton.textContent = "Preparing DOCX...";

                try {
                    const response = await fetch("/api/export-docx", {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify(serializeResume())
                    });

                    if (!response.ok) {
                        throw new Error("DOCX export failed");
                    }

                    const blob = await response.blob();
                    const filename = `${safeFilename(fields.name.value || "ATS_Resume")}.docx`;

                    triggerDownload(blob, filename);
                    updateStatusMessage("DOCX downloaded successfully.");
                } catch (error) {
                    console.error(error);
                    updateStatusMessage("Unable to generate the DOCX right now. Please try again.");
                } finally {
                    downloadDocxButton.disabled = false;
                    downloadDocxButton.textContent = "Download DOCX";
                }
            }

            async function importResumeFile(file) {
                if (!file) {
                    return;
                }

                const extension = (file.name.split(".").pop() || "").toLowerCase();
                const isBackupFile = extension === "json" || file.type === "application/json";

                if (isBackupFile) {
                    const reader = new FileReader();

                    reader.onload = () => {
                        const payload = safeParse(String(reader.result ?? ""));

                        if (!payload || typeof payload !== "object") {
                            updateStatusMessage("That file does not look like a valid resume backup.");
                            return;
                        }

                        importResumePayload(payload);
                        saveResume();
                        setDraftState("Resume imported and saved locally.", true);
                    };

                    reader.onerror = () => {
                        updateStatusMessage("Unable to read the selected backup file.");
                    };

                    reader.readAsText(file);
                    return;
                }

                const reader = new FileReader();

                reader.onload = async () => {
                    try {
                        const response = await fetch("/api/import-resume", {
                            method: "POST",
                            headers: {
                                "Content-Type": "application/json"
                            },
                            body: JSON.stringify({
                                data: String(reader.result ?? ""),
                                fileName: file.name,
                                mimeType: file.type
                            })
                        });

                        if (!response.ok) {
                            throw new Error("Resume import failed");
                        }

                        const result = await response.json();
                        if (!result || typeof result.resume !== "object") {
                            throw new Error("Resume payload missing");
                        }

                        importResumePayload(result.resume);
                        await saveResume();
                        setDraftState("Resume imported from the uploaded file.", true);
                        renderGeneratedTools();
                        await fetchResumeList();
                    } catch (error) {
                        console.error(error);
                        updateStatusMessage("Unable to import that file right now.");
                    }
                };

                reader.onerror = () => {
                    updateStatusMessage("Unable to read the selected file.");
                };

                reader.readAsDataURL(file);
            }

            Object.values(fields).forEach((field) => {
                field.addEventListener("input", () => {
                    renderPreview();
                    updateScoreboard();
                    setDraftState("Changes detected. Save again to keep the latest draft.", false);
                });
            });

            if (jobDescription) {
                jobDescription.addEventListener("input", () => {
                    updateScoreboard();
                    setDraftState("Job description updated. Save again if you want to keep the latest draft.", false);
                });
            }

            templateButtons.forEach((button) => {
                button.addEventListener("click", () => {
                    setTemplate(button.dataset.template);
                    setDraftState("Template updated. Save again if you want to keep this version.", false);
                });
            });

            calculateAtsButton.addEventListener("click", () => {
                updateScoreboard();
                setDraftState("ATS score refreshed from the current content.", false);
            });

            if (createNewResumeButton) {
                createNewResumeButton.addEventListener("click", createNewResume);
            }

            if (refreshResumeListButton) {
                refreshResumeListButton.addEventListener("click", fetchResumeList);
            }

            if (copyShareLinkButton) {
                copyShareLinkButton.addEventListener("click", copyShareLink);
            }

            if (resumeList) {
                resumeList.addEventListener("click", async (event) => {
                    const button = event.target.closest("button[data-action]");

                    if (!button) {
                        return;
                    }

                    const action = button.dataset.action;
                    const resumeId = button.dataset.id;

                    if (action === "load") {
                        await loadResumeById(resumeId);
                    } else if (action === "duplicate") {
                        await duplicateResumeById(resumeId);
                    } else if (action === "delete") {
                        await deleteResumeById(resumeId);
                    }
                });
            }

            if (generateCoverLetterButton) {
                generateCoverLetterButton.addEventListener("click", () => {
                    if (coverLetterOutput) {
                        coverLetterOutput.value = createCoverLetterText();
                    }
                    updateStatusMessage("Cover letter draft generated.");
                });
            }

            if (downloadCoverLetterButton) {
                downloadCoverLetterButton.addEventListener("click", () => {
                    const content = coverLetterOutput ? coverLetterOutput.value || createCoverLetterText() : createCoverLetterText();
                    downloadTextFile(content, `${safeFilename(fields.name.value || "ATS_Resume")}-cover-letter.txt`);
                    updateStatusMessage("Cover letter downloaded successfully.");
                });
            }

            if (generateInterviewButton) {
                generateInterviewButton.addEventListener("click", () => {
                    renderInterviewQuestions();
                    updateStatusMessage("Interview prep questions generated.");
                });
            }

            if (generatePortfolioButton) {
                generatePortfolioButton.addEventListener("click", () => {
                    if (portfolioOutput) {
                        portfolioOutput.value = buildPortfolioHtml();
                    }
                    updateStatusMessage("Portfolio snapshot generated.");
                });
            }

            if (downloadPortfolioButton) {
                downloadPortfolioButton.addEventListener("click", () => {
                    const content = portfolioOutput ? portfolioOutput.value || buildPortfolioHtml() : buildPortfolioHtml();
                    downloadTextFile(content, `${safeFilename(fields.name.value || "ATS_Resume")}-portfolio.html`, "text/html");
                    updateStatusMessage("Portfolio HTML downloaded successfully.");
                });
            }

            setTemplate(currentTemplate);

            saveResumeButton.addEventListener("click", saveResume);
            downloadPdfButton.addEventListener("click", downloadPDF);
            downloadDocxButton.addEventListener("click", downloadDocx);
            exportBackupButton.addEventListener("click", downloadBackup);
            importResumeButton.addEventListener("click", () => {
                if (resumeImportInput) {
                    resumeImportInput.click();
                }
            });

            if (resumeImportInput) {
                resumeImportInput.addEventListener("change", () => {
                    const [file] = resumeImportInput.files || [];
                    importResumeFile(file);
                    resumeImportInput.value = "";
                });
            }

            renderPreview();
            updateScoreboard();
            renderGeneratedTools();
            updateSharePanel();
            fetchResumeList();
            loadResume();
        })();
