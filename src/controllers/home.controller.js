// The service creates the dummy home-page data for an authorized user.
const homeService = require('../services/home.service');

// Handle GET /api/home after authentication and role middleware have succeeded.
function getHome(req, res) {
  // req.user is safe to use because authenticateToken added it earlier.
  const home = homeService.getHome(req.user);

  // Return the protected home-page JSON.
  return res.json(home);
}

// Export the controller for the home router.
module.exports = { getHome };
