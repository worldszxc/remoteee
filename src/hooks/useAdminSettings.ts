import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export type AdminSettingValue = string | number | boolean | null;

export interface AdminSettingsMap {
  server_name: string;
  server_description: string;
  current_arc_name: string;
  max_power_level: number;
  auto_approve_characters: boolean;
}

const DEFAULTS: AdminSettingsMap = {
  server_name: "Dragon Ball RPG Hub",
  server_description:
    "Welcome to our Dragon Ball RPG server! Create legendary characters, participate in epic battles, and forge your own story in the Dragon Ball universe.",
  current_arc_name: "Tournament of Power",
  max_power_level: 999_999_999,
  auto_approve_characters: false,
};

export function useAdminSettings() {
  const [settings, setSettings] = useState<Partial<AdminSettingsMap>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const { data, error } = await supabase
          .from("admin_settings")
          .select("setting_key, setting_value");
        if (error) throw error;
        const map: Partial<AdminSettingsMap> = {};
        (data || []).forEach((row: { setting_key: keyof AdminSettingsMap; setting_value: AdminSettingValue }) => {
          const key = row.setting_key;
          let value = row.setting_value;
          // Normalize boolean/number values possibly stored as strings
          if (key === "auto_approve_characters") {
            if (typeof value === "string") value = value === "true";
            if (value == null) value = DEFAULTS.auto_approve_characters;
          }
          if (key === "max_power_level") {
            if (typeof value === "string") value = parseInt(value, 10);
            if (value == null || Number.isNaN(value)) value = DEFAULTS.max_power_level;
          }
          // For others, coerce to string if null
          if (
            key === "server_name" ||
            key === "server_description" ||
            key === "current_arc_name"
          ) {
            if (value == null) value = (DEFAULTS as any)[key];
          }
          (map as any)[key] = value;
        });
        setSettings(map);
      } catch (e: any) {
        console.error("Failed to load admin settings", e);
        setError(e?.message || "Failed to load settings");
      } finally {
        setLoading(false);
      }
    };

    fetchSettings();
  }, []);

  const merged = useMemo<AdminSettingsMap>(() => {
    return {
      server_name: settings.server_name ?? DEFAULTS.server_name,
      server_description: settings.server_description ?? DEFAULTS.server_description,
      current_arc_name: settings.current_arc_name ?? DEFAULTS.current_arc_name,
      max_power_level: settings.max_power_level ?? DEFAULTS.max_power_level,
      auto_approve_characters: settings.auto_approve_characters ?? DEFAULTS.auto_approve_characters,
    };
  }, [settings]);

  return { settings: merged, loading, error };
}
