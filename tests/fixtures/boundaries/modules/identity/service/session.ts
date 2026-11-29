import { findStaff } from "../repo/staff";
import { authorize } from "../domain/authorize";
import { createServer } from "../../../lib/supabase";
import { client } from "../../../db/client";
export const a = [findStaff, authorize, createServer, client];
