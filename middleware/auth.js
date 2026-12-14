import jwt from "jsonwebtoken";

export function requireAuth(req, res, next) {
  try {
    const payload = jwt.verify(req.cookies.token, process.env.JWT_SECRET);
    req.userId = payload.userId;
    next();
  } catch {
    res.status(401).json({ message: "Please log in" });
  }
}

// users can only access their own account
export function requireSelf(req, res, next) {
  if (Number(req.params.id) !== req.userId) {
    return res.status(404).json({ message: "User not found" });
  }
  next();
}
