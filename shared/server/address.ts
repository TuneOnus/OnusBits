export const addressOf = (req: Request) => req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
