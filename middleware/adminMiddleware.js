const jwt = require("jsonwebtoken");

const adminMiddleware = (req, res, next) => {
  console.log("Inside admin JWT middleware");
  console.log(req.headers.authorization.slice(7));
  try {
    const token = req.headers.authorization.slice(7)

    const jwtVerification = jwt.verify(token, process.env.jwtKey);
    console.log(jwtVerification);

    // store payload if needed
    req.payload = jwtVerification.userMail;
    req.role =jwtVerification.role 
    // role check (FIXED)
    if (req.role === "Admin") {
      next();
    } else {
       res.status(403).json("Authorization error: Only admin can access");
    }
  } catch (err) {
     res.status(402).json("Authentication error: " + err.message);
  }
};

module.exports = adminMiddleware;
