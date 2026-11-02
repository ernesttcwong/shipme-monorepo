# 0014 Shipment aggregate and splits

Status: accepted

## Context

Customers and tenant operators need one place that holds a send from draft through booking, tracking, and billing. A shipment often starts as one commercial request and later **splits** into several carrier bookings or packages. Mutating a single row into an ambiguous multi-leg document loses a stable id for the original request and breaks timelines. Full child event streams that never share a parent make batch quoting and customer-facing history hard. ADR-0012 already requires snapshots and events; shipments still need a clear aggregate boundary.

## Decision

We will treat a **shipment** (product language: send) as a stable aggregate with public id `shp_…`. The head carries status and pointers to the current snapshot and to commercial pins (rate card collection revision, rate ids, PSS revision when used). Key transitions write an immutable **snapshot** and an append-only **event**. When work splits, we create **child shipments** that store `parent_shipment_id` and keep their own status, snapshots, and events; the parent remains the commercial root and is not rewritten into a list of legs.

Rejected alternative: one mutable document with nested legs only lost because carriers, labels, and tracking need addressable ids and independent status. Rejected alternative: unrelated new shipments with no parent lost because batch quote, approval, and customer history need the root.

## Consequences

List UIs can show parents and expand children. Booking, cancel, and track run per child when the carrier unit is the child. Quotes and invoices that cover a split tree pin revisions on each child that was priced or booked. The worker owns long tracking polls per shipment id. Domain language in specs uses **shipment**; UI may say send.
