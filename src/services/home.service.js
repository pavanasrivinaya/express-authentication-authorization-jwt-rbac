// Create the protected dummy JSON returned from GET /api/home.
function getHome(user) {
  return {
    message: `Welcome to the home page, ${user.name}!`,
    user,
    page: {
      title: 'Protected home page',
      content: 'Only admin and user roles can access this data.',
    },
  };
}

// Export the business function for the controller.
module.exports = { getHome };
