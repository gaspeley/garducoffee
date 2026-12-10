"use client";

import React, { useEffect, useState } from "react";
import { ExternalLink, Loader2, MapPin, Palette, Save } from "lucide-react";
import { BrandConfig } from "@/types/schema";
import { getDirectionsUrl } from "@/lib/maps";

export function ThemeMapsConfigTab({
  brand,
  onReloadAction: onReload,
  onNotifyAction: onNotify,
}: {
  brand: BrandConfig;
  onReloadAction: () => Promise<void>;
  onNotifyAction: (msg: string, variant?: "success" | "error") => void;
}) {
  const [brandName, setBrandName] = useState(brand.brand_name);
  const [logoAsset, setLogoAsset] = useState(brand.logo_asset ?? "");
  const [primaryHex, setPrimaryHex] = useState(brand.primary_hex || "#133A34");
  const [accentHex, setAccentHex] = useState(brand.accent_hex || "#D9531E");
  const [surfaceHex, setSurfaceHex] = useState(
    brand.surface_dark_hex || "#232323",
  );
  const [mapsLat, setMapsLat] = useState(
    brand.maps_lat !== null && brand.maps_lat !== undefined
      ? String(brand.maps_lat)
      : "",
  );
  const [mapsLng, setMapsLng] = useState(
    brand.maps_lng !== null && brand.maps_lng !== undefined
      ? String(brand.maps_lng)
      : "",
  );
  const [mapsPlaceId, setMapsPlaceId] = useState(brand.maps_place_id ?? "");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setBrandName(brand.brand_name);
    setLogoAsset(brand.logo_asset ?? "");
    setPrimaryHex(brand.primary_hex || "#133A34");
    setAccentHex(brand.accent_hex || "#D9531E");
    setSurfaceHex(brand.surface_dark_hex || "#232323");
    setMapsLat(
      brand.maps_lat !== null && brand.maps_lat !== undefined
        ? String(brand.maps_lat)
        : "",
    );
    setMapsLng(
      brand.maps_lng !== null && brand.maps_lng !== undefined
        ? String(brand.maps_lng)
        : "",
    );
    setMapsPlaceId(brand.maps_place_id ?? "");
  }, [brand]);

  const previewDirectionsUrl = getDirectionsUrl({
    lat: mapsLat || undefined,
    lng: mapsLng || undefined,
    placeId: mapsPlaceId || undefined,
  });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const res = await fetch("/api/dev/structure", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entity: "brand_config",
          id: brand.id || 1,
          payload: {
            brand_name: brandName,
            logo_asset: logoAsset,
            primary_hex: primaryHex,
            accent_hex: accentHex,
            surface_dark_hex: surfaceHex,
            maps_lat: mapsLat ? Number(mapsLat) : null,
            maps_lng: mapsLng ? Number(mapsLng) : null,
            maps_place_id: mapsPlaceId,
          },
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Gagal menyimpan tema & koordinat Maps.");
      }

      onNotify("Tema Brand & konfigurasi Maps berhasil disimpan.");
      await onReload();
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : "Gagal menyimpan konfigurasi.",
        "error",
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSave}
      className="grid grid-cols-1 gap-6 lg:grid-cols-2"
    >
      {/* Left Card: White-Label Brand Theme & Design Tokens */}
      <div className="rounded-2xl border border-content-light/10 bg-[#1B1D1C] p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Palette className="h-4 w-4 text-brand-accent" />
          <h3 className="font-serif text-xl font-semibold text-content-light">
            Brand Identity & Color Tokens
          </h3>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[11px] uppercase tracking-wider text-content-muted">
              Brand Name
            </label>
            <input
              type="text"
              required
              value={brandName}
              onChange={(e) => setBrandName(e.target.value)}
              className="w-full rounded-xl border border-content-light/15 bg-black/35 px-3 py-2 text-xs text-content-light focus:border-brand-accent focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] uppercase tracking-wider text-content-muted">
              Logo Asset Filename
            </label>
            <input
              type="text"
              value={logoAsset}
              onChange={(e) => setLogoAsset(e.target.value)}
              placeholder="brand_logo-emblem.webp"
              className="w-full rounded-xl border border-content-light/15 bg-black/35 px-3 py-2 text-xs text-content-light focus:border-brand-accent focus:outline-none"
            />
          </div>
        </div>

        {/* Visual Color Pickers */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="space-y-1">
            <label className="block text-[11px] uppercase tracking-wider text-content-muted">
              Primary (`--brand-primary`)
            </label>
            <div className="flex items-center gap-2 rounded-xl border border-content-light/15 bg-black/35 px-2.5 py-1.5">
              <input
                type="color"
                value={primaryHex}
                onChange={(e) => setPrimaryHex(e.target.value)}
                className="h-6 w-7 cursor-pointer border-0 bg-transparent p-0"
              />
              <input
                type="text"
                value={primaryHex}
                onChange={(e) => setPrimaryHex(e.target.value)}
                className="w-full bg-transparent font-mono text-xs text-content-light focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-[11px] uppercase tracking-wider text-content-muted">
              Accent (`--brand-accent`)
            </label>
            <div className="flex items-center gap-2 rounded-xl border border-content-light/15 bg-black/35 px-2.5 py-1.5">
              <input
                type="color"
                value={accentHex}
                onChange={(e) => setAccentHex(e.target.value)}
                className="h-6 w-7 cursor-pointer border-0 bg-transparent p-0"
              />
              <input
                type="text"
                value={accentHex}
                onChange={(e) => setAccentHex(e.target.value)}
                className="w-full bg-transparent font-mono text-xs text-content-light focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-[11px] uppercase tracking-wider text-content-muted">
              Card (`--surface-dark`)
            </label>
            <div className="flex items-center gap-2 rounded-xl border border-content-light/15 bg-black/35 px-2.5 py-1.5">
              <input
                type="color"
                value={surfaceHex}
                onChange={(e) => setSurfaceHex(e.target.value)}
                className="h-6 w-7 cursor-pointer border-0 bg-transparent p-0"
              />
              <input
                type="text"
                value={surfaceHex}
                onChange={(e) => setSurfaceHex(e.target.value)}
                className="w-full bg-transparent font-mono text-xs text-content-light focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Live Split-Rail Mini Preview */}
        <div
          style={{ backgroundColor: primaryHex }}
          className="mt-3 flex min-w-0 items-center gap-4 rounded-2xl border border-content-light/15 p-4"
        >
          <span
            style={{ color: accentHex }}
            className="writing-vertical-editorial font-sans text-2xl font-semibold leading-none"
          >
            Coffee
          </span>
          <div
            style={{ backgroundColor: surfaceHex }}
            className="min-w-0 flex-1 rounded-xl border border-white/10 p-3"
          >
            <span
              style={{ color: accentHex }}
              className="text-[10px] font-bold uppercase tracking-wider"
            >
              Barista Pick
            </span>
            <p className="break-words font-sans text-sm font-semibold text-[#F5F2EB]">
              {brandName} Signature Cup
            </p>
            <p className="text-xs text-[#A3ABA8]">
              Live Split-Rail Palette Preview
            </p>
          </div>
        </div>
      </div>

      {/* Right Card: Precision GPS & Google Maps Directions Deep Link */}
      <div className="flex flex-col justify-between rounded-2xl border border-content-light/10 bg-[#1B1D1C] p-5 space-y-4">
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-brand-accent" />
            <h3 className="font-serif text-xl font-semibold text-content-light">
              Google Maps GPS & Place ID
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] uppercase tracking-wider text-content-muted">
                Latitude (`maps_lat`)
              </label>
              <input
                type="number"
                step="any"
                value={mapsLat}
                onChange={(e) => setMapsLat(e.target.value)}
                placeholder="-6.906472"
                className="w-full rounded-xl border border-content-light/15 bg-black/35 px-3 py-2 font-mono text-xs text-content-light focus:border-brand-accent focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] uppercase tracking-wider text-content-muted">
                Longitude (`maps_lng`)
              </label>
              <input
                type="number"
                step="any"
                value={mapsLng}
                onChange={(e) => setMapsLng(e.target.value)}
                placeholder="107.624891"
                className="w-full rounded-xl border border-content-light/15 bg-black/35 px-3 py-2 font-mono text-xs text-content-light focus:border-brand-accent focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] uppercase tracking-wider text-content-muted">
              Google Place ID (`maps_place_id`)
            </label>
            <input
              type="text"
              value={mapsPlaceId}
              onChange={(e) => setMapsPlaceId(e.target.value)}
              placeholder="ChIJ..."
              className="w-full rounded-xl border border-content-light/15 bg-black/35 px-3 py-2 font-mono text-xs text-content-light focus:border-brand-accent focus:outline-none"
            />
          </div>

          <div className="rounded-xl border border-content-light/10 bg-black/30 p-3 space-y-2">
            <span className="block text-[10px] uppercase tracking-wider text-content-muted">
              Generated Directions Deep Link
            </span>
            <p className="break-all font-mono text-[11px] text-content-light/80">
              {previewDirectionsUrl}
            </p>
            <a
              href={previewDirectionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-content-light/25 px-3.5 py-1.5 font-sans text-xs font-medium text-content-light transition-colors hover:border-brand-accent hover:bg-brand-accent"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Test Directions Link</span>
            </a>
          </div>
        </div>

        <div className="flex justify-end border-t border-content-light/10 pt-4">
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex min-h-11 max-w-full flex-wrap items-center justify-center gap-2 rounded-full bg-brand-accent px-6 py-2.5 text-center font-sans text-xs font-semibold text-content-light transition-opacity hover:opacity-95 disabled:opacity-50"
          >
            {isSaving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
            <span>Simpan Tema & Konfigurasi Maps</span>
          </button>
        </div>
      </div>
    </form>
  );
}
