import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { query } from "@/lib/db";

const SECRET = process.env.BETTER_AUTH_SECRET!;

export async function POST(req: Request) {
  try {
    const { email, password, confirm_password } = await req.json();

    if (!email || !password || !confirm_password) {
      return NextResponse.json({ error: { message: "All fields are required", code: "VALIDATION_ERROR" } }, { status: 400 });
    }

    if (password.length < 8) {
      return NextResponse.json({ error: { message: "Password must be at least 8 characters", code: "VALIDATION_ERROR" } }, { status: 400 });
    }

    if (password !== confirm_password) {
      return NextResponse.json({ error: { message: "Passwords do not match", code: "VALIDATION_ERROR" } }, { status: 400 });
    }

    const existing = await query("SELECT id FROM users WHERE email = $1", [email]);
    if ((existing as any[]).length > 0) {
      return NextResponse.json({ error: { message: "Email already registered", code: "EMAIL_EXISTS" } }, { status: 409 });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const id = crypto.randomUUID();

    await query(
      "INSERT INTO users (id, email, name, password_hash) VALUES ($1, $2, $3, $4)",
      [id, email, email.split("@")[0], hashedPassword]
    );

    const token = jwt.sign({ sub: id, email }, SECRET, { expiresIn: "7d" });

    return NextResponse.json({
      user: { id, email, created_at: new Date().toISOString() },
      token,
    }, { status: 201 });
  } catch (err) {
    console.error("Signup error:", err);
    return NextResponse.json({ error: { message: "Internal server error", code: "SERVER_ERROR" } }, { status: 500 });
  }
}
