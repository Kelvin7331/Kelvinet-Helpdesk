const getFirebaseAdmin = require("../_lib/firebase-admin");

module.exports = async (req, res) => {
    res.setHeader("Cache-Control", "no-store");

    if (req.method !== "POST") {
        res.setHeader("Allow", "POST");

        return res.status(405).json({
            success: false,
            message: "Method not allowed."
        });
    }

    try {
        const authorization =
            req.headers.authorization || "";

        if (!authorization.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                message: "Authentication token required."
            });
        }

        const idToken = authorization.slice(7).trim();

        if (!idToken) {
            return res.status(401).json({
                success: false,
                message: "Authentication token is missing."
            });
        }

        const admin = getFirebaseAdmin();

        const decodedToken =
            await admin.auth().verifyIdToken(idToken, true);

        return res.status(200).json({
            success: true,
            message: "Firebase identity verified.",
            user: {
                uid: decodedToken.uid,
                email: decodedToken.email || null,
                emailVerified: decodedToken.email_verified === true
            }
        });

    } catch (error) {
        const code = error.code || "";

        if (
            code === "auth/id-token-expired" ||
            code === "auth/id-token-revoked" ||
            code === "auth/invalid-id-token" ||
            code === "auth/argument-error"
        ) {
            return res.status(401).json({
                success: false,
                message: "Authentication failed. Please sign in again."
            });
        }

        console.error(
            "Firebase authentication verification failed:",
            code || "SERVER_ERROR"
        );

        return res.status(500).json({
            success: false,
            message: "Unable to verify authentication."
        });
    }
};