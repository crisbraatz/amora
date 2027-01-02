# Design Patterns, Refactoring, and Code Smells

Actionable guidance synthesized from Martin Fowler's Refactoring Catalog and Code Smells reference.

## Core Rules

1. **Use Patterns to Solve Real Forces, Not as Boilerplate**: Apply classic patterns (Strategy, Adapter, Factory, Repository, State Machine, Observer) only when variation, isolation, or explicit state transitions genuinely exist. Prefer plain functions and data structures when indirection adds no value.
2. **Watch for Structural Code Smells**:
   - **Long functions / God modules**: extract cohesive helpers with intention-revealing names.
   - **Duplicated business rules**: consolidate into a single source of truth; tolerate incidental similarity across unrelated domains until a true shared abstraction emerges.
   - **Primitive obsession / Shotgun surgery**: introduce domain types, enums, and discriminated unions so invalid states are unrepresentable.
   - **Feature envy / leaky abstractions**: move behavior next to the data it owns.
3. **Keep Refactoring Behavior-Preserving**: Never mix speculative structural rewrites with functional behavior changes in the same step. Verify tests stay green before and after every structural extraction.
4. **Prefer Composition Over Deep Inheritance**: Model shared behavior with small composable interfaces and pure functions rather than brittle multi-level class hierarchies.
