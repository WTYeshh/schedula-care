"use client";

import { useEffect, useState } from "react";
import {
  Plus,
  Clock,
  Video,
  MapPin,
  ExternalLink,
  Copy,
  Check,
  Edit2,
  Trash2,
  DollarSign,
  Sparkles,
  ShieldCheck,
  Users,
} from "lucide-react";

interface AppointmentType {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  duration: number;
  bufferTimeMinutes: number;
  price: number | null;
  mode: string;
  locationType: string;
  locationDetails: string | null;
  color: string;
  isActive: boolean;
  _count?: { bookings: number };
}

const PRESET_TEMPLATES = [
  {
    title: "General Consultation",
    description: "Comprehensive 30-minute clinical consultation, initial patient intake, and functional health evaluation.",
    duration: "30",
    bufferTimeMinutes: "10",
    price: "150",
    mode: "IN_PERSON",
    locationType: "IN_PERSON",
    locationDetails: "Room 102, Main Health Clinic",
  },
  {
    title: "Follow-up",
    description: "Focused 15-minute telehealth follow-up for diagnostic review, lab results, and treatment updates.",
    duration: "15",
    bufferTimeMinutes: "5",
    price: "75",
    mode: "ONLINE",
    locationType: "GOOGLE_MEET",
    locationDetails: "Secure Telehealth Video Call",
  },
  {
    title: "Therapy Session",
    description: "50-minute individual psychotherapy, counseling, or stress-management therapy session.",
    duration: "50",
    bufferTimeMinutes: "10",
    price: "180",
    mode: "IN_PERSON",
    locationType: "IN_PERSON",
    locationDetails: "Therapy Studio Suite B",
  },
  {
    title: "Personal Training",
    description: "60-minute functional athletic conditioning, mobility, injury rehab, and posture training.",
    duration: "60",
    bufferTimeMinutes: "15",
    price: "110",
    mode: "IN_PERSON",
    locationType: "IN_PERSON",
    locationDetails: "Performance & Rehab Studio",
  },
  {
    title: "Group Class",
    description: "60-minute mindful yoga flow, guided breathwork, and restorative movement group class.",
    duration: "60",
    bufferTimeMinutes: "15",
    price: "35",
    mode: "IN_PERSON",
    locationType: "IN_PERSON",
    locationDetails: "Mind-Body Studio Room A",
  },
];

export default function AppointmentTypesPage() {
  const [types, setTypes] = useState<AppointmentType[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<AppointmentType | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [username, setUsername] = useState<string>("");

  // Form state
  const [formTitle, setFormTitle] = useState("");
  const [formSlug, setFormSlug] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formDuration, setFormDuration] = useState("30");
  const [formBuffer, setFormBuffer] = useState("10");
  const [formPrice, setFormPrice] = useState("0");
  const [formMode, setFormMode] = useState("IN_PERSON");
  const [formLocationType, setFormLocationType] = useState("IN_PERSON");
  const [formLocationDetails, setFormLocationDetails] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const loadData = async () => {
    try {
      setLoading(true);
      const [resTypes, resMe] = await Promise.all([
        fetch("/api/appointment-types"),
        fetch("/api/auth/me"),
      ]);
      const dataTypes = await resTypes.json();
      const dataMe = await resMe.json();

      if (dataTypes.success) setTypes(dataTypes.data);
      if (dataMe.user) setUsername(dataMe.user.username);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreateModal = () => {
    setEditingItem(null);
    setFormTitle("");
    setFormSlug("");
    setFormDescription("");
    setFormDuration("30");
    setFormBuffer("10");
    setFormPrice("0");
    setFormMode("IN_PERSON");
    setFormLocationType("IN_PERSON");
    setFormLocationDetails("Clinic Office / Studio");
    setErrorMsg("");
    setIsModalOpen(true);
  };

  const applyTemplate = (tmpl: (typeof PRESET_TEMPLATES)[0]) => {
    setFormTitle(tmpl.title);
    setFormSlug(tmpl.title.toLowerCase().replace(/[^a-z0-9]+/g, "-"));
    setFormDescription(tmpl.description);
    setFormDuration(tmpl.duration);
    setFormBuffer(tmpl.bufferTimeMinutes);
    setFormPrice(tmpl.price);
    setFormMode(tmpl.mode);
    setFormLocationType(tmpl.locationType);
    setFormLocationDetails(tmpl.locationDetails);
  };

  const openEditModal = (item: AppointmentType) => {
    setEditingItem(item);
    setFormTitle(item.title);
    setFormSlug(item.slug);
    setFormDescription(item.description || "");
    setFormDuration(item.duration.toString());
    setFormBuffer((item.bufferTimeMinutes || 10).toString());
    setFormPrice((item.price || 0).toString());
    setFormMode(item.mode || "IN_PERSON");
    setFormLocationType(item.locationType);
    setFormLocationDetails(item.locationDetails || "");
    setErrorMsg("");
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg("");

    try {
      const payload = {
        title: formTitle,
        slug: formSlug || undefined,
        description: formDescription || undefined,
        duration: Number(formDuration),
        bufferTimeMinutes: Number(formBuffer),
        price: Number(formPrice),
        mode: formMode,
        locationType: formMode === "ONLINE" ? "GOOGLE_MEET" : "IN_PERSON",
        locationDetails: formLocationDetails || undefined,
        color: "#000000",
      };

      const url = editingItem
        ? `/api/appointment-types/${editingItem.id}`
        : "/api/appointment-types";
      const method = editingItem ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to save service template.");
      }

      setIsModalOpen(false);
      loadData();
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to deactivate or remove this service?")) return;
    try {
      const res = await fetch(`/api/appointment-types/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        loadData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const copyBookingLink = (slug: string, id: string) => {
    const url = `${window.location.origin}/book/${username}/${slug}`;
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="space-y-6 font-mono text-xs">
      {/* Top Bar with Presets */}
      <div className="border border-neutral-300 dark:border-neutral-800 p-6 bg-white dark:bg-black">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold uppercase tracking-tight font-sans">
              Services & Appointment Templates
            </h1>
            <p className="text-neutral-500 text-xs font-mono mt-0.5">
              Manage clinical consults, therapy sessions, training, and group classes.
            </p>
          </div>

          <button
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2 bg-black text-white dark:bg-white dark:text-black font-bold uppercase tracking-wider text-xs border border-black dark:border-white hover:opacity-90 transition-opacity self-start sm:self-auto cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create New Service</span>
          </button>
        </div>

        {/* Preset Templates Quick Bar */}
        <div className="mt-6 pt-5 border-t border-neutral-200 dark:border-neutral-800">
          <div className="flex items-center gap-2 mb-2 text-neutral-400 text-[10px] uppercase tracking-wider">
            <Sparkles className="w-3 h-3 text-black dark:text-white" />
            <span>Health & Wellness Presets (Click to Add):</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {PRESET_TEMPLATES.map((tmpl) => (
              <button
                key={tmpl.title}
                onClick={() => {
                  applyTemplate(tmpl);
                  setEditingItem(null);
                  setErrorMsg("");
                  setIsModalOpen(true);
                }}
                className="px-3 py-1.5 border border-neutral-300 dark:border-neutral-700 hover:border-black dark:hover:border-white bg-neutral-50 dark:bg-neutral-950 text-neutral-700 dark:text-neutral-300 text-[11px] font-bold uppercase tracking-wider transition-colors cursor-pointer"
              >
                + {tmpl.title} ({tmpl.duration}m, ${tmpl.price})
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Services List */}
      {loading ? (
        <div className="p-12 text-center text-neutral-400">Loading service templates...</div>
      ) : types.length === 0 ? (
        <div className="border border-dashed border-neutral-300 dark:border-neutral-800 p-12 text-center space-y-3 bg-white dark:bg-black">
          <p className="font-bold uppercase">No Appointment Types Configured</p>
          <p className="text-neutral-500 text-xs max-w-md mx-auto">
            Choose one of the health templates above (General Consultation, Therapy Session, Personal Training...) to get started in seconds.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {types.map((item) => (
            <div
              key={item.id}
              className="border border-neutral-300 dark:border-neutral-800 p-5 bg-white dark:bg-black flex flex-col justify-between space-y-4 hover:border-neutral-400 dark:hover:border-neutral-600 transition-colors"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-bold uppercase tracking-wider text-sm font-sans">
                    {item.title}
                  </h3>
                  <span
                    className={`px-1.5 py-0.5 text-[9px] uppercase font-bold border ${
                      item.isActive
                        ? "border-black dark:border-white text-black dark:text-white"
                        : "border-neutral-400 text-neutral-400"
                    }`}
                  >
                    {item.isActive ? "Active" : "Inactive"}
                  </span>
                </div>

                {item.description && (
                  <p className="text-neutral-500 text-[11px] font-sans line-clamp-2">
                    {item.description}
                  </p>
                )}

                <div className="pt-2 flex flex-wrap gap-2 text-[10px] text-neutral-600 dark:text-neutral-400">
                  <span className="inline-flex items-center gap-1 border border-neutral-200 dark:border-neutral-800 px-2 py-0.5">
                    <Clock className="w-3 h-3" />
                    {item.duration}m (+{item.bufferTimeMinutes || 10}m buffer)
                  </span>

                  <span className="inline-flex items-center gap-1 border border-neutral-200 dark:border-neutral-800 px-2 py-0.5">
                    {item.mode === "ONLINE" ? (
                      <Video className="w-3 h-3" />
                    ) : (
                      <MapPin className="w-3 h-3" />
                    )}
                    <span>{item.mode === "ONLINE" ? "Telehealth" : "In-Person"}</span>
                  </span>

                  {item.price !== null && item.price !== undefined && (
                    <span className="inline-flex items-center gap-0.5 border border-neutral-200 dark:border-neutral-800 px-2 py-0.5 font-bold text-black dark:text-white">
                      <DollarSign className="w-3 h-3" />
                      <span>{item.price > 0 ? `$${item.price}` : "Free"}</span>
                    </span>
                  )}
                </div>
              </div>

              <div className="pt-4 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => copyBookingLink(item.slug, item.id)}
                    className="p-1.5 border border-neutral-200 dark:border-neutral-800 hover:border-black dark:hover:border-white transition-colors cursor-pointer"
                    title="Copy Public Link"
                  >
                    {copiedId === item.id ? (
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <a
                    href={`/book/${username}/${item.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="p-1.5 border border-neutral-200 dark:border-neutral-800 hover:border-black dark:hover:border-white transition-colors cursor-pointer"
                    title="Open Booking Page"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => openEditModal(item)}
                    className="p-1.5 border border-neutral-200 dark:border-neutral-800 hover:border-black dark:hover:border-white transition-colors cursor-pointer"
                    title="Edit Service"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(item.id)}
                    className="p-1.5 border border-neutral-200 dark:border-neutral-800 hover:border-red-500 hover:text-red-500 transition-colors cursor-pointer"
                    title="Delete / Deactivate"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Service Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-black border border-neutral-300 dark:border-neutral-800 p-6 sm:p-8 max-w-lg w-full space-y-4 font-mono text-xs max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 pb-3">
              <h2 className="text-sm font-bold uppercase tracking-wider font-sans">
                {editingItem ? "Edit Service Template" : "New Service Template"}
              </h2>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-neutral-500 hover:text-black dark:hover:text-white uppercase text-[10px]"
              >
                Close (Esc)
              </button>
            </div>

            {errorMsg && (
              <div className="p-2 border border-red-500 text-red-500 text-[10px]">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold uppercase text-neutral-500 mb-1">
                  Service Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. General Consultation"
                  value={formTitle}
                  onChange={(e) => {
                    setFormTitle(e.target.value);
                    if (!editingItem) {
                      setFormSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-"));
                    }
                  }}
                  className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-700 bg-transparent text-xs focus:border-black dark:focus:border-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-neutral-500 mb-1">
                  Slug / URL Path
                </label>
                <input
                  type="text"
                  placeholder="general-consultation"
                  value={formSlug}
                  onChange={(e) => setFormSlug(e.target.value)}
                  className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-700 bg-transparent text-xs focus:border-black dark:focus:border-white focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-neutral-500 mb-1">
                    Duration (Minutes) *
                  </label>
                  <input
                    type="number"
                    min="5"
                    max="720"
                    required
                    value={formDuration}
                    onChange={(e) => setFormDuration(e.target.value)}
                    className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-700 bg-transparent text-xs focus:border-black dark:focus:border-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase text-neutral-500 mb-1">
                    Buffer Time (Minutes)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="120"
                    value={formBuffer}
                    onChange={(e) => setFormBuffer(e.target.value)}
                    className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-700 bg-transparent text-xs focus:border-black dark:focus:border-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-neutral-500 mb-1">
                    Optional Price ($)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={formPrice}
                    onChange={(e) => setFormPrice(e.target.value)}
                    className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-700 bg-transparent text-xs focus:border-black dark:focus:border-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase text-neutral-500 mb-1">
                    Delivery Mode *
                  </label>
                  <select
                    value={formMode}
                    onChange={(e) => {
                      setFormMode(e.target.value);
                      if (e.target.value === "ONLINE") {
                        setFormLocationDetails("Secure Telehealth Video Call");
                      } else {
                        setFormLocationDetails("Clinic Office / Studio");
                      }
                    }}
                    className="w-full px-2 py-2 border border-neutral-300 dark:border-neutral-700 bg-transparent text-xs focus:border-black dark:focus:border-white focus:outline-none"
                  >
                    <option value="IN_PERSON" className="bg-white dark:bg-black">In-Person Clinic / Studio</option>
                    <option value="ONLINE" className="bg-white dark:bg-black">Online Telehealth Video</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-neutral-500 mb-1">
                  Location / Meeting Details
                </label>
                <input
                  type="text"
                  placeholder="e.g. Room 102, Main Health Clinic or Telehealth link"
                  value={formLocationDetails}
                  onChange={(e) => setFormLocationDetails(e.target.value)}
                  className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-700 bg-transparent text-xs focus:border-black dark:focus:border-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-neutral-500 mb-1">
                  Description / Clinical Overview
                </label>
                <textarea
                  rows={3}
                  placeholder="Provide context, preparation notes, or intake criteria for patients..."
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-700 bg-transparent text-xs focus:border-black dark:focus:border-white focus:outline-none font-sans"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-neutral-200 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-neutral-300 dark:border-neutral-700 uppercase"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2 bg-black text-white dark:bg-white dark:text-black font-bold uppercase border border-black dark:border-white hover:opacity-90 cursor-pointer"
                >
                  {submitting ? "Saving..." : "Save Template"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
