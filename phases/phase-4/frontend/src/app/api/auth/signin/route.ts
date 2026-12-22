import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { query } from "@/lib/db";

const SECRET = process.env.BETTER_AUTH_SECRET!;

export async function POST(req: Request) {
  try {
    const { email, password } = await req.json();

    if (!email || !password) {
      return NextResponse.json({ error: { message: "Email and password are required", code: "VALIDATION_ERROR" } }, { status: 400 });
    }

    const rows = await query("SELECT id, email, name, password_hash FROM users WHERE email = $1", [email]) as any[];

    if (rows.length === 0) {
      return NextResponse.json({ error: { message: "Invalid credentials", code: "INVALID_CREDENTIALS" } }, { status: 401 });
    }

    const user = rows[0];

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return NextResponse.json({ error: { message: "Invalid credentials", code: "INVALID_CREDENTIALS" } }, { status: 401 });
    }

    const token = jwt.sign({ sub: user.id, email: user.email }, SECRET, { expiresIn: "7d" });

    return NextResponse.json({
      user: { id: user.id, email: user.email, created_at: "" },
      token,
    });
  } catch (err) {
    console.error("Signin error:", err);
    return NextResponse.json({ error: { message: "Internal server error", code: "SERVER_ERROR" } }, { status: 500 });
  }
}
