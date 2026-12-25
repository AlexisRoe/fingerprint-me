import { Container } from "minerva-ui-lib/components/container";
import { Link } from "minerva-ui-lib/components/link";
import { SectionRule } from "minerva-ui-lib/minerva/grid-rails";
import { SiteFooter as LibraryFooter } from "minerva-ui-lib/minerva/site-footer";
import { useTranslation } from "react-i18next";
import { Disclaimer } from "@/layout/components/disclaimer/disclaimer.component";
import { useBuildInfo } from "@/layout/hooks/use-build-info.hook";
import { ReportActions } from "@/report/components/report-actions/report-actions.component";

/**
 * The page footer: "Copy my report" and "Read again" centred, and at the very bottom,
 * well apart from the buttons, which build is served (date, commit and version), so anyone can check
 * what is actually deployed (the commit links to its page on GitHub when it is known), with the
 * "Disclaimer" line under it.
 */
export function SiteFooter() {
  const { t } = useTranslation();
  const build = useBuildInfo();

  return (
    <>
      <SectionRule />
      <Container className="relative pt-12">
        <LibraryFooter className="justify-items-center gap-16 pb-4 lg:grid-cols-1">
          <ReportActions />
          <div
            data-testid="footer-bottom"
            className="flex flex-col items-center gap-2 text-center text-muted-foreground"
          >
            <p data-testid="build-line">
              {t("footer.builtAt", { date: build.builtAt })} (
              {build.commitUrl ? (
                <Link href={build.commitUrl} target="_blank">
                  {build.commit}
                </Link>
              ) : (
                build.commit
              )}
              ) · {t("footer.version", { version: build.version })}
            </p>
            <Disclaimer />
          </div>
        </LibraryFooter>
      </Container>
    </>
  );
}
