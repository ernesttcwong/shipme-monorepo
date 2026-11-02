# ADR 1: Separate records for why, current behavior, and change linkage

## Context

Coding agents start every session without memory of earlier sessions, so anything they need must be read from the repository, and everything they read consumes context. A decision history grows with every decision, including decisions that are no longer in force, so reading the whole history at the start of a task costs more each month. When the reason for a decision is written both in the decision record and in the document that describes current behavior, the two copies drift apart and a reader cannot tell which one is right.

Regenerating the description of current behavior from the decision records does not work, because the records explain choices and do not contain the behavior itself. Letting each change record carry its own rationale duplicates the decision record, and leaves an update with no new decision without a single owner for its reason. A vector index would help with retrieval, but the set of records is small, and a direct link already opens the one record that matters.

## Decision

We will keep three kinds of documents, and each will answer one question. An ADR will answer why one hard-to-reverse choice was made. A spec will answer what a topic currently does and how it does it. A spec change will answer which spec sections one update changed and which ADRs justify that update. Specs may link to ADRs but will not restate them.

## Status

Accepted.

## Consequences

An agent working on a topic reads one spec, and opens an ADR only when a link from that spec or from a change points to it. Rationale lives in one place, so it cannot disagree with itself.

Every update that changes behavior must edit the spec in place and add a change record. If that step is skipped, the spec stops describing the system and nothing detects the drift automatically. Retrieval depends on links being kept current; there is no search index to fall back on.
