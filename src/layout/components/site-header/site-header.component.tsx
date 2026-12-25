import { Logo } from "minerva-ui-lib/brand";
import { Container } from "minerva-ui-lib/components/container";
import { Link } from "minerva-ui-lib/components/link";
import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
} from "minerva-ui-lib/components/navigation-menu";
import { SkipLink } from "minerva-ui-lib/components/skip-link";
import {
  SiteNav,
  SiteNavActions,
  SiteNavBrand,
  SiteNavLinks,
  SiteNavMenu,
} from "minerva-ui-lib/minerva/site-nav";
import { useTranslation } from "react-i18next";
import { LanguageSwitcher } from "@/i18n/components/language-switcher/language-switcher.component";
import { NAVIGATION_ITEMS } from "@/layout/constants/navigation.constants";
import { MAIN_CONTENT_ID, SECTION_IDS } from "@/shared/constants/sections.constants";

/** Props of {@link SectionLinks}. */
interface SectionLinksProps {
  /** Lists the links below each other, for the menu on small screens. Off by default. */
  stacked?: boolean;
}

/** The links to the page's sections, as a navigation named "Sections". */
function SectionLinks({ stacked = false }: SectionLinksProps) {
  const { t } = useTranslation();

  return (
    <NavigationMenu
      aria-label={t("nav.label")}
      className={stacked ? "max-w-none flex-none" : undefined}
    >
      <NavigationMenuList
        className={stacked ? "flex-col items-stretch" : "flex-nowrap gap-0 xl:gap-1"}
      >
        {NAVIGATION_ITEMS.map((item) => (
          <NavigationMenuItem key={item.sectionId}>
            <NavigationMenuLink
              href={`#${item.sectionId}`}
              className={stacked ? undefined : "whitespace-nowrap px-2 xl:px-3"}
            >
              {t(item.labelKey)}
            </NavigationMenuLink>
          </NavigationMenuItem>
        ))}
      </NavigationMenuList>
    </NavigationMenu>
  );
}

/**
 * The page header, a bar that stays in view: a "skip to content" link for keyboard users, the
 * Minerva owl with the app's name (a link to the top), the section navigation and the language
 * switcher. Below 1024px the section links move into a menu.
 */
export function SiteHeader() {
  const { t } = useTranslation();

  return (
    <>
      <SkipLink targetId={MAIN_CONTENT_ID}>{t("app.skipToContent")}</SkipLink>
      <Container className="sticky top-0 z-40 pt-4">
        <SiteNav>
          <SiteNavBrand>
            <Link
              href={`#${SECTION_IDS.fingerprint}`}
              className="flex min-h-9 items-center gap-2 no-underline"
            >
              <Logo variant="mark" size={24} />
              <span className="font-body text-label font-medium">{t("app.name")}</span>
            </Link>
          </SiteNavBrand>
          <SiteNavLinks>
            <SectionLinks />
          </SiteNavLinks>
          <SiteNavActions>
            <LanguageSwitcher />
            <SiteNavMenu>
              <SectionLinks stacked />
            </SiteNavMenu>
          </SiteNavActions>
        </SiteNav>
      </Container>
    </>
  );
}
