"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Instagram, MapPin, MessageCircle, Music2 } from "lucide-react";
import { BrandConfig } from "@/types/schema";
import { getDirectionsUrl } from "@/lib/maps";
import { formatWhatsAppUrl } from "@/lib/mock-data";
import { GarduLogoEmblem } from "./GarduLogoEmblem";
import { EditTriggerButton } from "@/components/admin/EditTriggerButton";
import { InlineEditModal } from "@/components/admin/InlineEditModal";
import { useAuthRole } from "@/components/admin/AuthRoleProvider";

interface EditorialFooterProps {
  brand: BrandConfig;
}

const TACTILE_SPRING = {
  type: "spring" as const,
  stiffness: 400,
  damping: 25,
};

export function EditorialFooter({ brand }: EditorialFooterProps) {
  const router = useRouter();
  const { showToast } = useAuthRole();

  const [isEditing, setIsEditing] = useState(false);
  const [openHours, setOpenHours] = useState(brand.open_hours);
  const [address, setAddress] = useState(brand.address);
  const [waNumber, setWaNumber] = useState(brand.wa_number ?? "");
  const [igUrl, setIgUrl] = useState(brand.ig_url ?? "");
  const [tiktokUrl, setTiktokUrl] = useState(brand.tiktok_url ?? "");
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setOpenHours(brand.open_hours);
    setAddress(brand.address);
    setWaNumber(brand.wa_number ?? "");
    setIgUrl(brand.ig_url ?? "");
    setTiktokUrl(brand.tiktok_url ?? "");
  }, [brand]);

  const directionsUrl =
    brand.maps_direct_url && brand.maps_direct_url.trim().length > 0
      ? brand.maps_direct_url
      : getDirectionsUrl({
          lat: brand.maps_lat ?? undefined,
          lng: brand.maps_lng ?? undefined,
          placeId: brand.maps_place_id ?? undefined,
        });

  const waUrl = formatWhatsAppUrl(brand.wa_number);

  const handleOpenEdit = () => {
    setOpenHours(brand.open_hours);
    setAddress(brand.address);
    setWaNumber(brand.wa_number ?? "");
    setIgUrl(brand.ig_url ?? "");
    setTiktokUrl(brand.tiktok_url ?? "");
    setErrorMsg(null);
    setIsEditing(true);
  };

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSaving(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/admin/content", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entity: "brand_config",
          id: brand.id,
          payload: {
            open_hours: openHours,
            address,
            wa_number: waNumber,
            ig_url: igUrl,
            tiktok_url: tiktokUrl,
          },
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Gagal menyimpan informasi footer.");
      }

      setIsEditing(false);
      showToast("Informasi kedai di Footer berhasil diperbarui.");
      router.refresh();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal menyimpan perubahan.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <footer className="relative w-full border-t border-content-light/10 bg-brand-primary text-content-light">
      <div className="relative mx-auto w-full max-w-7xl px-4 pb-12 pt-10 sm:px-8 sm:pb-16 sm:pt-12 lg:px-10 lg:pb-16 lg:pt-16">
        {/* Top-Right Admin Inline Edit Button */}
        <EditTriggerButton
          label="Edit Informasi Footer"
          onClick={handleOpenEdit}
          className="right-4 top-4 flex min-h-11 min-w-11 items-center justify-center sm:right-8 sm:top-6 lg:right-10"
        />

        <div className="flex flex-col justify-between gap-8 sm:gap-10 lg:flex-row lg:items-end">
          {/* Left Column: Brand Logotype, Brewing Hours, Address & Smart Maps CTA */}
          <div className="w-full max-w-md space-y-4 pr-12 sm:space-y-5 lg:pr-0">
            <GarduLogoEmblem
              variant="footer-wordmark"
              brandName={brand.brand_name}
            />

            <div className="space-y-2.5 pt-1 sm:space-y-3">
              <p className="font-sans text-xs font-medium tracking-wide text-content-light sm:text-sm">
                <span className="text-content-muted">Brewing Hours :</span>{" "}
                {brand.open_hours}
              </p>

              <address className="whitespace-pre-line font-sans text-xs not-italic leading-relaxed text-content-muted sm:text-sm">
                {brand.address}
              </address>
            </div>

            {/* Smart GPS Turn-by-Turn Navigation Pill Button */}
            <div className="pt-1">
              <motion.a
                href={directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                whileTap={{ scale: 0.97 }}
                transition={TACTILE_SPRING}
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-content-light/55 px-4 py-2 font-sans text-xs font-medium tracking-wide text-content-light transition-colors hover:border-brand-accent hover:bg-brand-accent sm:px-5"
              >
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                <span>Open in Maps</span>
              </motion.a>
            </div>
          </div>

          {/* Right Column: Quick Navigation & Social Media Circles */}
          <div className="flex w-full flex-col items-start gap-5 sm:gap-6 lg:w-auto lg:items-end">
            <nav
              aria-label="Footer Quick Links"
              className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium tracking-wide text-content-light/85 sm:text-[13px]"
            >
              <Link
                href="/"
                className="inline-flex min-h-11 items-center transition-colors hover:text-brand-accent"
              >
                Brand Story
              </Link>
              <Link
                href="/menu"
                className="inline-flex min-h-11 items-center transition-colors hover:text-brand-accent"
              >
                Digital Menu
              </Link>
              <Link
                href="/menu?filter=open"
                className="inline-flex min-h-11 items-center transition-colors hover:text-brand-accent"
              >
                Filter by Tags
              </Link>
            </nav>

            <div className="flex flex-wrap items-center gap-2.5">
              {brand.ig_url && (
                <motion.a
                  href={brand.ig_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  whileTap={{ scale: 0.94 }}
                  transition={TACTILE_SPRING}
                  className="flex h-11 w-11 items-center justify-center rounded-full bg-content-light/12 text-content-light transition-colors hover:bg-brand-accent"
                >
                  <Instagram className="h-4 w-4" />
                </motion.a>
              )}
              {brand.wa_number && (
                <motion.a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="WhatsApp"
                  whileTap={{ scale: 0.94 }}
                  transition={TACTILE_SPRING}
                  className="flex h-11 w-11 items-center justify-center rounded-full bg-content-light/12 text-content-light transition-colors hover:bg-brand-accent"
                >
                  <MessageCircle className="h-4 w-4" />
                </motion.a>
              )}
              {brand.tiktok_url && (
                <motion.a
                  href={brand.tiktok_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="TikTok"
                  whileTap={{ scale: 0.94 }}
                  transition={TACTILE_SPRING}
                  className="flex h-11 w-11 items-center justify-center rounded-full bg-content-light/12 text-content-light transition-colors hover:bg-brand-accent"
                >
                  <Music2 className="h-4 w-4" />
                </motion.a>
              )}
              <motion.a
                href={directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Google Maps Directions"
                whileTap={{ scale: 0.94 }}
                transition={TACTILE_SPRING}
                className="flex h-11 w-11 items-center justify-center rounded-full bg-content-light/12 text-content-light transition-colors hover:bg-brand-accent"
              >
                <MapPin className="h-4 w-4" />
              </motion.a>
            </div>
          </div>
        </div>

        {/* Bottom Legal & Copyright Divider */}
        <div className="mt-8 flex flex-col items-start justify-between gap-3 border-t border-content-light/10 pt-5 text-[11px] text-content-muted sm:mt-10 sm:flex-row sm:items-center sm:text-xs">
          <p>
            &copy; {new Date().getFullYear()} {brand.brand_name}. All rights
            reserved.
          </p>
          <div className="flex flex-wrap items-center gap-3 sm:gap-4">
            <Link
              href={brand.terms_url || "/#terms"}
              className="inline-flex min-h-11 items-center transition-colors hover:text-content-light"
            >
              Terms of Service
            </Link>
            <span aria-hidden="true" className="text-content-light/20">
              &bull;
            </span>
            <Link
              href={brand.privacy_url || "/#privacy"}
              className="inline-flex min-h-11 items-center transition-colors hover:text-content-light"
            >
              Privacy Policy
            </Link>
          </div>
        </div>
      </div>

      {/* Inline Edit Modal for Footer Info */}
      <InlineEditModal
        isOpen={isEditing}
        title="Edit Informasi Kedai"
        subtitle="Perbarui jam seduh, alamat lengkap, WhatsApp, dan tautan sosial media"
        isSaving={isSaving}
        errorMessage={errorMsg}
        onClose={() => setIsEditing(false)}
        onSubmit={handleSave}
      >
        <div className="space-y-1.5">
          <label
            htmlFor="footer-hours"
            className="block font-sans text-[11px] font-semibold uppercase tracking-[0.14em] text-content-muted"
          >
            Jam Buka (Brewing Hours)
          </label>
          <input
            id="footer-hours"
            type="text"
            required
            value={openHours}
            onChange={(e) => setOpenHours(e.target.value)}
            placeholder="08.00 - 22.00"
            className="w-full rounded-xl border border-content-light/15 bg-black/25 px-3.5 py-2.5 font-sans text-sm text-content-light focus:border-brand-accent focus:outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="footer-address"
            className="block font-sans text-[11px] font-semibold uppercase tracking-[0.14em] text-content-muted"
          >
            Alamat Lengkap
          </label>
          <textarea
            id="footer-address"
            rows={3}
            required
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="w-full rounded-xl border border-content-light/15 bg-black/25 px-3.5 py-2.5 font-sans text-sm leading-relaxed text-content-light focus:border-brand-accent focus:outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="footer-wa"
            className="block font-sans text-[11px] font-semibold uppercase tracking-[0.14em] text-content-muted"
          >
            Nomor WhatsApp (Format 628...)
          </label>
          <input
            id="footer-wa"
            type="text"
            value={waNumber}
            onChange={(e) => setWaNumber(e.target.value)}
            placeholder="6281223456789"
            className="w-full rounded-xl border border-content-light/15 bg-black/25 px-3.5 py-2.5 font-sans text-sm text-content-light focus:border-brand-accent focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="footer-ig"
              className="block font-sans text-[11px] font-semibold uppercase tracking-[0.14em] text-content-muted"
            >
              URL Instagram
            </label>
            <input
              id="footer-ig"
              type="url"
              value={igUrl}
              onChange={(e) => setIgUrl(e.target.value)}
              placeholder="https://instagram.com/..."
              className="w-full rounded-xl border border-content-light/15 bg-black/25 px-3.5 py-2.5 font-sans text-sm text-content-light focus:border-brand-accent focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="footer-tiktok"
              className="block font-sans text-[11px] font-semibold uppercase tracking-[0.14em] text-content-muted"
            >
              URL TikTok
            </label>
            <input
              id="footer-tiktok"
              type="url"
              value={tiktokUrl}
              onChange={(e) => setTiktokUrl(e.target.value)}
              placeholder="https://tiktok.com/@..."
              className="w-full rounded-xl border border-content-light/15 bg-black/25 px-3.5 py-2.5 font-sans text-sm text-content-light focus:border-brand-accent focus:outline-none"
            />
          </div>
        </div>
      </InlineEditModal>
    </footer>
  );
}
