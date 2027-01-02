# Proportional Architecture and Modularity

Actionable guidance synthesized from Martin Fowler's Software Architecture Guide.

## Core Rules

1. **Match Architecture to Problem Scope (Right-Sizing)**:
   - Single-purpose script/CLI: clean modular functions + thin entrypoint + deterministic I/O boundary.
   - Medium application/API: cohesive domain modules with explicit service/storage boundaries (layered or hexagonal/ports-and-adapters).
   - Complex multi-domain system: clear bounded contexts, explicit domain invariants, and clean dependency inversion.
   - Never introduce microservices, message brokers, or deep abstraction hierarchies unless concrete scale or team boundaries justify them.
2. **Optimize for High Cohesion and Low Coupling**: Group code that changes for the same business reason together; isolate volatile external integrations (network, filesystem, OS tools, third-party APIs) behind narrow interfaces so core domain logic remains pure and fast to test.
3. **Keep Dependency Direction Acyclic**: Domain/core modules must not import CLI, HTTP, UI, or transport layers. Enforce strict one-way dependencies.
4. **Make Reversible Choices Light and Irreversible Choices Deliberate**: Invest extra design scrutiny in data schemas, public contracts, and persistence boundaries where later change is expensive; keep internal helpers easy to replace.
5. **Design for Evolutionary Change**: Keep modules small, legible, and covered by fast tests so structure can evolve cleanly as requirements grow.
