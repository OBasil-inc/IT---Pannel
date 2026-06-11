const admin =
  require("../firebase");

module.exports =
async function(req, res, next) {

  try {

    const authHeader =
      req.headers.authorization;

    if (!authHeader) {

      return res.status(401).json({
        message: "No token"
      });

    }

    const token =
      authHeader.split(" ")[1];

    const decoded =
      await admin.auth()
      .verifyIdToken(token);

    req.user = decoded;

    next();

  } catch (e) {

    res.status(401).json({
      message: "Unauthorized"
    });

  }

}