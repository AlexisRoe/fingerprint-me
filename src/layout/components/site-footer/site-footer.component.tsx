import { Logo } from 'minerva-ui-lib/brand'
import { Container } from 'minerva-ui-lib/components/container'
import { IconButton } from 'minerva-ui-lib/components/icon-button'
import { Link } from 'minerva-ui-lib/components/link'
import { Text } from 'minerva-ui-lib/components/text'
import { useBuildInfo } from 'minerva-ui-lib/hooks/use-build-info'
import { ArrowUpIcon } from 'minerva-ui-lib/icons'
import { SectionRule } from 'minerva-ui-lib/minerva/grid-rails'
import {
  SiteFooter as LibraryFooter,
  SiteFooterAside,
  SiteFooterColumn,
  SiteFooterLink,
  SiteFooterList,
  SiteFooterNav,
  SiteFooterTitle,
} from 'minerva-ui-lib/minerva/site-footer'
import { useTranslation } from 'react-i18next'
import { Disclaimer } from '@/layout/components/disclaimer/disclaimer.component'
import { GithubIcon } from '@/layout/components/github-icon/github-icon.component'
import { FOOTER_COLUMNS } from '@/layout/constants/navigation.constants'
import { useBackToTop } from '@/layout/hooks/use-back-to-top.hook'
import { ReportActions } from '@/report/components/report-actions/report-actions.component'
import { REPOSITORY_URL } from '@/shared/constants/repository.constants'

/**
 * The page footer: the report buttons at the left, links to every section in columns, and a last row with the
 * source code on GitHub, the "Disclaimer", which build is served (date, commit and version), so anyone can check what is
 * actually deployed (the commit links to its page on GitHub when it is known), and the way back to the top.
 */
export function SiteFooter() {
  const { t } = useTranslation()
  const build = useBuildInfo()
  const backToTop = useBackToTop()

  return (
    <>
      <SectionRule />
      <Container className="relative py-12">
        <LibraryFooter className="lg:grid-cols-2">
          <SiteFooterAside className="gap-6">
            <span className="flex items-center gap-2 font-bold">
              <Logo variant="mark" size={24} />
              {t('app.name')}
            </span>
            <ReportActions />
          </SiteFooterAside>
          <SiteFooterNav aria-label={t('footer.label')} className="lg:grid-cols-3">
            {FOOTER_COLUMNS.map((column) => (
              <SiteFooterColumn key={column.id}>
                <SiteFooterTitle>{t(`footer.columns.${column.id}`)}</SiteFooterTitle>
                <SiteFooterList>
                  {column.items.map((item) => (
                    <li key={item.sectionId}>
                      <SiteFooterLink href={`#${item.sectionId}`}>{t(item.labelKey)}</SiteFooterLink>
                    </li>
                  ))}
                </SiteFooterList>
              </SiteFooterColumn>
            ))}
          </SiteFooterNav>
          <div data-testid="footer-bottom" className="col-span-full flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-border pt-6">
            <SiteFooterLink href={REPOSITORY_URL} target="_blank" className="gap-2">
              <GithubIcon />
              {t('footer.github')}
            </SiteFooterLink>
            <Disclaimer />
            <Text size="label" className="text-muted-foreground" data-testid="build-line">
              {t('footer.builtAt', { date: build.builtAt })} (
              {build.commitUrl ? (
                <Link href={build.commitUrl} target="_blank">
                  {build.commit}
                </Link>
              ) : (
                build.commit
              )}
              ) · {t('footer.version', { version: build.version })}
            </Text>
            <IconButton variant="secondary" className="ms-auto" aria-label={t('footer.backToTop')} onClick={backToTop}>
              <ArrowUpIcon />
            </IconButton>
          </div>
        </LibraryFooter>
      </Container>
    </>
  )
}
