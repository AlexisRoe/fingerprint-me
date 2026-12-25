import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "minerva-ui-lib/components/dropdown-menu";
import { IconButton } from "minerva-ui-lib/components/icon-button";
import { GlobeIcon } from "minerva-ui-lib/icons";
import { useTranslation } from "react-i18next";
import { FlagIcon } from "@/i18n/components/flag-icon/flag-icon.component";
import { useLanguage } from "@/i18n/hooks/use-language.hook";

/**
 * Lets the visitor pick the interface language (English, German, Spanish) on every screen size: a
 * globe button opens a menu listing each language with its country flag and native name. The choice
 * applies at once, closes the menu and is remembered on the device.
 */
export function LanguageSwitcher() {
  const { t } = useTranslation();
  const { language, options, setLanguage } = useLanguage();
  const current = options.find((option) => option.code === language) ?? options[0];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <IconButton aria-label={t("language.current", { language: current?.nativeName ?? "" })} />
        }
      >
        <GlobeIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        aria-label={t("language.choose")}
        aria-labelledby={undefined}
      >
        <DropdownMenuRadioGroup value={language} onValueChange={setLanguage}>
          {options.map((option) => (
            <DropdownMenuRadioItem
              key={option.code}
              value={option.code}
              lang={option.code}
              closeOnClick
            >
              <FlagIcon flag={option.flag} />
              {option.nativeName}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
