
/**
 * Kelvinet Smart IT Helpdesk
 * API Health Check
 *
 * Purpose:
 * - Verify that Vercel API functions are running.
 * - Confirm the backend application is reachable.
 *
 * This endpoint does not access the database.
 */

module.exports = (req, res) => {
    // Allow GET requests only.
    if (req.method !== "GET") {
        res.setHeader("Allow", ["GET"]);
        return res.status(405).json({
            success: false,
            message: "Method not allowed."
        });
    }

    return res.status(200).json({
        success: true,
        application: "Kelvinet Smart IT Helpdesk",
        service: "Vercel API",
        status: "operational",
        timestamp: new Date().toISOString()
    });
};
