const admin = require("firebase-admin");

function getFirebaseAdmin() {
    if (admin.apps.length > 0) {
        return admin;
    }

    const credentialsJson =
        process.env.FIREBASE_SERVICE_ACCOUNT_JSON;

    if (!credentialsJson) {
        throw new Error(
            "Firebase service account is not configured."
        );
    }

    let serviceAccount;

    try {
        serviceAccount = JSON.parse(credentialsJson);
    } catch {
        throw new Error(
            "Firebase service account configuration is invalid."
        );
    }

    if (
        !serviceAccount.project_id ||
        !serviceAccount.client_email ||
        !serviceAccount.private_key
    ) {
        throw new Error(
            "Firebase service account is incomplete."
        );
    }

    serviceAccount.private_key =
        serviceAccount.private_key.replace(/\\n/g, "\n");

    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount)
    });

    return admin;
}

module.exports = getFirebaseAdmin;
