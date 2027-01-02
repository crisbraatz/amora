# Data Modeling and Persistence Patterns

Actionable guidance synthesized from Martin Fowler's Enterprise Data Source Patterns Catalog.

## Core Rules

1. **Model Domain Invariants Explicitly**: Enforce uniqueness, non-null requirements, valid value ranges, and referential integrity at the storage layer whenever supported — not solely in UI or application memory.
2. **Isolate Storage Behind Clean Boundaries**: Use cohesive Repository / Data Mapper boundaries so domain logic expresses business intent rather than raw persistence queries or file layouts.
3. **Avoid Leaky Persistence Models**: Do not expose raw database rows or internal storage schemas directly as public API contracts; map explicitly at ingress and egress.
4. **Use Non-Sequential or Collision-Resistant Identifiers Where Parallelism Exists**: Choose identifiers suited to concurrency and security (avoiding predictable sequential IDs in externally exposed references or parallel branch/file artifacts).
5. **Define Explicit Transaction / Unit-of-Work Scopes**: Group multi-record state transitions into atomic transactions so partial failures cannot leave orphaned or inconsistent state.
