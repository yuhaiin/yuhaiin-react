import { MainContainer } from '@/ui/card';
import { PageHeader } from '@/ui/page-header';
import { useTranslation } from 'react-i18next';
import { UserUsage } from '../usage';

export default function UsagePage() {
    const { t } = useTranslation('nav');
    return <MainContainer>
        <PageHeader title={t('usageAudit')} />
        <UserUsage />
    </MainContainer>;
}
