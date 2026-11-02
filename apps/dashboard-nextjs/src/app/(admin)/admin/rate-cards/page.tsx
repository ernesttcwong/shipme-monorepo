"use client";

import {
  Badge,
  Button,
  Card,
  Field,
  PageHeader,
  SelectField,
} from "@/components/ui/ui-kit";
import {
  Check,
  History,
  Plus,
  RefreshCw,
  Save,
  Send,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";

type Origin = {
  origin_id: string;
  name: string;
  country_code: string;
  is_default: boolean;
  city: string;
  line1: string;
};

type Group = {
  group_id: string;
  name: string;
  is_public: boolean;
  collection_type: string;
};

type Collection = {
  collection_id: string;
  origin_id: string;
  name: string;
  vendor: string;
  vendor_service: string;
  collection_type: string;
  package_type: string | null;
  is_public: boolean;
  active_revision_id: string | null;
};

type RateRow = {
  id?: string;
  rate_id?: string;
  pricing_kind: "fixed" | "per_kg" | "markup";
  weight_from: number;
  weight_till: number | null;
  price_amt: number | null;
  price_ccy: string;
  markup: number | null;
  dest_code: string;
  dest_code_type: "country_alpha_2" | "zone";
};

type Revision = {
  revision_id: string;
  published_at: string;
  rate_count: number;
  supersedes_revision_id: string | null;
};

type Tab = "origins" | "groups" | "collections" | "quote";

const TENANT = "local";

async function api<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: {
      "content-type": "application/json",
      "x-tenant-id": TENANT,
      ...(init?.headers ?? {}),
    },
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json?.error?.message || json?.message || res.statusText);
  }
  return json.data as T;
}

function emptyRate(): RateRow {
  return {
    pricing_kind: "per_kg",
    weight_from: 1,
    weight_till: 10,
    price_amt: 80,
    price_ccy: "HKD",
    markup: null,
    dest_code: "US",
    dest_code_type: "country_alpha_2",
  };
}

export default function RateCardsPage() {
  const [tab, setTab] = useState<Tab>("collections");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [origins, setOrigins] = useState<Origin[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [selectedCollectionId, setSelectedCollectionId] = useState<string>("");
  const [draftRows, setDraftRows] = useState<RateRow[]>([]);
  const [revisions, setRevisions] = useState<Revision[]>([]);
  const [rowSource, setRowSource] = useState<"draft" | "active">("draft");

  const [originForm, setOriginForm] = useState({
    originId: "",
    name: "",
    countryCode: "HK",
    city: "",
    line1: "",
    isDefault: false,
  });
  const [groupForm, setGroupForm] = useState({
    groupId: "",
    name: "",
    isPublic: true,
  });
  const [collectionForm, setCollectionForm] = useState({
    collectionId: "",
    originId: "",
    name: "",
    vendor: "dhl",
    vendorService: "N",
    collectionType: "freight",
    isPublic: true,
    groupId: "",
  });
  const [assignForm, setAssignForm] = useState({
    sourceId: "cust_demo",
    groupId: "",
  });
  const [quoteForm, setQuoteForm] = useState({
    sourceId: "cust_demo",
    billableWeight: "2",
    destCountryCode: "US",
  });
  const [quoteResult, setQuoteResult] = useState<unknown>(null);

  const selected = useMemo(
    () => collections.find((c) => c.collection_id === selectedCollectionId) ?? null,
    [collections, selectedCollectionId],
  );

  const refresh = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const [o, g, c] = await Promise.all([
        api<{ origins: Origin[] }>("/api/admin/rate-cards/origins"),
        api<{ groups: Group[] }>("/api/admin/rate-cards/groups"),
        api<{ collections: Collection[] }>("/api/admin/rate-cards/collections"),
      ]);
      setOrigins(o.origins);
      setGroups(g.groups);
      setCollections(c.collections);
      setSelectedCollectionId((current) => current || c.collections[0]?.collection_id || "");
      setCollectionForm((prev) =>
        prev.originId || !o.origins[0]
          ? prev
          : { ...prev, originId: o.origins[0].origin_id },
      );
      setAssignForm((prev) =>
        prev.groupId || !g.groups[0]
          ? prev
          : { ...prev, groupId: g.groups[0].group_id },
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load");
    } finally {
      setBusy(false);
    }
  }, []);

  const loadCollectionDetail = useCallback(
    async (collectionId: string, source: "draft" | "active") => {
      if (!collectionId) return;
      setBusy(true);
      setError(null);
      try {
        const [rowsRes, revRes] = await Promise.all([
          api<{ rows: RateRow[] }>(
            `/api/admin/rate-cards/collections/${collectionId}/rows?source=${source}`,
          ),
          api<{ revisions: Revision[] }>(
            `/api/admin/rate-cards/collections/${collectionId}/revisions`,
          ),
        ]);
        setDraftRows(
          rowsRes.rows.map((row) => ({
            pricing_kind: row.pricing_kind,
            weight_from: row.weight_from,
            weight_till: row.weight_till,
            price_amt: row.price_amt,
            price_ccy: row.price_ccy || "HKD",
            markup: row.markup,
            dest_code: row.dest_code,
            dest_code_type: row.dest_code_type,
            id: row.id,
            rate_id: row.rate_id,
          })),
        );
        setRevisions(revRes.revisions);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load rates");
      } finally {
        setBusy(false);
      }
    },
    [],
  );

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (selectedCollectionId) {
      void loadCollectionDetail(selectedCollectionId, rowSource);
    }
  }, [selectedCollectionId, rowSource, loadCollectionDetail]);

  async function saveOrigin() {
    setBusy(true);
    setError(null);
    try {
      await api("/api/admin/rate-cards/origins", {
        method: "PUT",
        body: JSON.stringify(originForm),
      });
      setNotice("Origin saved");
      setOriginForm({
        originId: "",
        name: "",
        countryCode: "HK",
        city: "",
        line1: "",
        isDefault: false,
      });
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setBusy(false);
    }
  }

  async function saveGroup() {
    setBusy(true);
    setError(null);
    try {
      await api("/api/admin/rate-cards/groups", {
        method: "PUT",
        body: JSON.stringify(groupForm),
      });
      setNotice("Group saved");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setBusy(false);
    }
  }

  async function saveCollection() {
    setBusy(true);
    setError(null);
    try {
      const result = await api<{ collection: Collection }>(
        "/api/admin/rate-cards/collections",
        {
          method: "PUT",
          body: JSON.stringify(collectionForm),
        },
      );
      setNotice("Collection saved");
      setSelectedCollectionId(result.collection.collection_id);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setBusy(false);
    }
  }

  async function saveDraftRates() {
    if (!selectedCollectionId) return;
    setBusy(true);
    setError(null);
    try {
      await api(
        `/api/admin/rate-cards/collections/${selectedCollectionId}/rows`,
        {
          method: "PUT",
          body: JSON.stringify({
            rows: draftRows.map((row) => ({
              pricingKind: row.pricing_kind,
              weightFrom: row.weight_from,
              weightTill: row.weight_till,
              priceAmt: row.price_amt,
              priceCcy: row.price_ccy,
              markup: row.markup,
              destCode: row.dest_code,
              destCodeType: row.dest_code_type,
            })),
          }),
        },
      );
      setNotice("Draft rates saved");
      setRowSource("draft");
      await loadCollectionDetail(selectedCollectionId, "draft");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setBusy(false);
    }
  }

  async function publish() {
    if (!selectedCollectionId) return;
    setBusy(true);
    setError(null);
    try {
      await api(
        `/api/admin/rate-cards/collections/${selectedCollectionId}/publish`,
        { method: "POST", body: JSON.stringify({ publishedBy: "local" }) },
      );
      setNotice("Published new revision");
      setRowSource("active");
      await refresh();
      await loadCollectionDetail(selectedCollectionId, "active");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Publish failed");
    } finally {
      setBusy(false);
    }
  }

  async function assignGroup() {
    setBusy(true);
    setError(null);
    try {
      await api("/api/admin/rate-cards/assign", {
        method: "POST",
        body: JSON.stringify({
          sourceType: "customer",
          sourceId: assignForm.sourceId,
          groupId: assignForm.groupId,
        }),
      });
      setNotice(`Assigned ${assignForm.groupId} → ${assignForm.sourceId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Assign failed");
    } finally {
      setBusy(false);
    }
  }

  async function runQuote() {
    setBusy(true);
    setError(null);
    setQuoteResult(null);
    try {
      const result = await api("/api/admin/rate-cards/quote", {
        method: "POST",
        body: JSON.stringify({
          sourceId: quoteForm.sourceId,
          billableWeight: Number(quoteForm.billableWeight),
          destCountryCode: quoteForm.destCountryCode,
        }),
      });
      setQuoteResult(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Quote failed");
    } finally {
      setBusy(false);
    }
  }

  const tabs: Array<{ id: Tab; label: string }> = [
    { id: "collections", label: "Rate cards" },
    { id: "origins", label: "Origins" },
    { id: "groups", label: "Groups" },
    { id: "quote", label: "Quote" },
  ];

  return (
    <div className="page-enter space-y-5">
      <PageHeader
        eyebrow="Commercial controls"
        title="Rate cards"
        description="Manage origins, collections, draft rates, and published revisions. Local tenant: local (no login)."
        action={
          <Button variant="secondary" onClick={() => void refresh()} disabled={busy}>
            <RefreshCw size={16} /> Refresh
          </Button>
        }
      />

      {(error || notice) && (
        <div
          className={`rounded-md border px-4 py-3 text-sm ${error ? "border-danger/40 bg-danger/5 text-danger" : "border-success/40 bg-success/5 text-success"}`}
        >
          {error ?? notice}
          {notice && (
            <button
              type="button"
              className="ml-3 underline"
              onClick={() => setNotice(null)}
            >
              dismiss
            </button>
          )}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {tabs.map((item) => (
          <Button
            key={item.id}
            size="sm"
            variant={tab === item.id ? "primary" : "secondary"}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </Button>
        ))}
      </div>

      {tab === "origins" && (
        <div className="grid gap-5 lg:grid-cols-2">
          <Card className="space-y-4 p-5">
            <h2 className="text-sm font-semibold">Add / update origin</h2>
            <Field
              label="Origin id"
              value={originForm.originId}
              onChange={(e) =>
                setOriginForm({ ...originForm, originId: e.target.value })
              }
              placeholder="org_hk_wh"
              required
            />
            <Field
              label="Name"
              value={originForm.name}
              onChange={(e) =>
                setOriginForm({ ...originForm, name: e.target.value })
              }
              required
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <Field
                label="Country"
                value={originForm.countryCode}
                onChange={(e) =>
                  setOriginForm({ ...originForm, countryCode: e.target.value })
                }
              />
              <Field
                label="City"
                value={originForm.city}
                onChange={(e) =>
                  setOriginForm({ ...originForm, city: e.target.value })
                }
              />
            </div>
            <Field
              label="Line 1"
              value={originForm.line1}
              onChange={(e) =>
                setOriginForm({ ...originForm, line1: e.target.value })
              }
            />
            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={originForm.isDefault}
                onChange={(e) =>
                  setOriginForm({ ...originForm, isDefault: e.target.checked })
                }
              />
              Default origin
            </label>
            <Button onClick={() => void saveOrigin()} disabled={busy}>
              <Save size={16} /> Save origin
            </Button>
          </Card>
          <Card className="overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-50 text-[10px] uppercase tracking-[0.12em] text-muted">
                <tr>
                  <th className="px-4 py-3">Origin</th>
                  <th className="px-4 py-3">Country</th>
                  <th className="px-4 py-3">Default</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {origins.map((origin) => (
                  <tr key={origin.origin_id}>
                    <td className="px-4 py-3">
                      <p className="font-semibold">{origin.name}</p>
                      <p className="font-mono text-[10px] text-muted">
                        {origin.origin_id}
                      </p>
                    </td>
                    <td className="px-4 py-3">{origin.country_code}</td>
                    <td className="px-4 py-3">
                      {origin.is_default ? <Badge>Active</Badge> : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      )}

      {tab === "groups" && (
        <div className="grid gap-5 lg:grid-cols-2">
          <Card className="space-y-4 p-5">
            <h2 className="text-sm font-semibold">Add / update group</h2>
            <Field
              label="Group id"
              value={groupForm.groupId}
              onChange={(e) =>
                setGroupForm({ ...groupForm, groupId: e.target.value })
              }
              placeholder="grp_default"
            />
            <Field
              label="Name"
              value={groupForm.name}
              onChange={(e) =>
                setGroupForm({ ...groupForm, name: e.target.value })
              }
            />
            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={groupForm.isPublic}
                onChange={(e) =>
                  setGroupForm({ ...groupForm, isPublic: e.target.checked })
                }
              />
              Public fallback
            </label>
            <Button onClick={() => void saveGroup()} disabled={busy}>
              <Save size={16} /> Save group
            </Button>
            <hr className="border-line" />
            <h2 className="text-sm font-semibold">Assign group to customer</h2>
            <Field
              label="Customer source id"
              value={assignForm.sourceId}
              onChange={(e) =>
                setAssignForm({ ...assignForm, sourceId: e.target.value })
              }
            />
            <SelectField
              label="Group"
              value={assignForm.groupId}
              onChange={(e) =>
                setAssignForm({ ...assignForm, groupId: e.target.value })
              }
            >
              {groups.map((g) => (
                <option key={g.group_id} value={g.group_id}>
                  {g.name}
                </option>
              ))}
            </SelectField>
            <Button onClick={() => void assignGroup()} disabled={busy}>
              <Check size={16} /> Assign
            </Button>
          </Card>
          <Card className="overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-50 text-[10px] uppercase tracking-[0.12em] text-muted">
                <tr>
                  <th className="px-4 py-3">Group</th>
                  <th className="px-4 py-3">Public</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {groups.map((group) => (
                  <tr key={group.group_id}>
                    <td className="px-4 py-3">
                      <p className="font-semibold">{group.name}</p>
                      <p className="font-mono text-[10px] text-muted">
                        {group.group_id}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      {group.is_public ? <Badge>Active</Badge> : "No"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      )}

      {tab === "collections" && (
        <div className="grid gap-5 xl:grid-cols-[320px_1fr]">
          <div className="space-y-4">
            <Card className="space-y-3 p-4">
              <h2 className="text-sm font-semibold">Collections</h2>
              <div className="space-y-2">
                {collections.map((collection) => (
                  <button
                    key={collection.collection_id}
                    type="button"
                    onClick={() => {
                      setSelectedCollectionId(collection.collection_id);
                      setCollectionForm({
                        collectionId: collection.collection_id,
                        originId: collection.origin_id,
                        name: collection.name,
                        vendor: collection.vendor,
                        vendorService: collection.vendor_service,
                        collectionType: collection.collection_type,
                        isPublic: collection.is_public,
                        groupId: "",
                      });
                    }}
                    className={`w-full rounded-md border px-3 py-2 text-left text-xs transition ${selectedCollectionId === collection.collection_id ? "border-primary bg-primary/5" : "border-line hover:bg-stone-50"}`}
                  >
                    <p className="font-semibold">{collection.name}</p>
                    <p className="mt-1 font-mono text-[10px] text-muted">
                      {collection.vendor} · {collection.collection_id}
                    </p>
                    <p className="mt-1 text-[10px] text-muted">
                      {collection.active_revision_id
                        ? `Active ${collection.active_revision_id.slice(0, 12)}…`
                        : "No published revision"}
                    </p>
                  </button>
                ))}
              </div>
            </Card>
            <Card className="space-y-3 p-4">
              <h2 className="text-sm font-semibold">Upsert collection</h2>
              <Field
                label="Collection id"
                value={collectionForm.collectionId}
                onChange={(e) =>
                  setCollectionForm({
                    ...collectionForm,
                    collectionId: e.target.value,
                  })
                }
              />
              <Field
                label="Name"
                value={collectionForm.name}
                onChange={(e) =>
                  setCollectionForm({ ...collectionForm, name: e.target.value })
                }
              />
              <SelectField
                label="Origin"
                value={collectionForm.originId}
                onChange={(e) =>
                  setCollectionForm({
                    ...collectionForm,
                    originId: e.target.value,
                  })
                }
              >
                {origins.map((o) => (
                  <option key={o.origin_id} value={o.origin_id}>
                    {o.name}
                  </option>
                ))}
              </SelectField>
              <div className="grid grid-cols-2 gap-2">
                <SelectField
                  label="Vendor"
                  value={collectionForm.vendor}
                  onChange={(e) =>
                    setCollectionForm({
                      ...collectionForm,
                      vendor: e.target.value,
                    })
                  }
                >
                  <option value="dhl">dhl</option>
                  <option value="ups">ups</option>
                  <option value="fedex">fedex</option>
                </SelectField>
                <Field
                  label="Service"
                  value={collectionForm.vendorService}
                  onChange={(e) =>
                    setCollectionForm({
                      ...collectionForm,
                      vendorService: e.target.value,
                    })
                  }
                />
              </div>
              <SelectField
                label="Link to group (optional)"
                value={collectionForm.groupId}
                onChange={(e) =>
                  setCollectionForm({
                    ...collectionForm,
                    groupId: e.target.value,
                  })
                }
              >
                <option value="">—</option>
                {groups.map((g) => (
                  <option key={g.group_id} value={g.group_id}>
                    {g.name}
                  </option>
                ))}
              </SelectField>
              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={collectionForm.isPublic}
                  onChange={(e) =>
                    setCollectionForm({
                      ...collectionForm,
                      isPublic: e.target.checked,
                    })
                  }
                />
                Public
              </label>
              <Button onClick={() => void saveCollection()} disabled={busy}>
                <Save size={16} /> Save collection
              </Button>
            </Card>
          </div>

          <div className="space-y-4">
            <Card className="space-y-4 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold">
                    {selected?.name ?? "Select a collection"}
                  </h2>
                  <p className="mt-1 font-mono text-[10px] text-muted">
                    {selected?.collection_id}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant={rowSource === "draft" ? "primary" : "secondary"}
                    onClick={() => setRowSource("draft")}
                  >
                    Draft
                  </Button>
                  <Button
                    size="sm"
                    variant={rowSource === "active" ? "primary" : "secondary"}
                    onClick={() => setRowSource("active")}
                  >
                    Active revision
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setDraftRows((rows) => [...rows, emptyRate()]);
                      setRowSource("draft");
                    }}
                    disabled={rowSource !== "draft"}
                  >
                    <Plus size={14} /> Row
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => void saveDraftRates()}
                    disabled={busy || rowSource !== "draft"}
                  >
                    <Save size={14} /> Save draft
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => void publish()}
                    disabled={busy || !selectedCollectionId}
                  >
                    <Send size={14} /> Publish
                  </Button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-left text-xs">
                  <thead className="bg-stone-50 text-[10px] uppercase tracking-[0.12em] text-muted">
                    <tr>
                      <th className="px-3 py-2">Kind</th>
                      <th className="px-3 py-2">Dest</th>
                      <th className="px-3 py-2">From</th>
                      <th className="px-3 py-2">Till</th>
                      <th className="px-3 py-2">Price / markup</th>
                      <th className="px-3 py-2" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {draftRows.map((row, index) => (
                      <tr key={row.rate_id ?? row.id ?? index}>
                        <td className="px-3 py-2">
                          <select
                            className="h-8 rounded border border-line px-2"
                            disabled={rowSource !== "draft"}
                            value={row.pricing_kind}
                            onChange={(e) => {
                              const next = [...draftRows];
                              next[index] = {
                                ...row,
                                pricing_kind: e.target.value as RateRow["pricing_kind"],
                              };
                              setDraftRows(next);
                            }}
                          >
                            <option value="per_kg">per_kg</option>
                            <option value="fixed">fixed</option>
                            <option value="markup">markup</option>
                          </select>
                        </td>
                        <td className="px-3 py-2">
                          <input
                            className="h-8 w-16 rounded border border-line px-2"
                            disabled={rowSource !== "draft"}
                            value={row.dest_code}
                            onChange={(e) => {
                              const next = [...draftRows];
                              next[index] = { ...row, dest_code: e.target.value };
                              setDraftRows(next);
                            }}
                          />
                        </td>
                        <td className="px-3 py-2">
                          <input
                            type="number"
                            className="h-8 w-20 rounded border border-line px-2"
                            disabled={rowSource !== "draft"}
                            value={row.weight_from}
                            onChange={(e) => {
                              const next = [...draftRows];
                              next[index] = {
                                ...row,
                                weight_from: Number(e.target.value),
                              };
                              setDraftRows(next);
                            }}
                          />
                        </td>
                        <td className="px-3 py-2">
                          <input
                            type="number"
                            className="h-8 w-20 rounded border border-line px-2"
                            disabled={rowSource !== "draft"}
                            value={row.weight_till ?? ""}
                            onChange={(e) => {
                              const next = [...draftRows];
                              next[index] = {
                                ...row,
                                weight_till:
                                  e.target.value === ""
                                    ? null
                                    : Number(e.target.value),
                              };
                              setDraftRows(next);
                            }}
                          />
                        </td>
                        <td className="px-3 py-2">
                          <input
                            type="number"
                            step="0.01"
                            className="h-8 w-24 rounded border border-line px-2"
                            disabled={rowSource !== "draft"}
                            value={
                              row.pricing_kind === "markup"
                                ? (row.markup ?? "")
                                : (row.price_amt ?? "")
                            }
                            onChange={(e) => {
                              const next = [...draftRows];
                              const value =
                                e.target.value === ""
                                  ? null
                                  : Number(e.target.value);
                              next[index] =
                                row.pricing_kind === "markup"
                                  ? { ...row, markup: value, price_amt: null }
                                  : { ...row, price_amt: value, markup: null };
                              setDraftRows(next);
                            }}
                          />
                        </td>
                        <td className="px-3 py-2 text-right">
                          {rowSource === "draft" && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() =>
                                setDraftRows(draftRows.filter((_, i) => i !== index))
                              }
                            >
                              Remove
                            </Button>
                          )}
                          {row.rate_id && (
                            <span className="font-mono text-[10px] text-muted">
                              {row.rate_id.slice(0, 12)}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                    {draftRows.length === 0 && (
                      <tr>
                        <td
                          colSpan={6}
                          className="px-3 py-8 text-center text-muted"
                        >
                          No rates in this view.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </Card>

            <Card className="p-5">
              <div className="mb-3 flex items-center gap-2">
                <History size={16} />
                <h2 className="text-sm font-semibold">Publish history</h2>
              </div>
              <ul className="space-y-2 text-xs">
                {revisions.map((rev) => (
                  <li
                    key={rev.revision_id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line px-3 py-2"
                  >
                    <div>
                      <p className="font-mono text-[11px]">{rev.revision_id}</p>
                      <p className="text-muted">
                        {new Date(rev.published_at).toLocaleString()} ·{" "}
                        {rev.rate_count} rates
                      </p>
                    </div>
                    {selected?.active_revision_id === rev.revision_id && (
                      <Badge>Active</Badge>
                    )}
                  </li>
                ))}
                {revisions.length === 0 && (
                  <li className="text-muted">No revisions yet — publish a draft.</li>
                )}
              </ul>
            </Card>
          </div>
        </div>
      )}

      {tab === "quote" && (
        <div className="grid gap-5 lg:grid-cols-2">
          <Card className="space-y-4 p-5">
            <h2 className="text-sm font-semibold">Trial quote</h2>
            <p className="text-xs text-muted">
              Uses public collections, or assignments for the customer source id.
              Prefers published revision; falls back to draft if none published.
            </p>
            <Field
              label="Customer source id"
              value={quoteForm.sourceId}
              onChange={(e) =>
                setQuoteForm({ ...quoteForm, sourceId: e.target.value })
              }
            />
            <Field
              label="Billable weight (kg)"
              type="number"
              value={quoteForm.billableWeight}
              onChange={(e) =>
                setQuoteForm({ ...quoteForm, billableWeight: e.target.value })
              }
            />
            <Field
              label="Dest country"
              value={quoteForm.destCountryCode}
              onChange={(e) =>
                setQuoteForm({ ...quoteForm, destCountryCode: e.target.value })
              }
            />
            <Button onClick={() => void runQuote()} disabled={busy}>
              Run quote
            </Button>
          </Card>
          <Card className="p-5">
            <h2 className="mb-3 text-sm font-semibold">Result</h2>
            <pre className="overflow-auto rounded-md bg-stone-950 p-4 text-[11px] text-stone-100">
              {quoteResult
                ? JSON.stringify(quoteResult, null, 2)
                : "No quote yet."}
            </pre>
          </Card>
        </div>
      )}
    </div>
  );
}
