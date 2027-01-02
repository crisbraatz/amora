# Overload Handling and Resource Budgets (Google SRE)

Actionable guidance synthesized from Google SRE: Handling Overload.

## Core Rules

1. **Measure Before Optimizing**: Profile real bottlenecks first; avoid speculative micro-optimizations that harm readability without moving latency, memory, or battery budgets.
2. **Bound Every Resource and Queue**: Enforce explicit upper bounds on memory buffers, concurrency pools, pagination page sizes, payload lengths, and file reads (prefer streaming over loading unbounded data into RAM).
3. **Always Set Explicit Timeouts**: Every network request, subprocess invocation, lock acquisition, and external I/O operation must have a strict timeout and deterministic fallback/error path.
4. **Use Jittered Exponential Backoff with Retry Budgets**: Never retry blindly in tight loops (which amplifies outages); retry only transient idempotent failures with bounded attempts and randomized jitter.
5. **Apply Graceful Load Shedding and Degradation**: When capacity limits are reached, fail fast with clear signals (`429`/`503` or bounded queue rejection) to protect core functionality rather than exhausting memory or crashing.
