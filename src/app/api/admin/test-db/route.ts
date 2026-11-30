import { NextRequest, NextResponse } from "next/server";
import { Client } from "pg";

export async function POST(req: NextRequest) {
  const startTime = Date.now();
  let client: Client | null = null;

  try {
    const body = await req.json();
    const { host, port, db, user, password, ssl, connectionString } = body;

    let config: any = {};

    const connStr = connectionString?.trim() || (!host && process.env.DATABASE_URL ? process.env.DATABASE_URL : "");

    if (connStr) {
      try {
        const parsedUrl = new URL(connStr);
        parsedUrl.search = "";
        config.connectionString = parsedUrl.toString();
      } catch {
        config.connectionString = connStr.replace(/[?&]sslmode=[^&]+/g, "");
      }
    } else {
      config = {
        host: host?.trim() || "localhost",
        port: Number(port) || 5432,
        database: db?.trim() || "defaultdb",
        user: user?.trim() || "postgres",
        password: password || "",
      };
    }

    // Configure SSL (required for Aiven PostgreSQL)
    if (ssl !== false) {
      config.ssl = {
        rejectUnauthorized: false,
      };
    }

    config.connectionTimeoutMillis = 5000;

    client = new Client(config);
    await client.connect();

    const res = await client.query("SELECT version(), current_database(), current_user, NOW() as current_time");
    const latencyMs = Date.now() - startTime;

    const row = res.rows[0];

    return NextResponse.json({
      success: true,
      latencyMs,
      serverVersion: row.version,
      currentDatabase: row.current_database,
      currentUser: row.current_user,
      currentTime: row.current_time,
      message: `Successfully connected to PostgreSQL database '${row.current_database}' in ${latencyMs}ms.`,
    });
  } catch (error: any) {
    const latencyMs = Date.now() - startTime;
    return NextResponse.json(
      {
        success: false,
        latencyMs,
        error: error.message || "Failed to establish PostgreSQL connection.",
        code: error.code,
      },
      { status: 400 }
    );
  } finally {
    if (client) {
      try {
        await client.end();
      } catch {}
    }
  }
}
