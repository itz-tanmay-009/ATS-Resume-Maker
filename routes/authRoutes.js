const express = require("express");
const { randomUUID, scryptSync, timingSafeEqual } = require("crypto");
const { query } = require("../database/db");

const router = express.Router();

const SESSION_COOKIE = "ats_resume_auth";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7;
const sessions = new Map();

function normalizeText(value) {
    return typeof value === "string" ? value.trim() : "";
}

function normalizeEmail(value) {
    return normalizeText(value).toLowerCase();
}

function parseCookies(header = "") {
    return header.split(";").reduce((cookies, part) => {
        const [rawName, ...rawValue] = part.split("=");

        if (!rawName) {
            return cookies;
        }

        const name = rawName.trim();
        const value = rawValue.join("=").trim();

        if (name) {
            cookies[name] = decodeURIComponent(value || "");
        }

        return cookies;
    }, {});
}

function hashPassword(password) {
    const salt = randomUUID().replace(/-/g, "");
    const hash = scryptSync(password, salt, 64).toString("hex");
    return `${salt}:${hash}`;
}

function verifyPassword(password, storedHash) {
    const [salt, hash] = String(storedHash || "").split(":");

    if (!salt || !hash) {
        return false;
    }

    const candidate = scryptSync(password, salt, 64);
    const known = Buffer.from(hash, "hex");

    if (candidate.length !== known.length) {
        return false;
    }

    return timingSafeEqual(candidate, known);
}

function createSession(user) {
    const sessionId = randomUUID();
    sessions.set(sessionId, {
        email: user.email,
        expiresAt: Date.now() + SESSION_TTL_MS,
        name: user.name,
        userId: user.id
    });
    return sessionId;
}

function getSession(req) {
    const cookies = parseCookies(req.headers.cookie || "");
    const sessionId = cookies[SESSION_COOKIE];

    if (!sessionId) {
        return null;
    }

    const session = sessions.get(sessionId);

    if (!session) {
        return null;
    }

    if (session.expiresAt <= Date.now()) {
        sessions.delete(sessionId);
        return null;
    }

    return { id: sessionId, ...session };
}

function attachAuthContext(req, res, next) {
    const session = getSession(req);

    if (session) {
        req.authUser = {
            email: session.email,
            id: session.userId,
            name: session.name
        };
        req.authSessionId = session.id;
        res.locals.authUser = req.authUser;
    } else {
        req.authUser = null;
        req.authSessionId = null;
        res.locals.authUser = null;
    }

    next();
}

function setAuthCookie(res, sessionId) {
    res.cookie(SESSION_COOKIE, sessionId, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: SESSION_TTL_MS
    });
}

function clearAuthCookie(res) {
    res.clearCookie(SESSION_COOKIE, {
        path: "/"
    });
}

function renderAuthPage(res, viewName, options = {}) {
    return res.render(viewName, {
        authUser: res.locals.authUser || null,
        email: "",
        error: "",
        name: "",
        pageTitle: "",
        password: "",
        ...options
    });
}

function validatePassword(password) {
    return typeof password === "string" && password.trim().length >= 6;
}

async function findUserByEmail(email) {
    const [rows] = await query("SELECT id, name, email, password_hash FROM users WHERE email = ? LIMIT 1", [email]);
    return rows[0] || null;
}

async function findUserById(id) {
    const [rows] = await query("SELECT id, name, email FROM users WHERE id = ? LIMIT 1", [id]);
    return rows[0] || null;
}

router.get("/login", (req, res) => {
    if (res.locals.authUser) {
        return res.redirect("/builder");
    }

    return renderAuthPage(res, "login", {
        pageTitle: "Log In"
    });
});

router.get("/register", (req, res) => {
    if (res.locals.authUser) {
        return res.redirect("/builder");
    }

    return renderAuthPage(res, "register", {
        pageTitle: "Register"
    });
});

router.post("/register", async (req, res) => {
    try {
        const name = normalizeText(req.body.name || req.body.displayName);
        const email = normalizeEmail(req.body.email);
        const password = normalizeText(req.body.password);
        const confirmPassword = normalizeText(req.body.confirmPassword);

        if (!name || name.length < 2) {
            return renderAuthPage(res, "register", {
                email,
                error: "Please enter a name for your account.",
                name,
                pageTitle: "Register"
            });
        }

        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return renderAuthPage(res, "register", {
                error: "Please enter a valid email address.",
                name,
                pageTitle: "Register"
            });
        }

        if (!validatePassword(password)) {
            return renderAuthPage(res, "register", {
                email,
                error: "Use a password with at least 6 characters.",
                name,
                pageTitle: "Register"
            });
        }

        if (confirmPassword && password !== confirmPassword) {
            return renderAuthPage(res, "register", {
                email,
                error: "Passwords do not match.",
                name,
                pageTitle: "Register"
            });
        }

        const existing = await findUserByEmail(email);

        if (existing) {
            return renderAuthPage(res, "register", {
                email,
                error: "An account with that email already exists.",
                name,
                pageTitle: "Register"
            });
        }

        const userId = randomUUID();
        const passwordHash = hashPassword(password);

        await query(
            "INSERT INTO users (id, name, email, password_hash) VALUES (?, ?, ?, ?)",
            [userId, name, email, passwordHash]
        );

        const sessionId = createSession({
            email,
            id: userId,
            name
        });

        setAuthCookie(res, sessionId);
        return res.redirect("/builder");
    } catch (error) {
        console.error("Register failed:", error);
        return renderAuthPage(res, "register", {
            error: "Registration is temporarily unavailable.",
            pageTitle: "Register"
        });
    }
});

router.post("/login", async (req, res) => {
    try {
        const email = normalizeEmail(req.body.email);
        const password = normalizeText(req.body.password);

        if (!email || !password) {
            return renderAuthPage(res, "login", {
                email,
                error: "Enter both your email and password.",
                pageTitle: "Log In"
            });
        }

        const user = await findUserByEmail(email);

        if (!user || !verifyPassword(password, user.password_hash)) {
            return renderAuthPage(res, "login", {
                email,
                error: "That email and password combination was not found.",
                pageTitle: "Log In"
            });
        }

        const sessionId = createSession({
            email: user.email,
            id: user.id,
            name: user.name
        });

        setAuthCookie(res, sessionId);
        return res.redirect("/builder");
    } catch (error) {
        console.error("Login failed:", error);
        return renderAuthPage(res, "login", {
            error: "Login is temporarily unavailable.",
            pageTitle: "Log In"
        });
    }
});

router.post("/logout", async (req, res) => {
    const session = getSession(req);

    if (session) {
        sessions.delete(session.id);
    }

    clearAuthCookie(res);
    return res.redirect("/");
});

async function hydrateUserById(userId) {
    return findUserById(userId);
}

module.exports = {
    attachAuthContext,
    hydrateUserById,
    router
};
