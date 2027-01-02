# POSIX Atomic File Persistence (`rename` & `fsync`)

Actionable guidance synthesized from IEEE Std 1003.1 (POSIX.1-2024) `rename` and `fsync` specifications.

## Core Rules

1. **Never Truncate Critical Files In-Place**: Direct overwrite (`open(..., "w")`) leaves truncated or corrupt JSON/config/state files if a process crashes or power fails mid-write.
2. **Use Temp-File + Flush + Same-Directory Atomic Swap**:
   - Create a unique temporary file in the **same directory** (same filesystem/mount point) as the target file.
   - Write the full serialized payload and flush (`fsync`) before closing when durability matters.
   - Atomically replace the target using `rename()` (with cross-platform retry/replace handling on Windows).
3. **Coordinate Concurrent Writers**: Protect read-modify-write cycles on shared local files using atomic lock directories (`mkdir`) or OS file locks with stale-lock timestamps and guaranteed `finally` cleanup.
4. **Validate Before Swap and After Read**: Parse and validate schema invariants before swapping in a new file, and surface clear recovery diagnostics if a file is corrupted externally.
