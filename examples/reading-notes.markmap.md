---
title: DDIA — Reading Notes
markmap:
  color:
    - '#e11d48'
    - '#7c3aed'
    - '#0891b2'
    - '#ea580c'
  colorFreezeLevel: 2
  initialExpandLevel: 2
  maxWidth: 280
  duration: 300
---

# Designing Data-Intensive Applications

## Part I · Foundations of Data Systems

### Chapter 1 · Reliable, Scalable, Maintainable

- Reliability
  - Tolerate hardware, software and human faults
  - Replication, checksums, rollbacks
- Scalability
  - Describe load: requests/sec, ratios, percentiles
  - Tail latencies matter more than averages
- Maintainability
  - Operability, simplicity, evolvability

### Chapter 2 · Data Models and Query Languages

- Relational vs document models
  - Normalization avoids duplicated facts
  - Document models fit self-contained trees
- Query languages
  - Declarative hides execution details
  - MapReduce as a programming model

## Part II · Distributed Data

### Chapter 5 · Replication

- Single-leader replication
  - Read scaling with read replicas
  - Failover pitfalls: split brain, lost writes
- Multi-leader and leaderless
  - Conflict resolution: LWW, version vectors
  - Quorums: `w + r > n` for strong reads

### Chapter 7 · Transactions

- ACID vs BASE
- Isolation levels
  - Read committed
  - Snapshot isolation
  - Serializable

## Part III · Derived Data

### Chapter 10 · Batch Processing

- MapReduce and its successors
- Joins, grouping and skew handling
- Output as immutable datasets

### Chapter 11 · Stream Processing

- Event logs as the source of truth
- Windowing and exactly-once semantics
- Rebuilding derived views from the log

## Open Questions

- Where does the log end?
- How much consistency does this feature really need?
- Which failure mode are we optimizing for?
