import { User } from "../models/identity.js";
import { RegistrationSession } from "../models/access.js";
import { FormResponse } from "../models/forms.js";
import { COOKIE_NAME, verifyStaffToken } from "../services/auth.js";
import { deviceContext } from "../controllers/devices.js";

function cookies(header = "") { return Object.fromEntries(header.split(";").map((part) => part.trim().split("=")).filter(([key, value]) => key && value)); }
export function configureRegistrationSockets(io) {
  io.use(async (socket, next) => {
    try {
      const parsed = cookies(socket.handshake.headers.cookie);
      if (parsed[COOKIE_NAME]) {
        const claims = verifyStaffToken(parsed[COOKIE_NAME]);
        const user = await User.findById(claims.sub).populate("roles", "permissions");
        if (!user?.isActive || user.mustChangePassword || user.tokenVersion !== claims.ver || !user.roles.some((role) => role?.permissions.includes("*") || role?.permissions.includes("sessions.monitor"))) throw new Error("Unauthorized");
        socket.data.staff = user;
      } else {
        socket.data.device = await deviceContext({ cookies: parsed });
      }
      next();
    } catch { next(new Error("Unauthorized")); }
  });
  io.on("connection", (socket) => {
    if (socket.data.device) socket.join(`device:${socket.data.device._id}`);
    socket.on("session:watch", async (sessionId, acknowledge) => {
      try {
        if (!socket.data.staff || typeof sessionId !== "string" || !/^[a-f\d]{24}$/i.test(sessionId)) return acknowledge?.({ error: "Forbidden" });
        const session = await RegistrationSession.findOne({ _id: sessionId, status: "active", type: "registration" });
        if (!session) return acknowledge?.({ error: "Session unavailable" });
        socket.join(`session:${session._id}:staff`);
        const latest = await FormResponse.findOne({ enrollment: session.enrollment, kind: "registration" }).sort({ revision: -1 }).lean();
        acknowledge?.({ ok: true, revision: latest?.revision || 0, answers: latest?.answers instanceof Map ? Object.fromEntries(latest.answers) : latest?.answers || {} });
      } catch { acknowledge?.({ error: "Session unavailable" }); }
    });
    socket.on("registration:watch", async (enrollmentId, acknowledge) => {
      try {
        if (!socket.data.staff || typeof enrollmentId !== "string" || !/^[a-f\d]{24}$/i.test(enrollmentId)) return acknowledge?.({ error: "Forbidden" });
        socket.join(`enrollment:${enrollmentId}:staff`);
        const latest = await FormResponse.findOne({ enrollment: enrollmentId, kind: "registration" }).sort({ revision: -1 }).lean();
        acknowledge?.({ ok: true, revision: latest?.revision || 0 });
      } catch { acknowledge?.({ error: "Registration unavailable" }); }
    });
    socket.on("registration:unwatch", (enrollmentId) => { if (socket.data.staff && typeof enrollmentId === "string" && /^[a-f\d]{24}$/i.test(enrollmentId)) socket.leave(`enrollment:${enrollmentId}:staff`); });
    socket.on("session:leave", (sessionId) => { if (socket.data.staff && typeof sessionId === "string" && /^[a-f\d]{24}$/i.test(sessionId)) socket.leave(`session:${sessionId}:staff`); });
  });
}
