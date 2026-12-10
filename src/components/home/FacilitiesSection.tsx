"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Facility } from "@/types/schema";
import { SplitRailLayout } from "@/components/shared/SplitRailLayout";
import { SmartAssetImage } from "@/components/shared/SmartAssetImage";
import { EditTriggerButton } from "@/components/admin/EditTriggerButton";
import { InlineEditModal } from "@/components/admin/InlineEditModal";
import { MediaUploader } from "@/components/admin/MediaUploader";
import { useAuthRole } from "@/components/admin/AuthRoleProvider";

interface FacilitiesSectionProps {
  facilities: Facility[];
}

export function FacilitiesSection({ facilities }: FacilitiesSectionProps) {
  const router = useRouter();
  const { showToast } = useAuthRole();

  const activeFacilities = facilities
    .filter((item) => item.is_active)
    .sort((a, b) => a.sort_order - b.sort_order);

  const [editingFacility, setEditingFacility] = useState<Facility | null>(null);
  const [facilityName, setFacilityName] = useState("");
  const [shortDesc, setShortDesc] = useState("");
  const [facilityAsset, setFacilityAsset] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleOpenEdit = (facility: Facility) => {
    setEditingFacility(facility);
    setFacilityName(facility.facility_name);
    setShortDesc(facility.short_desc ?? "");
    setFacilityAsset(facility.asset_filename);
    setErrorMsg(null);
  };

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingFacility) return;

    setIsSaving(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/admin/content", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entity: "facilities",
          id: editingFacility.facility_id,
          payload: {
            facility_name: facilityName,
            short_desc: shortDesc,
            asset_filename: facilityAsset,
          },
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Gagal menyimpan fasilitas.");
      }

      setEditingFacility(null);
      showToast("Fasilitas kedai berhasil diperbarui.");
      router.refresh();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal memperbarui fasilitas.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SplitRailLayout
      id="facilities"
      railTitle="Facilities"
      // railMeta={`${activeFacilities.length} Amenities`}
      className="py-8 sm:py-12 lg:py-16"
    >
      {/* Wrapper with Top & Bottom Smooth Gradient Fade/Peek Effect */}
      <div className="relative">
        {/* Top Peek Fade Overlay */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-10 h-10 bg-gradient-to-b from-brand-primary via-brand-primary/70 to-transparent sm:h-12"
        />

        {/* Scrollable Stacked Facility Cards (697x121 official wide strip ratio) */}
        <div
          aria-label="Store Facilities List"
          className="no-scrollbar max-h-[340px] space-y-1.5 overflow-y-auto py-6 sm:max-h-[430px] sm:space-y-2 sm:py-8 lg:max-h-[540px] lg:space-y-2.5"
        >
          {activeFacilities.map((facility, idx) => (
            <motion.article
              key={facility.facility_id}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-20px" }}
              transition={{ duration: 0.4, delay: idx * 0.04 }}
              className="group relative aspect-[697/121] min-h-[54px] w-full overflow-hidden rounded-sm bg-surface-dark sm:min-h-[72px] sm:rounded-lg lg:rounded-xl"
            >
              {/* Top-Right Admin Inline Edit Button */}
              <EditTriggerButton
                label={`Edit fasilitas ${facility.facility_name}`}
                onClick={() => handleOpenEdit(facility)}
                className="right-2.5 top-2.5"
              />

              <SmartAssetImage
                assetFilename={facility.asset_filename}
                alt={facility.facility_name}
                fill
                sizes="(max-width: 1024px) 68vw, 840px"
                className="object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
              />

              {/* Left-Weighted Warm Dark Overlay for Crisp Title Legibility */}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/48 to-black/25"
              />

              <div className="relative z-10 flex h-full flex-col justify-center px-4 pr-12 sm:px-6 lg:px-8">
                <h3 className="font-serif text-base font-medium tracking-wide text-content-light sm:text-xl lg:text-2xl">
                  {facility.facility_name}
                </h3>
                {facility.short_desc && (
                  <p className="mt-0.5 line-clamp-1 font-sans text-[11px] text-content-light/75 sm:text-xs">
                    {facility.short_desc}
                  </p>
                )}
              </div>
            </motion.article>
          ))}
        </div>

        {/* Bottom Peek Fade Overlay */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-12 bg-gradient-to-t from-brand-primary via-brand-primary/75 to-transparent sm:h-14"
        />
      </div>

      {/* Inline Edit Modal for Facility Card */}
      <InlineEditModal
        isOpen={Boolean(editingFacility)}
        title="Edit Fasilitas Kedai"
        subtitle="Perbarui foto latar suasana, nama fasilitas, dan deskripsi singkat"
        isSaving={isSaving}
        errorMessage={errorMsg}
        onClose={() => setEditingFacility(null)}
        onSubmit={handleSave}
      >
        {editingFacility && (
          <MediaUploader
            label="Foto Latar Fasilitas"
            currentAssetFilename={facilityAsset}
            folder="facilities"
            slugHint={facilityName || editingFacility.facility_id}
            onUploaded={(res) => setFacilityAsset(res.asset_filename)}
          />
        )}

        <div className="space-y-1.5">
          <label
            htmlFor="fac-name"
            className="block font-sans text-[11px] font-semibold uppercase tracking-[0.14em] text-content-muted"
          >
            Nama Fasilitas
          </label>
          <input
            id="fac-name"
            type="text"
            required
            value={facilityName}
            onChange={(e) => setFacilityName(e.target.value)}
            className="w-full rounded-xl border border-content-light/15 bg-black/25 px-3.5 py-2.5 font-sans text-sm text-content-light focus:border-brand-accent focus:outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="fac-desc"
            className="block font-sans text-[11px] font-semibold uppercase tracking-[0.14em] text-content-muted"
          >
            Deskripsi Singkat
          </label>
          <textarea
            id="fac-desc"
            rows={2}
            value={shortDesc}
            onChange={(e) => setShortDesc(e.target.value)}
            placeholder="Keterangan singkat fasilitas untuk pelanggan..."
            className="w-full rounded-xl border border-content-light/15 bg-black/25 px-3.5 py-2.5 font-sans text-sm leading-relaxed text-content-light focus:border-brand-accent focus:outline-none"
          />
        </div>
      </InlineEditModal>
    </SplitRailLayout>
  );
}
