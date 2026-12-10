"use client";
import { createBrowserClient } from "@supabase/ssr";
import { config } from "./config";

let client: ReturnType<typeof createBrowserClient> | null = null;
export const supabaseBrowser = () => (client ??= createBrowserClient(config.supabaseUrl, config.supabaseAnonKey));
