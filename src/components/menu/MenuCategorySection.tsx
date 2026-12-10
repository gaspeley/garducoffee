"use client";

import React from "react";
import { MenuCategory, MenuItem } from "@/types/schema";
import { getCategoryAnchorId } from "@/lib/mock-data";
import { SplitRailLayout } from "@/components/shared/SplitRailLayout";
import { MenuCard } from "./MenuCard";

interface MenuCategorySectionProps {
  category: MenuCategory;
  items: MenuItem[];
  onSelectItem: (item: MenuItem) => void;
  onEditItem?: (item: MenuItem) => void;
  firstItemId?: string;
}

export function MenuCategorySection({
  category,
  items,
  onSelectItem,
  onEditItem,
  firstItemId,
}: MenuCategorySectionProps) {
  if (items.length === 0) return null;

  const anchorId = getCategoryAnchorId(category.category_id);

  return (
    <SplitRailLayout
      id={anchorId}
      data-category-id={category.category_id}
      railTitle={category.category_name}
      railMeta={`${items.length} ${items.length === 1 ? "Item" : "Items"}`}
      stickyTopClassName="top-20 sm:top-24"
      className="py-7 sm:py-10 lg:py-14"
    >
      <div className="grid grid-cols-1 gap-3 sm:gap-3.5 lg:grid-cols-2 lg:gap-5">
        {items.map((item) => (
          <MenuCard
            key={item.item_id}
            item={item}
            onSelect={onSelectItem}
            onEdit={onEditItem}
            priority={firstItemId === item.item_id}
          />
        ))}
      </div>
    </SplitRailLayout>
  );
}
