
function requireCustomer(req, res, next) {
  if (!req.session || !req.session.customerId) {
    return res.status(401).json({
      success: false,
      message: "Please log in to continue.",
    });
  }

  next();
}

module.exports = requireCustomer;
